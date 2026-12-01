-- 0087: XÁC MINH GIÁO VIÊN (12/2026). Cần đã chạy 0001, 0008, 0019, 0049. Chạy lại an toàn. Không xoá dữ liệu.
-- Giáo viên vẫn được dùng ngay khi đăng ký (0019). Xác minh là lớp tin cậy riêng:
--  Bước 1 (tự động, không phiền giáo viên): email ngành (.edu.vn), số điện thoại, tín hiệu dùng thật
--    (lớp, học sinh vào lớp bằng mã, phụ huynh liên kết) — tính khi quản trị xem.
--  Bước 2 (giấy tờ): giáo viên tải 1–3 ảnh / PDF (quyết định phân công, thẻ viên chức, xác nhận của trường)
--    vào kho riêng tư "teacher-docs/<user_id>/…". Chỉ chính giáo viên và quản trị hệ thống đọc được.
--    Quản trị xem → Đã xác minh / Cần bổ sung / Từ chối; có kết luận thì XOÁ giấy tờ ngay (giao diện xoá tệp,
--    hàm admin_clear_teacher_docs ghi nhận) — không giữ giấy tờ cá nhân lâu hơn cần thiết (NĐ 13/2023).

-- 1) Bảng trạng thái xác minh (mỗi giáo viên một dòng)
create table if not exists public.teacher_verifications (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone text check (phone is null or phone ~ '^0[0-9]{9}$'),
  doc_kind text check (doc_kind is null or doc_kind in ('phan_cong', 'the_vien_chuc', 'xac_nhan_truong', 'khac')),
  doc_paths text[] not null default '{}',
  status text not null default 'none' check (status in ('none', 'submitted', 'more_info', 'verified', 'rejected')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 300),
  consent_at timestamptz,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  docs_cleared_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.teacher_verifications enable row level security;
revoke all on table public.teacher_verifications from anon, authenticated;
grant select, insert, update, delete on table public.teacher_verifications to service_role;

-- 2) Kho giấy tờ riêng tư: tối đa 5 MB / tệp, ảnh hoặc PDF; thư mục đầu = user_id của giáo viên
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('teacher-docs', 'teacher-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "teacher_docs_insert" on storage.objects;
create policy "teacher_docs_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'teacher-docs' and (storage.foldername(name))[1] = (select auth.uid())::text
              and (public.has_role('teacher', null) or public.has_role('school_admin', null)));
drop policy if exists "teacher_docs_select" on storage.objects;
create policy "teacher_docs_select" on storage.objects for select to authenticated
  using (bucket_id = 'teacher-docs' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.has_role('system_admin', null)));
drop policy if exists "teacher_docs_delete" on storage.objects;
create policy "teacher_docs_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'teacher-docs' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.has_role('system_admin', null)));

