'use client';

// SOẠN CÂU MỚI (quản trị) — 4 bước: Chọn bài / tạo chuyên đề mới → Chép mẫu prompt (điền sẵn bài, YCCĐ, kiến thức, cấp độ)
// → Nạp file Word (hoặc dán) kết quả của trợ lý AI → Máy kiểm & duyệt → Lưu vào app_questions (migration 0088).
// Câu đã xuất bản được trộn vào bài trên trang học sinh (src/lib/content/extras.ts).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, ClipboardCopy, Download, Eye, EyeOff, FileUp, Plus, Trash2, Wand2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loadGrade } from '@/lib/grade-loader';
import { CONTENT_LIVE } from '@/lib/content/store';
import { topicLessonId, type AppLessonRow, type AppQuestionRow, type AppTopicRow } from '@/lib/content/extras';
import { ACCEPT_DOCS, extractFile, extractedText } from '@/lib/bank/parse';
import { blocking, buildPrompt, parseSoan, planOf, slugOf, SOAN_TYPES, SUBJECT_NAME, targetOf, toRow, TYPE_TAG, type SoanDraft, type SoanMatrix, type SoanTarget, type SoanType } from '@/lib/admin/soan-cau';
import type { Level } from '@/lib/levels';
import type { SubjectCode } from '@/lib/types';
import { useAdminUser } from './AdminContext';
import QuestionImagePicker from './QuestionImagePicker';
import '@/styles/adm.css';

const LV: Level[] = [1, 2, 3, 4, 5];
const ZERO: Record<Level, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
const DEFAULT_MATRIX: SoanMatrix = {
  single_choice: { 1: 1, 2: 1, 3: 1, 4: 0, 5: 0 }, fill_blank: { 1: 0, 2: 1, 3: 1, 4: 1, 5: 0 },
  true_false: { 1: 1, 2: 1, 3: 0, 4: 0, 5: 0 }, multiple_choice: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
  ordering: { 1: 0, 2: 1, 3: 1, 4: 1, 5: 0 }, matching: { 1: 0, 2: 1, 3: 1, 4: 0, 5: 0 },
};
const isSubject = (s: string | null): s is SubjectCode => s === 'toan' || s === 'tieng-viet' || s === 'tieng-anh';

