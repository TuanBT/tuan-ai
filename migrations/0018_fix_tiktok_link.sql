-- Đường dẫn TikTok đặt sẵn từ 0005 sai tên kênh: đúng là @tuan_ai_0820.
--
-- Sửa bằng migration mới chứ không sửa 0005: tệp đó đã chạy trên máy chủ rồi,
-- sửa lại cũng không chạy thêm lần nào nữa.
-- Điều kiện WHERE giữ nguyên chỗ chủ trang đã tự sửa qua /admin.
UPDATE settings SET value = 'https://www.tiktok.com/@tuan_ai_0820'
  WHERE key = 'tiktok_url' AND value = 'https://www.tiktok.com/@tuan_0820';
