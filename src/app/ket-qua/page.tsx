'use client';
/* eslint-disable @next/next/no-img-element -- icon 3D nhỏ có sẵn trong public, kích thước cố định */

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { MUC } from '@/lib/basics';
import { useSearchParams } from 'next/navigation';
import { Check, Clock, Home, Lightbulb, ListChecks, MinusCircle, RotateCcw, Volume2, X, Dices } from 'lucide-react';
import { isAdvancedId } from '@/lib/content/knowledge-nc';
import LearnHeader from '@/components/LearnHeader';
import VoiceHelp from '@/components/VoiceHelp';
import LessonDecor from '@/components/learn/LessonDecor';
import MedalBadge from '@/components/learn/MedalBadge';
import Confetti from '@/components/learn/Confetti';
import EmojiText from '@/components/EmojiText';
import StickerAlbum, { NewSticker } from '@/components/learn/StickerAlbum';
import { lastAwardFor, prefersReducedMotion, type StickerId } from '@/lib/stickers';
import { SUBJECT_MASCOT } from '@/lib/mascots';
import { isSubjectCode, parseGrade } from '@/lib/basics';
import { LEVELS, formatDuration, rankFor } from '@/lib/levels';
import { readLastAttempt, starsFor } from '@/lib/progress';
import { SYNC_EVENT, readSyncStatus, type SyncStatus } from '@/lib/progress-sync';
import { buildComment, levelStats } from '@/lib/scoring';
import { segmentsFor, speakSegments, stopSpeaking } from '@/lib/speech';
import type { AnswerRecord, AttemptSummary } from '@/lib/types';
import '@/styles/learn.css';
import '@/styles/lesson.css';
import '@/styles/level.css';
import '@/styles/comment.css';
import '@/styles/points.css';
import '@/styles/result.css';
import '@/styles/review.css';
import '@/styles/score.css';
import '@/styles/kq.css';

function formatAnswer(value: AnswerRecord['userAnswer']) {
  if (value === null) return 'chưa trả lời';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') return Object.entries(value).map(([l, r]) => `${l} → ${r}`).join('; ');
  return value;
}

const STATUS_TEXT: Record<AnswerRecord['status'], string> = {
  correct: 'Đúng',
  wrong: 'Chưa đúng',
  timeout: 'Hết giờ',
  unanswered: 'Chưa làm',
};

function StatusIcon({ status }: { status: AnswerRecord['status'] }) {
  if (status === 'correct') return <Check size={18} strokeWidth={3} aria-hidden="true" />;
  if (status === 'wrong') return <X size={18} strokeWidth={3} aria-hidden="true" />;
  if (status === 'timeout') return <Clock size={17} aria-hidden="true" />;
  return <MinusCircle size={17} aria-hidden="true" />;
}

function syncMessage(s: SyncStatus): string {
  if (s.pending) return 'Đang lưu bài cho thầy cô…';
  if (s.saved) return 'Đã lưu bài làm để thầy cô xem.';
  if (s.reason === 'guest') return 'Em chưa đăng nhập bằng mã lớp và PIN nên bài này chưa được lưu cho thầy cô.';
  if (s.reason === 'not_student') return 'Đang dùng tài khoản người lớn nên bài làm không được lưu vào lớp.';
  if (s.reason === 'too_many') return 'Em làm nhanh quá, máy chủ tạm chưa lưu bài này. Lát nữa làm tiếp nhé.';
  return `Chưa lưu được bài lên máy chủ (mã: ${s.reason ?? 'không rõ'}). Em báo thầy cô nhé.`;
}

