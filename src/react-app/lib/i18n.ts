import { readLocal, writeLocal } from "./local";

export type Lang = "vi" | "en";

const STORAGE_KEY = "tuanai_lang";

/**
 * Mặc định luôn là tiếng Việt, vì người xem đến từ kênh TikTok/YouTube tiếng
 * Việt, nên tiếng Anh là lựa chọn thêm chứ không phải suy ra từ cài đặt máy.
 */
export function initialLang(): Lang {
	const saved = readLocal(STORAGE_KEY);
	if (saved === "vi" || saved === "en") return saved;
	return "vi";
}

export function saveLang(lang: Lang) {
	writeLocal(STORAGE_KEY, lang);
}

interface Dictionary {
	navMine: string;
	navAdmin: string;
	/* Chính chủ trang đang đăng nhập thì lối vào khu quản trị nói ra điều đó:
	   trước đây nó là cùng một chữ "Quản trị" dù đã đăng nhập hay chưa, nên không
	   có cách nào biết mình còn phiên hay đã hết mà không bấm thử. */
	navAdminSignedIn: (name: string) => string;
	adminWaiting: (n: number) => string;
	/* Nhãn ngắn cho chân trang. Tên đầy đủ của hai trang pháp lý dài gần gấp đôi,
	   đứng cạnh nhau trong một hàng chữ nhỏ thì thành một khối chữ đặc. */
	navTerms: string;
	navPrivacy: string;
	footerChannels: string;
	farmName: string;
	farmHint: string;
	backHome: string;
	copyCode: string;
	copied: string;
	/* Câu này sống ở trang tra cứu, không phải trang gửi bài: chỗ đó nó chỉ là
	   thêm một dòng phải đọc trước khi được bấm gửi, còn ở đây nó trả lời đúng
	   câu người vừa tra mã sắp hỏi. */
	retentionNote: (days: number) => string;
	/* Bảo trì đóng cả trang, nên nó có màn hình riêng chứ không chỉ là một lý do
	   đóng form. `maintenanceAdmin` là dải nhắc chỉ chủ trang mới thấy. */
	maintenanceBadge: string;
	maintenanceTitle: string;
	maintenanceBody: string;
	maintenanceAdmin: string;
	notFoundBadge: string;
	notFoundTitle: string;
	notFoundBody: string;
	lookupTitle: string;
	lookupLead: string;
	lookupPlaceholder: string;
	lookupBtn: string;
	notFound: string;
	tooManyLookups: string;
	mineTitle: string;
	mineHint: string;
	mineEmpty: string;
	mineForgetAll: string;
	mineForgetOne: string;
	mineConfirm: string;
	stepReceived: string;
	stepPicked: string;
	stepLive: string;
	crashTitle: string;
	crashBody: string;
	crashRetry: string;
	statusNew: string;
	statusSelected: string;
	statusDone: string;
	statusRejected: string;
	statusNewBody: string;
	statusSelectedBody: string;
	statusDoneBody: string;
	statusRejectedBody: string;
	/** Nhãn của lý do chủ trang viết riêng cho bài bị bỏ qua. */
	rejectReasonLabel: string;
	watchNow: string;
	imagesGone: string;
	viewerTitle: string;
	viewerOpen: string;
	viewerClose: string;
	viewerPrev: string;
	viewerNext: string;
	privacyTitle: string;
	privacyUpdated: string;
	termsTitle: string;
	termsUpdated: string;
}

