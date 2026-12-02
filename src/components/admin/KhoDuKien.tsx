'use client';

// Quản trị › KHO DỮ KIỆN (migration 0091): nhập nhanh dữ kiện "câu hỏi | đáp án | sai 1 | sai 2 [| sai 3]" cho một bài + cấp,
// máy kiểm ngay, quản trị duyệt. Dữ kiện đã duyệt được scripts/nap-du-kien.ts (GitHub Action, không dùng AI) chép vào mã qua PR;
// bộ sinh câu dùng chúng như câu Chọn 1 và tự gộp thành Đúng/Sai, Nối → mỗi dữ kiện mới nhân thành nhiều đề.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Save, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loadGrade } from '@/lib/grade-loader';
import { CONTENT_LIVE } from '@/lib/content/store';
import type { SubjectCode } from '@/lib/types';
import { useAdminUser } from './AdminContext';
import '@/styles/adm.css';
import '@/styles/nd.css';

type Row = { id: string; lesson_id: string; level: number; question: string; answer: string; wrongs: string[]; status: 'draft' | 'approved' | 'rejected'; created_at: string };
type Draft = { question: string; answer: string; wrongs: string[]; issues: string[]; warn: string[] };
const SUBJECTS: { code: SubjectCode; name: string }[] = [{ code: 'toan', name: 'Toán' }, { code: 'tieng-viet', name: 'Tiếng Việt' }, { code: 'tieng-anh', name: 'Tiếng Anh' }];
const ST: Record<Row['status'], string> = { draft: 'Nháp', approved: 'Đã duyệt', rejected: 'Đã bỏ' };
const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();

/** Đọc dòng "câu hỏi | đáp án | sai 1 | sai 2 [| sai 3]" + kiểm ngay */
function parse(text: string, have: Set<string>): Draft[] {
  const seen = new Set<string>();
  return text.split(/\r?\n/).map(clean).filter(Boolean).map((line) => {
    const [question = '', answer = '', ...rest] = line.split('|').map(clean);
    const wrongs = rest.filter(Boolean).slice(0, 3);
    const issues: string[] = [];
    const warn: string[] = [];
    if (question.length < 4) issues.push('Thiếu câu hỏi');
    if (question.length > 110) issues.push('Câu hỏi dài quá 110 kí tự');
    if (!answer) issues.push('Thiếu đáp án');
    if (wrongs.length < 2) issues.push('Cần ít nhất 2 đáp án sai');
    if (answer && wrongs.includes(answer)) issues.push('Đáp án sai trùng đáp án đúng');
    if (new Set(wrongs).size !== wrongs.length) issues.push('Đáp án sai trùng nhau');
    if ([answer, ...wrongs].some((x) => x.length > 60)) issues.push('Phương án dài quá 60 kí tự');
    if (have.has(question) || seen.has(question)) issues.push('Trùng câu đã có');
    seen.add(question);
    if (/\bnào\b/i.test(question)) warn.push('Có chữ "nào" — vẫn dùng làm câu Chọn 1 nhưng không được gộp thành Đúng/Sai, Nối (cần nhìn phương án mới hiểu)');
    if (/[=<>]|tranh|hình bên|dưới đây|sau đây/i.test(question)) warn.push('Câu phụ thuộc tranh / phép so sánh — không được gộp');
    return { question, answer, wrongs, issues, warn };
  });
}

/** Đường dẫn "Vá bài này": mở Kho dữ kiện đã chọn sẵn bài + cấp (lớp đọc từ mã bài: toan2-…, tv3-…, nc4-…) */
export const vaBaiLink = (subject: string, lessonId: string, level: number) =>
  `/quan-tri/to-chuyen-mon?mon=${subject}&tab=soan&cach=du-kien&bai=${encodeURIComponent(lessonId)}&cap=${level}`;
const gradeOfId = (id?: string) => Number(id?.match(/^[a-z]+(d)/)?.[1]) || 0;