function KetQuaContent() {
  const searchParams = useSearchParams();
  const subjectParam = searchParams.get('subject');
  const subjectCode = isSubjectCode(subjectParam) ? subjectParam : 'toan';
  const grade = parseGrade(searchParams.get('grade'));

  const [attempt, setAttempt] = useState<AttemptSummary | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [voiceProblem, setVoiceProblem] = useState<'unsupported' | 'no_vi_voice' | null>(null);
  const [sync, setSync] = useState<SyncStatus | null>(null);
  const [newSticker, setNewSticker] = useState<StickerId | null>(null);
  // lọc danh sách câu: mặc định 'Cần xem lại' nếu có câu chưa đúng
  const [filter, setFilter] = useState<'wrong' | 'right' | 'all'>('wrong');
  useEffect(() => {
    const a = readLastAttempt();
    setAttempt(a);
    if (a) {
      setNewSticker(lastAwardFor(a.finishedAt));
      if (a.answers.every((x) => x.status === 'correct')) setFilter('all');
    }
    setLoaded(true);
    const onSync = () => setSync(readSyncStatus());
    onSync();
    window.addEventListener(SYNC_EVENT, onSync);
    return () => { stopSpeaking(); window.removeEventListener(SYNC_EVENT, onSync); };
  }, []);

  if (!loaded) return <LearnHeader />;

  const listHref = `/chon-bai?subject=${attempt?.subject ?? subjectCode}&grade=${attempt?.grade ?? grade}${attempt && isAdvancedId(attempt.lessonId) ? '&nc=1' : ''}`;

  if (!attempt) {
    return (
      <>
        <LearnHeader />
        <main className="learn-main">
          <div className="empty-state">
            <h1>Chưa có bài làm nào</h1>
            <p>Em chọn một bài học để bắt đầu nhé.</p>
            <Link href={listHref} className="button button-yellow">Chọn bài học</Link>
          </div>
        </main>
      </>
    );
  }

  const stars = starsFor(attempt.score, attempt.total);
  const comment = buildComment(attempt);
  const stats = levelStats(attempt.answers);
  const rank = rankFor(attempt.totalPoints);
  const prevRank = rankFor(attempt.previousTotal);
  const rankUp = rank.index > prevRank.index;
  const speedTotal = attempt.answers.reduce((s, a) => s + a.speedBonus, 0);
  const baseHref = `/lam-bai?lessonId=${attempt.lessonId}&subject=${attempt.subject}&grade=${attempt.grade}`;
  const muc = attempt.muc ?? 1;
  // Làm lại: đúng bộ câu vừa làm; Bộ câu khác: bộ mới cùng mức độ
  const retryHref = attempt.seed ? `${baseHref}&muc=${muc}&seed=${attempt.seed}` : baseHref;
  const newSetHref = `${baseHref}&muc=${muc}&doi=1`;
  const rankPercent = rank.next ? Math.round(((attempt.totalPoints - rank.min) / (rank.next.min - rank.min)) * 100) : 100;

  const speakComment = async () => {
    const r = await speakSegments(segmentsFor([comment.headline, ...comment.lines].join(' '), 'tieng-viet'));
    if (!r.ok) setVoiceProblem(r.reason);
  };

  const pct = attempt.total ? Math.round((attempt.score / attempt.total) * 100) : 0;
  const counts = {
    correct: attempt.answers.filter((x) => x.status === 'correct').length,
  };
  const notRight = attempt.total - counts.correct;
  const shown = attempt.answers.map((a, i) => ({ a, i })).filter(({ a }) => filter === 'all' || (filter === 'right' ? a.status === 'correct' : a.status !== 'correct'));
  const tone = stars >= 3 ? 'is-gold' : stars === 2 ? 'is-good' : stars === 1 ? 'is-ok' : 'is-try';
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <>
      <LearnHeader />
      <LessonDecor subject={attempt.subject} animate={false} />
      {stars === 3 && !prefersReducedMotion() && <Confetti burst={String(attempt.finishedAt ?? 'kq')} big />}
      <main className="kq">
        {/* ===== Thẻ kết quả ===== */}
        <section className={`kq-hero ${tone}`} aria-live="polite">
          <div className="kq-hero-main">
            <div className="kq-medal" aria-hidden="true"><MedalBadge size={120} variant={SUBJECT_MASCOT[attempt.subject]} /></div>
            <div className="kq-hero-txt">
              <p className="kq-tag"><EmojiText text="📘" /> {attempt.lessonTitle}</p>
              <h1>{comment.headline}</h1>
              <div className="kq-stars" aria-label={`Em được ${stars} trên 3 ngôi sao`}>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`kq-star${i < stars ? ' is-on' : ''}`} style={{ ['--i' as string]: i }}>
                    <img src="/emoji/f3d/star.webp" alt="" />
                  </span>
                ))}
              </div>
            </div>
            <div className="kq-ring" role="img" aria-label={`Đúng ${attempt.score} trên ${attempt.total} câu, ${pct} phần trăm`}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r={R} className="kq-ring-bg" />
                <circle cx="60" cy="60" r={R} className="kq-ring-fg" strokeDasharray={`${(C * pct) / 100} ${C}`} />
              </svg>
              <div><b>{pct}%</b><small>{attempt.score}/{attempt.total} câu đúng</small></div>
            </div>
          </div>

          <ul className="kq-stats">
            <li className="is-right"><img src="/brand/ph/target.webp" alt="" /><div><small>Câu đúng</small><b>{attempt.score}<em>/{attempt.total}</em></b></div></li>
            <li className="is-time"><img src="/emoji/f3d/alarm-clock.webp" alt="" /><div><small>Thời gian</small><b>{formatDuration(attempt.durationMs)}</b></div></li>
            <li className="is-point"><img src="/emoji/f3d/star.webp" alt="" /><div><small>Điểm bài này</small><b>{attempt.points}{attempt.newPoints > 0 && <em className="kq-plus">+{attempt.newPoints}</em>}</b></div></li>
          </ul>

          {/* bản đồ nhanh: mỗi chấm một câu, bấm để xem câu đó */}
          <div className="kq-dots" aria-label="Kết quả từng câu">
            {attempt.answers.map((x, i) => (
              <a key={x.questionId} href={`#cau-${i + 1}`} className={`kq-dot is-${x.status}`} title={`Câu ${i + 1}: ${STATUS_TEXT[x.status]}`}
                onClick={() => { if (filter !== 'all' && (filter === 'right') !== (x.status === 'correct')) setFilter('all'); }}>
                {i + 1}
              </a>
            ))}
          </div>

          {sync && sync.lessonId === attempt.lessonId && (
            <p className={`kq-sync${sync.saved ? ' is-ok' : sync.pending ? '' : ' is-warn'}`} role="status">{syncMessage(sync)}</p>
          )}
        </section>

        {/* ===== Nút hành động (dính đáy trên điện thoại) ===== */}
        <nav className="kq-actions" aria-label="Làm tiếp">
          <Link href={retryHref} className="kq-btn is-yellow"><RotateCcw aria-hidden="true" /> Làm lại<span className="kq-wide"> bộ này</span></Link>
          <Link href={newSetHref} className="kq-btn is-purple"><Dices aria-hidden="true" /> Bộ câu mới{attempt.seed && <span className="kq-wide"> · {MUC[muc].name}</span>}</Link>
          <Link href={listHref} className="kq-btn is-ghost"><ListChecks aria-hidden="true" /> Bài khác</Link>
          <Link href="/" className="kq-btn is-ghost is-icon" aria-label="Trang chủ"><Home aria-hidden="true" /><span>Trang chủ</span></Link>
        </nav>

        {newSticker && <NewSticker id={newSticker} />}

        <div className="kq-grid">
          <div className="kq-col">
            {/* Nhận xét của Milo */}
            <section className="kq-card kq-comment" aria-labelledby="kq-cmt-t">
              <div className="kq-card-head">
                <h2 id="kq-cmt-t"><img src="/brand/milo-professor-sm.webp" alt="" className="kq-milo" /> Milo nhận xét</h2>
                <button type="button" className="kq-speak" onClick={speakComment}><Volume2 aria-hidden="true" /> Nghe</button>
              </div>
              {voiceProblem && <VoiceHelp reason={voiceProblem} onClose={() => setVoiceProblem(null)} />}
              <ul className="kq-lines">
                {comment.lines.map((l) => <li key={l}>{l}</li>)}
              </ul>
              <div className="kq-levels" aria-label="Kết quả theo cấp độ">
                {stats.map((s) => {
                  const lp = Math.round((s.correct / s.total) * 100);
                  return (
                    <div key={s.level} className={`kq-level is-l${s.level}`}>
                      <span className="kq-level-name"><b>{LEVELS[s.level].code}</b> {LEVELS[s.level].name}</span>
                      <span className="kq-level-bar" aria-label={`${lp}%`}><i style={{ width: `${lp}%` }} /></span>
                      <span className="kq-level-num">{s.correct}/{s.total}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Từng câu */}
            <section className="kq-card kq-review" aria-labelledby="kq-rv-t">
              <div className="kq-card-head">
                <h2 id="kq-rv-t"><img src="/brand/dash/stat-clip3d.webp" alt="" /> Từng câu em đã làm</h2>
              </div>
              <div className="kq-tabs" role="tablist" aria-label="Lọc câu">
                <button type="button" role="tab" aria-selected={filter === 'wrong'} onClick={() => setFilter('wrong')} disabled={!notRight}>Cần xem lại <b>{notRight}</b></button>
                <button type="button" role="tab" aria-selected={filter === 'right'} onClick={() => setFilter('right')} disabled={!counts.correct}>Đúng <b>{counts.correct}</b></button>
                <button type="button" role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>Tất cả <b>{attempt.total}</b></button>
              </div>
              <ol className="kq-list">
                {shown.map(({ a: item, i }) => (
                  <li key={item.questionId} id={`cau-${i + 1}`} className={`kq-item is-${item.status}`}>
                    <div className="kq-item-top">
                      <span className="kq-num">{i + 1}</span>
                      <span className="kq-status"><StatusIcon status={item.status} /> {STATUS_TEXT[item.status]}</span>
                      <span className={`level-chip is-l${item.level}`}>{LEVELS[item.level].code}</span>
                      <span className="kq-time"><Clock aria-hidden="true" /> {formatDuration(item.spentMs)}</span>
                      {item.points > 0 && <span className="kq-pts">+{item.points}</span>}
                    </div>
                    <h3>{item.prompt}</h3>
                    {item.status !== 'correct' && (
                      <div className="kq-fix">
                        {item.userAnswer !== null && item.status !== 'unanswered' && <p className="kq-mine"><X aria-hidden="true" /> Em chọn: <b>{formatAnswer(item.userAnswer)}</b></p>}
                        {item.explanation && <p className="kq-right"><Check aria-hidden="true" /> {item.explanation}</p>}
                        {item.solution && (
                          <details className="kq-sol">
                            <summary><Lightbulb aria-hidden="true" /> Xem lời giải của Milo</summary>
                            <p>{item.solution}</p>
                          </details>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="kq-col kq-side">
            {/* Điểm tích luỹ */}
            <section className="kq-card kq-points" aria-label="Điểm tích luỹ">
              <div className="kq-rank">
                <span className="kq-rank-ic" aria-hidden="true"><EmojiText text={rank.icon} /></span>
                <div>
                  <small>Điểm tích luỹ</small>
                  <p className="kq-total">{attempt.totalPoints} <span>điểm</span>{attempt.newPoints > 0 && <em>+{attempt.newPoints}</em>}</p>
                  <p className="kq-rank-name">Danh hiệu: <b>{rank.name}</b>{rankUp && <span className="kq-rankup"> Lên hạng mới!</span>}</p>
                </div>
              </div>
              {rank.next && (
                <>
                  <div className="kq-prog" role="progressbar" aria-valuenow={rankPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến tới danh hiệu tiếp theo">
                    <i style={{ width: `${rankPercent}%` }} />
                  </div>
                  <p className="kq-note">Còn <b>{rank.next.need}</b> điểm nữa để đạt <EmojiText text={rank.next.icon} /> {rank.next.name}.</p>
                </>
              )}
              <ul className="kq-break">
                <li><span>Câu đúng</span><b>{attempt.questionPoints - speedTotal}</b></li>
                <li><span>Làm nhanh</span><b>{speedTotal}</b></li>
                <li><span>Hoàn thành</span><b>{attempt.lessonBonus}</b></li>
              </ul>
              {attempt.newPoints < attempt.points && (
                <p className="kq-note">Bài này em từng đạt điểm cao hơn hoặc bằng, nên chỉ cộng thêm {attempt.newPoints} điểm. Làm tốt hơn lần trước để được cộng nhé!</p>
              )}
            </section>
            <div className="kq-album"><StickerAlbum highlight={newSticker} /></div>
          </aside>
        </div>
      </main>
    </>
  );
}

export default function KetQuaPage() {
  return (
    <Suspense fallback={null}>
      <KetQuaContent />
    </Suspense>
  );
}
