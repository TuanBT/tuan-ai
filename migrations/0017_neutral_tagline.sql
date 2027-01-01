-- Trang chủ không còn kể đang làm gì, nên câu giới thiệu dưới logo cũng bỏ trống.
-- Điều kiện WHERE giữ nguyên chỗ chủ trang đã tự sửa qua /admin.
UPDATE settings SET value = ''
  WHERE key = 'tagline_vi' AND value = 'Nét vẽ biết chạy';
UPDATE settings SET value = ''
  WHERE key = 'tagline_en' AND value = 'Drawings that drive';
