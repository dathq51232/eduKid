'use client';

// Sổ chủ nhiệm: tổng quan đầu trang (HomeroomDash) rồi các phần chi tiết — mục tiêu năm học, kế hoạch tháng
// (nhiệm vụ có ngày + ghi chú + theo tuần), mốc sắp tới (cuộc thi + lộ trình ôn), bảng điểm / tiến độ lớp,
// theo dõi em cần quan tâm. Lưu class_tool_state tool = 'chu-nhiem' (migration 0077), không cần bảng mới.
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, CheckCircle2, Plus, Printer, RotateCcw, Trash2, UserRoundSearch } from 'lucide-react';
import { saveLabel, uid, useClassTool } from '@/lib/classroom/use-class-tool';
import { fmtDm, parseIso, startYear, weeksOfMonth, yearOfMonth } from '@/lib/classroom/homeroom-events';
import { MONTHS, allTasks, hintTasks, normBook, type Book, type Watch } from '@/lib/classroom/homeroom-book';
import HomeroomDash from './HomeroomDash';
import { TaskEditor, UpcomingEvents, WeekPlans } from './HomeroomPlan';
import '@/styles/adm.css';
import '@/styles/btn.css';
import '@/styles/dash.css';
import '@/styles/mini.css';
import '@/styles/ct.css';
import '@/styles/hop.css';
import '@/styles/scn.css';

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (d: string) => d.split('-').reverse().join('/');
const EMPTY = normBook(null);

