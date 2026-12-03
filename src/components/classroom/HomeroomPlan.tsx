'use client';

// Sổ chủ nhiệm — phần kế hoạch chi tiết: kế hoạch theo tuần trong tháng đang chọn (tuần này tô nổi)
// và các mốc sắp tới (cuộc thi kèm lộ trình ôn 4 tuần, kiểm tra định kỳ, ngày lễ). Dữ liệu nằm trong Book của HomeroomBook.
import { useState } from 'react';
import Link from 'next/link';
import { CalendarClock, EyeOff, Eye, Pencil, Plus, RotateCcw, Sparkles, Trash2, Trophy } from 'lucide-react';
import { uid } from '@/lib/classroom/use-class-tool';
import {
  KIND_LABEL, ROUTE, daysBetween, fmtDm, iso, parseIso, presetEvents, routeWeek, toolsFor, weekHint, weeksOfMonth, yearOfMonth,
  type Ev, type EvKind,
} from '@/lib/classroom/homeroom-events';
import '@/styles/scn.css';

const dm = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;

/** Kế hoạch từng tuần của tháng m (năm học bắt đầu y0). */
export function WeekPlans({ m, y0, weeks, events, onChange }: {
  m: number; y0: number; weeks: Record<string, string>; events: Ev[]; onChange: (key: string, text: string) => void;
}) {
  const now = new Date();
  const list = weeksOfMonth(m, yearOfMonth(m, y0));
  const cur = list.find((w) => now >= w.from && daysBetween(now, w.to) >= 0);
  return (
    <div className="scn-weeks" aria-label={`Kế hoạch theo tuần tháng ${m}`}>
      {list.map((w) => {
        const isNow = w === cur;
        const inWeek = events.filter((e) => !e.hidden && parseIso(e.date) >= w.from && parseIso(e.date) <= w.to);
        const text = weeks[w.key] ?? '';
        const hint = weekHint(w, events);
        return (
          <article key={w.key} className={`scn-week ${isNow ? 'is-now' : ''}`}>
            <header>
              <b>Tuần {w.n}</b>
              <span className="scn-wdate">{dm(w.from)} – {dm(w.to)}</span>
              {isNow && <span className="scn-chip is-now">Tuần này</span>}
            </header>
            {inWeek.length > 0 && (
              <ul className="scn-wev">{inWeek.map((e) => <li key={e.id} className={`scn-k-${e.kind}`}>{fmtDm(e.date)} · {e.title}</li>)}</ul>
            )}
            <textarea rows={isNow ? 4 : 3} value={text} maxLength={2000} aria-label={`Kế hoạch tuần ${w.n} tháng ${m}`}
              placeholder={hint || 'Việc chính của tuần…'} onChange={(e) => onChange(w.key, e.target.value)} />
            {!text.trim() && hint && (
              <button type="button" className="mini-btn" onClick={() => onChange(w.key, hint)}><Sparkles aria-hidden="true" /> Dùng gợi ý</button>
            )}
          </article>
        );
      })}
    </div>
  );
}

const blank = (): Ev => ({ id: uid(), title: '', kind: 'khac', date: iso(new Date()), note: '' });

