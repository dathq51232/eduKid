/* eslint-disable @next/next/no-img-element -- icon 3D có sẵn trong public, kích thước cố định */
// Giao diện "Trang của em" (học sinh) — bố cục 12/2026 theo ảnh thiết kế: nền xanh đêm, thẻ kính mờ, icon 3D.
// Dữ liệu do src/app/hoc-sinh/page.tsx tính sẵn (máy chủ, RLS) rồi truyền vào; component này chỉ vẽ.
// ≥ 1000px: hàng trên 2 cột (chào + học hôm nay | phòng thi + chuỗi ngày); hẹp hơn: 1 cột.
import Link from 'next/link';
import { CalendarDays, CheckCircle2, ChevronDown, Clock, Lock, Play, Users } from 'lucide-react';
import GalleryTeaser from '@/components/gallery/GalleryTeaser';
import { KidThemePicker, ThemedMilo } from '@/components/learn/KidWorld';
import { DailyChest, StickerShelf } from '@/components/learn/KidRewards';
import RoomJoin from '@/components/classroom/RoomJoin';
import SignOutButton from '@/components/classroom/SignOutButton';
import KnowledgeMapSubjects, { type SubjectMap } from '@/components/student/KnowledgeMapSubjects';
import { MUC_NAME, SUBJECT_NAME, dueInfo, type MyAssignment } from '@/lib/classroom/assignments';
import { owlOf, whenLabel, type MyRoom } from '@/lib/classroom/rooms';
import type { learningStreak } from '@/lib/streak';
import type { SubjectCode } from '@/lib/types';
import '@/styles/adm.css';
import '@/styles/btn.css';
import '@/styles/dash.css';
import '@/styles/result.css';
import '@/styles/task.css';
import '@/styles/hsm.css';

export type StudentResult = { id: string; lesson_title: string | null; lesson_code: string; subject_code: SubjectCode | null; grade: number | null; muc: number | null; score: number; total: number; points: number; created_at: string };

export type StudentHomeProps = {
  firstName: string;
  classLabel: string;
  grade: number;
  gate: { reason: string | null; until: string | null };
  locked: boolean;
  classLocked: boolean;
  payHref: string;
  /** con trong tài khoản gia đình: ba mẹ có trang riêng (đăng nhập email) → không hiện lối vào Góc Phụ huynh */
  familyChild?: boolean;
  nowMs: number;
  streak: ReturnType<typeof learningStreak>;
  weekGoal: number;
  todayCount: number;
  tasks: MyAssignment[];
  todo: MyAssignment[];
  workHref: (t: MyAssignment) => string | null;
  review?: StudentResult;
  reviewHref: string | null;
  /** bản đồ kiến thức đúng khối của em, mỗi môn một bản (Toán, Tiếng Việt, Tiếng Anh) */
  maps: SubjectMap[];
  lessonsDone: number;
  points: number;
  games: number;
  rooms: MyRoom[];
  results: StudentResult[];
};

const fmtNum = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
const dayLabel = (iso: string) => new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const F3 = (n: string) => `/emoji/f3d/${n}.webp`;

