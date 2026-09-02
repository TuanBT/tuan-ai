import { useEffect, useRef, useState } from "react";
import { BellIcon, BellOffIcon } from "../../components/icons";
import {
	askNotifyPermission,
	notifyPermission,
	notifySupported,
} from "../../lib/admin-session";
import { api } from "../../lib/api";
import type { PushControls } from "../../lib/push";

/**
 * Chuông thông báo trong khu quản trị.
 *
 * Gom về một chỗ ba thứ trước đây nằm rải rác và không thứ nào tự nói ra trạng
 * thái của mình: số bài đang chờ (chỉ hiện trên tên tab), công tắc thông báo
 * (một cái nút chữ đứng lẫn giữa "Trang chủ" và "Thoát"), và câu hỏi quan trọng
 * nhất — *thông báo có đang bật hay không*, thứ mà trước đây không có cách nào
 * biết ngoài việc chờ xem có kêu hay không.
 *
 * Chuông là hình chứ không phải chữ vì nó phải sống được ở thanh trên cùng chật
 * chội trên điện thoại, mà chuông thì ai cũng đọc ra ngay. Chuông gạch chéo cho
 * trạng thái tắt: đổi mỗi màu thì người mù màu nhìn hai trạng thái y hệt nhau.
 *
 * Chỉ dựng bên trong `/admin` sau khi đã có phiên đăng nhập, nên khách lạ không
 * bao giờ thấy — và cũng không tốn thêm lượt gọi mạng nào cho họ.
 */

interface Props {
	push: PushControls;
	/** Số bài chưa duyệt. */
	waiting: number;
	/** Số bài vừa tới trong lúc trang đang mở. Khác 0 thì chuông lắc. */
	arrived: number;
	onOpenInbox: () => void;
}

export function NotifyBell({ push, waiting, arrived, onOpenInbox }: Props) {
	const [open, setOpen] = useState(false);
	const box = useRef<HTMLDivElement>(null);

	// Bấm ra ngoài hoặc bấm Esc thì đóng. Không có hai đường này thì bảng nhỏ trở
	// thành thứ dính chặt trên màn hình, chỉ đóng được bằng đúng cái nút vừa mở.
	useEffect(() => {
		if (!open) return;

		function onDown(event: MouseEvent) {
			if (!box.current?.contains(event.target as Node)) setOpen(false);
		}
		function onKey(event: KeyboardEvent) {
			if (event.key === "Escape") setOpen(false);
		}

		document.addEventListener("mousedown", onDown);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("mousedown", onDown);
			document.removeEventListener("keydown", onKey);
		};
	}, [open]);

	// Tắt hay bị chặn đều vẽ chuông gạch chéo: với người nhìn thì hai thứ đó là
	// một chuyện — "sẽ không kêu". Khác nhau ở chỗ sửa thế nào, và đó là việc của
	// mấy dòng chữ bên trong bảng.
	const muted = push.state === "off" || push.state === "denied";
	const label = waiting > 0 ? `Thông báo · ${waiting} bài chờ duyệt` : "Thông báo";

	return (
		<div className="bell" ref={box}>
			<button
				type="button"
				className={`bell-btn${arrived > 0 ? " ringing" : ""}`}
				aria-label={label}
				aria-expanded={open}
				aria-haspopup="dialog"
				title={label}
				onClick={() => setOpen((v) => !v)}
			>
				{muted ? <BellOffIcon size={17} /> : <BellIcon size={17} />}
				{waiting > 0 && (
					<em className="pip bell-pip" aria-hidden="true">
						{waiting > 99 ? "99+" : waiting}
					</em>
				)}
			</button>

			{open && (
				<div className="bell-menu" role="dialog" aria-label="Thông báo">
					<p className="bell-count">
						{waiting > 0 ? (
							<>
								<strong>{waiting}</strong> bài đang chờ duyệt
							</>
						) : (
							"Không có bài nào chờ duyệt"
						)}
					</p>

					{arrived > 0 && <p className="bell-fresh">Vừa có bài mới gửi tới.</p>}

					<button
						type="button"
						className="ghost-btn"
						onClick={() => {
							setOpen(false);
							onOpenInbox();
						}}
					>
						Mở hộp thư
					</button>

					<hr className="bell-line" />
					<PushSection push={push} />
				</div>
			)}
		</div>
	);
}

