/*
 * Service Worker - Tuân AI
 *
 * Chiến lược: network-first cho mọi thứ, có cache fallback khi offline.
 * Trang là SPA nên chỉ cần cache shell (HTML + JS + CSS) là đủ để hiện giao
 * diện khi mất mạng. API calls sẽ thất bại nhưng app không trắng trang.
 */

const CACHE_NAME = "tuanai-v1";

/*
 * Khi install, cache trang chủ. Các asset khác (JS, CSS) sẽ được cache
 * tự động khi người dùng truy cập lần đầu nhờ chiến lược stale-while-revalidate.
 */
self.addEventListener("install", (event) => {
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => cache.add("/")),
	);
	// Không chờ tab cũ đóng, kích hoạt ngay.
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	// Xoá cache cũ khi phiên bản mới lên.
	event.waitUntil(
		caches.keys().then((keys) =>
			Promise.all(
				keys
					.filter((key) => key !== CACHE_NAME)
					.map((key) => caches.delete(key)),
			),
		),
	);
	// Chiếm quyền điều khiển tab đang mở ngay lập tức.
	self.clients.claim();
});

self.addEventListener("fetch", (event) => {
	const { request } = event;

	// Chỉ xử lý GET; POST/PATCH/DELETE không cache được.
	if (request.method !== "GET") return;

	const url = new URL(request.url);

	// Bỏ qua các request không phải cùng origin.
	if (url.origin !== self.location.origin) return;

	// API calls: network-only, không cache.
	if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) {
		return;
	}

	// Assets tĩnh (JS, CSS, icons, ảnh): stale-while-revalidate.
	// HTML navigation: network-first với fallback cache.
	if (request.mode === "navigate") {
		event.respondWith(networkFirst(request));
	} else {
		event.respondWith(staleWhileRevalidate(request));
	}
});

/**
 * Network-first: thử mạng trước, nếu hỏng thì dùng cache.
 * Dùng cho navigation requests (HTML).
 */
async function networkFirst(request) {
	try {
		const response = await fetch(request);
		if (response.ok) {
			const cache = await caches.open(CACHE_NAME);
			cache.put(request, response.clone());
		}
		return response;
	} catch {
		const cached = await caches.match(request);
		// SPA: mọi navigation đều trả về cùng một index.html.
		return cached || caches.match("/");
	}
}

/**
 * Stale-while-revalidate: trả cache ngay nếu có, đồng thời cập nhật cache
 * ở background. Lần sau sẽ nhận bản mới.
 */
async function staleWhileRevalidate(request) {
	const cache = await caches.open(CACHE_NAME);
	const cached = await cache.match(request);

	const fetchPromise = fetch(request)
		.then((response) => {
			if (response.ok) {
				cache.put(request, response.clone());
			}
			return response;
		})
		.catch(() => cached);

	return cached || fetchPromise;
}

/*
 * ─── Thông báo đẩy ────────────────────────────────────────────────────────────
 *
 * Đây là phần duy nhất còn chạy khi trang đã đóng: trình duyệt đánh thức chính
 * file này để hiện thông báo, không cần tab nào đang mở.
 */

self.addEventListener("push", (event) => {
	let data = {};
	try {
		data = event.data ? event.data.json() : {};
	} catch {
		// Gói tin không phải JSON (máy chủ đẩy gửi thử chẳng hạn). Vẫn hiện được.
		data = { body: event.data ? event.data.text() : "" };
	}

	// Luôn phải hiện một thông báo. Nhận push rồi im lặng thì trình duyệt tự hiện
	// dòng "trang này đang chạy nền", và bị vài lần là nó thu hồi quyền đẩy.
	event.waitUntil(
		self.registration.showNotification(data.title || "Tuân AI", {
			body: data.body || "",
			icon: "/icons/icon-192.png",
			badge: "/icons/icon-192.png",
			// Cùng thẻ thì thông báo sau thay chỗ thông báo trước, không xếp thành
			// một cột dài sau một buổi vắng mặt.
			tag: data.tag || "tuanai-inbox",
			renotify: true,
			data: { url: data.url || "/admin" },
		}),
	);
});

self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	const target = new URL(
		(event.notification.data && event.notification.data.url) || "/admin",
		self.location.origin,
	);

	// Đang có tab của trang thì dùng lại tab đó. Mở thêm cửa sổ mới mỗi lần bấm
	// là cách nhanh nhất để có mười tab quản trị giống hệt nhau.
	event.waitUntil(
		(async () => {
			const windows = await self.clients.matchAll({
				type: "window",
				includeUncontrolled: true,
			});
			for (const client of windows) {
				if (new URL(client.url).origin !== target.origin) continue;
				await client.focus();
				if ("navigate" in client) await client.navigate(target.href);
				return;
			}
			await self.clients.openWindow(target.href);
		})(),
	);
});

/*
 * Trình duyệt tự xoay vòng đăng ký (hết hạn, đổi khoá) và chỉ báo bằng sự kiện
 * này. Không đăng ký lại thì máy đó lặng lẽ ngừng nhận, mà trong /admin vẫn hiện
 * là "đang bật" — hỏng theo kiểu không ai biết.
 */
self.addEventListener("pushsubscriptionchange", (event) => {
	event.waitUntil(
		(async () => {
			const key =
				event.oldSubscription &&
				event.oldSubscription.options &&
				event.oldSubscription.options.applicationServerKey;
			if (!key) return;

			try {
				const fresh = await self.registration.pushManager.subscribe({
					userVisibleOnly: true,
					applicationServerKey: key,
				});
				await fetch("/api/admin/push/subscribe", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify(fresh.toJSON()),
				});
			} catch {
				// Hết phiên đăng nhập thì đành chịu: lần sau mở /admin sẽ đăng ký lại.
			}
		})(),
	);
});