export default function StudentHomeView(p: StudentHomeProps) {
  const st = p.streak;
  const g = p.grade;
  const next = p.todo[0];
  const nextHref = next ? p.workHref(next) : null;
  const nextDue = next ? dueInfo(next.due_at) : null;

  // Phòng kiểm tra sắp tới: phòng thi lớp đang mở / sắp mở chưa làm → đề cô giao chưa làm
  const roomOpen = (r: MyRoom) => r.status === 'open' && p.nowMs >= Date.parse(r.opens_at) && p.nowMs < Date.parse(r.closes_at);
  const roomSoon = (r: MyRoom) => r.status === 'open' && p.nowMs < Date.parse(r.opens_at);
  const upRoom = p.rooms.filter((r) => !r.done && (roomOpen(r) || roomSoon(r))).sort((a, b) => a.opens_at.localeCompare(b.opens_at))[0];
  const upExam = upRoom ? undefined : p.todo.find((t) => t.kind === 'exam');
  const upExamHref = upExam ? p.workHref(upExam) : null;

  // Thẻ "Tiếp tục học": bài cô giao → bài cần ôn → bài mới
  const cont = p.locked && (p.classLocked || !next || !nextHref)
    ? p.familyChild
      ? { kicker: 'Tạm nghỉ', title: 'Nhờ ba mẹ xem học phí trong tài khoản của ba mẹ để em luyện tiếp nhé', href: p.payHref, cta: 'Nhờ ba mẹ', tone: 'is-lock' }
      : { kicker: 'Tạm nghỉ', title: 'Nhờ ba mẹ mở Góc Phụ huynh để em luyện tiếp nhé', href: p.payHref, cta: 'Góc Phụ huynh', tone: 'is-lock' }
    : next && nextHref
      ? { kicker: `Bài cô giao${p.todo.length > 1 ? ` · còn ${p.todo.length} bài` : ''} · hạn ${nextDue?.label}${nextDue?.overdue ? ' (quá hạn)' : ''}`, title: next.title, href: nextHref, cta: next.kind === 'exam' ? 'Làm đề' : 'Làm bài', tone: nextDue?.overdue ? 'is-over' : '' }
      : p.review && p.reviewHref
        ? { kicker: 'Tiếp tục học', title: p.review.lesson_title ?? p.review.lesson_code, href: p.reviewHref, cta: 'Học tiếp', tone: '' }
        : { kicker: 'Bắt đầu học', title: 'Chọn một bài em thích', href: `/chon-bai?grade=${g}`, cta: 'Vào học', tone: '' };

  // Ô học nhanh: hàng 1 năm ô vuông, hàng 2 hai ô ngang (icon 3D có sẵn trong dự án)
  const tiles: [string, string, string][] = [
    ['/brand/ph/tieng-viet.webp', 'Tiếng Việt', `/chon-bai?subject=tieng-viet&grade=${g}`],
    [F3('mountain'), 'Chinh phục Toán', `/chon-bai?subject=toan&grade=${g}`],
    ['/brand/ph/tieng-anh.webp', 'English Journey', '/tieng-anh'],
    [F3('puzzle-piece'), 'Game trí tuệ', '/tro-choi'],
    [F3('chess-pawn'), 'Đấu cờ', '/co'],
  ];
  const wide: [string, string, string][] = [
    ['/brand/ph/target.webp', 'Thử thách', `/chon-bai?grade=${g}&nc=1`],
    ['/brand/dash/stat-clip3d.webp', 'Luyện tập', `/chon-bai?grade=${g}`],
  ];

  // Gợi ý cuối trang
  const tip = next && p.review && p.reviewHref
    ? { title: `Ôn lại: ${p.review.lesson_title ?? p.review.lesson_code}`, sub: `Lần trước em đúng ${p.review.score}/${p.review.total} câu, thử lại để được nhiều sao hơn nhé!`, href: p.reviewHref }
    : { title: 'Thử sức chuyên đề nâng cao', sub: 'Giúp em củng cố kiến thức, có 3 cấp Khởi động – Nâng cao – Đỉnh cao.', href: `/chon-bai?grade=${g}&nc=1` };

  const hasLists = p.rooms.length > 0 || p.tasks.length > 0 || p.results.length > 0;

  return (
    <main className="hsm">
      {p.gate.reason === 'plan_locked' && (
        <p id="tam-khoa" className="adm-alert is-warn tuition-banner" role="status"><Lock aria-hidden="true" /> Tài khoản của em đang tạm khoá vì lớp đã hết thời gian dùng thử. Bài em đã làm vẫn được giữ nguyên — khi thầy cô mở thêm chỗ, em học tiếp được ngay.</p>
      )}
      {p.gate.reason === 'trial' && p.gate.until && Date.parse(p.gate.until) - p.nowMs < 3 * 86_400_000 && (
        <p id="nho-ba-me" className="adm-alert is-info tuition-banner" role="status">⭐ Milo vừa gửi ba mẹ bản tóm tắt những ngày em học chăm.{' '}
          {p.familyChild ? 'Nhờ ba mẹ xem trong tài khoản của ba mẹ nhé!' : <>Nhờ ba mẹ mở Góc Phụ huynh xem nhé! <Link href="/phu-huynh#hoc-phi" className="btn btn-yellow btn-sm"><Users aria-hidden="true" /> Góc Phụ huynh</Link></>}</p>
      )}
      {p.gate.reason === 'expired' && (
        <p id="nho-ba-me" className="adm-alert is-warn tuition-banner" role="status"><Lock aria-hidden="true" /> Các bài tự chọn đang tạm nghỉ. Em vẫn làm được bài cô giao và phòng thi lớp nhé! {p.familyChild ? 'Nhờ ba mẹ xem học phí trong tài khoản của ba mẹ để em luyện thêm nhé.' : <>Nhờ ba mẹ mở Góc Phụ huynh để em luyện thêm. <Link href={p.payHref} className="btn btn-yellow btn-sm"><Users aria-hidden="true" /> Góc Phụ huynh</Link></>}</p>
      )}

      {/* ===== Hàng trên ===== */}
      <div className="hsm-top">
        <div className="hsm-main">
          <section className="hsm-hello">
            <span className="hsm-hello-milo" aria-hidden="true"><ThemedMilo size={132} fallback="professor" /></span>
            <div className="hsm-hello-txt">
              <h1>Chào <span>{p.firstName}!</span> <img src="/emoji/f3d/waving-hand.webp" alt="" className="hsm-wave" /></h1>
              <p>{st.studiedToday ? `Hôm nay em đã học ${p.todayCount || 1} bài rồi, giỏi quá!` : 'Hôm nay em muốn học gì?'}</p>
              <div className="hsm-hello-row">
                <span className="hsm-grade"><img src="/emoji/f3d/books.webp" alt="" /> {p.classLabel}</span>
                {!p.familyChild && <Link href="/phu-huynh" className="hsm-mini"><Users aria-hidden="true" /> Góc Phụ huynh</Link>}
                <SignOutButton className="hsm-mini" />
              </div>
            </div>
          </section>

          <section className={`hsm-cont ${cont.tone}`} aria-label="Học tiếp">
            <span className="hsm-cont-play" aria-hidden="true"><Play /></span>
            <div className="hsm-cont-txt"><small>{cont.kicker}</small><b>{cont.title}</b></div>
            <Link href={cont.href} className="hsm-btn"><Play aria-hidden="true" /> {cont.cta}</Link>
            <img src="/emoji/f3d/books.webp" alt="" className="hsm-cont-books" aria-hidden="true" />
          </section>

          {!p.locked && (
            <nav className="hsm-tiles" aria-label="Vào học nhanh">
              {tiles.map(([ic, label, href]) => (
                <Link key={label} href={href} className="hsm-tile"><img src={ic} alt="" /><span>{label}</span></Link>
              ))}
              {wide.map(([ic, label, href]) => (
                <Link key={label} href={href} className="hsm-tile is-wide"><img src={ic} alt="" /><span>{label}</span></Link>
              ))}
            </nav>
          )}
        </div>

        <aside className="hsm-side">
          <section className="hsm-card hsm-exam" aria-labelledby="hsm-exam-t">
            <h2 id="hsm-exam-t"><img src="/brand/dash/stat-cal3d.webp" alt="" /> Phòng kiểm tra sắp tới</h2>
            <img src="/brand/dash/stat-clip3d.webp" alt="" className="hsm-exam-art" aria-hidden="true" />
            {upRoom ? (
              <>
                <p className="hsm-exam-name">{upRoom.title}</p>
                <p className="hsm-exam-meta"><CalendarDays aria-hidden="true" /> {roomOpen(upRoom) ? `Đang mở · đóng ${whenLabel(upRoom.closes_at)}` : dayLabel(upRoom.opens_at)}</p>
              </>
            ) : upExam ? (
              <>
                <p className="hsm-exam-name">{upExam.title}</p>
                <p className="hsm-exam-meta"><CalendarDays aria-hidden="true" /> Hạn {dueInfo(upExam.due_at).label} · {upExam.n_questions} câu</p>
              </>
            ) : (
              <p className="hsm-exam-meta">Chưa có phòng thi nào sắp tới.<br />Có mã của thầy cô thì em vào phòng nhé.</p>
            )}
            <div className="hsm-exam-act">
              {upRoom && roomOpen(upRoom) && !p.classLocked
                ? <Link href={`/hoc-sinh/phong-thi/${upRoom.id}`} className="hsm-btn"><Play aria-hidden="true" /> Vào phòng</Link>
                : upExam && upExamHref
                  ? <Link href={upExamHref} className="hsm-btn"><Play aria-hidden="true" /> Làm đề</Link>
                  : <a href="#phong-thi" className="hsm-btn"><Play aria-hidden="true" /> {upRoom ? 'Sắp mở' : 'Vào phòng'}</a>}
              <a href="#lich-thi" className="hsm-ghost"><CalendarDays aria-hidden="true" /> Lịch thi</a>
            </div>
          </section>

          <section className="hsm-card hsm-streak" aria-labelledby="hsm-streak-t">
            <h2 id="hsm-streak-t"><img src={F3('fire')} alt="" /> Chuỗi ngày học <span className="hsm-badge"><img src={F3('fire')} alt="" /> {st.streak} ngày</span></h2>
            <ol className="hsm-week" aria-label={`Tuần này em học ${st.weekDays}/${p.weekGoal} ngày`}>
              {st.week.map((w) => (
                <li key={w.day} className={`${w.done ? 'is-done' : ''}${w.today ? ' is-today' : ''}`}>
                  <small>{w.label}</small>
                  <span aria-hidden="true">{w.done ? <CheckCircle2 /> : null}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      {/* ===== Bản đồ kiến thức ===== */}
      {p.maps.length > 0 && (
        <section className="hsm-card hsm-map" id="ban-do" aria-label="Bản đồ kiến thức">
          <KnowledgeMapSubjects maps={p.maps} compact />
        </section>
      )}

      {/* ===== Rương quà + sticker ===== */}
      <div className="hsm-fun">
        <DailyChest day={st.today} studied={st.studiedToday} />
        <StickerShelf />
      </div>

      {/* ===== Thế giới + thống kê ===== */}
      <section className="hsm-block" aria-labelledby="hsm-world-t">
        <h2 id="hsm-world-t" className="hsm-h"><img src="/brand/ph/target.webp" alt="" /> Thế giới của em</h2>
        <div className="hsm-worlds"><KidThemePicker /></div>
        <ul className="hsm-stats">
          <li className="is-blue"><img src={F3('open-book')} alt="" /><div><small>Bài đã làm</small><b>{p.lessonsDone} <em>bài</em></b></div></li>
          <li className="is-gold"><img src={F3('star')} alt="" /><div><small>Sao tích luỹ</small><b>{p.points} <em>sao</em></b></div></li>
          <li className="is-green"><img src={F3('game-die')} alt="" /><div><small>Lượt chơi game</small><b>{p.games} <em>lượt</em></b></div></li>
        </ul>
      </section>

      {/* ===== Phòng thi lớp ===== */}
      <section className="hsm-room" id="phong-thi" aria-labelledby="hsm-room-t">
        <img src="/brand/dash/stat-kids.webp" alt="" className="hsm-room-ic" />
        <div className="hsm-room-txt">
          <h2 id="hsm-room-t">Phòng thi lớp</h2>
          <p>Nhập mã thầy cô đưa để thi cùng các bạn.</p>
        </div>
        <div className="hsm-room-join">{!p.classLocked && <RoomJoin />}</div>
      </section>

      {hasLists && (
        <details className="hsm-card hsm-more" id="lich-thi" open={p.todo.length > 0 || p.rooms.some((r) => !r.done)}>
          <summary><CalendarDays aria-hidden="true" /> Lịch thi, bài cô giao &amp; bài em đã làm <ChevronDown aria-hidden="true" className="hsm-more-chev" /></summary>

          {p.rooms.length > 0 && (
            <>
              <h3>Phòng thi lớp</h3>
              <ul className="task-list">
                {p.rooms.map((r) => {
                  const open = roomOpen(r);
                  const soon = roomSoon(r);
                  return (
                    <li key={r.id} className={`task-item${r.done ? ' is-done' : ''}`}>
                      <span className="task-icon" aria-hidden="true">{r.done ? <CheckCircle2 /> : <Clock />}</span>
                      <div className="task-info">
                        <strong>{r.title}</strong>
                        <span>{SUBJECT_NAME[r.subject]} · {r.n_questions} câu · {r.minutes} phút · {soon ? `mở ${whenLabel(r.opens_at)}` : open ? `đóng ${whenLabel(r.closes_at)}` : 'đã đóng'}</span>
                        {r.done && r.score !== null && <span className="task-done">Đã nộp: {String(Number(r.score)).replace('.', ',')}/10 · {owlOf(Number(r.score)).name} · ⭐ {r.stars}</span>}
                      </div>
                      {!p.classLocked && (r.done || open) && <Link href={`/hoc-sinh/phong-thi/${r.id}`} className={`btn btn-sm ${r.done ? 'btn-outline' : 'btn-yellow'}`}>{r.done ? 'Xem kết quả' : 'Vào thi'}</Link>}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {p.tasks.length > 0 && (
            <>
              <h3 id="bai-giao">Bài thầy cô giao{p.todo.length ? ` · còn ${p.todo.length} bài` : ' · đã làm hết 🎉'}</h3>
              <ul className="task-list">
                {p.tasks.map((t) => {
                  const d = dueInfo(t.due_at);
                  const href = p.workHref(t);
                  const closed = t.status !== 'open';
                  return (
                    <li key={t.id} className={`task-item${t.done ? ' is-done' : ''}${!t.done && d.overdue ? ' is-over' : ''}`}>
                      <span className="task-icon" aria-hidden="true">{t.done ? <CheckCircle2 /> : <Clock />}</span>
                      <div className="task-info">
                        <strong>{t.title}</strong>
                        <span>
                          {t.kind === 'exam' ? `Đề ${t.n_questions} câu · ${t.minutes ?? 30} phút` : `Luyện tập${t.muc ? ` · mức ${MUC_NAME[t.muc]}` : ''}`}
                          {t.subject ? ` · ${SUBJECT_NAME[t.subject]}` : ''} · Hạn {d.label}{!t.done && d.overdue ? ' (quá hạn)' : ''}
                        </span>
                        {t.done && <span className="task-done">{t.kind === 'exam' && t.max_score ? `Đã nộp: ${fmtNum(Number(t.score))}/${fmtNum(Number(t.max_score))} điểm` : 'Em đã làm bài này'}</span>}
                      </div>
                      {href && (t.kind === 'exam'
                        ? (t.done || !closed) && <Link href={href} className={`btn btn-sm ${t.done ? 'btn-outline' : 'btn-yellow'}`}>{t.done ? 'Xem kết quả' : 'Làm đề'}</Link>
                        : <Link href={href} className={`btn btn-sm ${t.done ? 'btn-outline' : 'btn-yellow'}`}>{t.done ? 'Làm lại' : 'Làm bài'}</Link>)}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {p.results.length > 0 && (
            <>
              <h3>Bài em làm gần đây</h3>
              <ul className="result-list">
                {p.results.slice(0, 8).map((r) => {
                  const pct = Math.round((r.score / r.total) * 100);
                  return (
                    <li key={r.id}>
                      <span className="result-title">{r.lesson_title ?? r.lesson_code}</span>
                      <span className={`result-score ${pct >= 80 ? 'is-good' : pct >= 50 ? 'is-mid' : 'is-low'}`}>{r.score}/{r.total}</span>
                      <span className="result-points">⭐ {r.points}</span>
                      <span className="result-date">{new Date(r.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </details>
      )}

      <GalleryTeaser />

      {/* ===== Gợi ý cuối trang ===== */}
      {!p.locked && (
        <section className="hsm-tip" aria-labelledby="hsm-tip-t">
          <img src={F3('books')} alt="" className="hsm-tip-ic" />
          <div className="hsm-tip-head">
            <h2 id="hsm-tip-t">Đố em làm gì hôm nay?</h2>
            <p>Gợi ý dành riêng cho em</p>
          </div>
          <div className="hsm-tip-card">
            <img src="/brand/ph/target.webp" alt="" />
            <div><b>{tip.title}</b><small>{tip.sub}</small></div>
            <Link href={tip.href} className="hsm-btn"><Play aria-hidden="true" /> Bắt đầu ngay</Link>
          </div>
        </section>
      )}
      <span className="hsm-grass" aria-hidden="true" />
    </main>
  );
}
