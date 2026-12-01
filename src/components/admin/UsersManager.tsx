'use client';

// Quản trị › Người dùng (12/2026): phân loại rõ Giáo viên · Phụ huynh tự đăng kí · Học sinh · Chưa phân loại · Chờ duyệt,
// thẻ số liệu, tab theo nhóm, lọc, bảng gọn có phân trang, khung chi tiết bên phải (thông tin + quyền).
// Dữ liệu: admin_list_users_v3 + admin_user_counts (migration 0086); chưa chạy thì dùng admin_list_users_v2 (0049) / hàm cũ.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight, Baby, CalendarDays, ChevronLeft, ChevronRight, Clock, Eye, GraduationCap, Mail, Plus, School, Search,
  ShieldCheck, UserCheck, UserRound, Users, X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { ago, isOnline } from '@/lib/admin/insights';
import ExportCsv from './ExportCsv';
import { createClient } from '@/lib/supabase/client';
import { errorText } from '@/lib/admin/questions';
import { useAdminUser } from './AdminContext';
import ConfirmButton from './ConfirmButton';
import '@/styles/adm.css';
import '@/styles/adu.css';

type Role = 'parent' | 'teacher' | 'school_admin' | 'system_admin' | 'student';
type UserRow = {
  user_id: string;
  email: string | null;
  display_name: string;
  created_at: string;
  roles: { role: Role; school_id: string | null; school_name: string | null }[];
  last_seen?: string | null;
  grade?: number | null;
  pending_teacher?: boolean;
  // migration 0086
  app_status?: 'pending' | 'approved' | 'rejected' | null;
  app_school?: string | null;
  app_at?: string | null;
  wants_teacher?: boolean;
  kids?: number;
  own_kids?: number;
  family_until?: string | null;
  classes?: number;
  class_students?: number;
  class_name?: string | null;
  class_kind?: string | null;
  access_reason?: 'free' | 'paid' | 'trial' | 'expired' | null;
  access_until?: string | null;
  // migration 0087: xác minh giáo viên
  verify?: 'none' | 'submitted' | 'more_info' | 'verified' | 'rejected' | null;
  edu_email?: boolean;
};
type Counts = { total: number; teachers: number; parents: number; parents_no_kids: number; students: number; pending: number; new_total: number; new_teachers: number; new_parents: number; new_students: number };
type Group = 'teacher' | 'parent' | 'student' | 'new' | 'admin';
type Tab = 'all' | Group | 'pending';
type School = { id: string; name: string };

const ROLE_LABEL: Record<Role, string> = {
  parent: 'Người lớn',
  teacher: 'Giáo viên',
  school_admin: 'Quản trị trường',
  system_admin: 'Quản trị hệ thống',
  student: 'Học sinh',
};
const GROUP: Record<Group, { label: string; icon: typeof Users }> = {
  teacher: { label: 'Giáo viên', icon: GraduationCap },
  parent: { label: 'Phụ huynh', icon: Users },
  student: { label: 'Học sinh', icon: Baby },
  new: { label: 'Chưa phân loại', icon: UserRound },
  admin: { label: 'Quản trị', icon: ShieldCheck },
};
const PAGE = 20;
const fmtDay = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
const fmtDate = (iso: string) => new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 86400_000;
const has = (u: UserRow, ...r: Role[]) => u.roles.some((x) => r.includes(x.role));

/** nhóm chính của tài khoản: quản trị > giáo viên > học sinh > phụ huynh (đã có con) > chưa phân loại */
function groupOf(u: UserRow, v3: boolean): Group {
  if (has(u, 'system_admin')) return 'admin';
  if (has(u, 'teacher', 'school_admin')) return 'teacher';
  if (has(u, 'student')) return 'student';
  if (!v3) return has(u, 'parent') ? 'parent' : 'new';
  return (u.kids ?? 0) > 0 ? 'parent' : 'new';
}

