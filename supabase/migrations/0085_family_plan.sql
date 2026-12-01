-- 0085: GÓI GIA ĐÌNH (12/2026) — phụ huynh đăng kí bằng email đóng MỘT LẦN cho cả nhà.
-- Cần đã chạy 0018, 0047, 0074, 0075, 0083, 0084. Chạy lại an toàn. Không xoá dữ liệu.
--  * Giá: "Gói gia đình" trong Quản trị › Thu phí (price_family_term / price_family_year) — nay là giá cho CẢ NHÀ,
--    áp cho mọi con ba mẹ tự thêm trong tài khoản (tối đa 4 con, 0083); con thêm sau vẫn được học đến hết hạn gói.
--  * Con học ở trường (liên kết bằng mã mời) vẫn đóng theo gói lớp như cũ.
--  * Hạn gói lưu ở family_subscriptions (theo phụ huynh); billing_access của từng con xét thêm hạn gói gia đình.
--  * Yêu cầu chuyển khoản gói gia đình: payment_requests.family_parent = phụ huynh, student_id = một con của nhà
--    (để màn Quản trị › Thu phí hiện như cũ), kind = 'family'. Quản trị xác nhận → gia hạn gói gia đình.
--  * Con đăng nhập bằng PIN (ba mẹ mở Góc phụ huynh trong phiên của con) bấm Thanh toán → cũng tạo yêu cầu gói gia đình.

-- 1) Bảng hạn gói gia đình + cột phụ huynh trên yêu cầu thanh toán
create table if not exists public.family_subscriptions (
  parent_id uuid primary key references public.profiles(id) on delete cascade,
  paid_until timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.family_subscriptions enable row level security;
revoke all on table public.family_subscriptions from anon, authenticated;
grant select, insert, update, delete on table public.family_subscriptions to service_role;

alter table public.payment_requests add column if not exists family_parent uuid references public.profiles(id) on delete set null;
create index if not exists payment_requests_family_idx on public.payment_requests (family_parent, created_at desc) where family_parent is not null;

-- 2) Con do phụ huynh tự thêm (Học tại nhà) → phụ huynh chủ gói gia đình; không phải thì null
create or replace function public.family_owner(p_student uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select s.created_by from public.students s
  join public.parent_student_links l on l.student_id = s.id and l.parent_id = s.created_by and l.status = 'active'
  where s.id = p_student and s.status = 'active' and s.school_id = 'f0000000-0000-4000-8000-000000000001'::uuid
  limit 1;
$$;
revoke all on function public.family_owner(uuid) from public, anon, authenticated;
grant execute on function public.family_owner(uuid) to service_role;

-- 3) Quyền học của một em: thêm hạn gói gia đình (nếu em là con ba mẹ tự thêm). Giữ nguyên thứ tự: đã đóng → học thử → hết hạn.
create or replace function public.billing_access(p_student uuid)
returns table (active boolean, reason text, until timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
declare s public.billing_settings; v_paid timestamptz; v_fam timestamptz; v_created timestamptz; v_trial timestamptz;
begin
  select * into s from public.billing_settings where id = 1;
  if s.id is null or not s.enabled then return query select true, 'free'::text, null::timestamptz; return; end if;
  select paid_until into v_paid from public.student_subscriptions where student_id = p_student;
  select fs.paid_until into v_fam from public.family_subscriptions fs where fs.parent_id = public.family_owner(p_student);
  v_paid := greatest(v_paid, v_fam);
  if v_paid is not null and v_paid > now() then return query select true, 'paid'::text, v_paid; return; end if;
  select created_at into v_created from public.students where id = p_student;
  v_trial := greatest(coalesce(v_created, now()), coalesce(s.enabled_at, now())) + make_interval(days => s.trial_days);
  if v_trial > now() then return query select true, 'trial'::text, v_trial; return; end if;
  return query select false, 'expired'::text, greatest(v_paid, v_trial);
end;
$$;
revoke all on function public.billing_access(uuid) from public, anon, authenticated;
grant execute on function public.billing_access(uuid) to service_role;

-- 4) Lõi dùng chung: báo giá gói gia đình và tạo / dùng lại yêu cầu chuyển khoản cho một phụ huynh
create or replace function public.family_offer_for(p_parent uuid)
returns table (kind text, price_term integer, price_year integer, term_end timestamptz, year_end timestamptz, class_name text,
               fee_plan text, teacher_name text)
