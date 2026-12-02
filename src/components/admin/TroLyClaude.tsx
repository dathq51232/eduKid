'use client';

// Quản trị › Trợ lý Claude (migration 0089): giao việc cho lịch Claude Code chạy trên PC quản trị, duyệt bản nháp nó nộp.
// Câu hỏi Claude nộp nằm trong app_questions ở trạng thái 'draft' (source = 'claude:<id bản nháp>') — chỉ ở đây mới xuất bản.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bot, Check, ChevronDown, ChevronUp, ClipboardCopy, Send, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loadGrade } from '@/lib/grade-loader';
import { CONTENT_LIVE } from '@/lib/content/store';
import { SUBJECT_NAME, TYPE_TAG, type SoanType } from '@/lib/admin/soan-cau';
import type { AppQuestionRow } from '@/lib/content/extras';
import type { SubjectCode } from '@/lib/types';
import { useAdminUser } from './AdminContext';
import '@/styles/adm.css';
import '@/styles/tlc.css';

type Task = {
  id: string; kind: 'soan-cau' | 'marketing' | 'khac'; lesson_id: string | null; lesson_title: string; count: number; note: string;
  status: 'cho' | 'dang-lam' | 'xong' | 'loi' | 'huy'; result_note: string; created_at: string; done_at: string | null;
};
type Draft = {
  id: string; kind: 'cau-hoi' | 'bao-cao' | 'ke-hoach' | 'bai-viet' | 'video' | 'khac'; title: string; body: string;
  lesson_id: string | null; question_count: number; status: 'moi' | 'da-duyet' | 'da-dung' | 'bo'; created_at: string;
};

const TASK_KIND: Record<Task['kind'], string> = { 'soan-cau': 'Soạn câu', marketing: 'Marketing', khac: 'Việc khác' };
const TASK_STATUS: Record<Task['status'], string> = { cho: 'Chờ lượt chạy', 'dang-lam': 'Đang làm', xong: 'Xong', loi: 'Lỗi', huy: 'Đã huỷ' };
const DRAFT_KIND: Record<Draft['kind'], string> = { 'cau-hoi': 'Câu hỏi', 'bao-cao': 'Báo cáo tuần', 'ke-hoach': 'Kế hoạch', 'bai-viet': 'Bài viết', video: 'Kịch bản video', khac: 'Khác' };
const DRAFT_STATUS: Record<Draft['status'], string> = { moi: 'Chờ duyệt', 'da-duyet': 'Đã xuất bản', 'da-dung': 'Đã dùng', bo: 'Đã bỏ' };
const when = (s: string) => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Đáp án đúng dạng chữ để duyệt nhanh */
function answerText(q: AppQuestionRow): string {
  const k = q.key as Record<string, unknown>;
  if (typeof k.correct === 'string') return k.correct;
  if (Array.isArray(k.correct)) return (k.correct as string[]).join(' · ');
  if (Array.isArray(k.accepted)) return (k.accepted as string[]).join(' | ');
  if (Array.isArray(k.order)) return (k.order as string[]).join(' → ');
  if (k.pairs && typeof k.pairs === 'object') return Object.entries(k.pairs as Record<string, string>).map(([a, b]) => `${a} — ${b}`).join(' · ');
  return JSON.stringify(k);
}

