-- EduChain Kids: thư viện tài liệu Studio (phiếu bài tập + đề kiểm tra)
-- Lưu song song dữ liệu nguồn và bản thiết kế để mở lại đúng trạng thái đã chỉnh sửa.
create table if not exists public.teacher_worksheet_documents (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('worksheet', 'exam')),
  title text not null check (char_length(trim(title)) between 1 and 200),
  subject text not null check (subject in ('toan', 'tieng-viet', 'tieng-anh')),
  grade smallint not null check (grade between 1 and 5),
  topic text not null default '',
  source_data jsonb not null default '{}'::jsonb check (jsonb_typeof(source_data) = 'object'),
  studio_data jsonb not null check (jsonb_typeof(studio_data) = 'object' and pg_column_size(studio_data) < 1500000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists teacher_worksheet_documents_class_idx
  on public.teacher_worksheet_documents (class_id, document_type, updated_at desc);
create index if not exists teacher_worksheet_documents_teacher_idx
  on public.teacher_worksheet_documents (teacher_id, updated_at desc);
alter table public.teacher_worksheet_documents enable row level security;
revoke all on table public.teacher_worksheet_documents from anon, authenticated;
grant select, insert, update, delete on public.teacher_worksheet_documents to service_role;

create or replace function public.teacher_list_worksheet_documents(p_class uuid, p_type text default null)
returns table (id uuid, document_type text, title text, subject text, grade smallint, topic text, created_at timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.teaches_class(p_class) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_type is not null and p_type not in ('worksheet', 'exam') then
    raise exception 'invalid_document_type' using errcode = '22023';
  end if;
  return query
    select d.id, d.document_type, d.title, d.subject, d.grade, d.topic, d.created_at, d.updated_at
    from public.teacher_worksheet_documents d
    where d.class_id = p_class and (p_type is null or d.document_type = p_type)
    order by d.updated_at desc limit 200;
end;
$$;
revoke all on function public.teacher_list_worksheet_documents(uuid, text) from public, anon;
grant execute on function public.teacher_list_worksheet_documents(uuid, text) to authenticated;

create or replace function public.teacher_get_worksheet_document(p_id uuid)
returns table (id uuid, class_id uuid, document_type text, title text, subject text, grade smallint, topic text, source_data jsonb, studio_data jsonb, created_at timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
declare v_class uuid;
begin
  select d.class_id into v_class from public.teacher_worksheet_documents d where d.id = p_id;
  if auth.uid() is null or v_class is null or not public.teaches_class(v_class) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return query select d.id, d.class_id, d.document_type, d.title, d.subject, d.grade, d.topic, d.source_data, d.studio_data, d.created_at, d.updated_at
    from public.teacher_worksheet_documents d where d.id = p_id;
end;
$$;
revoke all on function public.teacher_get_worksheet_document(uuid) from public, anon;
grant execute on function public.teacher_get_worksheet_document(uuid) to authenticated;

create or replace function public.teacher_save_worksheet_document(
  p_class uuid, p_id uuid, p_type text, p_title text, p_subject text, p_grade smallint,
  p_topic text, p_source_data jsonb, p_studio_data jsonb
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null or not public.teaches_class(p_class) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_type not in ('worksheet', 'exam') or p_subject not in ('toan', 'tieng-viet', 'tieng-anh')
     or p_grade not between 1 and 5 or char_length(trim(p_title)) not between 1 and 200
     or jsonb_typeof(p_source_data) <> 'object' or jsonb_typeof(p_studio_data) <> 'object'
     or pg_column_size(p_studio_data) >= 1500000 then
    raise exception 'invalid_document' using errcode = '22023';
  end if;
  if p_id is null then
    if (select count(*) from public.teacher_worksheet_documents where class_id = p_class and teacher_id = v_uid) >= 300 then
      raise exception 'too_many_documents' using errcode = '54000';
    end if;
    insert into public.teacher_worksheet_documents(class_id, teacher_id, document_type, title, subject, grade, topic, source_data, studio_data)
    values (p_class, v_uid, p_type, trim(p_title), p_subject, p_grade, coalesce(p_topic, ''), p_source_data, p_studio_data)
    returning id into v_id;
  else
    update public.teacher_worksheet_documents d
      set title = trim(p_title), subject = p_subject, grade = p_grade, topic = coalesce(p_topic, ''),
          source_data = p_source_data, studio_data = p_studio_data, updated_at = now()
      where d.id = p_id and d.class_id = p_class and d.teacher_id = v_uid and d.document_type = p_type
      returning d.id into v_id;
    if v_id is null then raise exception 'not_found' using errcode = '22023'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.teacher_save_worksheet_document(uuid, uuid, text, text, text, smallint, text, jsonb, jsonb) from public, anon;
grant execute on function public.teacher_save_worksheet_document(uuid, uuid, text, text, text, smallint, text, jsonb, jsonb) to authenticated;

create or replace function public.teacher_delete_worksheet_document(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_class uuid; v_uid uuid := auth.uid();
begin
  select d.class_id into v_class from public.teacher_worksheet_documents d
    where d.id = p_id and d.teacher_id = v_uid;
  if v_uid is null or v_class is null or not public.teaches_class(v_class) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.teacher_worksheet_documents where id = p_id and teacher_id = v_uid;
end;
$$;
revoke all on function public.teacher_delete_worksheet_document(uuid) from public, anon;
grant execute on function public.teacher_delete_worksheet_document(uuid) to authenticated;
