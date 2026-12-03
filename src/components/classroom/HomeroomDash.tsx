'use client';

// Sổ chủ nhiệm — phần tổng quan đầu trang: banner mục tiêu, 4 ô số liệu, tiến độ kế hoạch tháng,
// học sinh cần quan tâm, việc sắp tới + lời nhắc của Milo, 4 thẻ dẫn xuống từng phần chi tiết.
import Image from 'next/image';
import { BarChart3, CalendarCheck, CalendarDays, ChevronRight, Heart, NotebookPen, Sparkles, Target, Users } from 'lucide-react';
import { fmtDm, iso, parseIso, daysBetween } from '@/lib/classroom/homeroom-events';
import { MONTHS, TASK_LABEL, miloTip, pct, progressNow, taskState, upcoming, type Book, type Task } from '@/lib/classroom/homeroom-book';
import '@/styles/scn.css';

type Props = {
  b: Book; className: string; students: { id: string; name: string }[];
  onToggle: (m: string, id: string) => void; onFill: () => void;
};

const DEFAULT_QUOTE = ['Xây dựng lớp học:', 'Đoàn kết – Chăm ngoan –', 'Học tốt – Phát triển toàn diện'];
const initials = (n: string) => n.trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() ?? '?';
const tone = (n: string) => ['is-blue', 'is-pink', 'is-green', 'is-violet', 'is-orange'][[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 5];

export default function HomeroomDash({ b, className, students, onToggle, onFill }: Props) {
  const now = new Date();
  const p = progressNow(b, now);
  const mPct = pct(p.monthC);
  const open = b.watch.filter((w) => !w.done);
  const next = upcoming(b, now, 45);
  const nextEv = next.filter((u) => u.kind !== 'task');
  const goalLines = b.goals.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const quote = goalLines.length ? goalLines : DEFAULT_QUOTE;
  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? '(em đã rời lớp)';
  const recent = (dates: string[]) => dates.some((d) => daysBetween(parseIso(d), now) <= 14);
  const monthHasNoTasks = MONTHS.includes(p.month) && !p.monthC.total;

  return (
    <div className="scn-d">
      {/* Banner: mục tiêu năm học */}
      <section className="scn-d-hero" aria-label="Mục tiêu năm học">
        <blockquote>{quote.map((l, i) => <span key={i}>{i === 0 ? '“' : ''}{l}{i === quote.length - 1 ? '”' : ''}</span>)}</blockquote>
        <Image src="/brand/dash/class-kids.webp" alt="" width={230} height={170} className="scn-d-kids" />
        <Image src="/brand/dash/teacher.webp" alt="" width={226} height={170} className="scn-d-teacher" />
      </section>

      {/* 4 ô số liệu */}
      <ul className="scn-d-stats" aria-label="Số liệu sổ chủ nhiệm">
        <li className="is-violet"><Users aria-hidden="true" /><div><small>Sĩ số lớp</small><b>{students.length} <i>học sinh</i></b><span>Lớp {className}</span></div></li>
        <li className="is-green"><CalendarCheck aria-hidden="true" /><div><small>Công việc tháng {p.month}</small><b>{p.monthC.done} <i>/ {p.monthC.total}</i></b><span>Đã hoàn thành</span></div>
          <i className="scn-ring" style={{ '--p': mPct } as React.CSSProperties}><span>{mPct}%</span></i></li>
        <li className="is-pink"><Heart aria-hidden="true" /><div><small>Học sinh cần quan tâm</small><b>{String(open.length).padStart(2, '0')} <i>em</i></b><span>Đang theo dõi, hỗ trợ</span></div></li>
        <li className="is-blue"><CalendarDays aria-hidden="true" /><div><small>Sự kiện sắp tới</small><b>{nextEv.length} <i>mốc</i></b>
          <span>{nextEv[0] ? `Gần nhất: ${fmtDm(nextEv[0].date)} · còn ${daysBetween(now, parseIso(nextEv[0].date))} ngày` : 'Trong 45 ngày tới'}</span></div></li>
      </ul>

      <div className="scn-d-grid">
        {/* Tiến độ kế hoạch tháng */}
        <section className="scn-d-card" aria-labelledby="scn-d-month">
          <h2 id="scn-d-month"><CalendarDays aria-hidden="true" /> Tiến độ kế hoạch tháng {p.month}<a href="#ke-hoach">Xem chi tiết <ChevronRight aria-hidden="true" /></a></h2>
          <div className="scn-bar" aria-hidden="true"><span style={{ width: `${mPct}%` }} /></div>
          <p className="scn-d-sum">Hoàn thành <b>{p.monthC.done}/{p.monthC.total}</b> nhiệm vụ <em>{mPct}%</em></p>
          {monthHasNoTasks ? (
            <p className="dash-muted">Tháng này chưa có nhiệm vụ. <button type="button" className="mini-btn" onClick={onFill}>Điền gợi ý</button></p>
          ) : (
            <ul className="scn-d-tasks">
              {p.monthList.slice(0, 6).map((t: Task) => {
                const st = taskState(t, now);
                return (
                  <li key={t.id}>
                    <label><input type="checkbox" checked={t.done} onChange={() => onToggle(p.month, t.id)} /> <span>{t.text || '(chưa đặt tên)'}</span></label>
                    {t.date && <time>{fmtDm(t.date)}</time>}
                    <span className={`scn-st is-${st}`}>{TASK_LABEL[st]}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="scn-d-mini">Tuần này: <b>{p.weekC.done}/{p.weekC.total}</b> · Hôm nay: <b>{p.todayC.done}/{p.todayC.total}</b>{p.late.length > 0 && <> · <span className="is-late">{p.late.length} quá hạn</span></>}</p>
        </section>

        {/* Học sinh cần quan tâm */}
        <section className="scn-d-card" aria-labelledby="scn-d-watch">
          <h2 id="scn-d-watch"><Heart aria-hidden="true" /> Học sinh cần quan tâm<a href="#quan-tam">Xem tất cả <ChevronRight aria-hidden="true" /></a></h2>
          {!open.length && <p className="dash-muted">Chưa theo dõi em nào. Thêm ở mục “Em cần quan tâm” bên dưới.</p>}
          <ul className="scn-d-kids-list">
            {open.slice(0, 5).map((w) => {
              const n = nameOf(w.studentId);
              const helping = recent(w.notes.map((x) => x.date));
              return (
                <li key={w.id}>
                  <span className={`scn-av ${tone(n)}`} aria-hidden="true">{initials(n)}</span>
                  <span className="scn-d-who"><b>{n}</b><small>{w.issue || 'Chưa ghi vấn đề'}</small></span>
                  <span className={`scn-st ${helping ? 'is-doing' : 'is-watch'}`}>{helping ? 'Đang hỗ trợ' : 'Theo dõi'}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Việc sắp tới + Milo nhắc */}
        <div className="scn-d-stack">
          <section className="scn-d-card" aria-labelledby="scn-d-next">
            <h2 id="scn-d-next"><CalendarCheck aria-hidden="true" /> Công việc sắp tới<a href="#sap-toi">Lịch <ChevronRight aria-hidden="true" /></a></h2>
            {!next.length && <p className="dash-muted">Không có việc nào trong 45 ngày tới.</p>}
            <ul className="scn-d-next">
              {next.slice(0, 5).map((u) => (
                <li key={u.id} className={u.kind === 'task' ? '' : `scn-k-${u.kind}`}>
                  <span className="scn-dot" aria-hidden="true" />
                  <span>{u.title}{u.estimate && <em> (dự kiến)</em>}</span>
                  <time className={u.date === iso(now) ? 'is-today' : ''}>{fmtDm(u.date)}</time>
                </li>
              ))}
            </ul>
          </section>
          <section className="scn-d-card scn-d-milo" aria-label="Milo nhắc">
            <Image src="/brand/milo-sm.webp" alt="" width={64} height={64} className="scn-d-milo-img" />
            <div><h2><Sparkles aria-hidden="true" /> Milo nhắc</h2><p>{miloTip(b, now)}</p></div>
          </section>
        </div>
      </div>

      {/* 4 thẻ dẫn xuống phần chi tiết */}
      <nav className="scn-d-nav" aria-label="Các phần của sổ">
        <a href="#muc-tieu" className="is-green"><Target aria-hidden="true" /><span><b>Mục tiêu năm học</b><small>Chỉ tiêu, kế hoạch, kết quả</small></span><ChevronRight aria-hidden="true" /></a>
        <a href="#ke-hoach" className="is-blue"><NotebookPen aria-hidden="true" /><span><b>Kế hoạch theo tháng</b><small>Nhiệm vụ, tuần, tiến độ</small></span><ChevronRight aria-hidden="true" /></a>
        <a href="#quan-tam" className="is-pink"><Heart aria-hidden="true" /><span><b>Học sinh cần quan tâm</b><small>Theo dõi, hỗ trợ, kết quả</small></span><ChevronRight aria-hidden="true" /></a>
        <a href="#tien-do" className="is-violet"><BarChart3 aria-hidden="true" /><span><b>Tổng kết – Báo cáo</b><small>Bảng điểm, tiến độ theo bài</small></span><ChevronRight aria-hidden="true" /></a>
      </nav>
    </div>
  );
}
