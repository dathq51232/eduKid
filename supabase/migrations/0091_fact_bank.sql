-- 0091: KHO DỮ KIỆN (12/2026). Cần đã chạy 0064 (is_system_admin_user). Chạy lại an toàn. Không xoá dữ liệu.
-- Quản trị nhập dữ kiện "câu hỏi – đáp án – 2–3 đáp án sai" cho một bài + cấp ở /quan-tri/kho-du-kien.
-- Dữ kiện ĐÃ DUYỆT được script scripts/nap-du-kien.ts (không dùng AI) chép vào src/lib/practice/data/du-kien.json qua PR có
-- check:noi-dung; bộ sinh câu dùng chúng như mẫu Chọn 1 và tự gộp thành Đúng/Sai, Nối (src/lib/practice/reskin.ts).
-- Dữ kiện phải nằm trong mã vì máy chủ chấm bài bằng cách sinh lại câu từ seed (không đọc Supabase lúc chấm).

create table if not exists public.fact_bank (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null check (lesson_id ~ '^[a-z0-9-]{3,80}$'),
  level smallint not null check (level between 1 and 5),
  question text not null check (char_length(question) between 4 and 110 and question !~ '\n'),
  answer text not null check (char_length(answer) between 1 and 60),
  wrongs text[] not null check (cardinality(wrongs) between 2 and 3),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  unique (lesson_id, question)
);
create index if not exists fact_bank_status_idx on public.fact_bank (status, lesson_id, level);

alter table public.fact_bank enable row level security;
revoke all on public.fact_bank from anon;
grant select, insert, update, delete on public.fact_bank to authenticated;
drop policy if exists fact_bank_admin on public.fact_bank;
create policy fact_bank_admin on public.fact_bank for all to authenticated
  using (public.is_system_admin_user()) with check (public.is_system_admin_user());
