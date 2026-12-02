-- 0094: BÀI MỚI THEO SÁCH do Tổ chuyên môn tạo (12/2026). Cần đã chạy 0064, 0088. Chạy lại an toàn. Không xoá dữ liệu.
-- Bài chưa có trong app (mã <toan|tv|ta><lớp>-moi-<slug>): tổ khai báo bài (lớp, học kì, bộ sách, số bài, tên, chủ đề, đặt sau bài nào)
-- rồi soạn câu ở trang Soạn câu (app_questions, lesson_id = mã bài). Học sinh CHỈ thấy bài khi bài đã xuất bản VÀ có ≥ 8 câu
-- đã xuất bản phủ đủ L1–L5 (src/lib/content/extras.ts › isReady) — cùng điều kiện áp cho chuyên đề mới (app_topics).
-- Trình duyệt và máy chủ (khi chấm) dựng bài bằng cùng một hàm nên mã câu trùng nhau.

create table if not exists public.app_lessons (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null unique check (lesson_id ~ '^(toan|tv|ta)[1-5]-moi-[a-z0-9-]{2,40}$'),
  subject text not null check (subject in ('toan', 'tieng-viet', 'tieng-anh')),
  grade smallint not null check (grade between 1 and 5),
  semester smallint not null default 1 check (semester in (1, 2)),
  book text not null default '' check (char_length(book) <= 60),
  ref text not null default '' check (char_length(ref) <= 40),
  title text not null check (char_length(title) between 2 and 160),
  description text not null default '' check (char_length(description) <= 400),
  topic_code text not null default '' check (char_length(topic_code) <= 40),
  after_lesson text check (after_lesson is null or after_lesson ~ '^[a-z0-9-]{3,120}$'),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- mã bài phải khớp môn + lớp (toan/tv/ta + số lớp) để câu soạn theo mã nằm đúng khối
  constraint app_lessons_id_matches check (lesson_id like (case subject when 'toan' then 'toan' when 'tieng-viet' then 'tv' else 'ta' end) || grade::text || '-moi-%')
);
create index if not exists app_lessons_grade_idx on public.app_lessons (grade, status);

alter table public.app_lessons enable row level security;
grant select on public.app_lessons to anon, authenticated;
grant insert, update, delete on public.app_lessons to authenticated;

-- Khách (anon) không có quyền gọi is_system_admin_user() (0064) → policy đọc riêng, chỉ bài đã xuất bản
drop policy if exists app_lessons_read on public.app_lessons;
drop policy if exists app_lessons_read_anon on public.app_lessons;
create policy app_lessons_read_anon on public.app_lessons for select to anon using (status = 'published');
drop policy if exists app_lessons_read_auth on public.app_lessons;
create policy app_lessons_read_auth on public.app_lessons for select to authenticated
  using (status = 'published' or public.is_system_admin_user());
drop policy if exists app_lessons_admin on public.app_lessons;
create policy app_lessons_admin on public.app_lessons for all to authenticated
  using (public.is_system_admin_user()) with check (public.is_system_admin_user());
