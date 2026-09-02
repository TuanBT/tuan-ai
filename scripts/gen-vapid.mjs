/**
 * Sinh cặp khoá VAPID cho thông báo đẩy.
 *
 *   node scripts/gen-vapid.mjs
 *
 * In ra ba dòng dán thẳng được vào .dev.vars. Chạy đúng một lần cho cả đời
 * trang: đổi khoá công khai là mọi máy đã bật thông báo phải bật lại từ đầu, vì
 * trình duyệt gắn chặt đăng ký với khoá lúc nó được tạo ra.
 *
 * Không dùng thư viện ngoài — cùng WebCrypto mà Worker dùng để ký, nên khoá
 * sinh ra ở đây chắc chắn nhập lại được ở đó.
 */

const b64url = (bytes) =>
	Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const pair = await crypto.subtle.generateKey(
	{ name: "ECDSA", namedCurve: "P-256" },
	true,
	["sign", "verify"],
);

// Khoá công khai ở dạng điểm thô 65 byte (0x04 || x || y) — đúng thứ trình duyệt
// chờ ở `applicationServerKey`.
const publicKey = b64url(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
// Khoá riêng chỉ lấy đúng phần `d`; JWK đã trả về sẵn ở base64url.
const { d } = await crypto.subtle.exportKey("jwk", pair.privateKey);

const subject = process.argv[2] ?? "mailto:bttvn.4t@gmail.com";

console.log(`VAPID_PUBLIC_KEY="${publicKey}"`);
console.log(`VAPID_PRIVATE_KEY="${d}"`);
console.log(`VAPID_SUBJECT="${subject}"`);
