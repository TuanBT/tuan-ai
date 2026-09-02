/**
 * Thông báo đẩy chuẩn Web Push, gửi thẳng từ Worker.
 *
 * Không có Firebase ở đây, và cũng không cần: FCM chỉ là một lớp bọc quanh đúng
 * hai chuẩn công khai này — RFC 8291 (mã hoá nội dung) và RFC 8292 (VAPID, chữ
 * ký chứng minh gói tin do chính máy chủ của trang gửi). Trình duyệt nào cũng
 * nhận, kể cả Chrome: địa chỉ đẩy của Chrome trỏ về `fcm.googleapis.com` nhưng
 * nói đúng giao thức này, không đòi khoá dự án Firebase nào cả.
 *
 * Đổi lại là phải tự làm phần mã hoá. Toàn bộ nằm trong `encrypt` bên dưới,
 * dựng trên WebCrypto có sẵn của Workers — không thư viện, không `nodejs_compat`.
 *
 * Nội dung được mã hoá bằng khoá của riêng từng máy nhận, ngay tại đây. Máy chủ
 * đẩy (Google, Mozilla, Apple) chỉ chuyển tiếp một khối byte và không đọc được
 * chữ nào bên trong.
 */

import { b64urlDecode, b64urlEncode } from "./util";

const P256 = { name: "ECDH", namedCurve: "P-256" } as const;
const enc = new TextEncoder();

export interface PushSubscription {
	endpoint: string;
	p256dh: string;
	auth: string;
}

export interface PushMessage {
	title: string;
	body: string;
	/** Trang mở ra khi bấm vào thông báo. */
	url?: string;
	/** Cùng thẻ thì thông báo sau thay chỗ thông báo trước. */
	tag?: string;
}

/**
 * Trần độ dài nội dung.
 *
 * Chuẩn chỉ bảo đảm máy chủ đẩy nhận được 4096 byte đã mã hoá, mà phần bọc
 * ngoài (salt, khoá tạm, thẻ xác thực) ăn mất 103 byte. Cắt ở 3000 cho gói tin
 * gọn hơn hẳn mức đó, vì thứ đi trong này chỉ là một dòng nhắc.
 */
const MAX_PAYLOAD = 3000;

/** Gói tin sống bao lâu trên máy chủ đẩy nếu máy nhận đang tắt. */
const TTL_SECONDS = 86_400;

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
		key as BufferSource,
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	return new Uint8Array(await crypto.subtle.sign("HMAC", handle, data as BufferSource));
}

/** Nhãn ngữ cảnh của HKDF, luôn kết thúc bằng byte 0 rồi tới số thứ tự khối. */
function info(label: string): Uint8Array {
	return concat(enc.encode(`Content-Encoding: ${label}`), new Uint8Array([0, 1]));
}

/**
 * Mã hoá nội dung theo `aes128gcm` (RFC 8188 + RFC 8291).
 *
 * Các bước rút khoá phải khớp từng byte với chuẩn, kể cả những chuỗi nhãn trông
 * như thừa (`"WebPush: info\0"`): sai một byte thì gói tin vẫn gửi đi được, máy
 * chủ đẩy vẫn trả 201, và thông báo lặng lẽ không bao giờ hiện ra — hỏng theo
 * kiểu không có chỗ nào báo lỗi.
 */