language plpgsql stable security definer set search_path = ''
as $$
declare s public.billing_settings; v_from timestamptz;
begin
  select * into s from public.billing_settings where id = 1;
  select greatest(now(), coalesce(max(fs.paid_until), now())) into v_from from public.family_subscriptions fs where fs.parent_id = p_parent;
  return query select 'family'::text, s.price_family_term, s.price_family_year,
    public.billing_term_end(v_from), public.billing_year_end(v_from), null::text, 'choice'::text, null::text;
end;
$$;
revoke all on function public.family_offer_for(uuid) from public, anon, authenticated;
grant execute on function public.family_offer_for(uuid) to service_role;

create or replace function public.family_request_for(p_parent uuid, p_plan text)
returns table (id uuid, code text, plan text, amount integer, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare s public.billing_settings; v_code text; v_id uuid; v_amount integer; v_kid uuid; i int;
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if p_plan not in ('term', 'year') then raise exception 'invalid_plan' using errcode = '22023'; end if;
  select * into s from public.billing_settings where billing_settings.id = 1;
  if s.account_no is null or s.bank_bin is null then raise exception 'billing_not_ready' using errcode = '22023'; end if;
  -- một con của nhà (con thêm sớm nhất) để yêu cầu hiện trong Quản trị như các khoản khác
  select st.id into v_kid from public.students st
   join public.parent_student_links l on l.student_id = st.id and l.parent_id = p_parent and l.status = 'active'
   where st.created_by = p_parent and st.status = 'active' and st.school_id = 'f0000000-0000-4000-8000-000000000001'::uuid
   order by st.created_at limit 1;
  if v_kid is null then raise exception 'no_children' using errcode = '22023'; end if;
  v_amount := case when p_plan = 'term' then s.price_family_term else s.price_family_year end;
  select r.id into v_id from public.payment_requests r
   where r.family_parent = p_parent and r.plan = p_plan and r.status = 'pending' and r.amount = v_amount
     and r.created_at > now() - interval '7 days'
   order by r.created_at desc limit 1;
  if v_id is null then
    if (select count(*) from public.payment_requests r where r.family_parent = p_parent and r.created_at > now() - interval '1 day') >= 10 then
      raise exception 'too_many_requests' using errcode = '54000';
    end if;
    loop
      v_code := 'EDK';
      for i in 1..6 loop v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1); end loop;
      exit when not exists (select 1 from public.payment_requests r where r.code = v_code);
    end loop;
    insert into public.payment_requests (code, student_id, plan, amount, requested_by, kind, family_parent)
    values (v_code, v_kid, p_plan, v_amount, auth.uid(), 'family', p_parent) returning payment_requests.id into v_id;
  end if;
  return query select r.id, r.code, r.plan, r.amount, r.created_at from public.payment_requests r where r.id = v_id;
end;
$$;
revoke all on function public.family_request_for(uuid, text) from public, anon, authenticated;
grant execute on function public.family_request_for(uuid, text) to service_role;