type Badge = { text: string; tone: 'ok' | 'info' | 'wait' | 'bad' | 'mute' };
function statusOf(u: UserRow, g: Group): Badge {
  if (u.pending_teacher) return { text: 'Chờ duyệt GV', tone: 'wait' };
  switch (g) {
    case 'admin': return { text: 'Hệ thống', tone: 'info' };
    case 'teacher':
      if (u.verify === 'verified') return { text: 'Đã xác minh', tone: 'ok' };
      if (u.verify === 'submitted') return { text: 'Chờ xem giấy tờ', tone: 'wait' };
      if (u.verify === 'more_info') return { text: 'Cần bổ sung giấy tờ', tone: 'wait' };
      if (u.verify === 'rejected') return { text: 'Xác minh không đạt', tone: 'bad' };
      if (u.verify === 'none') return { text: u.edu_email ? 'Email ngành · chưa xác minh' : 'Chưa xác minh', tone: u.edu_email ? 'info' : 'mute' };
      return { text: 'Đã duyệt', tone: 'ok' };
    case 'parent':
      if (u.family_until && Date.parse(u.family_until) > Date.now()) return { text: `Gói gia đình → ${fmtDay(u.family_until)}`, tone: 'ok' };
      return { text: `${u.kids ?? 0} con · chưa đóng gói`, tone: 'info' };
    case 'student':
      return u.access_reason === 'paid' ? { text: 'Đã đóng phí', tone: 'ok' }
        : u.access_reason === 'trial' ? { text: `Học thử → ${fmtDay(u.access_until)}`, tone: 'info' }
        : u.access_reason === 'expired' ? { text: 'Hết hạn học', tone: 'bad' }
        : { text: 'Đang học', tone: 'ok' };
    default:
      if (u.app_status === 'rejected') return { text: 'Đơn GV bị từ chối', tone: 'bad' };
      if (u.wants_teacher) return { text: 'Muốn làm GV · chưa gửi đơn', tone: 'wait' };
      return { text: 'Chưa thêm con', tone: 'mute' };
  }
}
function unitOf(u: UserRow, g: Group): string {
  const schools = [...new Set(u.roles.map((r) => r.school_name).filter(Boolean))].join(', ');
  if (g === 'admin') return 'Hệ thống';
  if (g === 'teacher') return [schools || 'Chưa gắn trường', u.classes ? `${u.classes} lớp · ${u.class_students ?? 0} HS` : ''].filter(Boolean).join(' · ');
  if (g === 'student') return [u.class_kind === 'family' ? 'Học tại nhà' : u.class_name ? `Lớp ${u.class_name}` : '', u.grade ? `Khối ${u.grade}` : ''].filter(Boolean).join(' · ') || '—';
  if (g === 'parent') return `${u.kids ?? 0} con${u.own_kids ? ` (${u.own_kids} tự thêm)` : ''}`;
  return u.app_school ?? '—';
}
const initials = (n: string) => n.trim().split(/\s+/).slice(-2).map((x) => x[0]).join('').toUpperCase() || '?';

