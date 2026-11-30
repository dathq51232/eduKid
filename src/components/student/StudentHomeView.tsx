// Giao diện "Trang của em" (học sinh) — bố cục 12/2026 nền xanh đêm, thẻ kính mờ.
// Dữ liệu do src/app/hoc-sinh/page.tsx tính sẵn (máy chủ, RLS) rồi truyền vào; component này chỉ vẽ.
// Máy ngang rộng: 2 cột (học hôm nay | phòng thi + chuỗi ngày); máy dọc: 1 cột.
import Link from 'next/link';
import { CalendarDays, CheckCircle2, ChevronRight, ClipboardList, Clock, Flame, Lock, Map as MapIcon, Play, RotateCcw, Sparkles, Star, Users } from 'lucide-react';
import EmojiText from '@/components/EmojiText';
import GalleryTeaser from '@/components/gallery/GalleryTeaser';
import { KidThemeSection, ThemedMilo } from '@/components/learn/KidWorld';
import { DailyChest, StickerShelf } from '@/components/learn/KidRewards';
import RoomJoin from '@/components/classroom/RoomJoin';
import SignOutButton from '@/components/classroom/SignOutButton';
import KnowledgeMap from '@/components/student/KnowledgeMap';
import type { mapState } from '@/components/student/knowledge-map-progress';
type MapState = ReturnType<typeof mapState>;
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
  nowMs: number;
  streak: ReturnType<typeof learningStreak>;
  weekGoal: number;
  todayCount: number;
  tasks: MyAssignment[];
  todo: MyAssignment[];
  workHref: (t: MyAssignment) => string | null;
  review?: StudentResult;
  reviewHref: string | null;
  map: { grade: number; title: string; state: MapState; hrefs?: Record<string, string> } | null;
  lessonsDone: number;
  points: number;
  games: number;
  rooms: MyRoom[];
  results: StudentResult[];
};

