-- Trang chủ đổi từ biểu mẫu gửi bài sang landing page giới thiệu kênh.
--
-- Không còn biểu mẫu thì cũng ngừng nhận bài ở tầng API: `/api/submit` trả 503
-- "paused". Chỉ gạt công tắc, không xoá gì; bài đã gửi, ảnh và mã tra cứu vẫn
-- nguyên, và mở lại được bất cứ lúc nào trong /admin → Cài đặt → Nhận bài.
INSERT INTO settings (key, value) VALUES ('submissions_open', '0')
  ON CONFLICT(key) DO UPDATE SET value = excluded.value;

-- Câu giới thiệu dưới logo còn mời gửi ảnh. Điều kiện WHERE giữ nguyên chỗ chủ
-- trang đã tự sửa qua /admin.
UPDATE settings SET value = 'Nét vẽ biết chạy'
  WHERE key = 'tagline_vi' AND value = 'Gửi ảnh, nhận clip AI vui vẻ';
UPDATE settings SET value = 'Drawings that drive'
  WHERE key = 'tagline_en' AND value = 'Send photos, get fun AI clips';
