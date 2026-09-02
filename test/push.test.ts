import { afterEach, describe, expect, it, vi } from "vitest";
import { pushConfigured, pushToAdmins, sendPush } from "../src/worker/lib/push";

/**
 * Mã hoá Web Push hỏng theo kiểu tệ nhất có thể: sai một byte trong chuỗi rút
 * khoá thì gói tin vẫn gửi đi, máy chủ đẩy vẫn trả 201, và thông báo lặng lẽ
 * không bao giờ hiện ra trên máy nào. Không có chỗ nào báo đỏ.
 *
 * Nên bài kiểm tra ở đây đóng vai *máy nhận*: giải mã đúng những gì Worker vừa
 * gửi, bằng khoá riêng của máy nhận, theo đúng các bước RFC 8291 mô tả cho
 * chiều ngược lại. Đọc lại được nguyên văn nghĩa là cả chuỗi khớp.
 */

const enc = new TextEncoder();
const ECDH = { name: "ECDH", namedCurve: "P-256" } as const;

function concat(...parts: Uint8Array[]): Uint8Array {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const part of parts) {
		out.set(part, at);
		at += part.length;
	}
	return out;
}

async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
	const handle = await crypto.subtle.importKey(
		"raw",
		key,
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	return new Uint8Array(await crypto.subtle.sign("HMAC", handle, data));
}

function b64url(bytes: Uint8Array): string {
	return Buffer.from(bytes)
		.toString("base64")
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

/** Một máy nhận giả: cặp khoá ECDH cộng với bí mật `auth` 16 byte. */
async function fakeDevice(endpoint: string) {
	const pair = (await crypto.subtle.generateKey(ECDH, true, [
		"deriveBits",
	])) as CryptoKeyPair;
	const publicRaw = new Uint8Array(
		await crypto.subtle.exportKey("raw", pair.publicKey),
	);
	const auth = crypto.getRandomValues(new Uint8Array(16));

	return {
		sub: { endpoint, p256dh: b64url(publicRaw), auth: b64url(auth) },
		/** Giải mã theo chiều máy nhận, đúng các bước của RFC 8291 §3.4. */
		async open(body: Uint8Array): Promise<string> {
			const salt = body.slice(0, 16);
			const keyLength = body[20];
			const asPublic = body.slice(21, 21 + keyLength);
			const ciphertext = body.slice(21 + keyLength);

			const asKey = await crypto.subtle.importKey("raw", asPublic, ECDH, false, []);
			const shared = new Uint8Array(
				await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, pair.privateKey, 256),
			);
			const ikm = await hmac(
				await hmac(auth, shared),
				concat(
					enc.encode("WebPush: info"),
					new Uint8Array([0]),
					publicRaw,
					asPublic,
					new Uint8Array([1]),
				),
			);
			const prk = await hmac(salt, ikm);
			const cek = (
				await hmac(prk, concat(enc.encode("Content-Encoding: aes128gcm"), new Uint8Array([0, 1])))
			).slice(0, 16);
			const nonce = (
				await hmac(prk, concat(enc.encode("Content-Encoding: nonce"), new Uint8Array([0, 1])))
			).slice(0, 12);

			const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
			const plain = new Uint8Array(
				await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, aes, ciphertext),
			);
			// Byte cuối là dấu hết bản ghi, không thuộc nội dung.
			expect(plain[plain.length - 1]).toBe(2);
			return new TextDecoder().decode(plain.slice(0, -1));
		},
	};
}

