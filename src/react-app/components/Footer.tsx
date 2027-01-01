import { useState } from "react";
import { NavLink } from "react-router-dom";
import { adminSeen, shortName, useAdminSignal } from "../lib/admin-session";
import { formatDateTime } from "../lib/datetime";
import { useLang } from "../lib/lang-context";
import { mine } from "../lib/mine";
import { useSiteConfig } from "../lib/site-config";
import { ChannelLinksRow } from "./Channels";

/**
 * Chân trang dùng chung.
 *
 * Trước đây mỗi trang tự dựng lấy một bản: trang chính có nút kênh, dòng bản
 * quyền và số hiệu bản dựng; hai trang pháp lý chỉ có dòng bản quyền cùng một
 * liên kết chéo sang nhau. Ba bản khác nhau nên chân trang đổi hình mỗi lần
 * người đọc bước sang trang khác. Một bản duy nhất ở đây, mọi trang gọi vào.
 *
 * Bố cục còn hai tầng chung một trục lề, thay cho ba dải mỗi dải căn một kiểu.
 *
 * `channels={false}` bỏ hàng nút kênh, cho trang chủ: ngay phía trên chân trang ở
 * đó đã là hai đường dẫn kênh cỡ lớn rồi.
 */
export function SiteFooter({ channels: showChannels = true }: { channels?: boolean }) {
	const { lang, t } = useLang();
	const { config } = useSiteConfig();

	const channels = config?.channels;
	const hasChannels =
		showChannels && Boolean(channels?.tiktok || channels?.youtube);
	// Chỉ máy từng gửi bài mới thấy lối về trang tra cứu; khách mới không có gì
	// để tra ở đó.
	const [hasMine] = useState(() => mine().length > 0);
	const siteTitle = config?.siteTitle ?? "Tuân AI";

	return (
		<footer className="footer">
			{hasChannels && (
				<div className="footer-top">
					<p className="footer-label">{t.footerChannels}</p>
					<ChannelLinksRow channels={channels} />
				</div>
			)}

			<div className="footer-base">
				{/* Điều khoản và quyền riêng tư có mặt ở mọi trang: người gửi ảnh lên
				    cần tìm được chúng từ chỗ họ đang đứng, chứ không phải đoán ra rằng
				    hai trang đó chỉ dẫn sang nhau.

				    Lối vào khu quản trị đứng cuối và nhạt hơn: có mặt cho chủ trang,
				    không mời khách bấm vào. */}
				<nav
					className="footer-links"
					aria-label={lang === "vi" ? "Liên kết chân trang" : "Footer links"}
				>
					{hasMine && <NavLink to="/r">{t.navMine}</NavLink>}
					<NavLink to="/terms">{t.navTerms}</NavLink>
					<NavLink to="/privacy">{t.navPrivacy}</NavLink>
					<AdminLink />
				</nav>

				<p className="footer-meta">
					<span>
						© {new Date(__BUILD_TIME__).getFullYear()} {siteTitle}
					</span>
					<BuildPill />
				</p>
			</div>
		</footer>
	);
}

/**
 * Lối vào khu quản trị, đổi hình theo việc chủ trang đã đăng nhập hay chưa.
 *
 * Trước đây nó là đúng một chữ "Quản trị" trong mọi hoàn cảnh: đăng nhập rồi
 * vẫn y như lúc chưa, nên cách duy nhất để biết phiên còn hay hết là bấm vào
 * xem. Và số bài đang chờ thì nằm hẳn bên trong, sau một cú bấm — nghĩa là
 * không bao giờ tự nhắc được ai cả.
 *
 * Chỉ máy từng đăng nhập mới hỏi máy chủ (xem `adminSeen`), nên khách lạ không
 * phải trả thêm lượt gọi nào.
 */
function AdminLink() {
	const { t } = useLang();
	// Đọc một lần lúc dựng: đổi giữa chừng thì cũng phải tải lại trang mới có
	// phiên, mà đọc mỗi lượt vẽ lại thì hook bên dưới cứ bật tắt liên tục.
	const [enabled] = useState(adminSeen);
	const { me, pending } = useAdminSignal({ enabled });

	const session = me?.session;
	if (!session) {
		return (
			<NavLink to="/admin" className="quiet">
				{t.navAdmin}
			</NavLink>
		);
	}

	const waiting = pending?.new ?? 0;
	return (
		<NavLink to="/admin" className="signed-in" title={session.email}>
			<span className="who-dot" aria-hidden="true" />
			{t.navAdminSignedIn(shortName(session.name))}
			{waiting > 0 && (
				<em className="pip" title={t.adminWaiting(waiting)}>
					{waiting}
				</em>
			)}
		</NavLink>
	);
}

/**
 * Số hiệu bản dựng, mặc định chỉ hiện mã.
 *
 * Mốc thời gian dựng chỉ dùng đến khi chủ trang muốn biết bản vừa đẩy lên đã
 * tới nơi chưa, vài lần một tháng là cùng. Trước đây nó nằm sẵn cạnh mã, kéo
 * viên thuốc dài ra suốt ngày vì một câu hỏi hiếm khi được hỏi. Giờ mã đứng
 * một mình, bấm vào mới mở phần còn lại; bấm lần nữa thì thu về.
 *
 * Là nút chứ không phải tooltip: trên điện thoại không có chuột để rê, mà đây
 * lại đúng là chỗ chủ trang hay mở ra xem nhất.
 */
function BuildPill() {
	const { lang } = useLang();
	const [open, setOpen] = useState(false);

	const label = lang === "vi" ? "Thời điểm dựng bản" : "Build time";

	return (
		<button
			type="button"
			className="footer-build"
			onClick={() => setOpen((v) => !v)}
			aria-expanded={open}
			title={label}
		>
			v.{__BUILD_HASH__}
			{open && <span className="footer-build-time">{formatDateTime(__BUILD_TIME__, lang)}</span>}
		</button>
	);
}
