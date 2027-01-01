import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../lib/lang-context";
import { useSiteConfig } from "../lib/site-config";
import { useTheme } from "../lib/theme";
import { SiteFooter } from "./Footer";
import { MoonIcon, SunIcon } from "./icons";

export function Layout({
	children,
	title = "Tuân AI",
}: {
	children: ReactNode;
	title?: string;
}) {
	const { lang } = useLang();
	const { config } = useSiteConfig();

	return (
		<div className="page">
			<header className="topbar">
				<Link className="wordmark" to="/">
				<img className="wordmark-logo" src="/icons/icon.svg" alt="" width="28" height="28" />
				<span className="wordmark-text">
					<span className="wordmark-name"><Wordmark title={title} /></span>
					{config?.tagline?.[lang] && (
						<small>{config.tagline[lang]}</small>
					)}
				</span>
			</Link>
				<div className="topbar-tools">
					<ThemeToggle />
					<LangToggle />
				</div>
			</header>

			<MaintenanceBanner />

			{children}

			<SiteFooter />
		</div>
	);
}

/**
 * Dải nhắc chỉ chủ trang thấy khi đang bảo trì.
 *
 * Đứng ở đây chứ không ở cạnh hàng rào trong `Maintenance.tsx`: người đi qua
 * được hàng rào thì thấy trang y như thường, dễ quên mất là khách vào lúc này
 * chỉ gặp thông báo bảo trì. Định nghĩa ngay trong Layout để hai tệp khỏi phải
 * gọi vòng qua nhau.
 */
function MaintenanceBanner() {
	const { t } = useLang();
	const { config } = useSiteConfig();
	if (!config?.maintenanceBypass) return null;
	return <div className="notice warn">{t.maintenanceAdmin}</div>;
}

/** Chữ đầu đen, phần còn lại màu nhấn. Dùng chung cho cả khu quản trị. */
export function Wordmark({ title = "Tuân AI" }: { title?: string }) {
	const [first, ...rest] = title.split(" ");
	return (
		<>
			{first} <span>{rest.join(" ")}</span>
		</>
	);
}

/**
 * Bật tắt nền tối.
 *
 * Bảng màu tối vốn đã có, nhưng trước đây chỉ chạy theo cài đặt của máy: ai muốn
 * đọc nền sáng giữa đêm, hay nền tối trên một máy để chế độ sáng, đều không có
 * đường nào. Một nút, hai trạng thái, biểu tượng cho thấy thứ sẽ nhận được khi
 * bấm, chứ không phải thứ đang xem.
 */
export function ThemeToggle() {
	const { lang } = useLang();
	const { theme, toggle } = useTheme();
	const toDark = theme === "light";
	const label = toDark
		? lang === "vi"
			? "Chuyển sang nền tối"
			: "Switch to dark mode"
		: lang === "vi"
			? "Chuyển sang nền sáng"
			: "Switch to light mode";

	return (
		<button
			type="button"
			className="theme-toggle"
			onClick={toggle}
			title={label}
			aria-label={label}
		>
			{toDark ? <MoonIcon size={16} /> : <SunIcon size={16} />}
		</button>
	);
}

export function LangToggle() {
	const { lang, setLang } = useLang();
	return (
		<div className="lang-toggle" role="group" aria-label="Ngôn ngữ">
			<button
				type="button"
				aria-pressed={lang === "vi"}
				onClick={() => setLang("vi")}
			>
				VI
			</button>
			<button
				type="button"
				aria-pressed={lang === "en"}
				onClick={() => setLang("en")}
			>
				EN
			</button>
		</div>
	);
}