-- 3) Giáo viên: xem trạng thái của mình
create or replace function public.teacher_my_verification()
returns table (status text, phone text, doc_kind text, doc_paths text[], admin_note text, submitted_at timestamptz, reviewed_at timestamptz, edu_email boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_mail text;
begin
  if v_uid is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  select u.email into v_mail from auth.users u where u.id = v_uid;
  return query
  select coalesce(v.status, 'none'), v.phone, v.doc_kind, coalesce(v.doc_paths, '{}'), v.admin_note, v.submitted_at, v.reviewed_at,
         coalesce(v_mail ilike '%.edu.vn', false)
  from (select 1) d left join public.teacher_verifications v on v.user_id = v_uid;
end;
$$;
revoke all on function public.teacher_my_verification() from public, anon;
grant execute on function public.teacher_my_verification() to authenticated;

-- 4) Giáo viên: gửi hồ sơ xác minh (số điện thoại + 1–3 tệp đã tải vào thư mục của mình)
create or replace function public.teacher_submit_verification(p_phone text, p_doc_kind text, p_paths text[], p_consent boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'); v_name text; p text;
begin
  if v_uid is null or not exists (select 1 from public.user_roles where user_id = v_uid and role in ('teacher', 'school_admin')) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not coalesce(p_consent, false) then raise exception 'consent_required' using errcode = '22023'; end if;
  if v_phone ~ '^84[0-9]{9}$' then v_phone := '0' || substr(v_phone, 3); end if;
  if v_phone !~ '^0[0-9]{9}$' then raise exception 'invalid_phone' using errcode = '22023'; end if;
  if p_doc_kind not in ('phan_cong', 'the_vien_chuc', 'xac_nhan_truong', 'khac') then raise exception 'invalid_doc_kind' using errcode = '22023'; end if;
  if p_paths is null or cardinality(p_paths) not between 1 and 3 then raise exception 'invalid_files' using errcode = '22023'; end if;
  foreach p in array p_paths loop
    if p !~ ('^' || v_uid::text || '/[A-Za-z0-9._-]{1,80}$') then raise exception 'invalid_files' using errcode = '22023'; end if;
  end loop;
  if exists (select 1 from public.teacher_verifications where user_id = v_uid and status = 'verified') then
    raise exception 'already_verified' using errcode = '22023';
  end if;
  insert into public.teacher_verifications as t (user_id, phone, doc_kind, doc_paths, status, consent_at, submitted_at, admin_note, updated_at)
  values (v_uid, v_phone, p_doc_kind, p_paths, 'submitted', now(), now(), null, now())
  on conflict (user_id) do update set phone = excluded.phone, doc_kind = excluded.doc_kind, doc_paths = excluded.doc_paths,
    status = 'submitted', consent_at = now(), submitted_at = now(), admin_note = null, docs_cleared_at = null, updated_at = now();
  select display_name into v_name from public.profiles where id = v_uid;
  perform public.admin_notify('teacher_application', coalesce(v_name, 'Giáo viên') || ' gửi giấy tờ xác minh', 'Xem giấy tờ và tín hiệu rồi xác minh', '/quan-tri/duyet-giao-vien', v_uid, 'teacher_verify');
  insert into public.audit_logs (actor_id, action, target_type, target_id, reason)
  values (v_uid, 'teacher_submit_verification', 'teacher_verification', v_uid::text, p_doc_kind);
  return 'submitted';
end;
$$;
revoke all on function public.teacher_submit_verification(text, text, text[], boolean) from public, anon;
grant execute on function public.teacher_submit_verification(text, text, text[], boolean) to authenticated;

-- 5) Quản trị: danh sách giáo viên kèm tín hiệu bước 1 + hồ sơ bước 2
create or replace function public.admin_list_teacher_verifications(p_status text default null)
returns table (user_id uuid, display_name text, email text, edu_email boolean, created_at timestamptz, last_seen timestamptz,
               schools text, classes integer, students integer, students_joined integer, parents integer,
               status text, phone text, doc_kind text, doc_paths text[], admin_note text, submitted_at timestamptz, reviewed_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.admin_require();
  return query
  select p.id, p.display_name, u.email::text, coalesce(u.email ilike '%.edu.vn', false), p.created_at, ls.last_seen,
    (select string_agg(distinct sc.name, ', ') from public.user_roles ur join public.schools sc on sc.id = ur.school_id
      where ur.user_id = p.id and ur.role in ('teacher', 'school_admin')),
    (select count(*)::int from public.class_teachers ct join public.classes c on c.id = ct.class_id where ct.teacher_id = p.id and c.status = 'active' and c.kind = 'school'),
    (select count(distinct cm.student_id)::int from public.class_teachers ct join public.class_memberships cm on cm.class_id = ct.class_id and cm.status = 'active'
      join public.classes c on c.id = ct.class_id and c.status = 'active' and c.kind = 'school' where ct.teacher_id = p.id),
    -- học sinh đã tự đăng nhập ít nhất một lần (có tài khoản đăng nhập) — tín hiệu lớp thật
    (select count(distinct s.id)::int from public.class_teachers ct join public.class_memberships cm on cm.class_id = ct.class_id and cm.status = 'active'
      join public.classes c on c.id = ct.class_id and c.status = 'active' and c.kind = 'school'
      join public.students s on s.id = cm.student_id
      join public.user_last_seen sls on sls.user_id = s.user_id
      where ct.teacher_id = p.id),
    (select count(distinct l.parent_id)::int from public.class_teachers ct join public.class_memberships cm on cm.class_id = ct.class_id and cm.status = 'active'
      join public.classes c on c.id = ct.class_id and c.status = 'active' and c.kind = 'school'
      join public.parent_student_links l on l.student_id = cm.student_id and l.status = 'active'
      where ct.teacher_id = p.id),
    coalesce(v.status, 'none'), v.phone, v.doc_kind, coalesce(v.doc_paths, '{}'), v.admin_note, v.submitted_at, v.reviewed_at
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.user_last_seen ls on ls.user_id = p.id
  left join public.teacher_verifications v on v.user_id = p.id
  where exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.role in ('teacher', 'school_admin'))
    and (p_status is null or coalesce(v.status, 'none') = p_status)
  order by (coalesce(v.status, 'none') = 'submitted') desc, v.submitted_at desc nulls last, p.created_at desc
  limit 1000;
end;
$$;
revoke all on function public.admin_list_teacher_verifications(text) from public, anon;
grant execute on function public.admin_list_teacher_verifications(text) to authenticated;

-- 6) Quản trị: kết luận (verified / more_info / rejected) + ghi chú
create or replace function public.admin_review_teacher_verification(p_user uuid, p_decision text, p_note text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  perform public.admin_require();
  if p_decision not in ('verified', 'more_info', 'rejected') then raise exception 'invalid_decision' using errcode = '22023'; end if;
  if p_decision <> 'verified' and char_length(trim(coalesce(p_note, ''))) < 3 then raise exception 'note_required' using errcode = '22023'; end if;
  insert into public.teacher_verifications as t (user_id, status, admin_note, reviewed_at, reviewed_by, updated_at)
  values (p_user, p_decision, nullif(left(trim(coalesce(p_note, '')), 300), ''), now(), v_uid, now())
  on conflict (user_id) do update set status = p_decision, admin_note = nullif(left(trim(coalesce(p_note, '')), 300), ''),
    reviewed_at = now(), reviewed_by = v_uid, updated_at = now();
  insert into public.audit_logs (actor_id, action, target_type, target_id, reason)
  values (v_uid, 'admin_review_teacher_verification', 'teacher_verification', p_user::text, p_decision);
end;
$$;
revoke all on function public.admin_review_teacher_verification(uuid, text, text) from public, anon;
grant execute on function public.admin_review_teacher_verification(uuid, text, text) to authenticated;

-- 7) Quản trị: ghi nhận đã xoá giấy tờ (giao diện xoá tệp trong kho trước rồi gọi hàm này)
create or replace function public.admin_clear_teacher_docs(p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.admin_require();
  update public.teacher_verifications set doc_paths = '{}', docs_cleared_at = now(), updated_at = now() where user_id = p_user;
  insert into public.audit_logs (actor_id, action, target_type, target_id, reason)
  values (auth.uid(), 'admin_clear_teacher_docs', 'teacher_verification', p_user::text, null);
end;
$$;
revoke all on function public.admin_clear_teacher_docs(uuid) from public, anon;
grant execute on function public.admin_clear_teacher_docs(uuid) to authenticated;
