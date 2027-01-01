import { memo } from "react";

/**
 * Cảnh phố: một con mèo đội mũ bảo hiểm lái xe Cub.
 *
 * Cùng một bộ đường vẽ được dựng hai lần, chồng khít lên nhau: bản `sketch` chỉ
 * có nét mực trên giấy ô ly và đứng yên, bản `real` có màu và chuyển động. Cái
 * vạch kéo ngang ở trang chủ chỉ việc cắt bớt bản nằm trên. Vẽ chung một nguồn
 * thì hai bản không bao giờ lệch nhau, sửa cái bánh xe là cả hai cùng đổi.
 *
 * Màu không nằm ở đây mà ở `landing.css`, theo lớp `c-…`, vì mỗi nét cần ba bộ:
 * mực trên giấy, ban ngày, và ban đêm khi trang để nền tối.
 */
export const CubScene = memo(function CubScene({
	variant,
	note,
}: {
	variant: "sketch" | "real";
	/** Lời ghi chú bút mực cạnh con mèo, chỉ bản phác mới có. */
	note?: string;
}) {
	// Khung nhìn trải từ -300 tới 1500. Bản có màu trôi sang trái trọn một đoạn
	// phố (1200) nên phải nối thêm đoạn nữa ở đuôi; bản phác đứng yên thì không.
	const tiles = variant === "real" ? [-1, 0, 1, 2] : [-1, 0, 1];

	return (
		<svg
			className={`scene scene-${variant}`}
			viewBox="-300 0 1800 520"
			preserveAspectRatio="xMidYMax slice"
			aria-hidden="true"
		>
			{variant === "real" && (
				<defs>
					<linearGradient id="beam" x1="0" x2="1" y1="0" y2="0">
						<stop offset="0" stopColor="#ffe9a3" stopOpacity="0.55" />
						<stop offset="1" stopColor="#ffe9a3" stopOpacity="0" />
					</linearGradient>
				</defs>
			)}
			{variant === "sketch" && (
				<defs>
					{/* Bẻ nhẹ đường nét cho giống tay người cầm bút, không thẳng như kẻ. */}
					<filter id="wobble" x="-2%" y="-2%" width="104%" height="104%">
						{/* `fractalNoise` chứ không để mặc định: kiểu "turbulence" có nếp gấp,
						    nét vẽ đi qua đó là rách vụn. */}
						<feTurbulence
							type="fractalNoise"
							baseFrequency="0.02"
							numOctaves="1"
							seed="7"
						/>
						<feDisplacementMap
							in="SourceGraphic"
							scale="16"
							xChannelSelector="R"
							yChannelSelector="G"
						/>
						<feGaussianBlur stdDeviation="0.4" />
					</filter>
				</defs>
			)}

			<g filter={variant === "sketch" ? "url(#wobble)" : undefined}>
				<rect className="c-sky" x="-310" y="0" width="1820" height="520" />

				{/* Các đoạn phố giống hệt nhau nối đuôi: đoạn trước trôi đi thì đoạn sau
				    đã vào đúng chỗ của nó, nên vòng lặp không lộ mối nối. */}
				<g className="street">
					{tiles.map((tile) => (
						<g key={tile} transform={`translate(${tile * 1200} 0)`}>
							<Street />
						</g>
					))}
				</g>

				<rect className="c-road" x="-310" y="424" width="1820" height="110" />
				<g className="dashes">
					{Array.from({ length: 16 }, (_, i) => (
						<rect
							key={i}
							className="c-dash"
							x={i * 160 - 380}
							y="486"
							width="84"
							height="8"
							rx="2"
						/>
					))}
				</g>

				<Cub />
			</g>

			{note && (
				<g className="note" transform="rotate(-5 370 150)">
					<text x="362" y="134" textAnchor="middle">
						{note}
					</text>
					<path d="M348 154 C364 174 394 178 426 168 M412 158 L428 168 L415 180" />
				</g>
			)}
		</svg>
	);
});