async function encrypt(
	plaintext: string,
	sub: PushSubscription,
): Promise<Uint8Array> {
	const uaPublic = b64urlDecode(sub.p256dh);
	const authSecret = b64urlDecode(sub.auth);
	if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new Error("bad_p256dh");

	// Khoá tạm, dùng đúng một lần cho đúng một gói tin.
	const pair = (await crypto.subtle.generateKey(P256, true, [
		"deriveBits",
	])) as CryptoKeyPair;
	const asPublic = new Uint8Array(
		(await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer,
	);

	const uaKey = await crypto.subtle.importKey(
		"raw",
		uaPublic as BufferSource,
		P256,
		false,
		[],
	);
	const shared = new Uint8Array(
		await crypto.subtle.deriveBits(
			// Kiểu do `wrangler types` sinh ra gọi trường này là `$public` (tên
			// `public` vướng từ khoá ở lớp bên dưới), nhưng thời gian chạy vẫn đọc
			// đúng `public` như mọi trình duyệt. Giữ tên chuẩn, ép kiểu ở đây.
			{ name: "ECDH", public: uaKey } as unknown as SubtleCryptoDeriveKeyAlgorithm,
			pair.privateKey,
			256,
		),
	);

	// Bí mật chung ECDH trộn với `auth` của máy nhận thành nguyên liệu khoá.
	const ikm = await hmac(
		await hmac(authSecret, shared),
		concat(enc.encode("WebPush: info"), new Uint8Array([0]), uaPublic, asPublic, new Uint8Array([1])),
	);

	const salt = crypto.getRandomValues(new Uint8Array(16));
	const prk = await hmac(salt, ikm);
	const cek = (await hmac(prk, info("aes128gcm"))).slice(0, 16);
	const nonce = (await hmac(prk, info("nonce"))).slice(0, 12);

	const aes = await crypto.subtle.importKey(
		"raw",
		cek as BufferSource,
		"AES-GCM",
		false,
		["encrypt"],
	);
	// Byte 2 ở cuối là dấu "hết bản ghi cuối cùng"; thiếu nó thì bên nhận chờ
	// tiếp một bản ghi không bao giờ tới và bỏ cả gói.
	const padded = concat(enc.encode(plaintext), new Uint8Array([2]));
	const ciphertext = new Uint8Array(
		await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce as BufferSource }, aes, padded as BufferSource),
	);

	// Phần đầu tự mô tả: salt | cỡ bản ghi | độ dài khoá | khoá tạm | nội dung.
	const recordSize = new Uint8Array(4);
	new DataView(recordSize.buffer).setUint32(0, 4096);
	return concat(salt, recordSize, new Uint8Array([asPublic.length]), asPublic, ciphertext);
}

/**
 * Khoá ký VAPID.
 *
 * WebCrypto không nhập được khoá riêng P-256 ở dạng 32 byte thô, nên phải dựng
 * JWK, mà JWK lại đòi cả toạ độ công khai. May là khoá công khai đã có sẵn
 * trong biến môi trường: cắt đôi 64 byte sau tiền tố `0x04` ra thành x và y.
 */
async function signingKey(publicKey: string, privateKey: string): Promise<CryptoKey> {
	const pub = b64urlDecode(publicKey);
	if (pub.length !== 65 || pub[0] !== 4) throw new Error("bad_vapid_public_key");
	const d = b64urlDecode(privateKey);
	if (d.length !== 32) throw new Error("bad_vapid_private_key");

	return crypto.subtle.importKey(
		"jwk",
		{
			kty: "EC",
			crv: "P-256",
			x: b64urlEncode(pub.slice(1, 33)),
			y: b64urlEncode(pub.slice(33, 65)),
			d: b64urlEncode(d),
			ext: false,
			key_ops: ["sign"],
		},
		{ name: "ECDSA", namedCurve: "P-256" },
		false,
		["sign"],
	);
}

/**
 * Chữ ký VAPID cho một máy chủ đẩy.
 *
 * `aud` phải là *gốc của địa chỉ đẩy*, không phải tên miền của trang. Ký nhầm
 * chỗ này thì máy chủ đẩy trả 401 và không nói vì sao.
 */
