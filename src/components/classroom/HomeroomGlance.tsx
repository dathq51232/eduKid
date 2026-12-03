'use client';

// Ô "Sổ chủ nhiệm" ở trang chủ giáo viên: tiến độ tháng / tuần / hôm nay, việc cần làm, mốc quan trọng sắp tới,
// số em đang theo dõi. Chỉ đọc (sửa trong Sổ chủ nhiệm) — đọc class_tool_state tool = 'chu-nhiem' một lần khi mở trang.
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronRight, Heart, Trophy } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { daysBetween, fmtDm, iso, parseIso } from '@/lib/classroom/homeroom-events';
import { normBook, pct, progressNow, upcoming, type Book, type Count } from '@/lib/classroom/homeroom-book';
import '@/styles/scn.css';

function Bar({ label, c }: { label: string; c: Count }) {
  return (
    <li>
      <span>{label}</span>
      <span className="scn-bar" aria-hidden="true"><span style={{ width: `${pct(c)}%` }} /></span>
      <b>{c.total ? `${c.done}/${c.total}` : '—'}</b>
    </li>
  );
}

export default function HomeroomGlance({ classId, base, initial }: { classId: string; base: string; initial?: Book }) {
  const supabase = useMemo(() => { try { return createClient(); } catch { return null; } }, []);
  const [b, setB] = useState<Book | null>(initial ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (initial || !supabase) return;
    let live = true;
    void supabase.rpc('teacher_tool_get', { p_class: classId, p_tool: 'chu-nhiem' }).then(({ data, error }) => {
      if (!live) return;
      if (error) setFailed(true); else setB(normBook(data as Partial<Book> | null));
    }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [supabase, classId, initial]);

  const href = `${base}/chu-nhiem`;
  if (failed) return null; // chưa chạy migration 0077 → ẩn ô
  const now = new Date();
  const p = b ? progressNow(b, now) : null;
  const todo = p ? [...p.late, ...p.weekList.filter((t) => !t.done && !p.late.includes(t))].slice(0, 4) : [];
  const evs = b ? upcoming(b, now, 60).filter((u) => u.kind !== 'task').slice(0, 3) : [];
  const watching = b ? b.watch.filter((w) => !w.done).length : 0;

  return (
    <section className="tdy-card scn-g" aria-labelledby="scn-g-h">
      <h2 id="scn-g-h"><BookOpen aria-hidden="true" /> Sổ chủ nhiệm <Link href={href}>Mở sổ <ChevronRight aria-hidden="true" /></Link></h2>
      {!b || !p ? <p className="dash-muted">Đang tải…</p> : (
        <div className="scn-g-body">
          <div>
            <h3>Tiến độ kế hoạch</h3>
            <ul className="scn-g-bars">
              <Bar label={`Tháng ${p.month}`} c={p.monthC} />
              <Bar label="Tuần này" c={p.weekC} />
              <Bar label="Hôm nay" c={p.todayC} />
            </ul>
            {!p.monthC.total && <p className="dash-muted">Tháng này chưa có nhiệm vụ — <Link href={`${href}#ke-hoach`}>lập kế hoạch</Link>.</p>}
            {todo.length > 0 && (
              <ul className="scn-g-todo">
                {todo.map((t) => (
                  <li key={t.id} className={t.date < iso(now) ? 'is-late' : ''}><time>{fmtDm(t.date)}</time> {t.text}</li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3>Sự kiện quan trọng</h3>
            {!evs.length && <p className="dash-muted">Không có mốc nào trong 2 tháng tới.</p>}
            <ul className="scn-g-evs">
              {evs.map((e) => {
                const left = daysBetween(now, parseIso(e.date));
                return (
                  <li key={e.id} className={`scn-k-${e.kind}`}>
                    <span className="scn-g-date"><b>{parseIso(e.date).getDate()}</b>Th{parseIso(e.date).getMonth() + 1}</span>
                    <span>{e.kind === 'thi' && <Trophy aria-hidden="true" />}{e.title}{e.estimate && <em> · dự kiến</em>}</span>
                    <small>{left === 0 ? 'hôm nay' : `còn ${left} ngày`}</small>
                  </li>
                );
              })}
            </ul>
            <Link href={`${href}#quan-tam`} className="scn-g-watch"><Heart aria-hidden="true" /> {watching ? `${watching} em đang được theo dõi, hỗ trợ` : 'Chưa theo dõi em nào'}</Link>
          </div>
        </div>
      )}
    </section>
  );
}