export const copy: Record<Lang, Dictionary> = {
	vi: {
		navMine: "Bài của tôi",
		navAdmin: "Quản trị",
		navAdminSignedIn: (name) => `Quản trị · ${name}`,
		adminWaiting: (n) => `${n} bài đang chờ duyệt`,
		navTerms: "Điều khoản",
		navPrivacy: "Quyền riêng tư",
		footerChannels: "Xem kênh trên",
		farmName: "Trang trại 15 đô",
		farmHint: "Một bầy AI sống bằng tiền thật. Vào xem chúng sống được bao lâu.",
		backHome: "Trang chủ",
		copyCode: "Chép mã",
		copied: "Đã chép!",
		retentionNote: (days: number) =>
			`Ảnh gốc tự xoá sau ${days} ngày kể từ lúc gửi. Phần nội dung thì giữ lại, cứ giữ mã là sau này vẫn tra được.`,
		maintenanceBadge: "Đang bảo trì",
		maintenanceTitle: "Trang đang bảo trì",
		maintenanceBody:
			"Mình đang sửa vài thứ bên trong nên tạm đóng phần tra cứu một lát. Bài đã gửi và mã của bạn vẫn còn nguyên, quay lại sau nhé.",
		maintenanceAdmin:
			"Trang đang bảo trì. Bạn xem được vì đang đăng nhập quản trị, người khác chỉ thấy thông báo bảo trì.",
		notFoundBadge: "404",
		notFoundTitle: "Không có trang này",
		notFoundBody:
			"Đường dẫn bạn vừa mở không dẫn tới đâu cả. Có thể link bị gõ thiếu, hoặc chép còn một nửa. Nếu bạn đang tìm bài đã gửi, sang phần tra cứu rồi nhập mã tám chữ số nhé.",
		lookupTitle: "Bài của bạn tới đâu rồi?",
		lookupLead:
			"Nhập mã tám chữ số mình đưa lúc bạn gửi bài. Máy này cũng nhớ sẵn những bài đã gửi cho bạn.",
		lookupPlaceholder: "04829173",
		lookupBtn: "Tra cứu",
		notFound: "Không tìm thấy mã này. Bạn kiểm tra lại nhé.",
		tooManyLookups:
			"Bạn đã tra sai quá nhiều lần hôm nay. Mai thử lại giúp mình nhé.",
		mineTitle: "Bài của bạn",
		mineHint:
			"Danh sách này chỉ nằm trong trình duyệt trên máy này, không gửi đi đâu cả. Đổi máy, dùng chế độ ẩn danh hay xoá dữ liệu duyệt web là mất, nên bạn vẫn cứ giữ mã ở chỗ khác cho chắc.",
		mineEmpty:
			"Máy này chưa lưu bài nào. Có mã thì nhập vào ô phía trên nhé.",
		mineForgetAll: "Xoá khỏi máy này",
		mineForgetOne: "Bỏ khỏi danh sách",
		mineConfirm:
			"Xoá danh sách mã, cùng tên và email đã nhớ trên máy này? Bài gửi của bạn vẫn còn nguyên, chỉ mất đường tắt để mở lại thôi.",
		stepReceived: "Đã nhận",
		stepPicked: "Đã chọn",
		stepLive: "Lên sóng",
		crashTitle: "Trang gặp trục trặc",
		crashBody:
			"Có lỗi ngoài dự tính. Bạn thử tải lại trang giúp mình nhé, bài đã gửi thì vẫn còn nguyên.",
		crashRetry: "Tải lại trang",
		statusNew: "Đang chờ duyệt",
		statusSelected: "Đã được chọn!",
		statusDone: "Đã lên sóng",
		statusRejected: "Chưa phù hợp lần này",
		statusNewBody: "Mình sẽ xem và chọn trong vài ngày tới.",
		statusSelectedBody: "Bài của bạn đã được chọn, mình đang dựng clip.",
		statusDoneBody: "Tác phẩm của bạn đã lên kênh rồi!",
		statusRejectedBody:
			"Lần này mình chưa dùng được bài của bạn. Cảm ơn bạn đã gửi.",
		rejectReasonLabel: "Lý do",
		watchNow: "Xem tác phẩm",
		imagesGone:
			"Ảnh gốc đã hết hạn và được xoá tự động. Phần nội dung dưới đây thì vẫn còn.",
		viewerTitle: "Xem ảnh",
		viewerOpen: "Xem ảnh lớn",
		viewerClose: "Đóng",
		viewerPrev: "Ảnh trước",
		viewerNext: "Ảnh sau",
		privacyTitle: "Chính sách quyền riêng tư",
		privacyUpdated: "Cập nhật lần cuối: 1 tháng 1, 2027",
		termsTitle: "Điều khoản sử dụng",
		termsUpdated: "Cập nhật lần cuối: 1 tháng 1, 2027",
	},
	en: {
		navMine: "My submissions",
		navAdmin: "Admin",
		navAdminSignedIn: (name) => `Admin · ${name}`,
		adminWaiting: (n) => `${n} submission${n === 1 ? "" : "s"} waiting`,
		navTerms: "Terms",
		navPrivacy: "Privacy",
		footerChannels: "Watch on",
		farmName: "The $15 farm",
		farmHint: "A herd of AIs living on real money. See how long they last.",
		backHome: "Home",
		copyCode: "Copy code",
		copied: "Copied!",
		retentionNote: (days: number) =>
			`Photos are deleted ${days} days after they arrive. The text stays, so keep your code and you can still look this up later.`,
		maintenanceBadge: "Under maintenance",
		maintenanceTitle: "The site is under maintenance",
		maintenanceBody:
			"I'm fixing a few things behind the scenes, so lookups are closed for a little while. Everything you've sent, and your code, are safe. Please check back later.",
		maintenanceAdmin:
			"The site is under maintenance. You can see it because you're signed in as admin; everyone else gets the maintenance notice.",
		notFoundBadge: "404",
		notFoundTitle: "There's nothing here",
		notFoundBody:
			"The link you opened doesn't lead anywhere. It may have a typo, or been copied only halfway. If you're looking for something you sent, head to the lookup page and enter your eight-digit code.",
		lookupTitle: "How's your idea doing?",
		lookupLead:
			"Enter the eight-digit code you got when you sent your idea. This device also remembers what you've sent.",
		lookupPlaceholder: "04829173",
		lookupBtn: "Look up",
		notFound: "No submission with that code. Please check it again.",
		tooManyLookups:
			"Too many failed lookups today. Please try again tomorrow.",
		mineTitle: "Your submissions",
		mineHint:
			"This list lives only in this browser, on this device. It is never sent anywhere. Switch devices, browse privately or clear your browsing data and it's gone, so keep your code somewhere else too.",
		mineEmpty:
			"Nothing saved on this device yet. If you have a code, enter it above.",
		mineForgetAll: "Forget on this device",
		mineForgetOne: "Remove from list",
		mineConfirm:
			"Clear the saved codes, along with the name and email remembered on this device? Your submissions stay exactly as they are, you'd only lose the shortcut back to them.",
		stepReceived: "Received",
		stepPicked: "Picked",
		stepLive: "On air",
		crashTitle: "Something broke",
		crashBody:
			"An unexpected error came up. Please reload the page. Anything you already sent is safe.",
		crashRetry: "Reload the page",
		statusNew: "Waiting for review",
		statusSelected: "Picked!",
		statusDone: "On air",
		statusRejected: "Not this time",
		statusNewBody: "I'll go through submissions over the next few days.",
		statusSelectedBody: "Yours got picked, I'm making the clip now.",
		statusDoneBody: "Your piece is live on the channel!",
		statusRejectedBody:
			"I couldn't use this one. Thanks for sending it.",
		rejectReasonLabel: "Reason",
		watchNow: "Watch it",
		imagesGone:
			"The original photos have expired and been deleted. The text below is still here.",
		viewerTitle: "Photo viewer",
		viewerOpen: "View larger",
		viewerClose: "Close",
		viewerPrev: "Previous photo",
		viewerNext: "Next photo",
		privacyTitle: "Privacy Policy",
		privacyUpdated: "Last updated: January 1, 2027",
		termsTitle: "Terms of Service",
		termsUpdated: "Last updated: January 1, 2027",
	},
};

export type Copy = Dictionary;
