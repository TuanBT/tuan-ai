/**
 * Bật/tắt thông báo đẩy cho máy đang dùng.
 *
 * Khác với `notifyNewSubmission` trong admin-session.ts ở đúng chỗ quan trọng
 * nhất: thông báo ở đó do chính trang tạo ra nên chết theo tab, còn ở đây trang
 * chỉ đăng ký một lần rồi thôi — về sau Worker gửi thẳng tới máy chủ đẩy của
 * trình duyệt, và service worker hiện thông báo kể cả khi không còn tab nào.
 *
 * Cả chuỗi này chỉ chạy trên bản đã build (service worker không đăng ký lúc
 * `npm run dev`, xem main.tsx) và trên https. Chạy local thì trạng thái luôn là
 * "không hỗ trợ", đó là bình thường chứ không phải hỏng.
 */

import { useCallback, useEffect, useState } from "react";

import { api } from "./api";

export type PushState =
	/** Trình duyệt không có Push API, hoặc chưa có service worker (chế độ dev). */
	| "unsupported"
	/** Máy chủ chưa nạp khoá VAPID: có mời bật cũng không gửi được. */
	| "unconfigured"
	/** Người dùng đã bấm "chặn". Không xin lại được nữa, chỉ đổi trong cài đặt trình duyệt. */
	| "denied"
	| "off"
	| "on";

export function pushSupported(): boolean {
	return (
		"serviceWorker" in navigator &&
		"PushManager" in window &&
		typeof Notification !== "undefined"
	);
}

/**
 * Chờ tối đa ngần này rồi coi như không có service worker.
 *
 * Bản đã build đăng ký xong trong vài trăm mili giây, nên con số này chỉ là lối
 * thoát cho chế độ dev — nơi không có ai đăng ký cả.
 */
const READY_TIMEOUT_MS = 4000;

/**
 * Service worker đã sẵn sàng nhận đăng ký chưa.
 *
 * `ready` là lời hứa không bao giờ hỏng: ở chế độ dev, nơi không đăng ký service
 * worker nào, nó chờ mãi mãi không có lối ra. Nên phải chạy đua với một đồng hồ.
 *
 * Trước đây chỗ này hỏi `getRegistration()` rồi bỏ cuộc ngay khi thấy rỗng.
 * Nhưng `main.tsx` gọi `register()` ở ngay lúc nạp trang, mà đăng ký thì mất một
 * nhịp mới xong — nên lượt hỏi đầu tiên của trang quản trị thường rơi đúng vào
 * khe đó và nhận về rỗng. Kết quả: mở trang lên là thấy "bản chạy này không đẩy
 * được", trong khi thật ra đẩy được, chỉ là hỏi sớm hơn nửa giây.
 */
async function registration(): Promise<ServiceWorkerRegistration | null> {
	try {
		return await Promise.race([
			navigator.serviceWorker.ready,
			new Promise<null>((resolve) => setTimeout(() => resolve(null), READY_TIMEOUT_MS)),
		]);
	} catch {
		return null;
	}
}

/** Khoá VAPID đi qua đường truyền ở dạng base64url, còn API đòi byte thô. */
function decodeKey(key: string): Uint8Array {
	const padded = key.replace(/-/g, "+").replace(/_/g, "/");
	const bin = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
	return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}

export interface PushInfo {
	state: PushState;
	/** Số máy (kể cả máy khác) đang bật, để chủ trang biết mình đã bật ở đâu. */
	devices: number;
}

export async function readPush(): Promise<PushInfo> {
	if (!pushSupported()) return { state: "unsupported", devices: 0 };

	const reg = await registration();
	if (!reg) return { state: "unsupported", devices: 0 };

	let key: string | null = null;
	let devices = 0;
	try {
		const info = await api.adminPush();
		key = info.key;
		devices = info.devices;
	} catch {
		return { state: "unsupported", devices: 0 };
	}
	if (!key) return { state: "unconfigured", devices };

	if (Notification.permission === "denied") return { state: "denied", devices };

	const sub = await reg.pushManager.getSubscription();
	return { state: sub ? "on" : "off", devices };
}

