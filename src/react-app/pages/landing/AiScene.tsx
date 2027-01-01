import { memo, type ReactNode } from "react";

/**
 * Minh hoạ AI nói chung: một con robot nối dây tới những việc AI làm được.
 *
 * Cùng một bộ đường vẽ được dựng hai lần, chồng khít lên nhau: bản `sketch` chỉ
 * có nét mực trên giấy ô ly và đứng yên, bản `real` có màu và chuyển động. Cái
 * vạch kéo ngang ở trang chủ chỉ việc cắt bớt bản nằm trên. Vẽ chung một nguồn
 * thì hai bản không bao giờ lệch nhau.
 *
 * Màu không nằm ở đây mà ở `landing.css`, theo lớp `c-…`, vì mỗi nét cần ba bộ:
 * mực trên giấy, nền sáng và nền tối.
 *
 * Robot đứng đúng giữa khung (x = 900), việc hay gặp nhất đứng gần nó: màn hình
 * điện thoại cắt bớt hai bên, chỉ còn thấy khoảng 570 tới 1230.
 */
export const AiScene = memo(function AiScene({
	variant,
	note,
}: {
	variant: "sketch" | "real";
	/** Lời ghi chú bút mực cạnh con robot, chỉ bản phác mới có. */
	note?: string;
}) {
	return (
		<svg
			className={`scene scene-${variant}`}
			viewBox="0 0 1800 490"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
		>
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
				<rect className="c-back" x="-10" y="-10" width="1820" height="510" />

				{WIRES.map((d, i) => (
					<g key={d}>
						<path className="wire" d={d} />
						{/* Tín hiệu chạy dọc dây, từ robot đi ra. */}
						{variant === "real" && (
							<path
								className="pulse"
								d={d}
								pathLength="100"
								style={{ animationDelay: `${-(i * 0.7) % 2.8}s` }}
							/>
						)}
					</g>
				))}

				{NODES.map(({ x, y, icon }) => (
					<g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
						<circle className="c-node" r="56" />
						{icon}
					</g>
				))}

				<Robot />
			</g>

			{note && (
				<g className="note" transform="rotate(-5 765 60)">
					<text x="752" y="62" textAnchor="middle">
						{note}
					</text>
					<path d="M748 80 C752 98 764 108 784 110 M770 99 L785 110 L771 119" />
				</g>
			)}
		</svg>
	);
});

/** Nửa bên phải là bản soi gương của nửa bên trái. */
const WIRES = [
	"M780 195 C740 195 720 130 640 130",
	"M1020 195 C1060 195 1080 130 1160 130",
	"M830 380 C760 380 720 350 620 350",
	"M970 380 C1040 380 1080 350 1180 350",
	"M640 130 C540 130 500 240 395 240",
	"M1160 130 C1260 130 1300 240 1405 240",
	"M620 350 C520 350 500 240 395 240",
	"M1180 350 C1280 350 1300 240 1405 240",
	"M395 240 C300 240 280 120 165 120",
	"M1405 240 C1500 240 1520 120 1635 120",
	"M395 240 C300 240 280 370 165 370",
	"M1405 240 C1500 240 1520 370 1635 370",
];

