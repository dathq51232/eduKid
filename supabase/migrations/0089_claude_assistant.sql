-- 0089: TRỢ LÝ CLAUDE TRONG QUẢN TRỊ (12/2026). Cần đã chạy 0049, 0053, 0064, 0088. Chạy lại an toàn. Không xoá dữ liệu.
-- Quản trị giao việc (claude_tasks) → lịch Claude Code chạy trên PC của quản trị nhận việc qua /api/claude-bot
-- (khoá CLAUDE_BOT_TOKEN, máy chủ dùng service_role) → nộp bản nháp (claude_drafts) / câu hỏi nháp (app_questions status 'draft')
-- → quản trị duyệt ở /quan-tri/tro-ly-claude. Trợ lý KHÔNG có quyền xuất bản: chỉ quản trị (RLS is_system_admin_user) mới đổi trạng thái.

create table if not exists public.claude_tasks (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('soan-cau', 'marketing', 'khac')),
  lesson_id text check (lesson_id is null or lesson_id ~ '^[a-z0-9-]{3,80}$'),
  lesson_title text not null default '' check (char_length(lesson_title) <= 160),
  subject text check (subject is null or subject in ('toan', 'tieng-viet', 'tieng-anh')),
  grade smallint check (grade is null or grade between 1 and 5),
  count smallint not null default 12 check (count between 1 and 40),
  note text not null default '' check (char_length(note) <= 1000),
  status text not null default 'cho' check (status in ('cho', 'dang-lam', 'xong', 'loi', 'huy')),
  result_note text not null default '' check (char_length(result_note) <= 1000),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  picked_at timestamptz,
  done_at timestamptz
);
create index if not exists claude_tasks_status_idx on public.claude_tasks (status, created_at);

create table if not exists public.claude_drafts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('cau-hoi', 'bao-cao', 'ke-hoach', 'bai-viet', 'video', 'khac')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 60000),
  lesson_id text check (lesson_id is null or lesson_id ~ '^[a-z0-9-]{3,80}$'),
  question_count smallint not null default 0 check (question_count between 0 and 40),
  task_id uuid references public.claude_tasks(id) on delete set null,
  status text not null default 'moi' check (status in ('moi', 'da-duyet', 'da-dung', 'bo')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz
);
create index if not exists claude_drafts_status_idx on public.claude_drafts (status, created_at desc);

alter table public.claude_tasks enable row level security;
alter table public.claude_drafts enable row level security;
revoke all on public.claude_tasks, public.claude_drafts from anon;
grant select, insert, update, delete on public.claude_tasks, public.claude_drafts to authenticated;

drop policy if exists claude_tasks_admin on public.claude_tasks;
create policy claude_tasks_admin on public.claude_tasks for all to authenticated
  using (public.is_system_admin_user()) with check (public.is_system_admin_user());
drop policy if exists claude_drafts_admin on public.claude_drafts;
create policy claude_drafts_admin on public.claude_drafts for all to authenticated
  using (public.is_system_admin_user()) with check (public.is_system_admin_user());

-- Số liệu TỔNG HỢP cho báo cáo marketing tuần (không có dòng nào gắn với một người cụ thể).
-- Chỉ service_role (máy chủ /api/claude-bot) được gọi.
create or replace function public.claude_bot_stats(p_days integer default 7)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  tz constant text := 'Asia/Ho_Chi_Minh';
  v_days integer := greatest(1, least(coalesce(p_days, 7), 60));
  v_from date := (now() at time zone tz)::date - (v_days - 1);
  v_prev date := v_from - v_days;
