-- 0086: Quản trị › Người dùng — danh sách đủ thông tin để phân loại và kiểm duyệt (12/2026).
-- Cần đã chạy 0008, 0047, 0049, 0085. Chỉ ĐỌC dữ liệu (không đổi bảng). Chạy lại an toàn.
--  * Phân biệt: giáo viên (vai trò teacher / đơn xin quyền), phụ huynh tự đăng kí bằng email (số con, gói gia đình),
--    người lớn chưa phân loại, học sinh (lớp đang học, tình trạng học phí), quản trị.
--  * Đếm tổng theo nhóm cho các thẻ số liệu (không bị giới hạn bởi số dòng trả về).

create or replace function public.admin_list_users_v3(p_search text default null, p_new_days integer default null)
returns table (
  user_id uuid, email text, display_name text, created_at timestamptz, roles jsonb, last_seen timestamptz,
  grade smallint, pending_teacher boolean, app_status text, app_school text, app_at timestamptz, wants_teacher boolean,
  kids integer, own_kids integer, family_until timestamptz, classes integer, class_students integer,
  class_name text, class_kind text, access_reason text, access_until timestamptz, profile_status text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_require();
  return query
  select p.id, u.email::text, p.display_name, p.created_at,
    coalesce((select jsonb_agg(jsonb_build_object('role', ur.role, 'school_id', ur.school_id, 'school_name', sc.name) order by ur.role)
              from public.user_roles ur left join public.schools sc on sc.id = ur.school_id where ur.user_id = p.id), '[]'::jsonb),
    ls.last_seen,
    st.grade,
    exists (select 1 from public.teacher_applications ta where ta.user_id = p.id and ta.status = 'pending'),
    ap.status::text, ap.school_name, ap.created_at,
    coalesce((u.raw_user_meta_data ->> 'wants_teacher')::boolean, false),
    (select count(*)::int from public.parent_student_links l where l.parent_id = p.id and l.status = 'active'),
    (select count(*)::int from public.parent_student_links l join public.students s2 on s2.id = l.student_id
      where l.parent_id = p.id and l.status = 'active' and s2.created_by = p.id and s2.status = 'active'
        and s2.school_id = 'f0000000-0000-4000-8000-000000000001'::uuid),
    (select fs.paid_until from public.family_subscriptions fs where fs.parent_id = p.id),
    (select count(*)::int from public.class_teachers ct join public.classes c on c.id = ct.class_id where ct.teacher_id = p.id and c.status = 'active' and c.kind = 'school'),
    (select count(distinct cm.student_id)::int from public.class_teachers ct join public.classes c on c.id = ct.class_id
       join public.class_memberships cm on cm.class_id = c.id and cm.status = 'active'
      where ct.teacher_id = p.id and c.status = 'active' and c.kind = 'school'),
    cl.name, cl.kind,
    ba.reason, ba.until,
    p.status::text
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.user_last_seen ls on ls.user_id = p.id
  left join lateral (select s.id, s.grade from public.students s where s.user_id = p.id and s.status = 'active' limit 1) st on true
  left join lateral (select ta.status, ta.school_name, ta.created_at from public.teacher_applications ta where ta.user_id = p.id order by ta.created_at desc limit 1) ap on true
  left join lateral (select c.name, c.kind from public.class_memberships cm join public.classes c on c.id = cm.class_id
                      where cm.student_id = st.id and cm.status = 'active' and c.status = 'active'
                      order by (c.kind = 'school') desc, cm.joined_at desc limit 1) cl on true
  left join lateral (select a.reason, a.until from public.billing_access(st.id) a where st.id is not null) ba on true
  where (p_search is null or btrim(p_search) = '' or u.email ilike '%' || btrim(p_search) || '%' or p.display_name ilike '%' || btrim(p_search) || '%')
    and (p_new_days is null or p.created_at >= now() - make_interval(days => p_new_days))
  order by p.created_at desc
  limit 3000;
end;
$$;
revoke all on function public.admin_list_users_v3(text, integer) from public, anon;
grant execute on function public.admin_list_users_v3(text, integer) to authenticated;

-- Đếm theo nhóm cho thẻ số liệu: tổng, giáo viên, phụ huynh (có con / chưa thêm con), học sinh, chờ duyệt; kèm số mới 7 ngày
create or replace function public.admin_user_counts()
returns table (total integer, teachers integer, parents integer, parents_no_kids integer, students integer, pending integer,
               new_total integer, new_teachers integer, new_parents integer, new_students integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_require();
  return query
  with base as (
    select p.id, p.created_at >= now() - interval '7 days' as is_new,
      exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.role in ('teacher', 'school_admin')) as is_teacher,
      exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.role = 'student') as is_student,
      exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.role = 'system_admin') as is_admin,
      exists (select 1 from public.parent_student_links l where l.parent_id = p.id and l.status = 'active') as has_kids
    from public.profiles p
  )
  select count(*)::int,
    count(*) filter (where is_teacher)::int,
    count(*) filter (where not is_teacher and not is_student and not is_admin and has_kids)::int,
    count(*) filter (where not is_teacher and not is_student and not is_admin and not has_kids)::int,
    count(*) filter (where is_student)::int,
    (select count(*)::int from public.teacher_applications ta where ta.status = 'pending'),
    count(*) filter (where is_new)::int,
    count(*) filter (where is_new and is_teacher)::int,
    count(*) filter (where is_new and not is_teacher and not is_student and not is_admin and has_kids)::int,
    count(*) filter (where is_new and is_student)::int
  from base;
end;
$$;
revoke all on function public.admin_user_counts() from public, anon;
grant execute on function public.admin_user_counts() to authenticated;