/** extra: phần máy chủ dựng sẵn (Bạn điểm cao nhất, Tiến độ theo bài) — mục "Tổng kết – Báo cáo". */
export default function HomeroomBook({ classId, className, grade, students, extra }: { classId: string; className: string; grade: number; students: { id: string; name: string }[]; extra?: ReactNode }) {
  const { data: b, update, loaded, missing, save } = useClassTool<Book>(classId, 'chu-nhiem', EMPTY, normBook);
  const [month, setMonth] = useState(() => String(new Date().getMonth() + 1));
  const [pick, setPick] = useState('');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [showDone, setShowDone] = useState(false);
  const [printing, setPrinting] = useState(false);
  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? '(em đã rời lớp)';
  const setW = (id: string, patch: Partial<Watch>) => update((x) => ({ ...x, watch: x.watch.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));
  const open = b.watch.filter((w) => !w.done);
  const shown = showDone ? b.watch.filter((w) => w.done) : open;
  const m = MONTHS.includes(month) ? month : '9';
  const y0 = startYear(b.year);
  const thisMonth = String(new Date().getMonth() + 1);

  /** Đánh dấu xong / chưa một nhiệm vụ (tìm ở mọi tháng nếu không biết tháng). */
  const toggle = (id: string, mk?: string) => update((x) => {
    const key = mk ?? MONTHS.find((k) => x.tasks[k]?.some((t) => t.id === id));
    if (!key) return x;
    return { ...x, tasks: { ...x.tasks, [key]: (x.tasks[key] ?? []).map((t) => (t.id === id ? { ...t, done: !t.done } : t)) } };
  });
  // chỉ điền tháng hiện tại và các tháng sau (tháng đã qua mà điền sẽ thành "quá hạn" giả); hè thì điền cả năm
  const fillHints = () => update((x) => {
    const cur = MONTHS.indexOf(thisMonth);
    return { ...x, tasks: Object.fromEntries(MONTHS.map((k, i) => [k, x.tasks[k]?.length || (cur >= 0 && i < cur) ? (x.tasks[k] ?? []) : hintTasks(k, startYear(x.year))])) };
  });
  const addWatch = () => {
    if (!pick) return;
    update((x) => ({ ...x, watch: [{ id: uid(), studentId: pick, issue: '', steps: '', notes: [], done: false }, ...x.watch] }));
    setPick(''); setShowDone(false);
  };
  const addNote = (w: Watch) => {
    const text = (draft[w.id] ?? '').trim();
    if (!text) return;
    setW(w.id, { notes: [{ id: uid(), date: today(), text }, ...w.notes] });
    setDraft((d) => ({ ...d, [w.id]: '' }));
  };
  const print = () => { setPrinting(true); window.setTimeout(() => { window.print(); setPrinting(false); }, 60); };

  return (
    <div className="ct hop scn">
      <div className="scn-top">
        <span className="scn-top-ic" aria-hidden="true"><BookOpen /></span>
        <div>
          <h1>Sổ chủ nhiệm – Lớp {className}</h1>
          <p className="ct-sub">Quản lý công tác chủ nhiệm, kế hoạch, theo dõi học sinh và đánh giá kết quả.</p>
        </div>
        <label className="scn-year">Năm học<input value={b.year} maxLength={20} onChange={(e) => update((x) => ({ ...x, year: e.target.value }))} /></label>
        <button type="button" className="btn btn-outline btn-sm" onClick={print} disabled={!loaded}><Printer aria-hidden="true" /> In / lưu PDF</button>
        <span className={`ct-save is-${save}`} aria-live="polite">{saveLabel(save)}</span>
      </div>
      {missing && <p className="adm-alert is-warn">Chưa chạy migration <code>0077_hop_ph_chu_nhiem_len_lop.sql</code> trên Supabase nên chưa lưu lại được.</p>}

      {!loaded ? <p className="dash-muted">Đang tải…</p> : (
        <>
          <HomeroomDash b={b} className={className} students={students} onToggle={(mk, id) => toggle(id, mk)} onFill={fillHints} />

          <h2 className="scn-part">Chi tiết sổ</h2>
          <section id="muc-tieu" className="dash-card scn-sec">
            <h2 className="scn-h">Mục tiêu năm học</h2>
            <textarea rows={4} value={b.goals} maxLength={4000} aria-label="Mục tiêu năm học"
              placeholder={'Vd: 100% em đọc thông viết thạo cuối năm\nLớp đạt danh hiệu Lớp tiên tiến\nKhông em nào bỏ học'}
              onChange={(e) => update((x) => ({ ...x, goals: e.target.value }))} />
            <p className="scn-hint">3 dòng đầu hiện trên banner đầu sổ.</p>
          </section>

          <section id="ke-hoach" className="dash-card scn-sec">
            <div className="scn-row">
              <h2>Kế hoạch từng tháng</h2>
              <button type="button" className="mini-btn" onClick={fillHints}>Điền gợi ý cho tháng còn trống</button>
            </div>
            <div className="scn-months" role="tablist" aria-label="Chọn tháng">
              {MONTHS.map((k) => {
                const l = b.tasks[k] ?? [];
                return (
                  <button key={k} type="button" role="tab" aria-selected={k === m} title={k === thisMonth ? 'Tháng này' : undefined}
                    className={`${k === m ? 'is-on' : ''} ${l.length ? 'has' : ''} ${k === thisMonth ? 'is-cur' : ''}`} onClick={() => setMonth(k)}>
                    T{k}{l.length > 0 && <small>{l.filter((t) => t.done).length}/{l.length}</small>}
                  </button>
                );
              })}
            </div>
            <TaskEditor key={m} m={Number(m)} y={yearOfMonth(Number(m), y0)} tasks={b.tasks[m] ?? []}
              onChange={(next) => update((x) => ({ ...x, tasks: { ...x.tasks, [m]: next } }))} />
            <textarea rows={3} value={b.months[m] ?? ''} maxLength={4000} aria-label={`Ghi chú tháng ${m}`} placeholder={`Ghi chú tháng ${m}…`}
              onChange={(e) => update((x) => ({ ...x, months: { ...x.months, [m]: e.target.value } }))} />
            <h3 className="scn-h3">Theo tuần{m === thisMonth ? ' — tháng này' : ` — tháng ${m}`}</h3>
            <WeekPlans m={Number(m)} y0={y0} weeks={b.weeks} events={b.events} tasks={b.tasks[m] ?? []}
              onChange={(key, text) => update((x) => ({ ...x, weeks: { ...x.weeks, [key]: text } }))} onToggle={(id) => toggle(id, m)} />
          </section>

          <UpcomingEvents classId={classId} grade={grade} y0={y0} events={b.events} onChange={(events) => update((x) => ({ ...x, events }))} />

          {extra && <div id="tien-do" className="scn-extra no-print">{extra}</div>}

          <section id="quan-tam" className="dash-card scn-sec">
            <div className="scn-row">
              <h2><UserRoundSearch aria-hidden="true" /> Em cần quan tâm ({open.length})</h2>
              <button type="button" className="mini-btn" onClick={() => setShowDone((v) => !v)}>{showDone ? 'Xem em đang theo dõi' : `Đã ổn (${b.watch.length - open.length})`}</button>
            </div>
            <div className="scn-add">
              <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Chọn học sinh">
                <option value="">— Chọn em cần theo dõi —</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button type="button" className="btn btn-primary btn-sm" disabled={!pick} onClick={addWatch}><Plus aria-hidden="true" /> Thêm</button>
            </div>
            {!shown.length && <p className="dash-muted">{showDone ? 'Chưa có em nào được đánh dấu đã ổn.' : 'Chưa theo dõi em nào. Chọn em hay vắng, học chậm, hoàn cảnh khó khăn… để ghi lại biện pháp và từng lần trao đổi.'}</p>}
            <div className="scn-cards">
              {shown.map((w) => (
                <article key={w.id} className={`scn-card ${w.done ? 'is-done' : ''}`}>
                  <header><b>{nameOf(w.studentId)}</b>
                    {w.done
                      ? <button type="button" className="mini-btn" onClick={() => setW(w.id, { done: false })}><RotateCcw aria-hidden="true" /> Theo dõi lại</button>
                      : <button type="button" className="mini-btn" onClick={() => setW(w.id, { done: true })}><CheckCircle2 aria-hidden="true" /> Đã ổn</button>}
                    <button type="button" className="mini-btn is-danger" aria-label={`Xoá theo dõi ${nameOf(w.studentId)}`} onClick={() => window.confirm('Xoá hồ sơ theo dõi này?') && update((x) => ({ ...x, watch: x.watch.filter((y) => y.id !== w.id) }))}><Trash2 aria-hidden="true" /></button>
                  </header>
                  <label>Vấn đề<input value={w.issue} maxLength={300} placeholder="Vd: hay nghỉ học, đọc còn đánh vần" onChange={(e) => setW(w.id, { issue: e.target.value })} /></label>
                  <label>Biện pháp<textarea rows={2} value={w.steps} maxLength={1500} placeholder="Vd: kèm 15 phút đầu giờ, nhắn PH mỗi tuần" onChange={(e) => setW(w.id, { steps: e.target.value })} /></label>
                  <div className="scn-note">
                    <input value={draft[w.id] ?? ''} maxLength={500} placeholder="Ghi nhanh hôm nay (đã gọi PH, tiến bộ…)" aria-label="Ghi chú mới"
                      onChange={(e) => setDraft((d) => ({ ...d, [w.id]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') addNote(w); }} />
                    <button type="button" className="mini-btn" onClick={() => addNote(w)}>Ghi</button>
                  </div>
                  {w.notes.length > 0 && (
                    <ul className="scn-log">{w.notes.slice(0, 6).map((n) => <li key={n.id}><time>{fmt(n.date)}</time> {n.text}</li>)}</ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {printing && createPortal(
        <article className="hop-print hop-doc">
          <h2>SỔ CHỦ NHIỆM LỚP {className.toUpperCase()}</h2>
          <p className="hop-c">Năm học {b.year}</p>
          <p><b>I. Mục tiêu năm học</b></p>
          <p className="hop-pre">{b.goals || '……………………'}</p>
          <p><b>II. Kế hoạch từng tháng</b></p>
          {MONTHS.map((k) => (
            <div key={k} className="scn-pw">
              <p><b>Tháng {k}:</b>{!(b.tasks[k] ?? []).length && !b.months[k]?.trim() ? ' ……………………' : ''}</p>
              {(b.tasks[k] ?? []).map((t) => <p key={t.id}>{t.done ? '☑' : '☐'} {t.date ? `${fmtDm(t.date)}: ` : ''}{t.text}</p>)}
              {b.months[k]?.trim() && <p className="hop-pre">Ghi chú: {b.months[k]}</p>}
              {weeksOfMonth(Number(k), yearOfMonth(Number(k), y0)).filter((w) => b.weeks[w.key]?.trim()).map((w) => (
                <p key={w.key} className="hop-pre">– Tuần {w.n} ({w.from.getDate()}/{w.from.getMonth() + 1}–{w.to.getDate()}/{w.to.getMonth() + 1}): {b.weeks[w.key]}</p>
              ))}
            </div>
          ))}
          <p><b>III. Các mốc trong năm học</b> (mốc thi, kiểm tra ghi “dự kiến” chỉnh theo thông báo của trường / Phòng)</p>
          {b.events.filter((e) => !e.hidden).sort((x, y) => x.date.localeCompare(y.date)).map((e) => (
            <p key={e.id}>• {fmtDm(e.date)}/{parseIso(e.date).getFullYear()}: {e.title}{e.estimate ? ' (dự kiến)' : ''}{e.note ? ` — ${e.note}` : ''}</p>
          ))}
          <p><b>IV. Theo dõi học sinh cần quan tâm</b></p>
          {b.watch.length ? b.watch.map((w) => (
            <div key={w.id} className="scn-pw">
              <p><b>{nameOf(w.studentId)}</b>{w.done ? ' (đã ổn)' : ''} — {w.issue || '…'}</p>
              {w.steps && <p className="hop-pre">Biện pháp: {w.steps}</p>}
              {w.notes.map((n) => <p key={n.id}>• {fmt(n.date)}: {n.text}</p>)}
            </div>
          )) : <p>Không có.</p>}
          <p className="hop-c">Tổng số nhiệm vụ cả năm: {allTasks(b).length} · đã hoàn thành {allTasks(b).filter((t) => t.done).length}</p>
        </article>, document.body,
      )}
    </div>
  );
}