/** Các mốc sắp tới: mặc định 2 tháng tới, có nút xem cả năm. */
export function UpcomingEvents({ classId, grade, y0, events, onChange }: {
  classId: string; grade: number; y0: number; events: Ev[]; onChange: (next: Ev[]) => void;
}) {
  const [all, setAll] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [edit, setEdit] = useState<Ev | null>(null);
  const now = new Date();
  const hiddenCount = events.filter((e) => e.hidden).length;
  const list = events
    .filter((e) => (showHidden || !e.hidden))
    .filter((e) => { const left = daysBetween(now, parseIso(e.date)); return all ? true : left >= -1 && left <= 62; })
    .sort((a, b) => a.date.localeCompare(b.date));

  const put = (e: Ev) => onChange(events.some((x) => x.id === e.id) ? events.map((x) => (x.id === e.id ? e : x)) : [...events, e]);
  const saveEdit = () => {
    if (!edit || !edit.title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(edit.date)) return;
    // thầy cô đã sửa ngày theo thông báo → không còn là "dự kiến"
    const old = events.find((x) => x.id === edit.id);
    put({ ...edit, title: edit.title.trim(), estimate: old && old.date !== edit.date ? false : edit.estimate });
    setEdit(null);
  };
  const restore = () => {
    const have = new Set(events.map((e) => e.preset).filter(Boolean));
    onChange([...events.map((e) => (e.preset ? { ...e, hidden: false } : e)), ...presetEvents(y0).filter((p) => !have.has(p.preset))]);
  };

  return (
    <section className="dash-card scn-sec" aria-labelledby="scn-up-title">
      <div className="scn-row">
        <h2 id="scn-up-title"><CalendarClock aria-hidden="true" /> {all ? 'Các mốc cả năm học' : 'Sắp tới (2 tháng)'}</h2>
        <div className="scn-acts">
          <button type="button" className="mini-btn" onClick={() => setAll((v) => !v)}>{all ? 'Chỉ xem sắp tới' : 'Xem cả năm'}</button>
          <button type="button" className="mini-btn" onClick={() => setEdit(blank())}><Plus aria-hidden="true" /> Thêm sự kiện</button>
        </div>
      </div>
      <p className="scn-warn">Mốc cuộc thi và kiểm tra ghi <b>dự kiến</b> theo nhịp các năm trước — thầy cô chỉnh theo thông báo của trường / Phòng.</p>

      {edit && !events.some((x) => x.id === edit.id) && <EventForm ev={edit} setEv={setEdit} onSave={saveEdit} onCancel={() => setEdit(null)} />}

      {!list.length && <p className="dash-muted">Chưa có mốc nào trong 2 tháng tới. Bấm “Xem cả năm” hoặc “Thêm sự kiện”.</p>}
      <div className="scn-evs">
        {list.map((e) => {
          if (edit?.id === e.id) return <EventForm key={e.id} ev={edit} setEv={setEdit} onSave={saveEdit} onCancel={() => setEdit(null)} />;
          const d = parseIso(e.date);
          const left = daysBetween(now, d);
          const rw = e.contest ? routeWeek(e, now) : -1;
          const tools = toolsFor(e, classId, grade);
          return (
            <article key={e.id} className={`scn-ev scn-k-${e.kind} ${e.hidden ? 'is-hidden' : ''}`}>
              <div className="scn-evdate" aria-hidden="true"><b>{d.getDate()}</b><span>Th{d.getMonth() + 1}</span></div>
              <div className="scn-evbody">
                <header>
                  <b>{e.contest && <Trophy aria-hidden="true" />} {e.title}</b>
                  <span className="scn-chip">{KIND_LABEL[e.kind]}</span>
                  {e.estimate && <span className="scn-chip is-est" title="Thầy cô chỉnh theo thông báo của trường / Phòng">dự kiến</span>}
                  <span className="scn-left">{left > 0 ? `còn ${left} ngày` : left === 0 ? 'hôm nay' : 'đã qua'}</span>
                </header>
                {e.note && <p className="scn-evnote">{e.note}</p>}
                {e.contest && (
                  <ol className="scn-route" aria-label="Lộ trình ôn 4 tuần">
                    {ROUTE[e.contest].map((t, i) => {
                      const from = new Date(d); from.setDate(d.getDate() - 7 * (4 - i) + 1);
                      return (
                        <li key={i} className={i === rw ? 'is-now' : i < rw ? 'is-past' : ''}>
                          <span>{i === 3 ? 'Tuần thi' : `${4 - i} tuần trước`} · từ {dm(from)}</span>
                          {t}
                        </li>
                      );
                    })}
                  </ol>
                )}
                <div className="scn-evact">
                  {tools.map((t) => <Link key={t.href} href={t.href} className="mini-btn is-go">{t.label} →</Link>)}
                  <span className="scn-sp" />
                  <button type="button" className="mini-btn" aria-label={`Sửa ${e.title}`} onClick={() => setEdit({ ...e })}><Pencil aria-hidden="true" /></button>
                  <button type="button" className="mini-btn" aria-label={e.hidden ? `Hiện lại ${e.title}` : `Ẩn ${e.title}`} onClick={() => put({ ...e, hidden: !e.hidden })}>
                    {e.hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
                  </button>
                  {!e.preset && (
                    <button type="button" className="mini-btn is-danger" aria-label={`Xoá ${e.title}`} onClick={() => window.confirm('Xoá sự kiện này?') && onChange(events.filter((x) => x.id !== e.id))}><Trash2 aria-hidden="true" /></button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className="scn-acts">
        {hiddenCount > 0 && <button type="button" className="mini-btn" onClick={() => setShowHidden((v) => !v)}>{showHidden ? 'Bỏ hiện mốc đã ẩn' : `Hiện mốc đã ẩn (${hiddenCount})`}</button>}
        <button type="button" className="mini-btn" onClick={restore}><RotateCcw aria-hidden="true" /> Khôi phục mốc gợi ý</button>
      </div>
    </section>
  );
}

function EventForm({ ev, setEv, onSave, onCancel }: { ev: Ev; setEv: (e: Ev) => void; onSave: () => void; onCancel: () => void }) {
  return (
    <div className="scn-evform">
      <label>Tên sự kiện<input value={ev.title} maxLength={120} autoFocus placeholder="Vd: Hội diễn văn nghệ của trường" onChange={(e) => setEv({ ...ev, title: e.target.value })} /></label>
      <label>Ngày<input type="date" value={ev.date} onChange={(e) => setEv({ ...ev, date: e.target.value })} /></label>
      <label>Loại
        <select value={ev.kind} onChange={(e) => setEv({ ...ev, kind: e.target.value as EvKind })}>
          {(Object.keys(KIND_LABEL) as EvKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
      </label>
      <label className="is-wide">Ghi chú<input value={ev.note} maxLength={300} placeholder="Vd: em nào dự thi, cần chuẩn bị gì" onChange={(e) => setEv({ ...ev, note: e.target.value })} /></label>
      <div className="scn-acts">
        <button type="button" className="btn btn-primary btn-sm" disabled={!ev.title.trim()} onClick={onSave}>Lưu</button>
        <button type="button" className="mini-btn" onClick={onCancel}>Huỷ</button>
      </div>
    </div>
  );
}