begin
  return jsonb_build_object(
    'tu_ngay', v_from,
    'so_ngay', v_days,
    'chien_dich', coalesce((
      select jsonb_agg(x order by x.clicks desc) from (
        select v.campaign, v.source,
               count(*) filter (where v.kind = 'click') as clicks,
               count(*) filter (where v.kind = 'signup_page') as signups
        from public.marketing_visits v where v.day >= v_from
        group by v.campaign, v.source order by 3 desc limit 30
      ) x), '[]'::jsonb),
    'luot_xem_theo_vai', coalesce((
      select jsonb_object_agg(role, n) from (
        select p.role, sum(p.views) as n from public.page_views_hourly p
        where (p.bucket at time zone tz)::date >= v_from group by p.role
      ) r), '{}'::jsonb),
    'luot_xem_tuan_truoc_theo_vai', coalesce((
      select jsonb_object_agg(role, n) from (
        select p.role, sum(p.views) as n from public.page_views_hourly p
        where (p.bucket at time zone tz)::date >= v_prev and (p.bucket at time zone tz)::date < v_from group by p.role
      ) r), '{}'::jsonb),
    'trang_xem_nhieu', coalesce((
      select jsonb_agg(x order by x.views desc) from (
        select p.path, sum(p.views) as views from public.page_views_hourly p
        where (p.bucket at time zone tz)::date >= v_from group by p.path order by 2 desc limit 20
      ) x), '[]'::jsonb),
    'thiet_bi', coalesce((
      select jsonb_object_agg(device, n) from (
        select p.device, sum(p.views) as n from public.page_views_hourly p
        where (p.bucket at time zone tz)::date >= v_from group by p.device
      ) d), '{}'::jsonb),
    'hoc_phi', jsonb_build_object(
      'da_xac_nhan', (select count(*) from public.payment_requests where status = 'confirmed' and (confirmed_at at time zone tz)::date >= v_from),
      'tao_moi', (select count(*) from public.payment_requests where (created_at at time zone tz)::date >= v_from),
      'dang_cho', (select count(*) from public.payment_requests where status = 'pending')
    )
  );
end $$;
revoke all on function public.claude_bot_stats(integer) from public, anon, authenticated;
grant execute on function public.claude_bot_stats(integer) to service_role;

-- Số đỏ trên menu "Trợ lý Claude": bản nháp chờ duyệt (định nghĩa lại hàm của 0049, thêm claude_drafts)
create or replace function public.admin_nav_counts()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_require();
  return jsonb_build_object(
    'unread', (select count(*) from public.admin_notifications_visible where read_at is null),
    'teachers_pending', (select count(*) from public.teacher_applications where status = 'pending'),
    'lessons_review', (select count(*) from public.lessons where status = 'review'),
    'payments_pending', (select count(*) from public.payment_requests where status = 'pending'),
    'claude_drafts', (select count(*) from public.claude_drafts where status = 'moi')
  );
end;
$$;
revoke all on function public.admin_nav_counts() from public, anon;
grant execute on function public.admin_nav_counts() to authenticated;

-- Giới hạn trong DB (không phụ thuộc API, gửi song song cũng không vượt được — khoá tư vấn tuần tự hoá):
--   ≤ 30 bản nháp và ≤ 200 câu nháp mỗi 24 giờ; mỗi bài ≤ 3 lô câu hỏi còn chờ duyệt.
create or replace function public.claude_drafts_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('claude_drafts_limit'));
  if (select count(*) from public.claude_drafts where created_at > now() - interval '24 hours') >= 30 then
    raise exception 'claude_cap_drafts' using errcode = '22023';
  end if;
  if (select coalesce(sum(question_count), 0) from public.claude_drafts where created_at > now() - interval '24 hours') + new.question_count > 200 then
    raise exception 'claude_cap_questions' using errcode = '22023';
  end if;
  if new.lesson_id is not null and (select count(*) from public.claude_drafts where lesson_id = new.lesson_id and status = 'moi') >= 3 then
    raise exception 'claude_cap_lesson' using errcode = '22023';
  end if;
  return new;
end $$;
drop trigger if exists claude_drafts_limit on public.claude_drafts;
create trigger claude_drafts_limit before insert on public.claude_drafts for each row execute function public.claude_drafts_limit();
