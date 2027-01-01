import type { ReactNode } from "react";

/**
 * Ba cảnh nhỏ minh hoạ ba loại clip.
 *
 * Cùng cách làm với `CubScene`: một bộ nét dựng hai bản, `sketch` nằm dưới và
 * `real` nằm trên. Ở đây không có vạch để kéo, bản màu tự quét vào khi cuộn tới.
 */
export type VignetteKind = "painting" | "object" | "sketch";

const ART: Record<VignetteKind, () => ReactNode> = {
	painting: Fish,
	object: Phin,
	sketch: Kite,
};

export function Vignette({ kind }: { kind: VignetteKind }) {
	const Art = ART[kind];
	// Khung tranh treo dọc, hai cảnh kia nằm ngang.
	const viewBox = kind === "painting" ? "0 0 480 500" : "0 0 480 360";
	return (
		<>
			{(["sketch", "real"] as const).map((variant) => (
				<svg
					key={variant}
					className={`scene scene-${variant} v-${kind}`}
					viewBox={viewBox}
					preserveAspectRatio="xMidYMid slice"
					aria-hidden="true"
				>
					<Art />
				</svg>
			))}
		</>
	);
}

function Fish() {
	return (
		<>
			<rect className="c-room" x="-200" y="-200" width="880" height="760" />
			<path className="line" d="M240 26 L140 72 M240 26 L340 72" />
			<circle className="c-metal" cx="240" cy="24" r="7" />
			<rect className="c-frame" x="52" y="68" width="376" height="392" />
			<rect className="c-water" x="80" y="96" width="320" height="336" />
			<path className="line-water" d="M104 136 q16 -10 32 0 t32 0 M284 124 q16 -10 32 0 t32 0 M110 376 q16 -10 32 0 t32 0 M214 404 q12 -8 24 0 t24 0" />
			<path className="c-leaf" d="M352 432 C336 380 366 360 348 306 C380 350 364 384 376 432Z" />
			<path className="c-leaf" d="M322 432 C316 400 332 386 324 352 C346 384 338 404 342 432Z" />
			{/* Vẽ sau khung, nên cái đuôi quẫy ra ngoài mép tranh. */}
			<g transform="translate(-6 56)">
			<g className="fish">
				<g className="fish-tail">
					<path className="c-fin" d="M196 190 C150 130 100 128 66 150 C96 166 96 176 78 188 C96 200 96 212 60 232 C104 254 156 246 196 192 Z" />
					<path className="line-soft" d="M178 184 C146 160 116 150 92 152 M180 190 H96 M178 196 C146 218 116 230 88 232" />
				</g>
				<path className="c-fin" d="M226 156 C236 116 282 112 306 128 C296 138 294 148 296 160 Z" />
				<path className="c-fish" d="M182 190 C204 146 268 134 314 158 C338 170 350 184 352 194 C342 214 320 232 286 236 C242 242 202 228 182 190 Z" />
				<path className="c-fin" d="M250 212 C236 236 240 254 262 262 C274 246 278 232 274 214 Z" />
				<path className="line-soft" d="M300 160 C288 180 288 208 300 228 M268 168 q-10 12 0 24 M246 172 q-10 12 0 24 M224 176 q-10 12 0 24 M258 196 q-10 10 0 20" />
				<circle className="c-eye" cx="322" cy="182" r="9" />
				<circle className="c-pupil" cx="324" cy="183" r="4.5" />
			</g>
			<g className="bubbles">
				<circle className="c-bubble" cx="366" cy="170" r="6" />
				<circle className="c-bubble" cx="374" cy="148" r="4" />
			</g>
			</g>
		</>
	);
}

function Phin() {
	return (
		<>
			<rect className="c-table-wall" x="-200" y="-200" width="880" height="760" />
			<rect className="c-table" x="-200" y="292" width="880" height="300" />
			{/* Cốc thuỷ tinh: lớp sữa đặc ở đáy, cà phê dâng lên */}
			<path className="c-cup" d="M178 184 H302 L292 312 H188 Z" />
			<path className="c-coffee" d="M182.5 242 H297.5 L293 300 H187 Z" />
			<path className="c-milk" d="M186 288 H294 L292 312 H188 Z" />
			<path className="line" d="M178 184 H302 L292 312 H188 Z" />
			<path className="drop c-drop" d="M240 188 c5 8 7 11 7 15 a7 7 0 0 1 -14 0 c0 -4 2 -7 7 -15Z" />
			{/* Phin nhôm */}
			<path className="c-metal" d="M160 172 H320 L314 186 H166 Z" />
			<path className="c-metal" d="M196 104 H284 L278 172 H202 Z" />
			<path className="c-metal-hi" d="M206 110 h16 l3 58 h-14 Z" />
			<path className="c-metal" d="M188 92 H292 V106 H188 Z" />
			<path className="c-metal" d="M206 92 C208 78 272 78 274 92 Z" />
			<circle className="c-dark" cx="240" cy="76" r="8" />
			<g className="steam">
				<path className="line-steam" d="M214 60 q-10 -14 0 -26 t0 -26" />
				<path className="line-steam" d="M240 54 q-10 -14 0 -26 t0 -26" />
				<path className="line-steam" d="M266 60 q-10 -14 0 -26 t0 -26" />
			</g>
			{/* Thìa */}
			<path className="c-metal" d="M330 306 C330 296 354 292 372 298 L440 302 V309 L372 312 C352 318 330 316 330 306 Z" />
		</>
	);
}

function Kite() {
	return (
		<>
			<rect className="c-sky" x="-200" y="-200" width="880" height="760" />
			<g className="clouds">
				<path className="c-cloud" d="M40 118 a22 22 0 0 1 36 -18 a30 30 0 0 1 54 6 a20 20 0 0 1 10 38 H56 a18 18 0 0 1 -16 -26Z" />
				<path className="c-cloud" d="M352 236 a18 18 0 0 1 30 -14 a26 26 0 0 1 46 6 a16 16 0 0 1 8 30 H364 a14 14 0 0 1 -12 -22Z" />
			</g>
			<g className="kite">
				<path className="line" d="M244 214 C236 262 196 300 120 372" />
				{/* Đuôi diều */}
				<path className="c-ribbon ribbon" d="M222 214 C196 246 214 270 186 300 C206 296 226 270 232 222Z" />
				<path className="c-ribbon ribbon" d="M266 214 C292 246 276 276 306 304 C284 302 258 270 256 222Z" />
				{/* Cánh diều sáo */}
				<path className="c-kite" d="M244 96 C318 100 392 126 424 172 C372 158 322 160 288 176 C270 186 256 202 244 222 C232 202 218 186 200 176 C166 160 116 158 64 172 C96 126 170 100 244 96Z" />
				<path className="c-kite-b" d="M244 96 C272 98 300 102 326 110 C312 126 298 150 288 176 C270 186 256 202 244 222 C232 202 218 186 200 176 C190 150 176 126 162 110 C188 102 216 98 244 96Z" />
				<circle className="c-kite-c" cx="244" cy="144" r="20" />
				<path className="line-soft" d="M244 96 V222 M64 172 C160 112 328 112 424 172" />
			</g>
		</>
	);
}