export default function TroLyClaude() {
  const me = useAdminUser();
  const sb = useMemo(() => createClient(), []);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [tab, setTab] = useState<'moi' | 'cu'>('moi');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [missing, setMissing] = useState(false);

  // Form giao việc
  const [kind, setKind] = useState<Task['kind']>('soan-cau');
  const [grade, setGrade] = useState(1);
  const [subject, setSubject] = useState<SubjectCode>('toan');
  const [lessonId, setLessonId] = useState('');
  const [count, setCount] = useState(12);
  const [note, setNote] = useState('');
  const [ready, setReady] = useState(0);
  useEffect(() => { let live = true; loadGrade(grade).then(() => live && setReady((v) => v + 1)); return () => { live = false; }; }, [grade]);
  const lessons = useMemo(() => CONTENT_LIVE.filter((l) => l.grade === grade && l.subject === subject && l.kind !== 'review' && !/^nc\d-x-/.test(l.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [grade, subject, ready]);

  const load = useCallback(async () => {
    const [t, d] = await Promise.all([
      sb.from('claude_tasks').select('*').order('created_at', { ascending: false }).limit(20),
      sb.from('claude_drafts').select('*').order('created_at', { ascending: false }).limit(60),
    ]);
    if (t.error?.code === '42P01' || d.error?.code === '42P01') { setMissing(true); return; }
    setTasks((t.data ?? []) as Task[]);
    setDrafts((d.data ?? []) as Draft[]);
  }, [sb]);
  useEffect(() => { void load(); }, [load]);

  const addTask = async () => {
    const l = lessons.find((x) => x.id === lessonId);
    if (kind === 'soan-cau' && !l) { setMsg({ ok: false, text: 'Chọn bài cần soạn thêm câu.' }); return; }
    if (kind === 'khac' && !note.trim()) { setMsg({ ok: false, text: 'Ghi rõ việc cần làm.' }); return; }
    const row: Record<string, unknown> = kind === 'soan-cau' && l
      ? { kind, lesson_id: l.id, lesson_title: l.title, subject, grade, count, note: note.trim() }
      : { kind, note: note.trim() };
    const { error } = await sb.from('claude_tasks').insert(row);
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    setNote('');
    setMsg({ ok: true, text: 'Đã giao việc — Claude nhận ở lượt chạy kế tiếp trên PC.' });
    void load();
  };
  const cancelTask = async (id: string) => { await sb.from('claude_tasks').update({ status: 'huy' }).eq('id', id).eq('status', 'cho'); void load(); };

  const setDraftStatus = async (id: string, status: Draft['status']) => {
    await sb.from('claude_drafts').update({ status, reviewed_by: me.userId, reviewed_at: new Date().toISOString() }).eq('id', id);
    void load();
  };

  if (!me.isAdmin) return <p className="adm-alert is-error">Chỉ quản trị viên hệ thống dùng được Trợ lý Claude.</p>;
  const shown = drafts.filter((d) => (tab === 'moi' ? d.status === 'moi' : d.status !== 'moi'));
  const waiting = drafts.filter((d) => d.status === 'moi').length;

  return (
    <div className="adm-stack sc tlc">
      <div className="adm-head">
        <div>
          <h1>Trợ lý Claude</h1>
          <p>Giao việc → Claude chạy theo lịch trên PC quản trị (soạn câu: 20:00 Thứ Ba, Thứ Sáu · marketing: 7:30 Thứ Hai) → nộp bản nháp vào đây → cô/thầy duyệt. Claude không tự xuất bản, không tự đăng bài.</p>
        </div>
      </div>
      {missing && <p className="adm-alert is-error">Chưa chạy migration 0089_claude_assistant.sql trên Supabase.</p>}
      {msg && <p className={`adm-alert ${msg.ok ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}

      <section className="adm-card">
        <h2 className="sc-step"><span>1</span> Giao việc</h2>
        <div className="sc-row">
          <label className="adm-field"><span>Loại việc</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as Task['kind'])}>
              {(Object.keys(TASK_KIND) as Task['kind'][]).map((k) => <option key={k} value={k}>{TASK_KIND[k]}</option>)}
            </select>
          </label>
          {kind === 'soan-cau' && <>
            <label className="adm-field"><span>Lớp</span>
              <select value={grade} onChange={(e) => { setGrade(Number(e.target.value)); setLessonId(''); }}>{[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}</select>
            </label>
            <label className="adm-field"><span>Môn</span>
              <select value={subject} onChange={(e) => { setSubject(e.target.value as SubjectCode); setLessonId(''); }}>
                {(Object.keys(SUBJECT_NAME) as SubjectCode[]).map((s) => <option key={s} value={s}>{SUBJECT_NAME[s]}</option>)}
              </select>
            </label>
            <label className="adm-field sc-grow"><span>Bài</span>
              <select value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
                <option value="">— Chọn bài —</option>
                {lessons.map((l) => <option key={l.id} value={l.id}>{l.title} ({l.questions.length} câu)</option>)}
              </select>
            </label>
            <label className="adm-field sc-num"><span>Số câu</span>
              <input type="number" min={4} max={40} value={count} onChange={(e) => setCount(Math.max(4, Math.min(40, Number(e.target.value) || 12)))} />
            </label>
          </>}
        </div>
        <label className="adm-field"><span>{kind === 'marketing' ? 'Mục tiêu / chủ đề tuần (tuỳ chọn)' : kind === 'khac' ? 'Việc cần làm' : 'Ghi chú cho Claude (tuỳ chọn)'}</span>
          <textarea className="sc-paste" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={kind === 'marketing' ? 'VD: tuần này đẩy phiếu ôn thi HK1 lớp 3, mục tiêu 30 giáo viên mới' : kind === 'soan-cau' ? 'VD: thêm nhiều câu L4–L5, dạng Điền' : ''} />
        </label>
        <div className="adm-actions"><button type="button" className="adm-btn is-primary" onClick={addTask}><Send size={16} aria-hidden="true" /> Giao việc</button></div>

        {tasks.length > 0 && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Lúc giao</th><th>Việc</th><th>Trạng thái</th><th>Kết quả</th><th /></tr></thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td>{when(t.created_at)}</td>
                    <td>{TASK_KIND[t.kind]}{t.lesson_title ? ` — ${t.lesson_title} (${t.count} câu)` : ''}{t.note ? <div className="adm-muted tlc-note">{t.note}</div> : null}</td>
                    <td><span className={`adm-tag tlc-st-${t.status}`}>{TASK_STATUS[t.status]}</span></td>
                    <td className="tlc-note">{t.result_note}</td>
                    <td>{t.status === 'cho' && <button type="button" className="adm-btn" onClick={() => cancelTask(t.id)}><X size={14} aria-hidden="true" /> Huỷ</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="adm-card">
        <h2 className="sc-step"><span>2</span> Bản nháp của Claude</h2>
        <div className="tlc-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'moi'} className={tab === 'moi' ? 'is-on' : ''} onClick={() => setTab('moi')}>Chờ duyệt ({waiting})</button>
          <button type="button" role="tab" aria-selected={tab === 'cu'} className={tab === 'cu' ? 'is-on' : ''} onClick={() => setTab('cu')}>Đã xử lý</button>
        </div>
        {!shown.length && <p className="adm-muted"><Bot size={16} aria-hidden="true" /> {tab === 'moi' ? 'Chưa có bản nháp nào chờ duyệt.' : 'Chưa có.'}</p>}
        <div className="tlc-list">
          {shown.map((d) => <DraftCard key={d.id} d={d} onStatus={setDraftStatus} onMsg={setMsg} />)}
        </div>
      </section>
    </div>
  );
}

function DraftCard({ d, onStatus, onMsg }: { d: Draft; onStatus: (id: string, s: Draft['status']) => Promise<void>; onMsg: (m: { ok: boolean; text: string }) => void }) {
  const sb = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(d.status === 'moi');
  const [qs, setQs] = useState<AppQuestionRow[]>([]);
  const [pick, setPick] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const isQ = d.kind === 'cau-hoi';

  useEffect(() => {
    if (!isQ || !open) return;
    void sb.from('app_questions').select('*').eq('source', `claude:${d.id}`).order('level').then(({ data }) => {
      const rows = (data ?? []) as AppQuestionRow[];
      setQs(rows);
      setPick(new Set(rows.filter((r) => r.status === 'draft').map((r) => r.id)));
    });
  }, [sb, d.id, isQ, open]);

  const publish = async () => {
    if (!pick.size) return;
    setBusy(true);
    const ids = [...pick];
    const rest = qs.filter((q) => q.status === 'draft' && !pick.has(q.id)).map((q) => q.id);
    const now = new Date().toISOString();
    const { error } = await sb.from('app_questions').update({ status: 'published', updated_at: now }).in('id', ids);
    if (!error && rest.length) await sb.from('app_questions').update({ status: 'hidden', updated_at: now }).in('id', rest);
    setBusy(false);
    if (error) { onMsg({ ok: false, text: error.message }); return; }
    onMsg({ ok: true, text: `Đã xuất bản ${ids.length} câu${rest.length ? `, ẩn ${rest.length} câu không chọn` : ''} — học sinh thấy khi mở lại bài.` });
    await onStatus(d.id, 'da-duyet');
  };
  const discard = async () => {
    if (!confirm(isQ ? 'Bỏ cả lô? Các câu nháp của lô này sẽ bị xoá hẳn.' : 'Bỏ bản nháp này?')) return;
    if (isQ) await sb.from('app_questions').delete().eq('source', `claude:${d.id}`).eq('status', 'draft');
    await onStatus(d.id, 'bo');
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(d.body); onMsg({ ok: true, text: 'Đã sao chép.' }); } catch { onMsg({ ok: false, text: 'Trình duyệt không cho chép — bôi đen rồi Ctrl+C.' }); }
  };
  const toggle = (id: string) => setPick((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <article className={`tlc-draft is-${d.status}`}>
      <header className="tlc-draft-head">
        <span className="adm-tag is-soft">{DRAFT_KIND[d.kind]}</span>
        <strong>{d.title}</strong>
        <span className="adm-muted">{when(d.created_at)}{d.status !== 'moi' ? ` · ${DRAFT_STATUS[d.status]}` : ''}</span>
        <button type="button" className="adm-btn tlc-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />} {open ? 'Thu gọn' : 'Xem'}
        </button>
      </header>
      {open && <>
        {d.body && <div className="tlc-body">{d.body}</div>}
        {isQ && (
          <ol className="sc-list">
            {qs.map((q) => (
              <li key={q.id} className={`sc-q${q.status === 'draft' && !pick.has(q.id) ? ' is-off' : ''}`}>
                <div className="sc-q-head">
                  {q.status === 'draft'
                    ? <label className="adm-check"><input type="checkbox" checked={pick.has(q.id)} onChange={() => toggle(q.id)} /> Chọn</label>
                    : <span className="adm-tag">{q.status === 'published' ? 'Đang dùng' : 'Đã ẩn'}</span>}
                  <span className="adm-tag is-soft">L{q.level}</span>
                  <span className="adm-tag is-soft">{TYPE_TAG[q.type as SoanType] ?? q.type}</span>
                </div>
                <p className="sc-q-prompt">{q.prompt}</p>
                {q.type !== 'ordering' && q.type !== 'matching' && q.options.length > 0 && (
                  <ul className="sc-opts">{q.options.map((o, k) => <li key={k} className={answerText(q).split(' · ').includes(o) ? 'is-right' : ''}>{String.fromCharCode(65 + k)}. {o}</li>)}</ul>
                )}
                <p className="sc-q-ans">Đáp án: {answerText(q)}</p>
                {q.explanation && <p className="adm-muted sc-q-sol">Lời giải: {q.explanation}</p>}
              </li>
            ))}
          </ol>
        )}
        {d.status === 'moi' && (
          <div className="adm-actions">
            {isQ
              ? <button type="button" className="adm-btn is-primary" disabled={busy || !pick.size} onClick={publish}><Check size={16} aria-hidden="true" /> Xuất bản {pick.size} câu đã chọn</button>
              : <>
                <button type="button" className="adm-btn is-primary" onClick={copy}><ClipboardCopy size={16} aria-hidden="true" /> Sao chép</button>
                <button type="button" className="adm-btn" onClick={() => onStatus(d.id, 'da-dung')}><Check size={16} aria-hidden="true" /> Đánh dấu đã dùng</button>
              </>}
            <button type="button" className="adm-btn" onClick={discard}><Trash2 size={16} aria-hidden="true" /> Bỏ</button>
          </div>
        )}
      </>}
    </article>
  );
}
