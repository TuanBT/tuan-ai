import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { SiteFooter } from "../components/Footer";
import { LangToggle, ThemeToggle, Wordmark } from "../components/Layout";
import { TikTokMark, YouTubeMark } from "../components/icons";
import { useLang } from "../lib/lang-context";
import { useSiteConfig } from "../lib/site-config";
import { CubScene } from "./landing/CubScene";
import { channelHandle, FALLBACK_CHANNELS, landingCopy } from "./landing/copy";
import { Vignette, type VignetteKind } from "./landing/Vignettes";
import "./landing/landing.css";

const KINDS: VignetteKind[] = ["painting", "object", "sketch"];

function prefersStill(): boolean {
	return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Trang chủ.
 *
 * Không nằm sau hàng rào bảo trì và không chờ máy chủ: mọi thứ ở đây là chữ và
 * hình tĩnh, chỉ có hai đường dẫn kênh hỏi từ `/api/config`, mà cũng đã có sẵn
 * bản dùng tạm. Cơ sở dữ liệu hỏng thì trang này vẫn hiện đủ.
 */
export function Landing() {
	const { lang, t } = useLang();
	const text = landingCopy[lang];
	const { config } = useSiteConfig();
	const channels = config?.channels ?? FALLBACK_CHANNELS;

	return (
		<div className="landing">
			<div className="sheet">
				<header className="topbar wrap">
					<Link className="wordmark" to="/">
						<img className="wordmark-logo" src="/icons/icon.svg" alt="" width="28" height="28" />
						<span className="wordmark-name">
							<Wordmark title={config?.siteTitle} />
						</span>
					</Link>
					<div className="topbar-tools">
						<ThemeToggle />
						<LangToggle />
					</div>
				</header>

				<div className="intro wrap">
					<h1>
						<span className="drawn">{text.titleDrawn}</span>{" "}
						<span className="printed">{text.titleReal}</span>
					</h1>
					<div className="intro-side">
						<p>{text.lead}</p>
						<div className="intro-actions">
							{channels.tiktok && (
								<a className="btn btn-main" href={channels.tiktok} target="_blank" rel="noopener noreferrer">
									<TikTokMark />
									{text.watchTiktok}
								</a>
							)}
							{channels.youtube && (
								<a className="btn" href={channels.youtube} target="_blank" rel="noopener noreferrer">
									<YouTubeMark />
									{text.watchYoutube}
								</a>
							)}
						</div>
					</div>
				</div>

				<Stage label={text.wipeLabel} hint={text.wipeHint} note={text.noteCat} />
			</div>

			<main>
				{/* Lối sang trang trại agent, một trang riêng ở tên miền phụ. */}
				<a className="farm-link wrap" href="https://trangtrai.tuan-ai.com">
					<img src="/icons/trangtrai.png" alt="" width="72" height="72" />
					<span>
						<strong>{t.farmName}</strong>
						{t.farmHint}
					</span>
				</a>

				<section className="kinds wrap">
					<h2>{text.kindsTitle}</h2>
					<div className="kinds-grid">
						{KINDS.map((kind) => (
							<Kind key={kind} kind={kind} {...text.kinds[kind]} />
						))}
					</div>
				</section>

				{(channels.tiktok || channels.youtube) && (
					<section className="follow">
						<div className="wrap">
							<h2>{text.followTitle}</h2>
							<div className="follow-links">
								{channels.tiktok && (
									<a href={channels.tiktok} target="_blank" rel="noopener noreferrer">
										<TikTokMark size={34} />
										<span>
											<small>TikTok</small>
											{channelHandle(channels.tiktok)}
										</span>
									</a>
								)}
								{channels.youtube && (
									<a href={channels.youtube} target="_blank" rel="noopener noreferrer">
										<YouTubeMark size={34} />
										<span>
											<small>YouTube</small>
											{channelHandle(channels.youtube)}
										</span>
									</a>
								)}
							</div>
						</div>
					</section>
				)}
			</main>

			<div className="wrap">
				<SiteFooter channels={false} />
			</div>
		</div>
	);
}

/** Chỗ vạch dừng lại sau màn mở đầu: đuôi xe còn là nét vẽ, mèo đã có màu. */
const REST = 44;

/**
 * Cảnh phố với vạch kéo ngang.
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
			<CubScene variant="sketch" note={note} />
			<div className="stage-real">
				<CubScene variant="real" />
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

function Kind({ kind, title, body }: { kind: VignetteKind; title: string; body: string }) {
	const ref = useRef<HTMLElement>(null);
	const onScreen = useOnScreen(ref, 0.45);
	// Đã lên màu thì giữ nguyên, cuộn qua cuộn lại không bắt xem lại từ đầu.
	const [seen, setSeen] = useState(false);
	if (onScreen && !seen) setSeen(true);

	return (
		<article
			ref={ref}
			className={`kind kind-${kind}${seen ? " live" : ""}${onScreen ? "" : " resting"}`}
		>
			<div className="kind-art">
				<Vignette kind={kind} />
			</div>
			<h3>{title}</h3>
			<p>{body}</p>
		</article>
	);
}

/** Cảnh nào khuất màn hình thì cho nghỉ, đỡ hao pin điện thoại. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>, threshold = 0) {
	const [onScreen, setOnScreen] = useState(false);
	useEffect(() => {
		const node = ref.current;
		if (!node) return;
		const observer = new IntersectionObserver(
			([entry]) => setOnScreen(entry.isIntersecting),
			{ threshold },
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, [ref, threshold]);
	return onScreen;
}
