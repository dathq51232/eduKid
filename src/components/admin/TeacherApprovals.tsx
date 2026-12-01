'use client';

// Quản trị › Duyệt giáo viên (12/2026):
//  1) Đơn xin quyền giáo viên đang chờ (luồng cũ, hiếm vì giáo viên đăng ký được dùng ngay từ 0019).
//  2) XÁC MINH GIÁO VIÊN (migration 0087): tín hiệu tự động (email ngành, số điện thoại, lớp, học sinh đã đăng nhập,
//     phụ huynh liên kết) + giấy tờ trong kho riêng tư → Đã xác minh / Cần bổ sung / Từ chối.
//     Có kết luận Xác minh / Từ chối thì xoá giấy tờ khỏi kho ngay (admin_clear_teacher_docs ghi nhận).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Check, FileText, Mail, Phone, School, Users, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ago } from '@/lib/admin/insights';
import { useAdminUser } from './AdminContext';
import '@/styles/adm.css';
import '@/styles/adu.css';

type App = { id: string; user_id: string; display_name: string; email: string | null; school_name: string; note: string | null; created_at: string };
type School = { id: string; name: string };
type VStatus = 'none' | 'submitted' | 'more_info' | 'verified' | 'rejected';
type Ver = {
  user_id: string; display_name: string; email: string | null; edu_email: boolean; created_at: string; last_seen: string | null;
  schools: string | null; classes: number; students: number; students_joined: number; parents: number;
  status: VStatus; phone: string | null; doc_kind: string | null; doc_paths: string[]; admin_note: string | null; submitted_at: string | null; reviewed_at: string | null;
};
const TABS: { v: VStatus; label: string }[] = [
  { v: 'submitted', label: 'Chờ xem giấy tờ' }, { v: 'more_info', label: 'Cần bổ sung' }, { v: 'none', label: 'Chưa gửi' },
  { v: 'verified', label: 'Đã xác minh' }, { v: 'rejected', label: 'Từ chối' },
];
const DOC: Record<string, string> = { phan_cong: 'Quyết định phân công / tiếp nhận', the_vien_chuc: 'Thẻ viên chức / công chức', xac_nhan_truong: 'Giấy xác nhận của nhà trường', khac: 'Giấy tờ khác' };
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
/** số tín hiệu bước 1 đạt / 5 */
const signals = (v: Ver) => [v.edu_email, !!v.phone, v.classes > 0, v.students_joined >= 5, v.parents > 0];

