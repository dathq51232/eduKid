-- 0093: ẢNH CHO CÂU HỎI (12/2026). Cần đã chạy 0064, 0088. Chạy lại an toàn. Không xoá dữ liệu.
-- Tổ chuyên môn › Soạn câu: gắn ảnh cho câu soạn thêm — chọn từ thư viện hình 3D có sẵn của app (không tốn gì) hoặc tải ảnh lên
-- bucket công khai "hinh-cau-hoi" (trình duyệt nén sẵn sang webp ≤ 640 px). Chỉ quản trị tải / xoá ảnh. Không dùng ảnh học sinh thật.
-- Khi vẽ, app chỉ nhận ảnh của thư viện app hoặc bucket này (src/lib/figures.ts › safeImageSrc).

-- 1. Cột ảnh của câu soạn thêm: chỉ dạng {"kind":"image","src":"…","alt":"…"}, nhỏ, có mô tả
alter table public.app_questions add column if not exists figure jsonb;
alter table public.app_questions drop constraint if exists app_questions_figure_check;
alter table public.app_questions add constraint app_questions_figure_check check (
  figure is null or (
    jsonb_typeof(figure) = 'object' and pg_column_size(figure) <= 1500
    and figure->>'kind' = 'image'
    and char_length(coalesce(figure->>'alt', '')) between 3 and 200
    and (figure->>'src' ~ '^/(emoji|edu-icons|stickers)/[a-zA-Z0-9/_.-]+\.(webp|png)$'
         or figure->>'src' ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/hinh-cau-hoi/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g)$')
    and position('..' in figure->>'src') = 0
  )
);

-- 2. Kho ảnh câu hỏi: công khai để học sinh xem, tối đa 300 KB / ảnh, chỉ ảnh
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hinh-cau-hoi', 'hinh-cau-hoi', true, 307200, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 307200, allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg'];

drop policy if exists "hinh_cau_hoi_admin_insert" on storage.objects;
create policy "hinh_cau_hoi_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'hinh-cau-hoi' and public.is_system_admin_user());
drop policy if exists "hinh_cau_hoi_admin_update" on storage.objects;
create policy "hinh_cau_hoi_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'hinh-cau-hoi' and public.is_system_admin_user())
  with check (bucket_id = 'hinh-cau-hoi' and public.is_system_admin_user());
drop policy if exists "hinh_cau_hoi_admin_delete" on storage.objects;
create policy "hinh_cau_hoi_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'hinh-cau-hoi' and public.is_system_admin_user());
-- Đọc: bucket public → ảnh mở được qua đường dẫn công khai. Chỉ quản trị liệt kê / xem metadata tệp (cần để xoá, dọn ảnh không dùng).
drop policy if exists "hinh_cau_hoi_admin_select" on storage.objects;
create policy "hinh_cau_hoi_admin_select" on storage.objects for select to authenticated
  using (bucket_id = 'hinh-cau-hoi' and public.is_system_admin_user());
