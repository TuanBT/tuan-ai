import type { Lang } from "../../lib/i18n";

/**
 * Toàn bộ chữ trên trang chủ, gom về một chỗ.
 *
 * Muốn đổi trang này sang nói chuyện khác thì sửa ở đây là đủ phần lời, không
 * phải lội vào JSX. Đường dẫn kênh lấy từ /admin → Cài đặt; hai địa chỉ bên dưới
 * chỉ là bản dùng tạm trong lúc cấu hình chưa tải xong, hoặc khi máy chủ im lặng.
 */
export const FALLBACK_CHANNELS = {
	tiktok: "https://www.tiktok.com/@tuan_0820",
	youtube: "https://www.youtube.com/@tuan-ai-0820",
};

interface LandingCopy {
	/** Nửa đầu viết bằng chữ tập viết, nửa sau bằng chữ in đậm. */
	titleDrawn: string;
	titleReal: string;
	lead: string;
	watchTiktok: string;
	watchYoutube: string;
	wipeLabel: string;
	wipeHint: string;
	/** Lời ghi chú bút mực trên bức phác. */
	noteCat: string;
	kindsTitle: string;
	kinds: Record<"painting" | "object" | "sketch", { title: string; body: string }>;
	followTitle: string;
}

export const landingCopy: Record<Lang, LandingCopy> = {
	vi: {
		titleDrawn: "Nét vẽ",
		titleReal: "biết chạy",
		lead: "Tuân AI làm clip bằng AI. Tranh, tượng và hình vẽ đang đứng yên thì cựa quậy, bước ra, thành đồ thật.",
		watchTiktok: "Xem trên TikTok",
		watchYoutube: "YouTube",
		wipeLabel: "Kéo để chuyển giữa bức vẽ và cảnh thật",
		wipeHint: "Kéo thử",
		noteCat: "mèo lái xe",
		kindsTitle: "Trên kênh có gì",
		kinds: {
			painting: {
				title: "Tranh và tượng sống dậy",
				body: "Con cá trong khung tranh quẫy đuôi. Pho tượng hít một hơi rồi quay đầu nhìn.",
			},
			object: {
				title: "Hình vẽ thành đồ thật",
				body: "Vẽ cái phin lên giấy, rồi ngồi chờ cà phê nhỏ giọt.",
			},
			sketch: {
				title: "Từ nét phác tới lúc xong",
				body: "Xem trọn quá trình: vài nét bút, lên màu, rồi bay lên.",
			},
		},
		followTitle: "Clip mới đăng ở đây",
	},
	en: {
		titleDrawn: "Sketches",
		titleReal: "that drive",
		lead: "Tuân AI makes clips with AI. Paintings, statues and sketches that were standing still start to move, step out and turn real.",
		watchTiktok: "Watch on TikTok",
		watchYoutube: "YouTube",
		wipeLabel: "Drag between the drawing and the real scene",
		wipeHint: "Drag me",
		noteCat: "cat driver",
		kindsTitle: "What's on the channel",
		kinds: {
			painting: {
				title: "Paintings and statues wake up",
				body: "The fish in the frame flicks its tail. The statue takes a breath and turns to look.",
			},
			object: {
				title: "Drawings become real things",
				body: "Draw a coffee filter on paper, then wait for it to drip.",
			},
			sketch: {
				title: "From first line to finished",
				body: "The whole process: a few pen strokes, some colour, then it takes off.",
			},
		},
		followTitle: "New clips go up here",
	},
};

/** "https://www.tiktok.com/@tuan_0820?lang=vi" → "@tuan_0820". */
export function channelHandle(url: string): string {
	try {
		const { hostname, pathname } = new URL(url);
		const handle = pathname.split("/").find((part) => part.startsWith("@"));
		return handle ? decodeURIComponent(handle) : hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}
