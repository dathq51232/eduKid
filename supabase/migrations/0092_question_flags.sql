-- 0092: PHẢN BIỆN BẰNG DỮ LIỆU BÀI LÀM (12/2026). Cần đã chạy 0064. Chạy lại an toàn. Không xoá dữ liệu.
-- scripts/phan-bien-du-lieu.ts (GitHub Action hằng tuần, không dùng AI) gom kết quả từng câu trong lesson_results.answers
-- theo "mẫu câu" (bài · cấp · dạng · đề bỏ số) và ghi cờ ở đây; quản trị xem ở Tổ chuyên môn › Phản biện dữ liệu.
-- Mẫu "nghi sai đáp án" (đủ lượt làm, gần như không ai đúng) được ghi vào src/lib/practice/data/an-mau.json qua PR → bộ sinh bỏ qua.

create table if not exists public.question_flags (
  key text primary key check (char_length(key) <= 300),
  lesson_id text not null check (char_length(lesson_id) <= 120),
  subject text check (subject is null or subject in ('toan', 'tieng-viet', 'tieng-anh')),
  grade smallint check (grade is null or grade between 1 and 5),
  level smallint not null check (level between 1 and 5),
  qtype text not null check (char_length(qtype) <= 40),
  pattern text not null check (char_length(pattern) <= 200),
  sample text not null default '' check (char_length(sample) <= 600),
  kind text not null check (kind in ('nghi-sai', 'qua-de', 'qua-kho', 'nhieu-pho-bien')),
  n integer not null check (n >= 0),
  correct_rate real not null check (correct_rate between 0 and 1),
  detail text not null default '' check (char_length(detail) <= 600),
  status text not null default 'moi' check (status in ('moi', 'da-xem', 'da-sua', 'bo-qua')),
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists question_flags_status_idx on public.question_flags (status, subject, kind);

alter table public.question_flags enable row level security;
revoke all on public.question_flags from anon;
grant select, update on public.question_flags to authenticated;
drop policy if exists question_flags_admin_read on public.question_flags;
create policy question_flags_admin_read on public.question_flags for select to authenticated using (public.is_system_admin_user());
drop policy if exists question_flags_admin_update on public.question_flags;
create policy question_flags_admin_update on public.question_flags for update to authenticated
  using (public.is_system_admin_user()) with check (public.is_system_admin_user());
