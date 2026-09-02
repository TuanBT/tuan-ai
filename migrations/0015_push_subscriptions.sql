-- Đăng ký nhận thông báo đẩy của trình duyệt (Web Push, RFC 8291).
--
-- Thông báo cũ (`new Notification()` trong trang quản trị) chỉ với tới người
-- đang mở tab. Đóng tab là im lặng, mà chuyện thường ngày của chủ trang là đóng
-- tab. Bảng này giữ chỗ để gửi được khi trang đã đóng: máy chủ đẩy của trình
-- duyệt nhận gói tin từ Worker rồi đánh thức service worker trên máy người dùng.
--
-- `endpoint` chính là khoá: trình duyệt cấp cho mỗi máy (mỗi hồ sơ trình duyệt)
-- một địa chỉ riêng, và đăng ký lại trên cùng máy trả về đúng địa chỉ cũ. Lấy nó
-- làm khoá chính thì bật lại thông báo mười lần cũng chỉ có một hàng, không cần
-- dọn trùng.
--
-- Hai khoá `p256dh` và `auth` là của riêng máy đó, dùng để mã hoá nội dung ngay
-- tại Worker trước khi gửi: máy chủ đẩy chuyển tiếp gói tin mà không đọc được
-- chữ nào bên trong.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint    TEXT PRIMARY KEY,
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  -- Ai đã bật, để về sau còn biết hàng này của máy nào mà dọn.
  email       TEXT,
  user_agent  TEXT,
  created_at  INTEGER NOT NULL,
  -- Lượt gửi gần nhất thành công. Hàng im lặng quá lâu là hàng đáng nghi.
  last_ok_at  INTEGER,
  -- Số lượt gửi hỏng liên tiếp. Máy chủ đẩy trả 404/410 thì xoá ngay, còn lỗi
  -- tạm (mạng, 500) chỉ cộng dồn: một lượt hỏng không phải là một máy đã mất.
  fail_count  INTEGER NOT NULL DEFAULT 0
);