/**
 * Xin quyền rồi đăng ký. Phải gọi từ trong một cú bấm chuột: hộp thoại xin quyền
 * hiện ra không rõ lý do thì gần như ai cũng bấm "chặn", mà chặn rồi thì hết hỏi
 * lại được.
 */
export async function enablePush(): Promise<PushInfo> {
	if (!pushSupported()) return { state: "unsupported", devices: 0 };

	const reg = await registration();
	if (!reg) return { state: "unsupported", devices: 0 };

	const info = await api.adminPush();
	if (!info.key) return { state: "unconfigured", devices: info.devices };

	const permission = await Notification.requestPermission();
	if (permission !== "granted") {
		return {
			state: permission === "denied" ? "denied" : "off",
			devices: info.devices,
		};
	}

	// Đăng ký lại trên máy đã bật trả về đúng đăng ký cũ, nên gọi thừa không sao.
	const sub = await reg.pushManager.subscribe({
		// Bắt buộc phải là true trên mọi trình duyệt: hứa rằng mỗi gói tin nhận
		// được đều dẫn tới một thông báo nhìn thấy được, không có đẩy lén.
		userVisibleOnly: true,
		applicationServerKey: decodeKey(info.key) as BufferSource,
	});

	await api.adminPushSubscribe(sub.toJSON());
	return { state: "on", devices: info.devices + 1 };
}

/** Tắt ở cả hai đầu: gỡ trên trình duyệt và xoá hàng trong bảng. */
export async function disablePush(): Promise<PushInfo> {
	const reg = await registration();
	if (!reg) return { state: "unsupported", devices: 0 };

	const sub = await reg.pushManager.getSubscription();
	if (sub) {
		// Xoá ở máy chủ trước: gỡ xong mới xoá mà lỡ hỏng giữa chừng thì hàng chết
		// nằm lại trong bảng, và mỗi lượt gửi sau đều tốn một lần gọi vô ích.
		await api.adminPushUnsubscribe(sub.endpoint).catch(() => undefined);
		await sub.unsubscribe();
	}

	try {
		const info = await api.adminPush();
		return { state: info.key ? "off" : "unconfigured", devices: info.devices };
	} catch {
		return { state: "off", devices: 0 };
	}
}

export interface PushControls extends PushInfo {
	/** Đang chờ trình duyệt hoặc máy chủ trả lời: khoá nút lại cho khỏi bấm đúp. */
	busy: boolean;
	toggle: () => Promise<void>;
}

/**
 * Trạng thái thông báo đẩy của chính máy đang ngồi.
 *
 * Hỏi một lần lúc mở trang, vì câu trả lời cần cả hai đầu mới đủ: trình duyệt
 * biết máy này đã đăng ký chưa, còn máy chủ biết đã nạp khoá VAPID chưa. Thiếu
 * một trong hai thì nút "Bật thông báo" chỉ là một lời hứa suông.
 */
export function usePush(enabled: boolean): PushControls {
	const [info, setInfo] = useState<PushInfo>({ state: "unsupported", devices: 0 });
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		// Khách lạ mở /admin cũng chạy qua đây trước khi thấy màn hình đăng nhập.
		// Không có `enabled` thì họ tốn một lượt gọi chỉ để nhận về 401.
		if (!enabled) return;

		let alive = true;
		readPush()
			.then((next) => {
				if (alive) setInfo(next);
			})
			.catch(() => undefined);
		return () => {
			alive = false;
		};
	}, [enabled]);

	const toggle = useCallback(async () => {
		setBusy(true);
		try {
			setInfo(await (info.state === "on" ? disablePush() : enablePush()));
		} catch {
			// Hỏng giữa chừng thì hỏi lại cho chắc, đừng đoán: nút hiện sai trạng
			// thái còn tệ hơn nút không bấm được.
			setInfo(await readPush().catch(() => info));
		} finally {
			setBusy(false);
		}
	}, [info]);

	return { ...info, busy, toggle };
}