export default function UsersManager() {
  const me = useAdminUser();
  const supabase = useMemo(() => createClient(), []);
  const sp = useSearchParams();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [ver, setVer] = useState<3 | 2 | 1>(3);
  const [search, setSearch] = useState(sp.get('q') ?? '');
  const [query, setQuery] = useState(sp.get('q') ?? '');
  const initTab = ({ teacher: 'teacher', parent: 'parent', student: 'student', system_admin: 'admin' } as Record<string, Tab>)[sp.get('vai') ?? ''] ?? 'all';
  const [tab, setTab] = useState<Tab>(initTab);
  const [newDays, setNewDays] = useState<number | null>(sp.get('moi') ? Number(sp.get('moi')) || 7 : null);
  const [online, setOnline] = useState(false);
  const [schoolF, setSchoolF] = useState('');
  const [sort, setSort] = useState<'new' | 'seen' | 'name'>('new');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showSchools, setShowSchools] = useState(false);
  const [newSchool, setNewSchool] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [first, { data: s }, cnt, vr] = await Promise.all([
      supabase.rpc('admin_list_users_v3', { p_search: query || null, p_new_days: newDays }),
      supabase.from('schools').select('id,name').eq('status', 'active').order('name'),
      supabase.rpc('admin_user_counts'),
      supabase.rpc('admin_list_teacher_verifications', { p_status: null }),
    ]);
    let { data: u, error } = first;
    let v: 3 | 2 | 1 = 3;
    if (error) {
      v = 2;
      ({ data: u, error } = await supabase.rpc('admin_list_users_v2', { p_search: query || null, p_role: null, p_new_days: newDays }));
      if (error) { v = 1; ({ data: u, error } = await supabase.rpc('admin_list_users', { p_search: query || null })); }
    }
    setVer(v);
    if (error) setMsg({ kind: 'error', text: errorText(error) });
    // trạng thái xác minh giáo viên (0087) ghép theo user_id
    const vmap = new Map(((vr.error ? [] : vr.data ?? []) as { user_id: string; status: UserRow['verify']; edu_email: boolean }[]).map((x) => [x.user_id, x]));
    setUsers(((u ?? []) as UserRow[]).map((x) => { const m = vmap.get(x.user_id); return m ? { ...x, verify: m.status, edu_email: m.edu_email } : x; }));
    setSchools((s ?? []) as School[]);
    setCounts(cnt.error ? null : (((cnt.data ?? []) as Counts[])[0] ?? null));
    setLoading(false);
  }, [supabase, query, newDays]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => setPage(1), [tab, query, newDays, online, schoolF, sort]);

  const rows = useMemo(() => users.map((u) => {
    const g = groupOf(u, ver === 3);
    return { u, g, st: statusOf(u, g), unit: unitOf(u, g) };
  }), [users, ver]);
  const isPending = (u: UserRow) => !!u.pending_teacher || u.verify === 'submitted';
  const tabCount = (t: Tab) => (t === 'all' ? rows.length : t === 'pending' ? rows.filter((r) => isPending(r.u)).length : rows.filter((r) => r.g === t).length);
  const filtered = useMemo(() => {
    const out = rows.filter((r) => (tab === 'all' ? true : tab === 'pending' ? isPending(r.u) : r.g === tab))
      .filter((r) => !online || isOnline(r.u.last_seen ?? null))
      .filter((r) => !schoolF || r.u.roles.some((x) => x.school_id === schoolF));
    out.sort((a, b) => sort === 'name' ? a.u.display_name.localeCompare(b.u.display_name, 'vi')
      : sort === 'seen' ? (b.u.last_seen ?? '').localeCompare(a.u.last_seen ?? '')
      : b.u.created_at.localeCompare(a.u.created_at));
    return out;
  }, [rows, tab, online, schoolF, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice((page - 1) * PAGE, page * PAGE);
  const pickedRow = rows.find((r) => r.u.user_id === picked) ?? null;

  const setRole = async (userId: string, role: Role, schoolId: string | null, grant: boolean) => {
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.rpc('admin_set_role', { p_user: userId, p_role: role, p_school: schoolId, p_grant: grant });
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: errorText(error) });
    setMsg({ kind: 'ok', text: grant ? `Đã cấp vai trò ${ROLE_LABEL[role]}.` : `Đã gỡ vai trò ${ROLE_LABEL[role]}.` });
    void load();
  };

  const addSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newSchool.trim().length < 2) return;
    setBusy(true);
    const { error } = await supabase.from('schools').insert({ name: newSchool.trim() });
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: errorText(error) });
    setNewSchool('');
    setMsg({ kind: 'ok', text: 'Đã thêm trường.' });
    void load();
  };

  if (!me.isAdmin) return <p className="adm-alert is-error">Chỉ quản trị hệ thống mới xem được trang này.</p>;

  const c = counts;
  const TABS: Tab[] = ['all', 'teacher', 'parent', 'student', 'new', 'pending'];
  const tabLabel = (t: Tab) => (t === 'all' ? 'Tất cả' : t === 'pending' ? 'Chờ duyệt' : GROUP[t].label);

  return (
    <div className="adu">
      {/* ① Thẻ số liệu */}
      <ul className="adu-stats" aria-label="Số liệu người dùng">
        <li className="is-blue"><span className="adu-stat-ic" aria-hidden="true"><Users /></span><div><small>Tổng người dùng</small><b>{c?.total ?? rows.length}</b>{c && c.new_total > 0 && <em>+{c.new_total} mới 7 ngày</em>}</div></li>
        <li className="is-violet"><span className="adu-stat-ic" aria-hidden="true"><GraduationCap /></span><div><small>Giáo viên</small><b>{c?.teachers ?? tabCount('teacher')}</b>{c && c.new_teachers > 0 && <em>+{c.new_teachers} mới</em>}</div></li>
        <li className="is-sky"><span className="adu-stat-ic" aria-hidden="true"><Users /></span><div><small>Phụ huynh tự đăng kí</small><b>{c?.parents ?? tabCount('parent')}</b>{c && <em className="is-mute">+{c.parents_no_kids} chưa thêm con</em>}</div></li>
        <li className="is-green"><span className="adu-stat-ic" aria-hidden="true"><Baby /></span><div><small>Học sinh</small><b>{c?.students ?? tabCount('student')}</b>{c && c.new_students > 0 && <em>+{c.new_students} mới</em>}</div></li>
        <li className="is-amber"><span className="adu-stat-ic" aria-hidden="true"><UserCheck /></span><div><small>Chờ duyệt / xác minh GV</small><b>{Math.max(c?.pending ?? 0, tabCount('pending'))}</b><Link href="/quan-tri/duyet-giao-vien" className="adu-stat-go">Xem ngay <ArrowRight aria-hidden="true" /></Link></div></li>
      </ul>

      <div className="adu-head">
        <div>
          <h1>Quản lý người dùng</h1>
          <p>Giáo viên cần được duyệt và gắn trường mới soạn bài, quản lý lớp. Phụ huynh tự đăng kí bằng email quản lý con và gói gia đình riêng.</p>
        </div>
        <div className="adu-head-acts">
          <button type="button" className="adm-btn is-ghost" aria-expanded={showSchools} onClick={() => setShowSchools((v) => !v)}><School size={16} aria-hidden="true" /> Trường ({schools.length})</button>
          <ExportCsv name="nguoi-dung" rows={[['Tên', 'Email', 'Nhóm', 'Trạng thái', 'Lớp / Đơn vị', 'Vai trò', 'Đăng ký', 'Lần cuối truy cập'],
            ...filtered.map(({ u, g, st, unit }) => [u.display_name, u.email ?? '', GROUP[g].label, st.text, unit, u.roles.map((r) => ROLE_LABEL[r.role]).join(' / '), fmtDate(u.created_at), u.last_seen ? fmtDate(u.last_seen) : ''])]} />
        </div>
      </div>

      {msg && <p className={`adm-alert ${msg.kind === 'ok' ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}
      {ver < 3 && <p className="adm-alert is-warn">Chạy <code>supabase/migrations/0086_admin_users_v3.sql</code> (cần 0085) để phân biệt phụ huynh có con / chưa thêm con, xem lớp, học phí, đơn giáo viên và số liệu đầy đủ.</p>}

      {showSchools && (
        <section className="adm-card">
          <div className="adm-card-head"><h2>Trường ({schools.length})</h2></div>
          <div className="adm-chips">
            {schools.map((s) => <span key={s.id} className="adm-tag is-soft">{s.name}</span>)}
            {schools.length === 0 && <span className="adm-muted">Chưa có trường nào. Cần có trường trước khi cấp quyền giáo viên.</span>}
          </div>
          <form className="adm-search" onSubmit={addSchool}>
            <input value={newSchool} maxLength={180} onChange={(e) => setNewSchool(e.target.value)} placeholder="Tên trường mới, ví dụ Trường Tiểu học Thử nghiệm" aria-label="Tên trường mới" />
            <button type="submit" className="adm-btn" disabled={busy || newSchool.trim().length < 2}><Plus size={16} aria-hidden="true" /> Thêm trường</button>
          </form>
        </section>
      )}

      {/* ② Tab theo nhóm */}
      <div className="adu-tabs" role="tablist" aria-label="Nhóm người dùng">
        {TABS.map((t) => {
          const Ic = t === 'all' ? Users : t === 'pending' ? Clock : GROUP[t].icon;
          return (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'is-on' : undefined} onClick={() => setTab(t)}>
              <Ic aria-hidden="true" /> {tabLabel(t)} <span>{tabCount(t)}</span>
            </button>
          );
        })}
      </div>

      <div className={`adu-layout${pickedRow ? ' has-detail' : ''}`}>
        <section className="adu-card">
          {/* ③ Lọc */}
          <div className="adu-filters">
            <form className="adu-search" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); }}>
              <Search aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tên, email…" aria-label="Tìm người dùng" />
            </form>
            {tab === 'teacher' && schools.length > 0 && (
              <select value={schoolF} onChange={(e) => setSchoolF(e.target.value)} aria-label="Lọc theo trường">
                <option value="">Trường: tất cả</option>
                {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sắp xếp">
              <option value="new">Mới đăng ký</option>
              <option value="seen">Hoạt động gần đây</option>
              <option value="name">Tên A–Z</option>
            </select>
            <button type="button" className="adu-chip" aria-pressed={newDays !== null} onClick={() => setNewDays((d) => (d === null ? 7 : null))}>Mới 7 ngày</button>
            <button type="button" className="adu-chip" aria-pressed={online} onClick={() => setOnline((v) => !v)}><i className="adu-dot" aria-hidden="true" /> Đang online</button>
          </div>

          {/* ④ Bảng */}
          <div className="adu-table-wrap">
            <table className="adu-table">
              <thead>
                <tr>
                  <th scope="col">Người dùng</th>
                  <th scope="col">Nhóm</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col" className="adu-hide-md">Lớp / Đơn vị</th>
                  <th scope="col" className="adu-hide-sm">Đăng ký</th>
                  <th scope="col" className="adu-hide-sm">Hoạt động</th>
                  <th scope="col"><span className="sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ u, g, st, unit }) => (
                  <tr key={u.user_id} className={picked === u.user_id ? 'is-picked' : undefined} onClick={(e) => { if (!(e.target as HTMLElement).closest('button, a, select')) setPicked(u.user_id); }}>
                    <td>
                      <div className="adu-user">
                        <span className={`adu-av is-${g}`} aria-hidden="true">{initials(u.display_name)}</span>
                        <span className="adu-user-tx">
                          <b>{u.display_name}{isNew(u.created_at) && <em className="adu-new">mới</em>}</b>
                          <small>{u.email}</small>
                        </span>
                      </div>
                    </td>
                    <td><span className={`adu-role is-${g}`}>{GROUP[g].label}</span></td>
                    <td><span className={`adu-st is-${st.tone}`}>{st.text}</span></td>
                    <td className="adu-hide-md adu-unit">{unit}</td>
                    <td className="adu-hide-sm adu-muted" title={fmtDate(u.created_at)}>{fmtDay(u.created_at)}</td>
                    <td className="adu-hide-sm">{isOnline(u.last_seen ?? null) ? <span className="adu-online">● online</span> : <span className="adu-muted">{u.last_seen ? ago(u.last_seen) : '—'}</span>}</td>
                    <td><button type="button" className="adu-icon" onClick={() => setPicked(u.user_id)} aria-label={`Xem ${u.display_name}`} title="Xem chi tiết"><Eye aria-hidden="true" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && filtered.length === 0 && <p className="adu-empty">Không có người dùng nào trong nhóm này.</p>}
            {loading && <p className="adu-empty">Đang tải…</p>}
          </div>

          {/* ⑤ Phân trang */}
          <div className="adu-foot">
            <span className="adu-muted">Hiển thị {filtered.length ? (page - 1) * PAGE + 1 : 0}–{Math.min(page * PAGE, filtered.length)} trong {filtered.length}{users.length >= 3000 ? '+' : ''}</span>
            <div className="adu-pages">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} aria-label="Trang trước"><ChevronLeft aria-hidden="true" /></button>
              {pageList(page, pages).map((p, i) => p === 0
                ? <span key={`g${i}`}>…</span>
                : <button key={p} type="button" className={p === page ? 'is-on' : undefined} aria-current={p === page ? 'page' : undefined} onClick={() => setPage(p)}>{p}</button>)}
              <button type="button" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages} aria-label="Trang sau"><ChevronRight aria-hidden="true" /></button>
            </div>
          </div>
        </section>

        {pickedRow && <UserDetail row={pickedRow} meId={me.userId} schools={schools} busy={busy} onClose={() => setPicked(null)} onRole={setRole} />}
      </div>
    </div>
  );
}

function pageList(cur: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const s = new Set([1, 2, cur - 1, cur, cur + 1, total - 1, total].filter((x) => x >= 1 && x <= total));
  const arr = [...s].sort((a, b) => a - b);
  const out: number[] = [];
  arr.forEach((x, i) => { if (i && x - arr[i - 1] > 1) out.push(0); out.push(x); });
  return out;
}

/** Khung chi tiết bên phải (máy hẹp: khung nổi) */
function UserDetail({ row, meId, schools, busy, onClose, onRole }: {
  row: { u: UserRow; g: Group; st: Badge; unit: string }; meId: string; schools: School[]; busy: boolean;
  onClose: () => void; onRole: (userId: string, role: Role, schoolId: string | null, grant: boolean) => void;
}) {
  const { u, g, st, unit } = row;
  const [view, setView] = useState<'info' | 'roles'>('info');
  const [granting, setGranting] = useState(false);
  useEffect(() => { setView('info'); setGranting(false); }, [u.user_id]);
  return (
    <>
      <button type="button" className="adu-backdrop" aria-label="Đóng chi tiết" onClick={onClose} />
      <aside className="adu-card adu-detail" aria-label={`Chi tiết ${u.display_name}`}>
        <div className="adu-detail-hd">
          <h2>Chi tiết người dùng</h2>
          <button type="button" className="adu-icon" onClick={onClose} aria-label="Đóng"><X aria-hidden="true" /></button>
        </div>
        <div className="adu-who">
          <span className={`adu-av is-big is-${g}`} aria-hidden="true">{initials(u.display_name)}</span>
          <div>
            <b>{u.display_name}</b>
            <div className="adu-who-tags"><span className={`adu-role is-${g}`}>{GROUP[g].label}</span><span className={`adu-st is-${st.tone}`}>{st.text}</span></div>
            <small className="adu-muted">ID: {u.user_id.slice(0, 8)}</small>
          </div>
        </div>
        <div className="adu-dtabs" role="tablist">
          <button type="button" role="tab" aria-selected={view === 'info'} className={view === 'info' ? 'is-on' : undefined} onClick={() => setView('info')}>Thông tin</button>
          <button type="button" role="tab" aria-selected={view === 'roles'} className={view === 'roles' ? 'is-on' : undefined} onClick={() => setView('roles')}>Quyền ({u.roles.length})</button>
        </div>
        {view === 'info' ? (
          <ul className="adu-info">
            <li><Mail aria-hidden="true" /> <span>{u.email ?? '—'}</span></li>
            <li><School aria-hidden="true" /> <span>{unit}</span></li>
            <li><CalendarDays aria-hidden="true" /> <span>Đăng ký: {fmtDate(u.created_at)}</span></li>
            <li><Clock aria-hidden="true" /> <span>Lần cuối: {u.last_seen ? `${fmtDate(u.last_seen)} (${ago(u.last_seen)})` : 'chưa ghi nhận'}</span></li>
            {g === 'parent' && <li><Users aria-hidden="true" /> <span>{u.kids ?? 0} con đã liên kết{u.own_kids ? `, ${u.own_kids} con ba mẹ tự thêm` : ''} · Gói gia đình: {u.family_until && Date.parse(u.family_until) > Date.now() ? `đến ${fmtDay(u.family_until)}` : 'chưa đóng'}</span></li>}
            {g === 'student' && <li><ShieldCheck aria-hidden="true" /> <span>Học phí: {st.text}</span></li>}
            {(u.app_status || u.pending_teacher) && (
              <li className="adu-app">
                <UserCheck aria-hidden="true" />
                <span>Đơn xin quyền giáo viên: <b>{u.app_status === 'approved' ? 'đã duyệt' : u.app_status === 'rejected' ? 'bị từ chối' : 'đang chờ duyệt'}</b>{u.app_school ? ` · ${u.app_school}` : ''}{u.app_at ? ` · ${fmtDay(u.app_at)}` : ''}
                  {u.pending_teacher && <> · <Link href="/quan-tri/duyet-giao-vien" className="adm-link">Duyệt ngay →</Link></>}</span>
              </li>
            )}
            {u.wants_teacher && !u.app_status && <li><UserCheck aria-hidden="true" /> <span>Đăng kí với ý muốn làm giáo viên nhưng chưa gửi đơn.</span></li>}
          </ul>
        ) : (
          <div className="adu-roles">
            {u.roles.length === 0 && <p className="adu-muted">Chưa có vai trò nào.</p>}
            {u.roles.map((r) => (
              <span key={`${r.role}-${r.school_id}`} className={`adm-role is-${r.role}`}>
                {ROLE_LABEL[r.role]}{r.school_name ? ` · ${r.school_name}` : ''}
                {!(r.role === 'system_admin' && u.user_id === meId) && (
                  <ConfirmButton className="adm-role-x" confirmLabel="Gỡ?" disabled={busy} onConfirm={() => onRole(u.user_id, r.role, r.school_id, false)}>
                    <X size={14} aria-label={`Gỡ vai trò ${ROLE_LABEL[r.role]}`} />
                  </ConfirmButton>
                )}
              </span>
            ))}
            {granting
              ? <GrantForm schools={schools} busy={busy} onCancel={() => setGranting(false)} onGrant={(role, school) => { onRole(u.user_id, role, school, true); setGranting(false); }} />
              : <button type="button" className="adm-btn" onClick={() => setGranting(true)}><Plus size={16} aria-hidden="true" /> Cấp quyền</button>}
          </div>
        )}
        <div className="adu-detail-ft">
          {u.pending_teacher && <Link href="/quan-tri/duyet-giao-vien" className="adm-btn is-primary"><UserCheck size={16} aria-hidden="true" /> Duyệt giáo viên</Link>}
          {view === 'info' && <button type="button" className="adm-btn is-ghost" onClick={() => { setView('roles'); setGranting(true); }}><Plus size={16} aria-hidden="true" /> Cấp quyền</button>}
        </div>
      </aside>
    </>
  );
}

function GrantForm({ schools, busy, onGrant, onCancel }: { schools: School[]; busy: boolean; onGrant: (role: Role, school: string | null) => void; onCancel: () => void }) {
  const [role, setRole] = useState<Role>('teacher');
  const [school, setSchool] = useState(schools[0]?.id ?? '');
  const needsSchool = role === 'teacher' || role === 'school_admin';
  return (
    <div className="adm-grant">
      <select value={role} onChange={(e) => setRole(e.target.value as Role)} aria-label="Vai trò">
        <option value="teacher">Giáo viên</option>
        <option value="school_admin">Quản trị trường</option>
        <option value="system_admin">Quản trị hệ thống</option>
      </select>
      {needsSchool && (
        <select value={school} onChange={(e) => setSchool(e.target.value)} aria-label="Trường">
          {schools.length === 0 && <option value="">Chưa có trường</option>}
          {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}
      <button type="button" className="adm-btn is-primary" disabled={busy || (needsSchool && !school)} onClick={() => onGrant(role, needsSchool ? school : null)}>Cấp</button>
      <button type="button" className="adm-btn is-ghost" onClick={onCancel}>Hủy</button>
    </div>
  );
}