async function fakeVapid() {
	const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
		"sign",
		"verify",
	])) as CryptoKeyPair;
	const publicRaw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
	const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
	return {
		verifyKey: pair.publicKey,
		env: {
			VAPID_PUBLIC_KEY: b64url(publicRaw),
			VAPID_PRIVATE_KEY: jwk.d as string,
			VAPID_SUBJECT: "mailto:ai@tuan.test",
		},
	};
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("sendPush", () => {
	it("gửi gói tin mà đúng máy nhận đó giải mã lại được", async () => {
		const device = await fakeDevice("https://push.example/abc");
		const vapid = await fakeVapid();

		let sent: { url: string; init: RequestInit } | null = null;
		vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
			sent = { url, init };
			return new Response(null, { status: 201 });
		});

		const result = await sendPush(vapid.env as unknown as Env, device.sub, {
			title: "Tuân AI · có bài mới",
			body: "Bài TA-12345678 đang chờ duyệt.",
			url: "/admin#inbox",
		});

		expect(result).toEqual({ ok: true, status: 201, gone: false });
		expect(sent!.url).toBe("https://push.example/abc");

		const headers = sent!.init.headers as Record<string, string>;
		expect(headers["Content-Encoding"]).toBe("aes128gcm");

		const opened = JSON.parse(await device.open(new Uint8Array(sent!.init.body as ArrayBuffer)));
		expect(opened.title).toBe("Tuân AI · có bài mới");
		expect(opened.url).toBe("/admin#inbox");
	});

	it("ký VAPID đúng khoá, đúng máy chủ đẩy nhận", async () => {
		const device = await fakeDevice("https://push.example/xyz");
		const vapid = await fakeVapid();

		let auth = "";
		vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
			auth = (init.headers as Record<string, string>).Authorization;
			return new Response(null, { status: 201 });
		});
		await sendPush(vapid.env as unknown as Env, device.sub, { title: "x", body: "y" });

		const [scheme, token, key] = auth.split(/[\s,]+/);
		expect(scheme).toBe("vapid");
		expect(key).toBe(`k=${vapid.env.VAPID_PUBLIC_KEY}`);

		const jwt = token.slice("t=".length);
		const [head, body, signature] = jwt.split(".");
		const valid = await crypto.subtle.verify(
			{ name: "ECDSA", hash: "SHA-256" },
			vapid.verifyKey,
			Buffer.from(signature.replace(/-/g, "+").replace(/_/g, "/"), "base64"),
			enc.encode(`${head}.${body}`),
		);
		expect(valid).toBe(true);

		const claims = JSON.parse(Buffer.from(body, "base64url").toString());
		// `aud` là gốc của địa chỉ đẩy, không phải tên miền của trang. Ký nhầm chỗ
		// này thì máy chủ đẩy trả 401 và không nói vì sao.
		expect(claims.aud).toBe("https://push.example");
		expect(claims.sub).toBe("mailto:ai@tuan.test");
		expect(claims.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
	});

	it("coi 410 là máy đã mất, còn lỗi mạng thì không", async () => {
		const device = await fakeDevice("https://push.example/gone");
		const vapid = await fakeVapid();

		vi.stubGlobal("fetch", async () => new Response(null, { status: 410 }));
		expect(await sendPush(vapid.env as unknown as Env, device.sub, { title: "x", body: "" })).toEqual(
			{ ok: false, status: 410, gone: true },
		);

		vi.stubGlobal("fetch", async () => {
			throw new Error("mạng hỏng");
		});
		expect(await sendPush(vapid.env as unknown as Env, device.sub, { title: "x", body: "" })).toEqual(
			{ ok: false, status: 0, gone: false },
		);
	});
});

describe("pushToAdmins", () => {
	it("không gửi gì khi chưa nạp khoá VAPID, và không coi đó là lỗi", async () => {
		expect(pushConfigured({} as unknown as Env)).toBe(false);
		const result = await pushToAdmins({} as unknown as Env, { title: "x", body: "" });
		expect(result).toEqual({ sent: 0, failed: 0, dropped: 0, skipped: true });
	});

	it("xoá đúng những máy mà máy chủ đẩy báo không còn", async () => {
		const alive = await fakeDevice("https://push.example/alive");
		const dead = await fakeDevice("https://push.example/dead");
		const vapid = await fakeVapid();

		const written: Array<{ sql: string; args: unknown[] }> = [];
		const db = {
			prepare(sql: string) {
				return {
					all: async () => ({ results: [alive.sub, dead.sub] }),
					bind: (...args: unknown[]) => ({ sql, args }),
				};
			},
			batch: async (statements: Array<{ sql: string; args: unknown[] }>) => {
				for (const statement of statements) {
					written.push({
						sql: statement.sql.replace(/\s+/g, " ").trim(),
						args: statement.args,
					});
				}
				return [];
			},
		};

		vi.stubGlobal("fetch", async (url: string) =>
			new Response(null, { status: url.endsWith("/dead") ? 410 : 201 }),
		);

		const env = { ...vapid.env, DB: db } as unknown as Env;
		expect(await pushToAdmins(env, { title: "x", body: "" })).toEqual({
			sent: 1,
			failed: 0,
			dropped: 1,
			skipped: false,
		});

		const removal = written.find((w) => w.sql.startsWith("DELETE"));
		expect(removal?.args).toEqual([dead.sub.endpoint]);
		const touched = written.find((w) => w.sql.startsWith("UPDATE"));
		expect(touched?.args.at(-1)).toBe(alive.sub.endpoint);
	});
});