-- 5) Hàm cho PHỤ HUYNH đăng nhập email (chỉ thao tác trên gói của chính mình)
create or replace function public.parent_family_offer()
returns table (kind text, price_term integer, price_year integer, term_end timestamptz, year_end timestamptz, class_name text,
               fee_plan text, teacher_name text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query select * from public.family_offer_for(auth.uid());
end;
$$;
revoke all on function public.parent_family_offer() from public, anon;
grant execute on function public.parent_family_offer() to authenticated;

create or replace function public.parent_request_family_payment(p_plan text)
returns table (id uuid, code text, plan text, amount integer, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or public.my_student_id() is not null then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query select * from public.family_request_for(auth.uid(), p_plan);
end;
$$;
revoke all on function public.parent_request_family_payment(text) from public, anon;
grant execute on function public.parent_request_family_payment(text) to authenticated;

create or replace function public.parent_family_payments()
returns table (id uuid, code text, plan text, amount integer, status text, created_at timestamptz, confirmed_at timestamptz, period_to timestamptz, claimed_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return; end if;
  return query select r.id, r.code, r.plan, r.amount, r.status, r.created_at, r.confirmed_at, r.period_to, r.claimed_at
  from public.payment_requests r where r.family_parent = auth.uid() order by r.created_at desc limit 20;
end;
$$;
revoke all on function public.parent_family_payments() from public, anon;
grant execute on function public.parent_family_payments() to authenticated;

create or replace function public.parent_claim_family_payment(p_payment uuid)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare r public.payment_requests; v_name text;
begin
  if auth.uid() is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into r from public.payment_requests where id = p_payment and family_parent = auth.uid() for update;
  if r.id is null then raise exception 'not_found' using errcode = '22023'; end if;
  if r.status <> 'pending' then raise exception 'not_pending' using errcode = '22023'; end if;
  if r.claimed_at is not null then return r.claimed_at; end if;
  update public.payment_requests set claimed_at = now() where id = r.id;
  select p.display_name into v_name from public.profiles p where p.id = auth.uid();
  perform public.admin_notify('payment', coalesce(v_name, 'Phụ huynh') || ' báo đã chuyển khoản (gói gia đình)',
    r.code || ' · ' || to_char(r.amount, 'FM999G999G999') || 'đ — đối chiếu sao kê rồi Xác nhận', '/quan-tri/thu-phi', null, 'payment_claim');
  insert into public.audit_logs (actor_id, action, target_type, target_id, reason)
  values (auth.uid(), 'parent_claim_family_payment', 'payment', r.id::text, r.code);
  return now();
end;
$$;
revoke all on function public.parent_claim_family_payment(uuid) from public, anon;
grant execute on function public.parent_claim_family_payment(uuid) to authenticated;

-- 6) Phiên của CON (ba mẹ dùng PIN của con): con ba mẹ tự thêm → báo giá / yêu cầu / danh sách / báo chuyển khoản theo gói gia đình
create or replace function public.student_billing_offer()
returns table (kind text, price_term integer, price_year integer, term_end timestamptz, year_end timestamptz, class_name text,
               fee_plan text, teacher_name text)
language plpgsql stable security definer set search_path = ''
as $$
declare v_sid uuid := public.my_student_id(); s public.billing_settings; v_cls uuid; v_from timestamptz; v_owner uuid;
begin
  if v_sid is null then raise exception 'not_student' using errcode = '42501'; end if;
  v_owner := public.family_owner(v_sid);
  if v_owner is not null then return query select * from public.family_offer_for(v_owner); return; end if;
  select * into s from public.billing_settings where id = 1;
  v_cls := public.billing_school_class(v_sid);
  select greatest(now(), coalesce(max(paid_until), now())) into v_from from public.student_subscriptions where student_id = v_sid;
  return query select
    case when v_cls is null then 'family' else 'school' end,
    case when v_cls is null then s.price_family_term else s.price_school_term end,
    case when v_cls is null then s.price_family_year else s.price_school_year end,
    public.billing_term_end(v_from), public.billing_year_end(v_from),
    (select c.name from public.classes c where c.id = v_cls),
    coalesce((select c.fee_plan from public.classes c where c.id = v_cls), 'choice'),
    (select p.display_name from public.class_teachers ct join public.profiles p on p.id = ct.teacher_id
      where ct.class_id = v_cls order by ct.created_at limit 1);
end;
$$;
revoke all on function public.student_billing_offer() from public, anon;
grant execute on function public.student_billing_offer() to authenticated;

create or replace function public.student_request_payment(p_plan text)
returns table (id uuid, code text, plan text, amount integer, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_sid uuid := public.my_student_id(); s public.billing_settings; v_code text; v_id uuid; v_amount integer; i int;
  v_cls uuid; v_teacher uuid; v_kind text; v_fee text; v_owner uuid;
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_sid is null then raise exception 'not_student' using errcode = '42501'; end if;
  v_owner := public.family_owner(v_sid);
  if v_owner is not null then return query select * from public.family_request_for(v_owner, p_plan); return; end if;
  if p_plan not in ('term', 'year') then raise exception 'invalid_plan' using errcode = '22023'; end if;
  select * into s from public.billing_settings where billing_settings.id = 1;
  if s.account_no is null or s.bank_bin is null then raise exception 'billing_not_ready' using errcode = '22023'; end if;
  v_cls := public.billing_school_class(v_sid);
  v_kind := case when v_cls is null then 'family' else 'school' end;
  if v_cls is not null then
    select ct.teacher_id into v_teacher from public.class_teachers ct where ct.class_id = v_cls order by ct.created_at limit 1;
    select c.fee_plan into v_fee from public.classes c where c.id = v_cls;
    if v_fee in ('term', 'year') and v_fee <> p_plan then raise exception 'plan_not_offered' using errcode = '22023'; end if;
  end if;
  v_amount := case when v_kind = 'school' then (case when p_plan = 'term' then s.price_school_term else s.price_school_year end)
                   else (case when p_plan = 'term' then s.price_family_term else s.price_family_year end) end;
  select r.id into v_id from public.payment_requests r
   where r.student_id = v_sid and r.plan = p_plan and r.status = 'pending' and r.amount = v_amount and r.kind = v_kind
     and r.family_parent is null and r.created_at > now() - interval '7 days'
   order by r.created_at desc limit 1;
  if v_id is null then
    if (select count(*) from public.payment_requests r where r.student_id = v_sid and r.created_at > now() - interval '1 day') >= 10 then
      raise exception 'too_many_requests' using errcode = '54000';
    end if;
    loop
      v_code := 'EDK';
      for i in 1..6 loop v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1); end loop;
      exit when not exists (select 1 from public.payment_requests r where r.code = v_code);
    end loop;
    insert into public.payment_requests (code, student_id, plan, amount, requested_by, kind, class_id, teacher_id)
    values (v_code, v_sid, p_plan, v_amount, auth.uid(), v_kind, v_cls, v_teacher) returning payment_requests.id into v_id;
  end if;
  return query select r.id, r.code, r.plan, r.amount, r.created_at from public.payment_requests r where r.id = v_id;
end;
$$;
revoke all on function public.student_request_payment(text) from public, anon;
grant execute on function public.student_request_payment(text) to authenticated;

create or replace function public.student_my_payments()
returns table (id uuid, code text, plan text, amount integer, status text, created_at timestamptz, confirmed_at timestamptz, period_to timestamptz, claimed_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
declare v_sid uuid := public.my_student_id(); v_owner uuid;
begin
  if v_sid is null then return; end if;
  v_owner := public.family_owner(v_sid);
  return query select r.id, r.code, r.plan, r.amount, r.status, r.created_at, r.confirmed_at, r.period_to, r.claimed_at
  from public.payment_requests r
  where (r.student_id = v_sid and r.family_parent is null) or (v_owner is not null and r.family_parent = v_owner)
  order by r.created_at desc limit 20;
end;
$$;
revoke all on function public.student_my_payments() from public, anon;
grant execute on function public.student_my_payments() to authenticated;

create or replace function public.student_claim_payment(p_payment uuid)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare v_sid uuid := public.my_student_id(); r public.payment_requests; v_name text; v_owner uuid;
begin
  if v_sid is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  v_owner := public.family_owner(v_sid);
  select * into r from public.payment_requests
   where id = p_payment and ((student_id = v_sid and family_parent is null) or (v_owner is not null and family_parent = v_owner)) for update;
  if r.id is null then raise exception 'not_found' using errcode = '22023'; end if;
  if r.status <> 'pending' then raise exception 'not_pending' using errcode = '22023'; end if;
  if r.claimed_at is not null then return r.claimed_at; end if; -- bấm lại: không báo trùng
  update public.payment_requests set claimed_at = now() where id = r.id;
  select s.display_name into v_name from public.students s where s.id = v_sid;
  perform public.admin_notify('payment', coalesce(v_name, 'Học sinh') || ' báo đã chuyển khoản' || case when r.family_parent is not null then ' (gói gia đình)' else '' end,
    r.code || ' · ' || to_char(r.amount, 'FM999G999G999') || 'đ — đối chiếu sao kê rồi Xác nhận', '/quan-tri/thu-phi', null, 'payment_claim');
  insert into public.audit_logs (actor_id, action, target_type, target_id, reason)
  values (auth.uid(), 'student_claim_payment', 'payment', r.id::text, r.code);
  return now();
end;
$$;
revoke all on function public.student_claim_payment(uuid) from public, anon;
grant execute on function public.student_claim_payment(uuid) to authenticated;

-- 7) Quản trị xác nhận: yêu cầu gói gia đình → gia hạn family_subscriptions (cả nhà), còn lại như cũ
create or replace function public.admin_confirm_payment(p_payment uuid, p_note text)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); r public.payment_requests; v_from timestamptz; v_to timestamptz; v_pct smallint;
begin
  if v_uid is null or not public.has_role('system_admin', null) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into r from public.payment_requests where id = p_payment for update;
  if r.id is null then raise exception 'not_found' using errcode = '22023'; end if;
  if r.status <> 'pending' then raise exception 'not_pending' using errcode = '22023'; end if;
  if r.family_parent is not null then
    select greatest(now(), coalesce(max(paid_until), now())) into v_from from public.family_subscriptions where parent_id = r.family_parent;
  else
    select greatest(now(), coalesce(max(paid_until), now())) into v_from from public.student_subscriptions where student_id = r.student_id;
  end if;
  v_to := case r.plan when 'month' then v_from + interval '1 month'
                      when 'term' then public.billing_term_end(v_from)
                      else public.billing_year_end(v_from) end;
  select commission_pct into v_pct from public.billing_settings where id = 1;
  if r.family_parent is not null then
    insert into public.family_subscriptions (parent_id, paid_until) values (r.family_parent, v_to)
    on conflict (parent_id) do update set paid_until = excluded.paid_until, updated_at = now();
  else
    insert into public.student_subscriptions (student_id, paid_until) values (r.student_id, v_to)
    on conflict (student_id) do update set paid_until = excluded.paid_until, updated_at = now();
  end if;
  update public.payment_requests set status = 'confirmed', confirmed_by = v_uid, confirmed_at = now(),
    period_from = v_from, period_to = v_to, note = nullif(trim(coalesce(p_note, '')), ''),
    commission = case when r.kind = 'school' and r.teacher_id is not null then floor(r.amount * coalesce(v_pct, 0) / 100.0)::integer else 0 end
  where id = r.id;
  insert into public.audit_logs (actor_id, action, target_type, target_id, reason)
  values (v_uid, 'admin_confirm_payment', 'payment', r.id::text, r.code || ' ' || r.amount || 'đ' || case when r.family_parent is not null then ' (gói gia đình)' else '' end);
  return v_to;
end;
$$;
revoke all on function public.admin_confirm_payment(uuid, text) from public, anon;
grant execute on function public.admin_confirm_payment(uuid, text) to authenticated;