async function vapidAuth(endpoint: string, env: Env): Promise<string> {
	const claims = {
		aud: new URL(endpoint).origin,
		// 12 tiếng: chuẩn cho tối đa 24, nhưng lệch giờ giữa hai máy mà sát trần
		// thì bị từ chối, nên chừa nửa khoảng.
		exp: Math.floor(Date.now() / 1000) + 12 * 3600,
		sub: env.VAPID_SUBJECT || "mailto:admin@localhost",
	};
	const head = b64urlEncode(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
	const body = b64urlEncode(enc.encode(JSON.stringify(claims)));

	const key = await signingKey(env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
	const sig = new Uint8Array(
		await crypto.subtle.sign(
			{ name: "ECDSA", hash: "SHA-256" },
			key,
			enc.encode(`${head}.${body}`) as BufferSource,
		),
	);

	const jwt = `${head}.${body}.${b64urlEncode(sig)}`;
	// Khoá công khai đi kèm để máy chủ đẩy đối chiếu với khoá lúc đăng ký.
	return `vapid t=${jwt}, k=${b64urlEncode(b64urlDecode(env.VAPID_PUBLIC_KEY))}`;
}

/** Đã nạp đủ khoá để gửi được hay chưa. */
export function pushConfigured(env: Env): boolean {
	return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
}

export interface PushResult {
	ok: boolean;
	status: number;
	/** Máy nhận không còn tồn tại: xoá hàng, đừng thử lại. */
	gone: boolean;
}

/** Gửi một gói tin tới đúng một máy. Không ném lỗi, chỉ kể lại chuyện gì xảy ra. */
export async function sendPush(
	env: Env,
	sub: PushSubscription,
	message: PushMessage,
): Promise<PushResult> {
	try {
		const payload = JSON.stringify(message).slice(0, MAX_PAYLOAD);
		const res = await fetch(sub.endpoint, {
			method: "POST",
			headers: {
				Authorization: await vapidAuth(sub.endpoint, env),
				"Content-Encoding": "aes128gcm",
				"Content-Type": "application/octet-stream",
				TTL: String(TTL_SECONDS),
				// Đánh thức máy đang ngủ; thấp hơn mức này thì Android gom lại chờ.
				Urgency: "high",
			},
			body: (await encrypt(payload, sub)) as BodyInit,
		});
		return {
			ok: res.ok,
			status: res.status,
			// 404: địa chỉ đẩy không còn. 410: người dùng đã gỡ đăng ký.
			gone: res.status === 404 || res.status === 410,
		};
	} catch {
		// Khoá hỏng hoặc mạng hỏng. Cả hai đều không đáng để làm hỏng việc đang gọi.
		return { ok: false, status: 0, gone: false };
	}
}

export interface FanoutResult {
	sent: number;
	failed: number;
	/** Số máy đã bị xoá khỏi bảng vì máy chủ đẩy báo không còn. */
	dropped: number;
	/** Chưa nạp khoá VAPID thì không gửi gì cả, và đó không phải lỗi. */
	skipped: boolean;
}

/**
 * Gửi cho mọi máy đã bật thông báo.
 *
 * Gọi được từ chỗ đang phục vụ một yêu cầu khác (lượt gửi bài), nên hàm này
 * không bao giờ ném: người gửi bài không có lý do gì phải nhận lỗi vì thông báo
 * của chủ trang hỏng.
 */
export async function pushToAdmins(env: Env, message: PushMessage): Promise<FanoutResult> {
	const empty: FanoutResult = { sent: 0, failed: 0, dropped: 0, skipped: true };
	if (!pushConfigured(env)) return empty;

	let subs: PushSubscription[];
	try {
		const rows = await env.DB.prepare(
			"SELECT endpoint, p256dh, auth FROM push_subscriptions",
		).all<PushSubscription>();
		subs = rows.results;
	} catch {
		return { ...empty, skipped: false };
	}
	if (subs.length === 0) return { sent: 0, failed: 0, dropped: 0, skipped: false };

	const results = await Promise.all(subs.map((sub) => sendPush(env, sub, message)));

	const now = Date.now();
	const gone = subs.filter((_, i) => results[i].gone).map((sub) => sub.endpoint);
	const good = subs.filter((_, i) => results[i].ok).map((sub) => sub.endpoint);

	try {
		const jobs = [];
		if (gone.length > 0) {
			jobs.push(
				env.DB.prepare(
					`DELETE FROM push_subscriptions
					 WHERE endpoint IN (${gone.map(() => "?").join(",")})`,
				).bind(...gone),
			);
		}
		if (good.length > 0) {
			jobs.push(
				env.DB.prepare(
					`UPDATE push_subscriptions SET last_ok_at = ?, fail_count = 0
					 WHERE endpoint IN (${good.map(() => "?").join(",")})`,
				).bind(now, ...good),
			);
		}
		const bad = subs
			.filter((_, i) => !results[i].ok && !results[i].gone)
			.map((sub) => sub.endpoint);
		if (bad.length > 0) {
			jobs.push(
				env.DB.prepare(
					`UPDATE push_subscriptions SET fail_count = fail_count + 1
					 WHERE endpoint IN (${bad.map(() => "?").join(",")})`,
				).bind(...bad),
			);
		}
		if (jobs.length > 0) await env.DB.batch(jobs);
	} catch {
		// Sổ sách hỏng thì thôi, thông báo đã đi rồi.
	}

	return {
		sent: good.length,
		failed: results.filter((r) => !r.ok && !r.gone).length,
		dropped: gone.length,
		skipped: false,
	};
}

/**
 * Báo có bài mới. Gọi từ lượt gửi bài, nên nuốt mọi lỗi.
 *
 * Nội dung cố tình không mang theo mô tả hay ảnh của người gửi: thông báo hiện
 * trên màn hình khoá của điện thoại, ai cầm máy lên cũng đọc được.
 */
export async function pushNewSubmission(env: Env, code: string): Promise<void> {
	try {
		await pushToAdmins(env, {
			title: "Tuân AI · có bài mới",
			body: `Bài ${code} đang chờ duyệt.`,
			url: "/admin#inbox",
			tag: "tuanai-inbox",
		});
	} catch {
		// Không có gì để làm tiếp, và lượt gửi bài đã xong rồi.
	}
}
