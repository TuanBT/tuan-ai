import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { SiteFooter } from "../components/Footer";
import { LangToggle, ThemeToggle } from "../components/Layout";
import { TikTokMark, YouTubeMark } from "../components/icons";
import { useLang } from "../lib/lang-context";
import { useSiteConfig } from "../lib/site-config";
import { AiScene } from "./landing/AiScene";
import { channelHandle, FALLBACK_CHANNELS, FALLBACK_TITLE, landingCopy } from "./landing/copy";
import "./landing/landing.css";

function prefersStill(): boolean {
	return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Trang chủ.
 *
 * Chỉ có tên, một cảnh vẽ và các lối đi, không kể đang làm gì. Có sản phẩm mới
 * thì thêm một thẻ `.door` nữa.
 *
 * Không nằm sau hàng rào bảo trì và không chờ máy chủ: mọi thứ ở đây là chữ và
 * hình tĩnh, chỉ có tên và hai đường dẫn kênh hỏi từ `/api/config`, mà cũng đã có
 * sẵn bản dùng tạm. Cơ sở dữ liệu hỏng thì trang này vẫn hiện đủ.
 */
export function Landing() {
	const { lang, t } = useLang();
	const text = landingCopy[lang];
	const { config } = useSiteConfig();
	const channels = config?.channels ?? FALLBACK_CHANNELS;
	// Chữ đầu viết bằng chữ tập viết, phần còn lại bằng chữ in đậm.
	const [drawn, ...printed] = (config?.siteTitle ?? FALLBACK_TITLE).split(" ");

	return (
		<div className="landing">
			<div className="sheet">
				<header className="topbar wrap">
					{/* Không kèm tên như các trang khác: tên đã là tiêu đề ngay bên dưới. */}
					<img className="wordmark-logo" src="/icons/icon.svg" alt="" width="28" height="28" />
					<div className="topbar-tools">
						<ThemeToggle />
						<LangToggle />
					</div>
				</header>

				<h1 className="wrap">
					<span className="drawn">{drawn}</span>{" "}
					<span className="printed">{printed.join(" ")}</span>
				</h1>

				<main className="wrap">
					<Stage label={text.wipeLabel} hint={text.wipeHint} note={text.note} />

					<nav className="doors" aria-label={text.doorsLabel}>
						{channels.tiktok && (
							<a className="door" href={channels.tiktok} target="_blank" rel="noopener noreferrer">
								<span className="door-icon door-tiktok">
									<TikTokMark size={30} />
								</span>
								<span>
									<strong>TikTok</strong>
									{channelHandle(channels.tiktok)}
								</span>
							</a>
						)}
						{channels.youtube && (
							<a className="door" href={channels.youtube} target="_blank" rel="noopener noreferrer">
								<span className="door-icon door-youtube">
									<YouTubeMark size={32} />
								</span>
								<span>
									<strong>YouTube</strong>
									{channelHandle(channels.youtube)}
								</span>
							</a>
						)}
						{/* Trang trại agent là một trang riêng ở tên miền phụ. */}
						<a className="door" href="https://trangtrai.tuan-ai.com">
							<img className="door-icon" src="/icons/trangtrai.png" alt="" width="60" height="60" />
							<span>
								<strong>{t.farmName}</strong>
								{t.farmHint}
							</span>
						</a>
					</nav>
				</main>
			</div>

			<div className="wrap">
				<SiteFooter channels={false} />
			</div>
		</div>
	);
}

/** Chỗ vạch dừng lại sau màn mở đầu: đúng giữa robot, nửa nét vẽ nửa có màu. */
const REST = 50;

/**
 * Hình minh hoạ với vạch kéo ngang.
 *
 * Kéo bằng chuột và ngón tay do cả khung cảnh tự bắt lấy, không dựa vào thanh
 * trượt: trên iPhone, `<input type="range">` chỉ chạy khi đặt ngón tay trúng cái
 * núm, chạm chỗ khác thì im. Thanh trượt vẫn có mặt, ẩn đi, để bàn phím và trình
 * đọc màn hình dùng được.
 */
function Stage({ label, hint, note }: { label: string; hint: string; note: string }) {
	const [wipe, setWipe] = useState(() => (prefersStill() ? REST : 100));
	const [touched, setTouched] = useState(false);
	const stage = useRef<HTMLDivElement>(null);
	const taken = useRef(false);
	const onScreen = useOnScreen(stage);

	// Màn mở đầu: trang hiện ra là một bức phác trọn vẹn, rồi vạch quét qua cho
	// thấy nó biến được thành gì. Người xem chạm vào là nhường tay lái ngay.
	useEffect(() => {
		if (prefersStill()) return;
		let frame = 0;
		let start = 0;
		const run = (now: number) => {
			if (taken.current) return;
			start ||= now;
			const t = Math.min(1, Math.max(0, (now - start - 700) / 1700));
			const eased = 1 - (1 - t) ** 3;
			setWipe(100 - (100 - REST) * eased);
			if (t < 1) frame = requestAnimationFrame(run);
		};
		frame = requestAnimationFrame(run);
		return () => cancelAnimationFrame(frame);
	}, []);

	function take(value: number) {
		taken.current = true;
		setTouched(true);
		setWipe(Math.min(100, Math.max(0, value)));
	}

	function follow(event: PointerEvent<HTMLDivElement>) {
		const box = event.currentTarget.getBoundingClientRect();
		take(((event.clientX - box.left) / box.width) * 100);
	}

	return (
		<div
			ref={stage}
			className={`stage${onScreen ? "" : " resting"}`}
			style={{ "--wipe": `${wipe}%` } as CSSProperties}
			onPointerDown={(event) => {
				if (event.button !== 0) return;
				event.currentTarget.setPointerCapture(event.pointerId);
				follow(event);
			}}
			onPointerMove={(event) => {
				if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event);
			}}
		>
			<AiScene variant="sketch" note={note} />
			<div className="stage-real">
				<AiScene variant="real" />
			</div>

			<input
				type="range"
				className="stage-range"
				min="0"
				max="100"
				value={Math.round(wipe)}
				aria-label={label}
				onChange={(event) => take(Number(event.target.value))}
			/>
			<div className="wipe" aria-hidden="true">
				<span className="wipe-knob">
					<svg viewBox="0 0 24 24" width="24" height="24">
						<path d="M9 6 3 12l6 6M15 6l6 6-6 6" />
					</svg>
				</span>
				{!touched && <span className="wipe-hint">{hint}</span>}
			</div>
		</div>
	);
}

/** Cảnh nào khuất màn hình thì cho nghỉ, đỡ hao pin điện thoại. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>) {
	const [onScreen, setOnScreen] = useState(false);
	useEffect(() => {
		const node = ref.current;
		if (!node) return;
		const observer = new IntersectionObserver(([entry]) =>
			setOnScreen(entry.isIntersecting),
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, [ref]);
	return onScreen;
}