const fmtNum = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
const dayLabel = (iso: string) => new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function StudentHomeView(p: StudentHomeProps) {
  const st = p.streak;
  const next = p.todo[0];
  const nextHref = next ? p.workHref(next) : null;
  const nextDue = next ? dueInfo(next.due_at) : null;
  const g = p.grade;

  // Phòng kiểm tra sắp tới: phòng thi lớp đang mở / sắp mở chưa làm → đề cô giao chưa làm
  const roomOpen = (r: MyRoom) => r.status === 'open' && p.nowMs >= Date.parse(r.opens_at) && p.nowMs < Date.parse(r.closes_at);
  const roomSoon = (r: MyRoom) => r.status === 'open' && p.nowMs < Date.parse(r.opens_at);
  const upRoom = p.rooms.filter((r) => !r.done && (roomOpen(r) || roomSoon(r))).sort((a, b) => a.opens_at.localeCompare(b.opens_at))[0];
  const upExam = upRoom ? undefined : p.todo.find((t) => t.kind === 'exam');
  const upExamHref = upExam ? p.workHref(upExam) : null;

  // Ô học nhanh (biểu tượng 3D)
  const tiles: [string, string, string][] = [
    ['📖', 'Học bài', `/chon-bai?grade=${g}`],
    ['🚀', 'Nâng cao', `/chon-bai?grade=${g}&nc=1`],
    ['🔤', 'English Journey', '/tieng-anh'],
    ['🎮', 'Game trí tuệ', '/tro-choi'],
    ['♟️', 'Đấu cờ', '/co'],
    ['✏️', 'Luyện chữ', '/luyen-chu'],
    ['🏆', 'Thành tích', '/thanh-tich'],
  ];

  // Gợi ý cuối trang: bài cần ôn (nếu thẻ trên đang là bài cô giao) hoặc chuyên đề nâng cao
  const tip = next && p.review && p.reviewHref
    ? { title: `Ôn lại: ${p.review.lesson_title ?? p.review.lesson_code}`, sub: `Lần trước em đúng ${p.review.score}/${p.review.total} câu, thử lại để được nhiều sao hơn nhé!`, href: p.reviewHref }
    : { title: 'Thử sức chuyên đề nâng cao', sub: 'Bài khó hơn một chút, có 3 cấp Khởi động – Nâng cao – Đỉnh cao.', href: `/chon-bai?grade=${g}&nc=1` };

  return (
    <main className="hsm">
      {p.gate.reason === 'plan_locked' && (
        <p id="tam-khoa" className="adm-alert is-warn tuition-banner" role="status"><Lock aria-hidden="true" /> Tài khoản của em đang tạm khoá vì lớp đã hết thời gian dùng thử. Bài em đã làm vẫn được giữ nguyên — khi thầy cô mở thêm chỗ, em học tiếp được ngay.</p>
      )}
      {p.gate.reason === 'trial' && p.gate.until && Date.parse(p.gate.until) - p.nowMs < 3 * 86_400_000 && (
        <p className="adm-alert is-info tuition-banner" role="status">⭐ Milo vừa gửi ba mẹ bản tóm tắt những ngày em học chăm. Nhờ ba mẹ mở Góc Phụ huynh xem nhé! <Link href="/phu-huynh#hoc-phi" className="btn btn-yellow btn-sm"><Users aria-hidden="true" /> Góc Phụ huynh</Link></p>
      )}
      {p.gate.reason === 'expired' && (
        <p className="adm-alert is-warn tuition-banner" role="status"><Lock aria-hidden="true" /> Các bài tự chọn đang tạm nghỉ. Em vẫn làm được bài cô giao và phòng thi lớp nhé! Nhờ ba mẹ mở Góc Phụ huynh để em luyện thêm. <Link href={p.payHref} className="btn btn-yellow btn-sm"><Users aria-hidden="true" /> Góc Phụ huynh</Link></p>
      )}

      <div className="hsm-top">
        <div className="hsm-main">
          {/* Lời chào */}
          <section className="hsm-hello">
            <span className="hsm-hello-milo" aria-hidden="true"><ThemedMilo size={120} /></span>
            <div className="hsm-hello-txt">
              <h1>Chào {p.firstName}! <span aria-hidden="true">👋</span></h1>
              <p>{st.studiedToday ? `Hôm nay em đã học ${p.todayCount || 1} bài rồi, giỏi quá! 🎉` : st.streak > 0 ? `Học một bài nhỏ để giữ chuỗi ${st.streak} ngày nhé! 🔥` : 'Hôm nay em muốn học gì?'}</p>
              <div className="hsm-hello-row">
                <span className="hsm-grade"><EmojiText text="🎓" /> {p.classLabel}</span>
                <Link href="/phu-huynh" className="hsm-mini"><Users aria-hidden="true" /> Góc Phụ huynh</Link>
                <SignOutButton className="hsm-mini" />
              </div>
            </div>
          </section>

          {/* Hôm nay em học gì? */}
          <section className="hsm-card hsm-today" aria-labelledby="hsm-today-t">
            <h2 id="hsm-today-t"><EmojiText text="📚" /> Hôm nay em học gì?</h2>
            {p.locked && (p.classLocked || !next || !nextHref) ? (
              <div className="hsm-next is-lock">
                <span className="hsm-next-ic" aria-hidden="true"><Lock /></span>
                <div><small>Tạm nghỉ</small><b>Nhờ ba mẹ mở Góc Phụ huynh</b><span>để em luyện tiếp các bài mới nhé.</span></div>
                <Link href={p.payHref} className="hsm-btn"><Users aria-hidden="true" /> Góc Phụ huynh</Link>
              </div>
            ) : next && nextHref ? (
              <div className={`hsm-next${nextDue?.overdue ? ' is-over' : ''}`}>
                <span className="hsm-next-ic" aria-hidden="true"><ClipboardList /></span>
                <div>
                  <small>Bài cô giao{p.todo.length > 1 ? ` · còn ${p.todo.length} bài` : ''}</small>
                  <b>{next.title}</b>
                  <span>{next.kind === 'exam' ? `Đề ${next.n_questions} câu · ${next.minutes ?? 30} phút` : `Luyện tập${next.muc ? ` · mức ${MUC_NAME[next.muc]}` : ''}`}{next.subject ? ` · ${SUBJECT_NAME[next.subject]}` : ''} · Hạn {nextDue?.label}{nextDue?.overdue ? ' (quá hạn)' : ''}</span>
                </div>
                <Link href={nextHref} className="hsm-btn"><Play aria-hidden="true" /> {next.kind === 'exam' ? 'Làm đề' : 'Làm bài'}</Link>
              </div>
            ) : p.review && p.reviewHref ? (
              <div className="hsm-next is-review">
                <span className="hsm-next-ic" aria-hidden="true"><RotateCcw /></span>
                <div>
                  <small>Tiếp tục học · ôn lại cho chắc</small>
                  <b>{p.review.lesson_title ?? p.review.lesson_code}</b>
                  <span>Lần trước em đúng {p.review.score}/{p.review.total} câu. Thử lại để được nhiều sao hơn nhé!</span>
                </div>
                <Link href={p.reviewHref} className="hsm-btn"><Play aria-hidden="true" /> Học tiếp</Link>
              </div>
            ) : (
              <div className="hsm-next is-new">
                <span className="hsm-next-ic" aria-hidden="true"><Sparkles /></span>
                <div><small>Bài mới</small><b>Chọn một bài em thích</b><span>Toán, Tiếng Việt hay Tiếng Anh, mỗi bài chỉ vài phút.</span></div>
                <Link href={`/chon-bai?grade=${g}`} className="hsm-btn"><Play aria-hidden="true" /> Vào học</Link>
              </div>
            )}
            {!p.locked && (
              <nav className="hsm-tiles" aria-label="Vào học nhanh">
                {tiles.map(([ic, label, href]) => (
                  <Link key={href} href={href} className="hsm-tile">
                    <span className="hsm-tile-ic" aria-hidden="true"><EmojiText text={ic} /></span>
                    <span>{label}</span>
                  </Link>
                ))}
              </nav>
            )}
          </section>
        </div>

        <aside className="hsm-side">
          {/* Phòng kiểm tra sắp tới */}
          <section className="hsm-card hsm-exam" aria-labelledby="hsm-exam-t">
            <h2 id="hsm-exam-t"><EmojiText text="📅" /> Phòng kiểm tra sắp tới</h2>
            {upRoom ? (
              <>
                <p className="hsm-exam-name">{upRoom.title}</p>
                <p className="hsm-exam-meta"><CalendarDays aria-hidden="true" /> {roomOpen(upRoom) ? `Đang mở · đóng ${whenLabel(upRoom.closes_at)}` : dayLabel(upRoom.opens_at)}</p>
                <p className="hsm-exam-meta">{SUBJECT_NAME[upRoom.subject]} · {upRoom.n_questions} câu · {upRoom.minutes} phút</p>
              </>
            ) : upExam ? (
              <>
                <p className="hsm-exam-name">{upExam.title}</p>
                <p className="hsm-exam-meta"><CalendarDays aria-hidden="true" /> Hạn {dueInfo(upExam.due_at).label}</p>
                <p className="hsm-exam-meta">Đề {upExam.n_questions} câu · {upExam.minutes ?? 30} phút</p>
              </>
            ) : (
              <p className="hsm-exam-meta">Chưa có phòng thi nào sắp tới. Khi thầy cô mở phòng, em nhập mã ở mục Phòng thi lớp nhé.</p>
            )}
            <div className="hsm-exam-act">
              {upRoom && roomOpen(upRoom) && !p.classLocked
                ? <Link href={`/hoc-sinh/phong-thi/${upRoom.id}`} className="hsm-btn"><Play aria-hidden="true" /> Vào phòng</Link>
                : upExam && upExamHref
                  ? <Link href={upExamHref} className="hsm-btn"><Play aria-hidden="true" /> Làm đề</Link>
                  : <a href="#phong-thi" className="hsm-btn"><Play aria-hidden="true" /> {upRoom ? 'Sắp mở – xem phòng' : 'Nhập mã phòng'}</a>}
              <a href="#phong-thi" className="hsm-ghost"><CalendarDays aria-hidden="true" /> Lịch thi</a>
            </div>
          </section>

          {/* Chuỗi ngày học */}
          <section className="hsm-card hsm-streak" aria-labelledby="hsm-streak-t">
            <h2 id="hsm-streak-t"><EmojiText text="🔥" /> Chuỗi ngày học <span className="hsm-badge"><Flame aria-hidden="true" /> {st.streak} ngày</span></h2>
            <ol className="hsm-week" aria-label={`Tuần này em học ${st.weekDays} ngày`}>
              {st.week.map((w) => (
                <li key={w.day} className={`${w.done ? 'is-done' : ''}${w.today ? ' is-today' : ''}${w.future ? ' is-future' : ''}`}>
                  <small>{w.label}</small>
                  <span aria-hidden="true">{w.done ? <CheckCircle2 /> : null}</span>
                </li>
              ))}
            </ol>
            <div className="hsm-goal">
              <span>Mục tiêu tuần: học {p.weekGoal} ngày</span><b>{Math.min(st.weekDays, p.weekGoal)}/{p.weekGoal}</b>
              <i aria-hidden="true"><i style={{ width: `${Math.min(100, (st.weekDays / p.weekGoal) * 100)}%` }} /></i>
            </div>
            {st.weekDays >= p.weekGoal && <p className="hsm-goal-ok">Em đã đạt mục tiêu tuần này! ⭐</p>}
          </section>

          <GalleryTeaser />
        </aside>
      </div>

      {/* Bản đồ kiến thức */}
      {p.map && (
        <section className="hsm-card hsm-map" id="ban-do" aria-labelledby="hsm-map-t">
          <div className="hsm-head">
            <h2 id="hsm-map-t"><MapIcon aria-hidden="true" /> Bản đồ kiến thức – {p.map.title}</h2>
          </div>
          <div className="hsm-map-body"><KnowledgeMap grade={p.map.grade} state={p.map.state} hrefs={p.map.hrefs} compact /></div>
        </section>
      )}

      {/* Rương quà + sticker */}
      <div className="hsm-fun">
        <DailyChest day={st.today} studied={st.studiedToday} />
        <StickerShelf />
      </div>

      {/* Thế giới của em (đổi khung cảnh) */}
      <div className="hsm-worlds"><KidThemeSection /></div>

      <ul className="hsm-stats">
        <li className="is-blue"><span aria-hidden="true"><EmojiText text="📘" /></span><div><small>Bài đã làm</small><b>{p.lessonsDone} <em>bài</em></b></div></li>
        <li className="is-gold"><span aria-hidden="true"><EmojiText text="⭐" /></span><div><small>Sao tích luỹ</small><b>{p.points} <em>sao</em></b></div></li>
        <li className="is-green"><span aria-hidden="true"><EmojiText text="🎮" /></span><div><small>Lượt chơi game</small><b>{p.games} <em>lượt</em></b></div></li>
      </ul>

      {/* Phòng thi lớp */}
      <section className="hsm-card hsm-rooms" id="phong-thi" aria-labelledby="hsm-rooms-t">
        <div className="hsm-head">
          <span className="hsm-head-ic" aria-hidden="true"><Users /></span>
          <div>
            <h2 id="hsm-rooms-t">Phòng thi lớp</h2>
            <p>Nhập mã thầy cô đưa để vào thi cùng các bạn.</p>
          </div>
        </div>
        {!p.classLocked && <RoomJoin />}
        {p.rooms.length > 0 && (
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
        )}
      </section>

      {p.tasks.length > 0 && (
        <section className="hsm-card" id="bai-giao" aria-labelledby="hsm-tasks-t">
          <h2 id="hsm-tasks-t"><ClipboardList aria-hidden="true" /> Bài thầy cô giao{p.todo.length ? ` · còn ${p.todo.length} bài` : ' · đã làm hết 🎉'}</h2>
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
        </section>
      )}

      <section className="hsm-card" aria-labelledby="hsm-recent-t">
        <h2 id="hsm-recent-t"><EmojiText text="🕘" /> Bài em làm gần đây</h2>
        {p.results.length === 0 ? <p className="hsm-muted">Em chưa làm bài nào. Bấm “Vào học” để bắt đầu nhé!</p> : (
          <ul className="result-list">
            {p.results.slice(0, 8).map((r) => {
              const pct = Math.round((r.score / r.total) * 100);
              return (
                <li key={r.id}>
                  <span className="result-title">{r.lesson_title ?? r.lesson_code}</span>
                  <span className={`result-score ${pct >= 80 ? 'is-good' : pct >= 50 ? 'is-mid' : 'is-low'}`}>{r.score}/{r.total}</span>
                  <span className="result-points"><Star aria-hidden="true" /> {r.points}</span>
                  <span className="result-date">{new Date(r.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Gợi ý cuối trang */}
      {!p.locked && (
        <section className="hsm-tip" aria-labelledby="hsm-tip-t">
          <span className="hsm-tip-ic" aria-hidden="true"><EmojiText text="🎯" /></span>
          <div className="hsm-tip-head">
            <h2 id="hsm-tip-t">Đố em làm gì hôm nay?</h2>
            <p>Milo gợi ý riêng cho em</p>
          </div>
          <div className="hsm-tip-card">
            <div><b>{tip.title}</b><small>{tip.sub}</small></div>
            <Link href={tip.href} className="hsm-btn">Bắt đầu ngay <ChevronRight aria-hidden="true" /></Link>
          </div>
        </section>
      )}
    </main>
  );
}