/**
 * Nửa dưới của bảng: thông báo đang ở tình trạng nào, và sửa bằng cách nào.
 *
 * Năm đường rẽ vì năm thứ hỏng theo năm kiểu khác nhau, mà cả năm nhìn từ ngoài
 * đều giống hệt nhau — "không thấy gì". Nói thẳng ra đang vướng ở đâu là việc
 * duy nhất giao diện làm được ở đây.
 */
function PushSection({ push }: { push: PushControls }) {
	const [tested, setTested] = useState<string | null>(null);

	if (push.state === "on") {
		return (
			<>
				<p className="bell-note live">
					<span className="who-dot" aria-hidden="true" />
					<span>
						Đang bật trên {push.devices} máy. Báo cả khi đã đóng trang.
					</span>
				</p>
				<div className="bell-row">
					<button
						type="button"
						className="ghost-btn"
						disabled={push.busy}
						onClick={push.toggle}
					>
						Tắt trên máy này
					</button>
					<button
						type="button"
						className="ghost-btn"
						onClick={() => {
							setTested("Đang gửi…");
							api
								.adminPushTest()
								.then((r) =>
									setTested(
										r.sent > 0
											? `Đã gửi tới ${r.sent} máy.`
											: "Không máy nào nhận. Xem lại khoá VAPID.",
									),
								)
								.catch(() => setTested("Không gửi được."));
						}}
					>
						Gửi thử
					</button>
				</div>
				{tested && <p className="bell-note">{tested}</p>}
			</>
		);
	}

	if (push.state === "off") {
		return (
			<>
				<p className="bell-note">
					Thông báo đang tắt trên máy này.
				</p>
				<button
					type="button"
					className="ghost-btn"
					disabled={push.busy}
					onClick={push.toggle}
				>
					Bật thông báo
				</button>
			</>
		);
	}

	if (push.state === "denied") {
		return (
			<p className="bell-note">
				Trình duyệt đang chặn thông báo của trang này. Bật lại trong cài đặt
				trang của trình duyệt — từ đây không hỏi lại được nữa.
			</p>
		);
	}

	if (push.state === "unconfigured") {
		return (
			<p className="bell-note">
				Máy chủ chưa nạp khoá VAPID nên chưa gửi được khi trang đã đóng. Xem mục
				“Thông báo đẩy” trong README.
			</p>
		);
	}

	// Còn lại là "unsupported": trình duyệt không có Push API, hoặc đang chạy
	// `npm run dev` (service worker cố tình không đăng ký ở chế độ đó). Vẫn còn
	// thông báo thường — thứ chỉ với tới tab đang mở, nhưng có còn hơn không.
	return <LocalOnly />;
}

function LocalOnly() {
	const [permission, setPermission] = useState(notifyPermission);

	if (!notifySupported()) {
		return (
			<p className="bell-note">
				Trình duyệt này không hiện được thông báo. Số bài chờ vẫn nằm trên tên
				tab.
			</p>
		);
	}

	return (
		<>
			<p className="bell-note">
				Bản chạy này chỉ báo được khi tab đang mở. Muốn báo cả khi đã đóng trang
				thì dùng bản đã deploy (hoặc <code>npm run preview</code>).
			</p>
			{permission === "default" && (
				<button
					type="button"
					className="ghost-btn"
					onClick={() => askNotifyPermission().then(setPermission)}
				>
					Cho phép thông báo
				</button>
			)}
		</>
	);
}