export default function KhoDuKien({ embedSubject, initLesson, initLevel }: { embedSubject?: SubjectCode; initLesson?: string; initLevel?: number } = {}) {
  const me = useAdminUser();
  const sb = useMemo(() => createClient(), []);
  const [grade, setGrade] = useState(() => gradeOfId(initLesson) || 3);
  const [subject, setSubject] = useState<SubjectCode>(embedSubject ?? 'tieng-viet');
  const [lessonId, setLessonId] = useState(initLesson ?? '');
  const [level, setLevel] = useState(initLevel && initLevel >= 1 && initLevel <= 5 ? initLevel : 4);
  const [text, setText] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [ready, setReady] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => { let live = true; loadGrade(grade).then(() => live && setReady((v) => v + 1)); return () => { live = false; }; }, [grade]);
  const lessons = useMemo(() => CONTENT_LIVE.filter((l) => l.grade === grade && l.subject === subject && !/^nc\d-x-/.test(l.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [grade, subject, ready]);

  const load = useCallback(async () => {
    if (!lessonId) { setRows([]); return; }
    const { data, error } = await sb.from('fact_bank').select('*').eq('lesson_id', lessonId).order('created_at', { ascending: false }).limit(1000);
    if (error?.code === '42P01') { setMissing(true); return; }
    setRows((data ?? []) as Row[]);
  }, [sb, lessonId]);
  useEffect(() => { void load(); }, [load]);

  const drafts = useMemo(() => parse(text, new Set(rows.map((r) => r.question))), [text, rows]);
  const good = drafts.filter((d) => !d.issues.length);

  const save = async () => {
    if (!lessonId || !good.length) return;
    const { error } = await sb.from('fact_bank').insert(good.map((d) => ({ lesson_id: lessonId, level, question: d.question, answer: d.answer, wrongs: d.wrongs })));
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    setMsg({ ok: true, text: `Đã lưu ${good.length} dữ kiện (nháp). Bấm Duyệt để đưa vào lần nạp kế tiếp.` });
    setText('');
    void load();
  };
  const setStatus = async (ids: string[], status: Row['status']) => {
    if (!ids.length) return;
    await sb.from('fact_bank').update({ status, approved_at: status === 'approved' ? new Date().toISOString() : null }).in('id', ids);
    void load();
  };
  const remove = async (id: string) => { if (confirm('Xoá hẳn dữ kiện này?')) { await sb.from('fact_bank').delete().eq('id', id); void load(); } };

  if (!me.isAdmin) return <p className="adm-alert is-error">Chỉ quản trị viên hệ thống dùng được Kho dữ kiện.</p>;
  const draftIds = rows.filter((r) => r.status === 'draft').map((r) => r.id);
  const counts = [1, 2, 3, 4, 5].map((v) => rows.filter((r) => r.level === v && r.status === 'approved').length);

  return (
    <div className="adm-stack nd">
      <div className="adm-head">
        <div>
          <h1>Kho dữ kiện</h1>
          <p>Nhập dữ kiện cho bài còn ít câu: mỗi dòng <b>câu hỏi | đáp án đúng | đáp án sai 1 | đáp án sai 2</b> (thêm sai 3 nếu muốn). Dữ kiện đã duyệt được nạp vào app mỗi Chủ nhật (tự động, qua kiểm tra nội dung) và được bộ sinh câu tự ghép thành câu Chọn 1, Đúng/Sai, Nối — một dữ kiện nhân thành nhiều đề.</p>
        </div>
      </div>
      {missing && <p className="adm-alert is-error">Chưa chạy migration 0091_fact_bank.sql trên Supabase.</p>}
      {msg && <p className={`adm-alert ${msg.ok ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}

      <section className="adm-card nd-card">
        <div className="nd-filter">
          <label className="adm-field"><span>Lớp</span>
            <select value={grade} onChange={(e) => { setGrade(Number(e.target.value)); setLessonId(''); }}>{[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}</select>
          </label>
          {!embedSubject && <label className="adm-field"><span>Môn</span>
            <select value={subject} onChange={(e) => { setSubject(e.target.value as SubjectCode); setLessonId(''); }}>{SUBJECTS.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select>
          </label>}
          <label className="adm-field nd-grow"><span>Bài</span>
            <select value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
              <option value="">— Chọn bài —</option>
              {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </label>
          <label className="adm-field"><span>Cấp</span>
            <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>L{v}</option>)}</select>
          </label>
        </div>
        {lessonId && <p className="adm-muted">Đã duyệt theo cấp L1…L5: {counts.join(' / ')}</p>}
        <textarea className="sc-paste" rows={8} value={text} onChange={(e) => setText(e.target.value)} disabled={!lessonId}
          placeholder={'Ví dụ (Tiếng Việt lớp 3, L4):\nTừ láy trong câu “Mặt hồ lấp lánh ánh nắng” là gì? | lấp lánh | mặt hồ | ánh nắng\nCon gì đẻ trứng, kêu “quác quác” dưới ao? | con vịt | con gà | con mèo'} />
        {drafts.length > 0 && (
          <ol className="sc-list">
            {drafts.map((d, i) => (
              <li key={i} className={`sc-q${d.issues.length ? ' is-bad' : d.warn.length ? ' is-warn' : ''}`}>
                <p className="sc-q-prompt">{d.question || '—'}</p>
                <p className="sc-q-ans">Đúng: <b>{d.answer || '—'}</b> · Sai: {d.wrongs.join(' · ') || '—'}</p>
                {[...d.issues, ...d.warn].length > 0 && <ul className="sc-issues">{[...d.issues, ...d.warn].map((x, k) => <li key={k}>{x}</li>)}</ul>}
              </li>
            ))}
          </ol>
        )}
        <div className="adm-actions">
          <button type="button" className="adm-btn is-primary" disabled={!lessonId || !good.length} onClick={save}><Save size={16} aria-hidden="true" /> Lưu {good.length} dữ kiện</button>
        </div>
      </section>

      {lessonId && (
        <section className="adm-card nd-card">
          <h2>Dữ kiện của bài <small className="adm-muted">{rows.length}</small></h2>
          {draftIds.length > 0 && <div className="adm-actions"><button type="button" className="adm-btn is-primary" onClick={() => setStatus(draftIds, 'approved')}><Check size={16} aria-hidden="true" /> Duyệt {draftIds.length} dữ kiện nháp</button></div>}
          {rows.length === 0 && <p className="adm-muted">Chưa có dữ kiện.</p>}
          {rows.map((r) => (
            <div key={r.id} className="nd-row">
              <span className="nd-b nd-app">L{r.level}</span>
              <span className="nd-title">{r.question} → <b>{r.answer}</b> <small className="adm-muted">(sai: {r.wrongs.join(', ')})</small></span>
              <span className={`nd-b ${r.status === 'approved' ? 'nd-ok' : r.status === 'draft' ? 'nd-warn' : 'nd-app'}`}>{ST[r.status]}</span>
              <span className="nd-act">
                {r.status !== 'approved' && <button type="button" className="adm-btn" onClick={() => setStatus([r.id], 'approved')} aria-label="Duyệt"><Check size={14} aria-hidden="true" /></button>}
                {r.status !== 'rejected' && <button type="button" className="adm-btn" onClick={() => setStatus([r.id], 'rejected')} aria-label="Bỏ"><X size={14} aria-hidden="true" /></button>}
                <button type="button" className="adm-btn" onClick={() => remove(r.id)} aria-label="Xoá"><Trash2 size={14} aria-hidden="true" /></button>
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