function Shutter({ x, y, h = 74 }: { x: number; y: number; h?: number }) {
	return (
		<g>
			<rect className="c-glass" x={x} y={y} width="44" height={h} />
			<rect className="c-shutter" x={x - 24} y={y - 2} width="24" height={h + 4} />
			<rect className="c-shutter" x={x + 44} y={y - 2} width="24" height={h + 4} />
			<path
				className="line-soft"
				d={`M${x - 19} ${y + 16}h14M${x - 19} ${y + 32}h14M${x - 19} ${y + 48}h14M${x + 49} ${y + 16}h14M${x + 49} ${y + 32}h14M${x + 49} ${y + 48}h14`}
			/>
		</g>
	);
}

function Lantern({ x, y }: { x: number; y: number }) {
	return (
		<g>
			<path className="line" d={`M${x} ${y - 16}v16`} />
			<ellipse className="c-lantern" cx={x} cy={y + 14} rx="17" ry="14" />
			<path className="line-soft" d={`M${x} ${y}v28`} />
			<path className="line" d={`M${x} ${y + 28}v14`} />
		</g>
	);
}

/** Một đoạn phố rộng đúng 1200 đơn vị, khớp bề ngang khung vẽ. */
function Street() {
	return (
		<g className="houses">
			{/* Nhà vàng mái ngói */}
			<rect className="c-wall" x="14" y="176" width="312" height="250" />
			<path className="c-roof" d="M-6 180 L40 112 H300 L346 180 Z" />
			<path
				className="line-soft"
				d="M62 112 42 180M108 112 96 180M154 112 150 180M200 112 204 180M246 112 258 180M282 112 308 180"
			/>
			<Shutter x={66} y={222} />
			<Shutter x={232} y={222} />
			<path className="c-door" d="M146 426V268a24 24 0 0 1 48 0v158Z" />
			<path className="line-soft" d="M170 246v180" />
			<Lantern x={40} y={206} />
			<Lantern x={300} y={206} />

			{/* Nhà ống cao, ban công giàn hoa giấy */}
			<rect className="c-wall-b" x="348" y="60" width="190" height="366" />
			<rect className="c-trim" x="338" y="48" width="210" height="18" />
			<Shutter x={421} y={96} />
			<rect className="c-trim" x="340" y="226" width="206" height="12" />
			<path
				className="line"
				d="M350 226v-30h186v30M374 196v30M398 196v30M422 196v30M446 196v30M470 196v30M494 196v30M518 196v30"
			/>
			<g>
				<circle className="c-leaf" cx="366" cy="222" r="22" />
				<circle className="c-flower" cx="352" cy="240" r="15" />
				<circle className="c-flower" cx="382" cy="238" r="17" />
				<circle className="c-leaf" cx="406" cy="232" r="14" />
				<circle className="c-flower" cx="362" cy="262" r="12" />
			</g>
			<rect className="c-door" x="384" y="300" width="118" height="126" />
			<path className="line-soft" d="M404 300v126M424 300v126M443 300v126M462 300v126M482 300v126" />

			{/* Quán có mái hiên sọc */}
			<rect className="c-wall-c" x="560" y="168" width="300" height="258" />
			<rect className="c-trim" x="550" y="156" width="320" height="16" />
			<rect className="c-sign" x="606" y="188" width="208" height="42" rx="4" />
			<path className="line" d="M630 209h70M716 209h72" />
			<g>
				{Array.from({ length: 8 }, (_, i) => (
					<path
						key={i}
						className={i % 2 ? "c-trim" : "c-roof"}
						d={`M${570 + i * 35} 250h35l4 36a18 12 0 0 1 -36 0Z`}
					/>
				))}
			</g>
			<rect className="c-glass" x="592" y="310" width="110" height="74" />
			<path className="line-soft" d="M647 310v74" />
			<path className="c-door" d="M742 426V306h78v120Z" />
			<path className="line-soft" d="M781 306v120" />

			{/* Cột điện và cây cau */}
			<path className="c-trunk" d="M914 426 C918 330 912 250 920 168 L932 168 C926 250 932 330 930 426 Z" />
			<g className="c-leaf-g">
				<path className="c-leaf" d="M926 172 C896 128 862 132 846 168 C876 152 900 158 926 172Z" />
				<path className="c-leaf" d="M926 172 C956 128 990 132 1006 168 C976 152 952 158 926 172Z" />
				<path className="c-leaf" d="M926 172 C908 110 880 98 852 108 C884 116 906 138 926 172Z" />
				<path className="c-leaf" d="M926 172 C944 110 972 98 1000 108 C968 116 946 138 926 172Z" />
			</g>

			{/* Nhà thấp cuối đoạn */}
			<rect className="c-wall" x="1002" y="214" width="184" height="212" />
			<path className="c-roof" d="M984 218 L1020 158 H1168 L1204 218 Z" />
			<path className="line-soft" d="M1040 158 1024 218M1076 158 1070 218M1112 158 1118 218M1148 158 1164 218" />
			<Shutter x={1072} y={262} />
			<circle className="c-leaf" cx="1022" cy="412" r="20" />
			<circle className="c-leaf" cx="1050" cy="416" r="16" />
			<circle className="c-leaf" cx="1152" cy="414" r="18" />

			{/* Hai đầu dây cùng độ cao để nối liền sang đoạn kế */}
			<path className="line" d="M0 84 Q450 150 900 78 Q1050 110 1200 84" />
			<path className="line" d="M0 98 Q450 170 900 92 Q1050 126 1200 98" />
			<rect className="c-pole" x="894" y="58" width="11" height="368" />
			<path className="c-pole" d="M872 72h56v9h-56z" />
		</g>
	);
}