export default function TeacherApprovals() {
  const me = useAdminUser();
  const supabase = useMemo(() => createClient(), []);
  const [apps, setApps] = useState<App[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [vers, setVers] = useState<Ver[] | null>(null);
  const [tab, setTab] = useState<VStatus>('submitted');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data, error }, { data: sc }, vr] = await Promise.all([
      supabase.rpc('admin_list_teacher_applications', { p_status: 'pending' }),
      supabase.from('schools').select('id, name').order('name'),
      supabase.rpc('admin_list_teacher_verifications', { p_status: null }),
    ]);
    if (error) setMsg({ kind: 'error', text: 'Không tải được danh sách (chỉ quản trị hệ thống xem được).' });
    setApps((data ?? []) as App[]);
    setSchools((sc ?? []) as School[]);
    setVers(vr.error ? null : ((vr.data ?? []) as Ver[]));
  }, [supabase]);
  useEffect(() => { void load(); }, [load]);

  const review = async (a: App, approve: boolean) => {
    setBusy(true);
    setMsg(null);
    const school = pick[a.id] || null;
    const { error } = await supabase.rpc('review_teacher_application', { p_application: a.id, p_approve: approve, p_school: approve ? school : null });
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: 'Chưa thực hiện được.' });
    setMsg({ kind: 'ok', text: approve ? `Đã duyệt ${a.display_name} làm giáo viên.` : `Đã từ chối yêu cầu của ${a.display_name}.` });
    void load();
  };

  const openDoc = async (path: string) => {
    const { data, error } = await supabase.storage.from('teacher-docs').createSignedUrl(path, 120);
    if (error || !data) return setMsg({ kind: 'error', text: 'Không mở được tệp (có thể đã bị xoá).' });
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const decide = async (v: Ver, decision: 'verified' | 'more_info' | 'rejected') => {
    const note = (notes[v.user_id] ?? '').trim();
    if (decision !== 'verified' && note.length < 3) return setMsg({ kind: 'error', text: 'Ghi lý do (ít nhất vài chữ) để giáo viên biết cần làm gì.' });
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.rpc('admin_review_teacher_verification', { p_user: v.user_id, p_decision: decision, p_note: note || null });
    if (error) { setBusy(false); return setMsg({ kind: 'error', text: 'Chưa lưu được kết luận.' }); }
    // có kết luận cuối (xác minh / từ chối): xoá giấy tờ ngay khỏi kho riêng tư
    let cleared = false;
    if (decision !== 'more_info' && v.doc_paths.length) {
      const { error: rmErr } = await supabase.storage.from('teacher-docs').remove(v.doc_paths);
      if (!rmErr) { await supabase.rpc('admin_clear_teacher_docs', { p_user: v.user_id }); cleared = true; }
    }
    setBusy(false);
    setMsg({ kind: 'ok', text: `${v.display_name}: ${decision === 'verified' ? 'đã xác minh' : decision === 'more_info' ? 'đã yêu cầu bổ sung' : 'đã từ chối'}${cleared ? ' · giấy tờ đã được xoá' : ''}.` });
    void load();
  };

  if (!me.isAdmin) return <p className="adm-alert is-warn">Chỉ quản trị hệ thống duyệt được giáo viên.</p>;

  const count = (s: VStatus) => (vers ?? []).filter((v) => v.status === s).length;
  const list = (vers ?? []).filter((v) => v.status === tab);

  return (
    <div className="adu">
      <div className="adu-head">
        <div>
          <h1>Duyệt &amp; xác minh giáo viên</h1>
          <p>Giáo viên đăng ký được dùng ngay (dùng thử). Xác minh dựa trên tín hiệu tự động và giấy tờ; tài khoản đã xác minh mới nên mở gói lớp đầy đủ và phí cộng tác.</p>
        </div>
      </div>
      {msg && <p className={`adm-alert ${msg.kind === 'ok' ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}

      {apps.length > 0 && (
        <section className="adu-card">
          <h2 className="adu-vf-h">Đơn xin quyền giáo viên đang chờ ({apps.length})</h2>
          <div className="adu-table-wrap">
            <table className="adu-table">
              <thead><tr><th>Người gửi</th><th>Trường khai báo</th><th>Ghi chú</th><th>Gán vào trường</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.display_name}</strong><br /><small className="adu-muted">{a.email}</small></td>
                    <td>{a.school_name}</td>
                    <td>{a.note ?? '—'}</td>
                    <td>
                      <select value={pick[a.id] ?? ''} onChange={(e) => setPick({ ...pick, [a.id]: e.target.value })} aria-label="Trường">
                        <option value="">Tạo trường mới theo tên khai báo</option>
                        {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </td>
                    <td className="adm-row-actions">
                      <button type="button" className="adm-btn is-primary" disabled={busy} onClick={() => review(a, true)}><Check size={16} aria-hidden="true" /> Duyệt</button>
                      <button type="button" className="adm-btn is-ghost" disabled={busy} onClick={() => review(a, false)}><X size={16} aria-hidden="true" /> Từ chối</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {vers === null ? (
        <p className="adm-alert is-warn">Chạy <code>supabase/migrations/0087_teacher_verification.sql</code> để bật xác minh giáo viên (tín hiệu tự động + giấy tờ).</p>
      ) : (
        <>
          <div className="adu-tabs" role="tablist" aria-label="Trạng thái xác minh">
            {TABS.map((t) => (
              <button key={t.v} type="button" role="tab" aria-selected={tab === t.v} className={tab === t.v ? 'is-on' : undefined} onClick={() => setTab(t.v)}>
                {t.label} <span>{count(t.v)}</span>
              </button>
            ))}
          </div>
          {list.length === 0 && <p className="adu-empty adu-card">Không có giáo viên nào ở mục này.</p>}
          <div className="adu-vf-list">
            {list.map((v) => {
              const sg = signals(v);
              return (
                <article key={v.user_id} className="adu-card adu-vf">
                  <header className="adu-vf-hd">
                    <span className="adu-av is-teacher" aria-hidden="true">{v.display_name.trim().split(/\s+/).slice(-2).map((x) => x[0]).join('').toUpperCase()}</span>
                    <div>
                      <b>{v.display_name}</b>
                      <small className="adu-muted">{v.email} · đăng ký {ago(v.created_at)}{v.last_seen ? ` · vào ${ago(v.last_seen)}` : ''}</small>
                    </div>
                    <span className={`adu-st ${sg.filter(Boolean).length >= 3 ? 'is-ok' : sg.filter(Boolean).length >= 2 ? 'is-wait' : 'is-mute'}`}>{sg.filter(Boolean).length}/5 tín hiệu</span>
                  </header>
                  <ul className="adu-vf-sig">
                    <li className={v.edu_email ? 'is-ok' : undefined}><Mail aria-hidden="true" /> {v.edu_email ? 'Email ngành (.edu.vn)' : 'Email thường'}</li>
                    <li className={v.phone ? 'is-ok' : undefined}><Phone aria-hidden="true" /> {v.phone ?? 'Chưa có SĐT'}</li>
                    <li className={v.classes > 0 ? 'is-ok' : undefined}><School aria-hidden="true" /> {v.schools ?? 'Chưa gắn trường'} · {v.classes} lớp</li>
                    <li className={v.students_joined >= 5 ? 'is-ok' : undefined}><Users aria-hidden="true" /> {v.students} HS · {v.students_joined} đã tự đăng nhập</li>
                    <li className={v.parents > 0 ? 'is-ok' : undefined}><Users aria-hidden="true" /> {v.parents} phụ huynh liên kết</li>
                  </ul>
                  {(v.doc_paths.length > 0 || v.doc_kind) && (
                    <div className="adu-vf-docs">
                      <span><FileText aria-hidden="true" /> {DOC[v.doc_kind ?? ''] ?? 'Giấy tờ'} · gửi {fmt(v.submitted_at)}</span>
                      {v.doc_paths.map((p, i) => <button key={p} type="button" className="adm-btn is-ghost" onClick={() => void openDoc(p)}>Xem tệp {i + 1}</button>)}
                      {!v.doc_paths.length && <em className="adu-muted">Giấy tờ đã được xoá sau khi có kết luận.</em>}
                    </div>
                  )}
                  {v.admin_note && <p className="adu-vf-note"><b>Ghi chú đã gửi:</b> {v.admin_note}</p>}
                  {v.status !== 'verified' && (
                    <div className="adu-vf-act">
                      <input value={notes[v.user_id] ?? ''} onChange={(e) => setNotes({ ...notes, [v.user_id]: e.target.value })} maxLength={300}
                        placeholder="Ghi chú cho giáo viên (bắt buộc khi Cần bổ sung / Từ chối)" aria-label={`Ghi chú cho ${v.display_name}`} />
                      <button type="button" className="adm-btn is-primary" disabled={busy} onClick={() => void decide(v, 'verified')}><BadgeCheck size={16} aria-hidden="true" /> Xác minh</button>
                      <button type="button" className="adm-btn is-ghost" disabled={busy} onClick={() => void decide(v, 'more_info')}>Cần bổ sung</button>
                      <button type="button" className="adm-btn is-ghost" disabled={busy} onClick={() => void decide(v, 'rejected')}><X size={16} aria-hidden="true" /> Từ chối</button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
