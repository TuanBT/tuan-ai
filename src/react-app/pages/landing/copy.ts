import type { Lang } from "../../lib/i18n";

/**
 * Toàn bộ chữ trên trang chủ, gom về một chỗ.
 *
 * Trang chủ cố ý không kể đang làm gì: chỉ có tên, hình vẽ và các lối đi. Muốn
 * thêm lời giới thiệu thì thêm ở đây. Tên trang và đường dẫn kênh lấy từ
 * /admin → Cài đặt; các giá trị bên dưới chỉ là bản dùng tạm trong lúc cấu hình
 * chưa tải xong, hoặc khi máy chủ im lặng.
 */
export const FALLBACK_TITLE = "Tuân AI";

export const FALLBACK_CHANNELS = {
	tiktok: "https://www.tiktok.com/@tuan_ai_0820",
	youtube: "https://www.youtube.com/@tuan-ai-0820",
};

interface LandingCopy {
	/** Chỉ trình đọc màn hình đọc. */
	doorsLabel: string;
	wipeLabel: string;
	wipeHint: string;
	/** Lời ghi chú bút mực trên bức phác. */
	note: string;
}

export const landingCopy: Record<Lang, LandingCopy> = {
	vi: {
		doorsLabel: "Các trang của Tuân AI",
		wipeLabel: "Kéo để chuyển giữa nét vẽ và hình có màu",
		wipeHint: "Kéo thử",
		note: "xin chào",
	},
	en: {
		doorsLabel: "Tuân AI pages",
		wipeLabel: "Drag between the drawing and the coloured picture",
		wipeHint: "Drag me",
		note: "hello",
	},
};

/** "https://www.tiktok.com/@tuan_ai_0820?lang=vi" → "@tuan_ai_0820". */
export function channelHandle(url: string): string {
	try {
		const { hostname, pathname } = new URL(url);
		const handle = pathname.split("/").find((part) => part.startsWith("@"));
		return handle ? decodeURIComponent(handle) : hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}