function Wheel({ cx }: { cx: number }) {
	return (
		<g>
			<circle className="c-dark" cx={cx} cy="392" r="60" />
			<circle className="c-rim" cx={cx} cy="392" r="46" />
			<g className="spin">
				{/* Vòng tròn trong suốt giữ cho hộp bao luôn vuông, tâm quay không lệch. */}
				<circle className="ghost" cx={cx} cy="392" r="44" />
				{[0, 30, 60, 90, 120, 150].map((angle) => (
					<path
						key={angle}
						className="spoke"
						d={`M${cx - 44} 392h88`}
						transform={`rotate(${angle} ${cx} 392)`}
					/>
				))}
			</g>
			<circle className="c-metal" cx={cx} cy="392" r="13" />
		</g>
	);
}

function Cub() {
	return (
		<g className="cub">
			<path className="beam" d="M742 234 L1180 170 L1180 470 L742 264 Z" />
			<g className="puffs">
				<circle className="c-puff" cx="376" cy="418" r="10" />
				<circle className="c-puff" cx="376" cy="418" r="10" />
				<circle className="c-puff" cx="376" cy="418" r="10" />
			</g>

			<Wheel cx={470} />
			<Wheel cx={742} />

			<g className="ride">
				{/* Đuôi mèo nằm sau yên */}
				<path
					className="c-cat tail"
					d="M524 288 C474 284 446 246 462 204 C468 188 488 194 483 210 C474 240 492 258 530 262 Z"
				/>

				{/* Rổ bánh mì sau xe */}
				<g>
					<path className="c-bread" d="M402 262 L388 206 C386 192 406 188 410 202 L424 262Z" />
					<path className="c-bread" d="M424 262 L422 196 C422 182 442 182 442 196 L444 262Z" />
					<path className="c-bread" d="M440 262 L452 212 C456 198 474 204 470 218 L460 262Z" />
					<path className="c-basket" d="M384 250h92l-8 50h-76Z" />
					<path className="line-soft" d="M387 266h86M390 283h80M408 250l4 50M430 250v50M452 250l-4 50" />
				</g>
				<path className="c-metal" d="M380 300h110v8H380z" />

				{/* Chắn bùn và thân sau */}
				<path
					className="c-cub"
					d="M398 384 C400 332 434 306 480 306 L600 300 C616 300 620 314 612 330 C598 358 574 374 546 374 L534 374 C526 344 502 328 470 328 C438 328 420 350 414 384 Z"
				/>
				<path className="c-lamp-red" d="M396 340 l-12 4 v20 l10 2 Z" />

				{/* Ống xả, máy, hộp xích */}
				<rect className="c-metal" x="392" y="410" width="170" height="15" rx="7" />
				<path className="c-metal" d="M556 374h74l26 8v28l-26 8h-74Z" />
				<path className="line-soft" d="M632 378v38M640 381v32M648 383v28" />
				<circle className="c-metal" cx="562" cy="396" r="25" />
				<circle className="c-dark" cx="562" cy="396" r="9" />
				<rect className="c-cream" x="462" y="382" width="92" height="20" rx="10" />

				{/* Khung võng */}
				<path
					className="c-cub"
					d="M592 312 C622 372 652 374 672 336 L702 262 L682 254 L654 316 C644 338 632 336 616 304 Z"
				/>

				{/* Phuộc và chắn bùn trước */}
				<path className="c-cub" d="M692 266 L714 260 L752 388 L732 394 Z" />
				<path
					className="c-cub"
					d="M672 392 A70 70 0 0 1 802 356 L788 366 A55 55 0 0 0 688 394 Z"
				/>

				{/* Yên */}
				<path
					className="c-dark"
					d="M484 300 C482 284 500 280 524 284 C552 278 596 276 610 290 C616 297 612 304 602 304 L492 306 Z"
				/>

				{/* Mèo: thân, chân */}
				<path
					className="c-cat"
					d="M514 288 C500 236 524 194 564 192 C602 194 614 240 608 290 Z"
				/>
				<path
					className="c-cat"
					d="M546 284 C586 270 634 286 644 326 L656 386 L676 392 C684 400 680 408 670 408 L636 408 L620 346 C612 322 584 316 550 312 Z"
				/>

				{/* Yếm trắng che ống chân */}
				<path
					className="c-cream"
					d="M696 258 C718 284 714 320 702 350 C694 372 684 392 662 412 L634 412 C654 392 666 368 670 342 C674 312 670 284 680 262 Z"
				/>

				{/* Đầu xe, đèn, gương */}
				<path className="line-thick" d="M684 236 C682 214 678 204 674 192" />
				<circle className="c-metal" cx="671" cy="182" r="13" />
				<path
					className="c-cub"
					d="M676 238 C690 226 714 222 730 228 C742 234 742 260 728 268 C712 276 690 274 682 268 C672 260 670 246 676 238 Z"
				/>
				<ellipse className="c-lamp" cx="737" cy="248" rx="9" ry="18" />
				<rect
					className="c-dark"
					x="640"
					y="226"
					width="46"
					height="13"
					rx="6"
					transform="rotate(8 663 232)"
				/>

				{/* Khăn bay */}
				<path
					className="c-scarf scarf"
					d="M556 196 C528 190 506 204 478 190 C470 186 462 196 470 202 C500 220 530 214 560 216 Z"
				/>

				{/* Tay cầm lái */}
				<path
					className="c-cat"
					d="M562 212 C594 230 626 234 646 222 C660 214 672 226 664 238 C640 260 592 262 560 244 Z"
				/>

				{/* Đầu mèo */}
				<g className="head">
					<path className="c-scarf" d="M548 188 C570 204 602 204 622 188 L624 204 C600 220 568 220 546 206 Z" />
					<ellipse className="c-cat" cx="592" cy="156" rx="48" ry="43" />
					<path className="c-cat" d="M556 118 L546 70 L588 98 Z" />
					<path className="c-cat" d="M602 96 L636 66 L636 114 Z" />
					<path
						className="c-helmet"
						d="M541 148 C538 104 566 86 594 86 C626 86 648 110 646 142 C614 132 576 134 541 148 Z"
					/>
					<path className="c-helmet" d="M640 126 C660 128 672 136 674 146 C662 146 650 146 640 144 Z" />
					<path className="line-cream" d="M560 116 C580 98 612 98 630 112" />
					<ellipse className="c-eye" cx="598" cy="160" rx="10" ry="12" />
					<ellipse className="c-eye" cx="627" cy="158" rx="9" ry="12" />
					<circle className="c-pupil" cx="602" cy="161" r="5" />
					<circle className="c-pupil" cx="630" cy="159" r="5" />
					<path className="c-nose" d="M611 174 h10 l-5 6 Z" />
					<path className="line-face" d="M616 180 C614 188 606 189 602 185 M616 180 C618 188 626 188 630 184" />
					<path className="line-face" d="M584 176 L556 172 M584 182 L558 186 M638 174 L660 168 M638 180 L660 182" />
				</g>
			</g>
		</g>
	);
}
