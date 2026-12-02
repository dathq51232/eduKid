-- 0090: LƯU TRỮ BÀI NẠP SẴN ĐANG "CHỜ DUYỆT" (12/2026). Chạy lại an toàn. KHÔNG xoá dữ liệu.
-- Bảng lessons có ~540 bài là BẢN SAO bài có sẵn trong mã (src/lib/content), nạp ngày 16/10/2026 bằng
-- supabase/seed/content_grade*_hk*.sql (đánh dấu content.seed_id), để ở trạng thái 'review' theo kế hoạch cũ
-- "chuyển bài học lên Supabase" — kế hoạch này không làm, học sinh vẫn học bài trong mã nên các bản sao này không dùng tới
-- nhưng làm số đỏ "chờ duyệt" của quản trị luôn 99+. Chuyển sang 'archived' (khôi phục được: archived → draft ở /quan-tri/bai-hoc).
-- Bài giáo viên / quản trị tự soạn (không có seed_id) không bị đụng tới. Chạy lại file seed cũng không tạo lại vì seed_id vẫn còn.

update public.lessons
   set status = 'archived'
 where content ? 'seed_id'
   and status in ('review', 'draft');

-- Kiểm tra sau khi chạy (tuỳ chọn):
--   select status, count(*) from public.lessons where content ? 'seed_id' group by status;