export default function SoanCau() {
  const params = useSearchParams();
  const me = useAdminUser();
  const sb = useMemo(() => createClient(), []);
  const [grade, setGrade] = useState(() => Math.min(5, Math.max(1, Number(params.get('lop')) || 1)));
  const [subject, setSubject] = useState<SubjectCode>(() => (isSubject(params.get('mon')) ? (params.get('mon') as SubjectCode) : 'toan'));
  const [lessonId, setLessonId] = useState(params.get('bai') ?? '');
  const [ready, setReady] = useState(0);
  const [topics, setTopics] = useState<AppTopicRow[]>([]);
  const [newTopic, setNewTopic] = useState(params.get('moi') === '1');
  const [tName, setTName] = useState('');
  const [tDesc, setTDesc] = useState('');
  // Ma trận số câu dạng × cấp; dạng bỏ chọn thì không tính
  const [matrix, setMatrix] = useState<SoanMatrix>(DEFAULT_MATRIX);
  const [types, setTypes] = useState<SoanType[]>(['single_choice', 'fill_blank', 'true_false', 'multiple_choice']);
  const [prompt, setPrompt] = useState('');
  const [promptKey, setPromptKey] = useState('');
  const [paste, setPaste] = useState('');
  const [source, setSource] = useState('');
  const [drafts, setDrafts] = useState<SoanDraft[]>([]);
  const [saved, setSaved] = useState<AppQuestionRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { let live = true; loadGrade(grade).then(() => live && setReady((v) => v + 1)); return () => { live = false; }; }, [grade]);
  const loadTopics = useCallback(async () => {
    const { data } = await sb.from('app_topics').select('*').eq('grade', grade).eq('subject', subject).neq('status', 'archived').order('created_at');
    setTopics((data ?? []) as AppTopicRow[]);
  }, [sb, grade, subject]);
  useEffect(() => { void loadTopics(); }, [loadTopics]);
  // Bài mới theo sách do tổ tạo (migration 0094) — soạn câu cho bài này như bài có sẵn
  const [newLessons, setNewLessons] = useState<AppLessonRow[]>([]);
  useEffect(() => {
    void sb.from('app_lessons').select('*').eq('grade', grade).eq('subject', subject).neq('status', 'archived').order('created_at')
      .then(({ data }) => setNewLessons((data ?? []) as AppLessonRow[]));
  }, [sb, grade, subject]);

  const lessons = useMemo(() => CONTENT_LIVE.filter((l) => l.grade === grade && l.subject === subject && !/^nc\d-x-/.test(l.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [grade, subject, ready]);

  // ?yccd=…: chọn sẵn bài đầu tiên có câu gắn YCCĐ đó
  useEffect(() => {
    const y = params.get('yccd');
    if (!y || lessonId || !lessons.length) return;
    const topic = y.split('.').slice(0, 2).join('.');
    const hit = lessons.find((l) => l.questions.some((q) => q.outcome === y)) ?? lessons.find((l) => l.topicCode === topic);
    if (hit) setLessonId(hit.id);
  }, [params, lessons, lessonId]);

  const target: SoanTarget | null = useMemo(() => {
    const l = lessons.find((x) => x.id === lessonId);
    if (l) return targetOf(l);
    const t = topics.find((x) => topicLessonId(x.grade, x.slug) === lessonId);
    if (t) return { lessonId, subject: t.subject, grade: t.grade, title: t.name, description: t.description, topicCode: '', isAdvanced: true, samples: [], outcomes: [] };
    const b = newLessons.find((x) => x.lesson_id === lessonId);
    if (b) return { lessonId, subject: b.subject, grade: b.grade, title: b.title, description: b.description, topicCode: b.topic_code, isAdvanced: false, samples: [], outcomes: [] };
    return null;
  }, [lessons, topics, newLessons, lessonId]);

  const loadSaved = useCallback(async () => {
    if (!lessonId) { setSaved([]); return; }
    const { data } = await sb.from('app_questions').select('*').eq('lesson_id', lessonId).order('created_at', { ascending: false }).limit(500);
    setSaved((data ?? []) as AppQuestionRow[]);
  }, [sb, lessonId]);
  useEffect(() => { void loadSaved(); setDrafts([]); setPrompt(''); }, [loadSaved]);
  // Đổi bài: gợi ý sẵn các dạng câu bài đó đang dùng (vd. bài Sắp xếp câu → dạng Sắp xếp)
  const lessonTypes = useMemo(() => {
    const l = lessons.find((x) => x.id === lessonId);
    return l ? SOAN_TYPES.filter((t) => l.questions.some((q) => q.type === t)) : [];
  }, [lessons, lessonId]);
  useEffect(() => { if (lessonTypes.length) setTypes(lessonTypes); }, [lessonTypes]);

  const active: SoanMatrix = useMemo(() => Object.fromEntries(SOAN_TYPES.map((t) => [t, types.includes(t) ? matrix[t] : ZERO])) as SoanMatrix, [matrix, types]);
  const plan = useMemo(() => planOf(active), [active]);
  const inputKey = `${lessonId}|${JSON.stringify(active)}`;
  const stale = Boolean(prompt) && promptKey !== inputKey;
  const makePrompt = () => {
    if (!target || !plan.length) return;
    setPrompt(buildPrompt(target, active));
    setPromptKey(inputKey);
    setCopied(false);
  };
  const setCell = (t: SoanType, l: Level, v: number) => setMatrix((m) => ({ ...m, [t]: { ...m[t], [l]: Math.max(0, Math.min(20, v || 0)) } }));

  const copyPrompt = async () => {
    try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setMsg({ ok: false, text: 'Trình duyệt không cho chép — bôi đen ô prompt rồi Ctrl+C.' }); }
  };
  const downloadWord = async () => {
    const { htmlToDocx } = await import('@/lib/docx-write');
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = `<h2>Câu hỏi mới — ${esc(target?.title ?? '')}</h2><p><i>Dán câu trả lời của trợ lý AI vào dưới đây (giữ đúng định dạng), lưu file rồi nạp ở trang Soạn câu.</i></p>`
      + prompt.split('\n').map((l) => `<p>${esc(l) || '&nbsp;'}</p>`).join('');
    const bytes = htmlToDocx(html, new Map(), { title: target?.title ?? 'Soạn câu' });
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
    const a = document.createElement('a');
    a.href = url; a.download = `soan-cau-${lessonId || 'moi'}.docx`; a.click();
    URL.revokeObjectURL(url);
  };

  const existing = useMemo(() => [...(lessons.find((l) => l.id === lessonId)?.questions.map((q) => q.prompt) ?? []), ...saved.map((s) => s.prompt)], [lessons, lessonId, saved]);
  const read = (lines: string[], name: string) => {
    const d = parseSoan(lines, subject, grade, existing);
    setDrafts(d);
    if (d.length && plan.length && prompt) {
      const diff = SOAN_TYPES.map((t) => [t, plan.filter((p) => p.type === t).length, d.filter((x) => x.type === t).length] as const).filter(([, a, b]) => a !== b);
      if (diff.length) { setMsg({ ok: false, text: `Kết quả chưa khớp kế hoạch (${plan.length} câu): ${diff.map(([t, a, b]) => `${TYPE_TAG[t]} cần ${a}, nhận ${b}`).join('; ')}. Vẫn lưu được những câu hợp lệ.` }); return; }
    }
    setSource(name);
    setMsg(d.length ? null : { ok: false, text: 'Không tìm thấy câu nào. Mỗi câu phải bắt đầu bằng "Câu 1. [L2] [Chọn 1]" như trong mẫu prompt.' });
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setMsg(null);
    try { const e = await extractFile(f); read(extractedText(e).split('\n'), f.name); } catch (x) { setMsg({ ok: false, text: x instanceof Error ? x.message : 'Không đọc được file.' }); }
  };

  const createTopic = async () => {
    const slug = slugOf(tName);
    if (tName.trim().length < 2 || slug.length < 2) return setMsg({ ok: false, text: 'Đặt tên chuyên đề (ít nhất 2 chữ).' });
    setBusy(true);
    const { error } = await sb.from('app_topics').insert({ subject, grade, slug, name: tName.trim(), description: tDesc.trim(), status: 'published' });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: /duplicate|unique/.test(error.message) ? 'Lớp này đã có chuyên đề trùng tên.' : 'Chưa tạo được (đã chạy migration 0088 chưa?).' });
    await loadTopics();
    setLessonId(topicLessonId(grade, slug));
    setNewTopic(false); setTName(''); setTDesc('');
    setMsg({ ok: true, text: 'Đã tạo chuyên đề. Chuyên đề hiện ở tab Nâng cao khi có câu đã xuất bản.' });
  };

  const save = async (status: 'draft' | 'published') => {
    if (!target) return;
    const rows = drafts.filter((d) => d.include && !blocking(d)).map((d) => toRow(d, target, source || 'Soạn câu', status));
    if (!rows.length) return setMsg({ ok: false, text: 'Chưa chọn câu nào hợp lệ để lưu.' });
    setBusy(true);
    const { error } = await sb.from('app_questions').insert(rows);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message.includes('too_many') ? 'Bài đã đủ 2000 câu quản trị thêm.' : 'Chưa lưu được (đã chạy migration 0088 chưa?).' });
    setDrafts([]);
    await loadSaved();
    setMsg({ ok: true, text: `Đã lưu ${rows.length} câu${status === 'published' ? ' và xuất bản — học sinh thấy khi mở lại bài' : ' (nháp)'}.` });
  };
  const setStatus = async (id: string, status: AppQuestionRow['status']) => { await sb.from('app_questions').update({ status, updated_at: new Date().toISOString() }).eq('id', id); await loadSaved(); };
  const remove = async (id: string) => { if (!confirm('Xoá hẳn câu này? Không khôi phục được.')) return; await sb.from('app_questions').delete().eq('id', id); await loadSaved(); };
  const upd = (i: number, p: Partial<SoanDraft>) => setDrafts((ds) => ds.map((d, j) => (j === i ? { ...d, ...p } : d)));

  if (!me.isAdmin) return <p className="adm-alert is-error">Chỉ quản trị viên hệ thống được soạn câu cho app.</p>;
  const ok = drafts.filter((d) => d.include && !blocking(d)).length;

  return (
    <div className="adm-stack sc">
      <div className="adm-head">
        <div>
          <h1>Soạn câu mới</h1>
          <p>Chọn bài → chép mẫu prompt cho trợ lý AI → nạp file Word kết quả → máy kiểm, cô duyệt → xuất bản cho học sinh.</p>
        </div>
      </div>
      {msg && <p className={`adm-alert ${msg.ok ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}

      {/* 1. Chọn bài */}
      <section className="adm-card">
        <h2 className="sc-step"><span>1</span> Chọn bài hoặc chuyên đề</h2>
        <div className="sc-row">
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
              {newLessons.length > 0 && <optgroup label="Bài mới theo sách (tổ tạo)">{newLessons.map((b) => <option key={b.id} value={b.lesson_id}>{b.ref ? `${b.ref}. ` : ''}{b.title}</option>)}</optgroup>}
              {topics.length > 0 && <optgroup label="Chuyên đề mới (quản trị tạo)">{topics.map((t) => <option key={t.id} value={topicLessonId(t.grade, t.slug)}>{t.name}</option>)}</optgroup>}
              <optgroup label="Chuyên đề nâng cao">{lessons.filter((l) => /^nc\d-/.test(l.id)).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</optgroup>
              <optgroup label="Bài theo sách · ôn tập">{lessons.filter((l) => !/^nc\d-/.test(l.id)).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</optgroup>
            </select>
          </label>
          <button type="button" className="adm-btn" onClick={() => setNewTopic((v) => !v)}><Plus size={16} aria-hidden="true" /> Chuyên đề mới</button>
        </div>
        {newTopic && (
          <div className="sc-new">
            <label className="adm-field"><span>Tên chuyên đề ({SUBJECT_NAME[subject]} lớp {grade})</span><input value={tName} onChange={(e) => setTName(e.target.value)} maxLength={120} placeholder="Vd. Bài toán tính ngược từ cuối" /></label>
            <label className="adm-field"><span>Mô tả ngắn (hiện cho học sinh, dùng trong prompt)</span><input value={tDesc} onChange={(e) => setTDesc(e.target.value)} maxLength={400} placeholder="Các dạng bài chính của chuyên đề" /></label>
            <button type="button" className="adm-btn is-primary" disabled={busy} onClick={createTopic}>Tạo chuyên đề</button>
          </div>
        )}
        {target && <p className="adm-muted">Mã bài: <code>{target.lessonId}</code> · câu đã có trong bài: {existing.length}</p>}
      </section>

      {target && (
        <>
          {/* 2. Ma trận & prompt */}
          <section className="adm-card">
            <h2 className="sc-step"><span>2</span> Ma trận câu hỏi &amp; mẫu prompt</h2>
            <p className="adm-muted">Đánh dấu dạng câu cần soạn, nhập số câu của từng dạng ở từng cấp, rồi bấm <b>Tạo prompt</b>.</p>
            <div className="adm-table-wrap">
              <table className="adm-table sc-matrix">
                <thead>
                  <tr><th scope="col">Dạng câu</th>{LV.map((l) => <th key={l} scope="col">L{l}</th>)}<th scope="col">Tổng</th></tr>
                </thead>
                <tbody>
                  {SOAN_TYPES.map((t) => {
                    const on = types.includes(t);
                    return (
                      <tr key={t} className={on ? '' : 'is-off'}>
                        <th scope="row"><label className="adm-check"><input type="checkbox" checked={on} onChange={(e) => setTypes((x) => (e.target.checked ? [...x, t] : x.filter((y) => y !== t)))} /> {TYPE_TAG[t]}</label></th>
                        {LV.map((l) => (
                          <td key={l}><input type="number" min={0} max={20} disabled={!on} value={on ? matrix[t][l] : 0} aria-label={`${TYPE_TAG[t]} cấp L${l}`} onChange={(e) => setCell(t, l, Number(e.target.value))} /></td>
                        ))}
                        <td className="sc-sum">{on ? LV.reduce((a, l) => a + matrix[t][l], 0) : 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr><th scope="row">Tổng</th>{LV.map((l) => <td key={l} className="sc-sum">{plan.filter((p) => p.level === l).length}</td>)}<td className="sc-sum sc-total">{plan.length}</td></tr>
                </tfoot>
              </table>
            </div>
            <div className="adm-actions">
              <button type="button" className="adm-btn is-primary" disabled={!plan.length} onClick={makePrompt}><Wand2 size={16} aria-hidden="true" /> {prompt && !stale ? 'Tạo lại prompt' : 'Tạo prompt'} ({plan.length} câu)</button>
              {!plan.length && <span className="adm-muted">Chọn ít nhất một dạng và nhập số câu.</span>}
              {stale && <span className="sc-stale">Ma trận đã đổi — bấm Tạo prompt để cập nhật.</span>}
            </div>
            {prompt && (
              <>
                <textarea className="sc-prompt" readOnly value={prompt} rows={14} aria-label="Prompt đã tạo" onFocus={(e) => e.currentTarget.select()} />
                <div className="adm-actions">
                  <button type="button" className="adm-btn is-primary" onClick={copyPrompt}>{copied ? <><Check size={16} aria-hidden="true" /> Đã sao chép</> : <><ClipboardCopy size={16} aria-hidden="true" /> Sao chép prompt</>}</button>
                  <button type="button" className="adm-btn" onClick={downloadWord}><Download size={16} aria-hidden="true" /> Tải prompt (Word)</button>
                </div>
                <ol className="sc-howto">
                  <li>Dán prompt vào ChatGPT / Claude / Gemini.</li>
                  <li>Trợ lý trả về một khối văn bản (có nút sao chép) và có thể kèm file Word.</li>
                  <li>Ở bước 3: nạp file Word đó, hoặc sao chép khối văn bản rồi dán vào ô.</li>
                </ol>
              </>
            )}
          </section>

          {/* 3. Nạp & máy kiểm */}
          <section className="adm-card">
            <h2 className="sc-step"><span>3</span> Nạp kết quả</h2>
            <div className="sc-row">
              <label className="adm-btn sc-file"><FileUp size={16} aria-hidden="true" /> Chọn file Word / PDF / Excel / .txt
                <input type="file" accept={ACCEPT_DOCS} onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              <span className="adm-muted">hoặc dán văn bản:</span>
            </div>
            <textarea className="sc-paste" rows={5} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Câu 1. [L2] [Chọn 1]\n…'} aria-label="Dán câu hỏi" />
            <div className="adm-actions"><button type="button" className="adm-btn" disabled={!paste.trim()} onClick={() => read(paste.split('\n'), 'Dán văn bản')}><Wand2 size={16} aria-hidden="true" /> Đọc văn bản đã dán</button></div>
          </section>

          {drafts.length > 0 && (
            <section className="adm-card">
              <h2 className="sc-step"><span>4</span> Máy kiểm & duyệt <small className="adm-muted">{drafts.length} câu · {ok} câu sẽ lưu · {drafts.filter(blocking).length} câu lỗi phải sửa trong file</small></h2>
              <ol className="sc-list">
                {drafts.map((d, i) => {
                  const bad = blocking(d);
                  return (
                    <li key={i} className={`sc-q${bad ? ' is-bad' : d.issues.length ? ' is-warn' : ''}${d.include ? '' : ' is-off'}`}>
                      <div className="sc-q-head">
                        <label className="adm-check"><input type="checkbox" disabled={bad} checked={d.include && !bad} onChange={(e) => upd(i, { include: e.target.checked })} /> Câu {d.n}</label>
                        <select value={d.level} onChange={(e) => upd(i, { level: Number(e.target.value) as Level })} aria-label={`Cấp câu ${d.n}`}>{LV.map((l) => <option key={l} value={l}>L{l}</option>)}</select>
                        <span className="adm-tag is-soft">{TYPE_TAG[d.type]}</span>
                      </div>
                      <p className="sc-q-prompt">{d.prompt}</p>
                      <QuestionImagePicker value={d.figure} onChange={(f) => upd(i, { figure: f })} />
                      {d.left ? <p className="sc-q-ans">{d.correctText.join(' · ')}</p> : d.options.length > 0 && d.type !== 'ordering'
                        ? <ul className="sc-opts">{d.options.map((o, k) => <li key={k} className={d.correctText.includes(o) ? 'is-right' : ''}>{String.fromCharCode(65 + k)}. {o}</li>)}</ul>
                        : <p className="sc-q-ans">Đáp án: {d.correctText.join(d.type === 'ordering' ? ' / ' : ' | ') || '—'}</p>}
                      {d.explanation && <p className="adm-muted sc-q-sol">Lời giải: {d.explanation}</p>}
                      {d.issues.length > 0 && <ul className="sc-issues">{d.issues.map((x, k) => <li key={k}>{x}</li>)}</ul>}
                    </li>
                  );
                })}
              </ol>
              <div className="adm-actions">
                <button type="button" className="adm-btn is-primary" disabled={busy || !ok} onClick={() => save('published')}>Lưu & xuất bản {ok} câu</button>
                <button type="button" className="adm-btn" disabled={busy || !ok} onClick={() => save('draft')}>Lưu nháp</button>
              </div>
            </section>
          )}

          {saved.length > 0 && (
            <section className="adm-card">
              <h2 className="sc-step"><span>✓</span> Câu quản trị đã thêm cho bài ({saved.length})</h2>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead><tr><th scope="col">Cấp</th><th scope="col">Dạng</th><th scope="col">Đề</th><th scope="col">Trạng thái</th><th scope="col"><span className="sr-only">Thao tác</span></th></tr></thead>
                  <tbody>
                    {saved.map((q) => (
                      <tr key={q.id} className={q.status === 'published' ? '' : 'is-off'}>
                        <td>L{q.level}</td>
                        <td>{TYPE_TAG[q.type as SoanType] ?? q.type}</td>
                        <td className="sc-cell">{q.prompt}</td>
                        <td><span className={`adm-tag${q.status === 'published' ? '' : ' is-soft'}`}>{q.status === 'published' ? 'Đang dùng' : q.status === 'draft' ? 'Nháp' : 'Đã ẩn'}</span></td>
                        <td className="adm-row-tools">
                          {q.status === 'published'
                            ? <button type="button" className="adm-icon" aria-label="Ẩn câu" title="Ẩn với học sinh" onClick={() => setStatus(q.id, 'hidden')}><EyeOff size={16} aria-hidden="true" /></button>
                            : <button type="button" className="adm-icon" aria-label="Xuất bản câu" title="Xuất bản" onClick={() => setStatus(q.id, 'published')}><Eye size={16} aria-hidden="true" /></button>}
                          <button type="button" className="adm-icon" aria-label="Xoá câu" title="Xoá" onClick={() => remove(q.id)}><Trash2 size={16} aria-hidden="true" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