const NODES: { x: number; y: number; icon: ReactNode }[] = [
	{
		// trò chuyện
		x: 640,
		y: 130,
		icon: (
			<>
				<path
					className="c-teal"
					d="M-24 -26 H24 Q33 -26 33 -17 V9 Q33 18 24 18 H-4 L-18 32 V18 H-24 Q-33 18 -33 9 V-17 Q-33 -26 -24 -26Z"
				/>
				<circle className="c-dot" cx="-15" cy="-4" r="4.5" />
				<circle className="c-dot" cx="0" cy="-4" r="4.5" />
				<circle className="c-dot" cx="15" cy="-4" r="4.5" />
			</>
		),
	},
	{
		// viết code
		x: 1160,
		y: 130,
		icon: (
			<>
				<rect className="c-ink" x="-34" y="-27" width="68" height="54" rx="8" />
				<path className="line-light" d="M-12 -10 L-22 0 L-12 10 M12 -10 L22 0 L12 10 M5 -14 L-5 14" />
			</>
		),
	},
	{
		// vẽ tranh
		x: 620,
		y: 350,
		icon: (
			<>
				<rect className="c-pale" x="-34" y="-27" width="68" height="54" rx="6" />
				<circle className="c-yellow" cx="17" cy="-12" r="7" />
				<path className="c-leaf" d="M-34 21 L-12 -8 L6 13 L15 3 L34 21 Q34 27 28 27 H-28 Q-34 27 -34 21Z" />
			</>
		),
	},
	{
		// làm nhạc
		x: 1180,
		y: 350,
		icon: (
			<>
				<path className="c-pink" d="M-14 -28 L26 -34 V-20 L-14 -14Z" />
				<path className="line" d="M-14 -24 V20 M26 -30 V13" />
				<ellipse className="c-pink" cx="-22" cy="21" rx="11" ry="9" />
				<ellipse className="c-pink" cx="18" cy="14" rx="11" ry="9" />
			</>
		),
	},
	{
		// số liệu
		x: 395,
		y: 240,
		icon: (
			<>
				<rect className="c-teal" x="-30" y="2" width="15" height="26" rx="3" />
				<rect className="c-yellow" x="-8" y="-13" width="15" height="41" rx="3" />
				<rect className="c-red" x="14" y="-29" width="15" height="57" rx="3" />
			</>
		),
	},
	{
		// ý tưởng
		x: 1405,
		y: 240,
		icon: (
			<>
				<path
					className="c-yellow"
					d="M-11 16 C-11 6 -24 0 -24 -14 A24 24 0 0 1 24 -14 C24 0 11 6 11 16Z"
				/>
				<rect className="c-ink" x="-11" y="19" width="22" height="13" rx="4" />
			</>
		),
	},
	{
		// viết lách
		x: 165,
		y: 120,
		icon: (
			<g transform="rotate(40)">
				<rect className="c-pink" x="-9" y="-38" width="18" height="12" rx="3" />
				<rect className="c-red" x="-9" y="-26" width="18" height="44" />
				<path className="c-pale" d="M-9 18 H9 L0 37Z" />
			</g>
		),
	},
	{
		// tìm kiếm
		x: 1635,
		y: 120,
		icon: (
			<>
				<rect className="c-red" x="-6" y="17" width="12" height="30" rx="5" transform="rotate(-45)" />
				<circle className="c-pale" cx="-6" cy="-6" r="21" />
			</>
		),
	},
	{
		// dịch, tra cứu
		x: 165,
		y: 370,
		icon: (
			<>
				<circle className="c-teal" r="31" />
				<path
					className="line-light"
					d="M0 -31 C-19 -14 -19 14 0 31 C19 14 19 -14 0 -31 M-31 0 H31"
				/>
			</>
		),
	},
	{
		// làm phim
		x: 1635,
		y: 370,
		icon: (
			<>
				<rect className="c-red" x="-34" y="-25" width="68" height="50" rx="12" />
				<path className="c-dot" d="M-9 -14 L16 0 L-9 14Z" />
			</>
		),
	},
];

function Robot() {
	return (
		<g className="robot">
			{/* Tay trái buông, tay phải giơ lên vẫy. */}
			<g transform="translate(822 338) rotate(38)">
				<Arm />
			</g>
			<g transform="translate(978 338) rotate(-142)">
				<g className="wave">
					<Arm />
				</g>
			</g>

			<rect className="c-metal" x="870" y="270" width="60" height="44" />
			<path
				className="c-bot"
				d="M852 302 H948 Q992 302 992 346 V510 H808 V346 Q808 302 852 302Z"
			/>
			<rect className="c-node" x="853" y="326" width="94" height="56" rx="14" />
			<circle className="c-red" cx="875" cy="354" r="8" />
			<circle className="c-yellow" cx="900" cy="354" r="8" />
			<circle className="c-teal" cx="925" cy="354" r="8" />

			<path className="line" d="M900 104 V66" />
			<circle className="c-lamp" cx="900" cy="56" r="14" />
			<rect className="c-red" x="766" y="164" width="30" height="62" rx="11" />
			<rect className="c-red" x="1004" y="164" width="30" height="62" rx="11" />
			<rect className="c-bot" x="784" y="100" width="232" height="182" rx="48" />
			<rect className="c-screen" x="812" y="132" width="176" height="118" rx="34" />
			<g className="eyes">
				<ellipse className="c-eye" cx="862" cy="182" rx="12" ry="18" />
				<ellipse className="c-eye" cx="938" cy="182" rx="12" ry="18" />
			</g>
			<path className="smile" d="M878 217 Q900 234 922 217" />
		</g>
	);
}

function Arm() {
	return (
		<>
			<rect className="c-metal" x="-13" y="-10" width="26" height="100" rx="13" />
			<circle className="c-bot" cx="0" cy="98" r="20" />
		</>
	);
}
