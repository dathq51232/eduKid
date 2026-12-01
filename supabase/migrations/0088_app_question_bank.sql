-- 0088: NGÂN HÀNG CÂU CỦA QUẢN TRỊ (12/2026). Cần đã chạy 0064 (hàm is_system_admin_user). Chạy lại an toàn. Không xoá dữ liệu.
-- Quản trị soạn thêm câu (mẫu prompt → file Word → máy kiểm → duyệt) cho:
--   - bài có sẵn trong app (lesson_id = mã bài trong src/lib/content, vd. 'toan5-kntt-b42', 'nc1-tv-cau-do');
--   - chuyên đề MỚI do quản trị tạo (bảng app_topics; mã bài 'nc<lớp>-x-<slug>', hiện ở tab Nâng cao).
-- App học sinh đọc câu "published" khi nạp khối lớp rồi trộn vào bài như câu soạn sẵn (src/lib/content/extras.ts).
-- Câu soạn sẵn của app vốn đã nằm trong mã trình duyệt (chấm ngay trên máy), nên câu đã xuất bản cũng được đọc công khai.

create table if not exists public.app_topics (
  id uuid primary key default gen_random_uuid(),
  subject text not null check (subject in ('toan', 'tieng-viet', 'tieng-anh')),
  grade smallint not null check (grade between 1 and 5),
  slug text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '' check (char_length(description) <= 400),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (grade, slug)
);

create table if not exists public.app_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null check (lesson_id ~ '^[a-z0-9-]{3,80}$'),
  subject text not null check (subject in ('toan', 'tieng-viet', 'tieng-anh')),
  grade smallint not null check (grade between 1 and 5),
  level smallint not null check (level between 1 and 5),
  type text not null check (type in ('single_choice', 'multiple_choice', 'true_false', 'fill_blank', 'ordering', 'matching')),
  prompt text not null check (char_length(prompt) between 1 and 2000),
  options text[] not null default '{}' check (cardinality(options) <= 10),
  left_items text[] check (left_items is null or cardinality(left_items) <= 10),
  key jsonb not null check (pg_column_size(key) <= 4000),
  explanation text not null default '' check (char_length(explanation) <= 2000),
  solution text check (solution is null or char_length(solution) <= 4000),
  outcome text not null default '' check (char_length(outcome) <= 40),
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  source text not null default '' check (char_length(source) <= 160),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists app_questions_grade_idx on public.app_questions (grade, status, lesson_id, created_at);

alter table public.app_topics enable row level security;
alter table public.app_questions enable row level security;
grant select on public.app_topics, public.app_questions to anon, authenticated;
grant insert, update, delete on public.app_topics, public.app_questions to authenticated;

drop policy if exists app_topics_read on public.app_topics;
create policy app_topics_read on public.app_topics for select to anon, authenticated
  using (status = 'published' or public.is_system_admin_user());
drop policy if exists app_topics_admin on public.app_topics;
create policy app_topics_admin on public.app_topics for all to authenticated
  using (public.is_system_admin_user()) with check (public.is_system_admin_user());

drop policy if exists app_questions_read on public.app_questions;
create policy app_questions_read on public.app_questions for select to anon, authenticated
  using (status = 'published' or public.is_system_admin_user());
drop policy if exists app_questions_admin on public.app_questions;
create policy app_questions_admin on public.app_questions for all to authenticated
  using (public.is_system_admin_user()) with check (public.is_system_admin_user());

-- Tối đa 2000 câu mỗi bài (chặn nạp nhầm file rất lớn)
create or replace function public.app_questions_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.app_questions where lesson_id = new.lesson_id) >= 2000 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  return new;
end $$;
drop trigger if exists app_questions_limit on public.app_questions;
create trigger app_questions_limit before insert on public.app_questions for each row execute function public.app_questions_limit();
