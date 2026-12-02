'use client';

// Quản trị › NỘI DUNG HỌC — gộp "Bài học" + "Chương trình" thành một chỗ, 4 tab:
//   Tổng quan · Bài trong app · Mới cập nhật · Chờ duyệt.
// Nguồn: bài & câu có sẵn trong mã (src/lib/content, nạp theo khối), câu soạn thêm app_questions (0088; source 'claude:<id>'
// = Claude soạn qua Trợ lý Claude 0089, còn lại = quản trị soạn ở trang Soạn câu), bài giáo viên gửi (bảng lessons, trạng thái review;
// bỏ bản sao nạp sẵn có content.seed_id — xem migration 0090).
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Bot, Search, Wand2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loadGrade } from '@/lib/grade-loader';
import { CONTENT_LIVE } from '@/lib/content/store';
import { TOPICS_BY_GRADE } from '@/lib/curriculum';
import { generatorFor } from '@/lib/sets';
import type { ContentLesson } from '@/lib/content/types';
import type { SubjectCode } from '@/lib/types';
import { useAdminUser } from './AdminContext';
import { vaBaiLink } from './KhoDuKien';
import '@/styles/adm.css';
import '@/styles/nd.css';

const SUBJECTS: { code: SubjectCode; name: string }[] = [{ code: 'toan', name: 'Toán' }, { code: 'tieng-viet', name: 'Tiếng Việt' }, { code: 'tieng-anh', name: 'Tiếng Anh' }];
const SUBJ_NAME = Object.fromEntries(SUBJECTS.map((s) => [s.code, s.name])) as Record<string, string>;
const TABS = [{ k: 'tong-quan', label: 'Tổng quan' }, { k: 'bai', label: 'Bài trong app' }, { k: 'moi', label: 'Mới cập nhật' }, { k: 'duyet', label: 'Chờ duyệt' }] as const;
type Tab = (typeof TABS)[number]['k'];
const DAY = 86_400_000;

type QRow = { lesson_id: string; grade: number; subject: string; source: string; status: 'draft' | 'published' | 'hidden'; created_at: string };
type DraftRow = { id: string; title: string; lesson_id: string | null; question_count: number; created_at: string };
type TLesson = { id: string; title: string; status: string; updated_at: string; subjects: { name: string; grade: number } | { name: string; grade: number }[] | null };
type Extra = { claude: number; qt: number; draft: number; recent: number };

const isClaude = (s: string) => s.startsWith('claude:');
const when = (s: string) => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const kindOf = (l: ContentLesson) => (/^nc\d-x-/.test(l.id) ? 'Chuyên đề mới' : /^nc\d-/.test(l.id) ? 'Nâng cao' : l.kind === 'review' ? 'Ôn tập' : '');
const subjOf = (t: TLesson) => (Array.isArray(t.subjects) ? t.subjects[0] : t.subjects);

/** Nhúng trong Tổ chuyên môn: môn và tab do trang ngoài quyết định, ẩn tiêu đề / thanh tab / chọn môn */
export type NoiDungEmbed = { subject: SubjectCode; tab: Tab };
export type NoiDungTab = Tab;

export default function NoiDungHoc({ embed }: { embed?: NoiDungEmbed } = {}) {
  const me = useAdminUser();
  const router = useRouter();
  const params = useSearchParams();
  const sb = useMemo(() => createClient(), []);
  const tab = embed?.tab ?? ((TABS.some((t) => t.k === params.get('tab')) ? params.get('tab') : 'tong-quan') as Tab);
  const [grade, setGrade] = useState(() => Math.min(5, Math.max(1, Number(params.get('lop')) || 1)));
  const [subjectState, setSubject] = useState<SubjectCode>(() => (SUBJECTS.some((s) => s.code === params.get('mon')) ? (params.get('mon') as SubjectCode) : 'toan'));
  const subject = embed?.subject ?? subjectState;
  const [filter, setFilter] = useState<'all' | 'new' | 'thin'>('all');
  const [q, setQ] = useState('');
  const [ready, setReady] = useState(0);
  const [gradeQs, setGradeQs] = useState<QRow[]>([]);
  const [recent, setRecent] = useState<QRow[]>([]);
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [tLessons, setTLessons] = useState<TLesson[]>([]);
  const [tReview, setTReview] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const go = (t: Tab) => router.replace(`/quan-tri/noi-dung?tab=${t}&lop=${grade}&mon=${subject}`, { scroll: false });

  useEffect(() => { let live = true; loadGrade(grade).then(() => live && setReady((v) => v + 1)); return () => { live = false; }; }, [grade]);

  // Câu soạn thêm của khối / môn đang xem
  useEffect(() => {
    void sb.from('app_questions').select('lesson_id, grade, subject, source, status, created_at').eq('grade', grade).eq('subject', subject).limit(5000)
      .then(({ data }) => setGradeQs((data ?? []) as QRow[]));
  }, [sb, grade, subject]);

  // Dữ liệu chung (không theo khối): mới cập nhật, chờ duyệt
  const loadAll = useCallback(async () => {
    const since = new Date(Date.now() - 30 * DAY).toISOString();
    const [r, d, tl, tc] = await Promise.all([
      sb.from('app_questions').select('lesson_id, grade, subject, source, status, created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(1000),
      sb.from('claude_drafts').select('id, title, lesson_id, question_count, created_at').eq('kind', 'cau-hoi').eq('status', 'moi').order('created_at', { ascending: false }).limit(50),
      sb.from('lessons').select('id, title, status, updated_at, subjects!inner(name, grade)').in('status', ['review', 'published']).is('content->>seed_id', null).order('updated_at', { ascending: false }).limit(40),
      sb.from('lessons').select('id', { count: 'exact', head: true }).eq('status', 'review').is('content->>seed_id', null),
    ]);
    const rows = (r.data ?? []) as QRow[];
    setRecent(rows);
    setDrafts((d.data ?? []) as DraftRow[]);
    setTLessons((tl.data ?? []) as unknown as TLesson[]);
    setTReview(tc.count ?? 0);
    // Nạp các khối có câu mới để hiện đúng tên bài
    const gs = [...new Set(rows.map((x) => x.grade))];
    await Promise.all(gs.map((g) => loadGrade(g)));
    setReady((v) => v + 1);
  }, [sb]);
  useEffect(() => { void loadAll(); }, [loadAll]);

  const titleOf = useCallback((id: string) => CONTENT_LIVE.find((l) => l.id === id)?.title ?? id,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready]);

  // Bài của khối / môn + số câu theo nguồn
  const rows = useMemo(() => {
    const ex = new Map<string, Extra>();
    const recentCut = Date.now() - 14 * DAY;
    for (const r of gradeQs) {
      if (r.status === 'hidden') continue;
      const e = ex.get(r.lesson_id) ?? { claude: 0, qt: 0, draft: 0, recent: 0 };
      if (r.status === 'draft') e.draft++;
      else if (isClaude(r.source)) e.claude++;
      else e.qt++;
      if (new Date(r.created_at).getTime() >= recentCut) e.recent++;
      ex.set(r.lesson_id, e);
    }
    return CONTENT_LIVE.filter((l) => l.grade === grade && l.subject === subject).map((l) => {
      const own = l.questions.filter((x) => !x.extra);
      const lv = [1, 2, 3, 4, 5].map((v) => own.filter((x) => x.level === v).length);
      const e = ex.get(l.id) ?? { claude: 0, qt: 0, draft: 0, recent: 0 };
      const gen = Boolean(generatorFor(l.id));
      const thin = !gen && (own.length + e.claude + e.qt < 10 || lv[3] + lv[4] === 0);
      return { l, own: own.length, lv, e, gen, thin, score: own.length + e.claude + e.qt + (lv[3] + lv[4]) * 2 };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, subject, ready, gradeQs]);

  const giveClaude = async (l: ContentLesson) => {
    const { error } = await sb.from('claude_tasks').insert({ kind: 'soan-cau', lesson_id: l.id, lesson_title: l.title, subject: l.subject, grade: l.grade, count: 12, note: '' });
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: `Đã giao Claude soạn 12 câu cho “${l.title}” — xem ở tab Chờ duyệt sau lượt chạy kế tiếp.` });
  };

  if (!me.isAdmin) return <p className="adm-alert is-error">Chỉ quản trị viên hệ thống xem được Nội dung học.</p>;

  // Nhúng trong một tổ: chỉ giữ phần của môn đó
  const subjOfId = (id: string) => (/^(toan|ncd-(?!tv-|ta-|x-))/.test(id) ? 'toan' : /^(tv|ncd-tv-)/.test(id) ? 'tieng-viet' : /^(ta|ncd-ta-)/.test(id) ? 'tieng-anh' : null);
  const recentS = embed ? recent.filter((r) => r.subject === subject) : recent;
  const draftsS = embed ? drafts.filter((d) => !d.lesson_id || (subjOfId(d.lesson_id) ?? subject) === subject) : drafts;
  const tLessonsS = embed ? tLessons.filter((t) => subjOf(t)?.name === SUBJ_NAME[subject]) : tLessons;
  const tReviewS = embed ? tLessonsS.filter((t) => t.status === 'review').length : tReview;

  // Nhóm "mới cập nhật": cùng bài + cùng nguồn
  const groups = (() => {
    const m = new Map<string, { lesson: string; grade: number; subject: string; src: 'claude' | 'qt'; n: number; draft: number; at: string; draftTitle?: string }>();
    for (const r of recentS) {
      if (r.status === 'hidden') continue;
      const src = isClaude(r.source) ? 'claude' : 'qt';
      const k = `${r.lesson_id}|${isClaude(r.source) ? r.source : 'qt'}`;
      const g = m.get(k) ?? { lesson: r.lesson_id, grade: r.grade, subject: r.subject, src, n: 0, draft: 0, at: r.created_at };
      g.n++; if (r.status === 'draft') g.draft++;
      if (r.created_at > g.at) g.at = r.created_at;
      m.set(k, g);
    }
    const qs = [...m.values()].map((g) => ({ ...g, kind: 'q' as const }));
    const ts = tLessonsS.map((t) => ({ kind: 't' as const, t, at: t.updated_at }));
    return [...qs, ...ts].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 60);
  })();
  const qtDrafts = groups.filter((g) => g.kind === 'q' && g.src === 'qt' && g.draft > 0);
  const pending = draftsS.length + tReviewS + qtDrafts.length;
  const new7 = recentS.filter((r) => r.status !== 'hidden' && new Date(r.created_at).getTime() >= Date.now() - 7 * DAY).length;
  const totalOwn = rows.reduce((a, r) => a + r.own, 0);
  const totalExtra = rows.reduce((a, r) => a + r.e.claude + r.e.qt, 0);
  const needy = [...rows].filter((r) => r.thin).sort((a, b) => a.score - b.score).slice(0, 6);

  const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();
  const shown = rows.filter((r) => (filter === 'all' || (filter === 'new' ? r.e.recent > 0 || r.e.draft > 0 : r.thin)) && (!q || fold(r.l.title).includes(fold(q))));
  const topics = TOPICS_BY_GRADE[grade]?.[subject] ?? [];
  const byTopic = new Map<string, typeof shown>();
  for (const r of shown) { const k = r.l.topicCode || '—'; byTopic.set(k, [...(byTopic.get(k) ?? []), r]); }
  const topicTitle = (code: string) => topics.find((t) => t.code === code)?.title ?? (code === '—' ? 'Khác' : code);

  /** Cấp cần vá: thiếu L4–L5 thì L4, không thì cấp ít câu nhất */
  const weakLevel = (r: (typeof rows)[number]) => (r.lv[3] + r.lv[4] === 0 ? 4 : r.lv.indexOf(Math.min(...r.lv)) + 1);
  const soanLink = (l: ContentLesson) => `/quan-tri/soan-cau?lop=${l.grade}&mon=${l.subject}&bai=${l.id}`;
  const Badges = ({ r }: { r: (typeof rows)[number] }) => (
    <>
      <span className="nd-b nd-app">{r.own} câu có sẵn</span>
      {r.gen && <span className="nd-b nd-app">+ bộ sinh câu</span>}
      {r.e.claude > 0 && <span className="nd-b nd-cl">+{r.e.claude} Claude</span>}
      {r.e.qt > 0 && <span className="nd-b nd-qt">+{r.e.qt} quản trị</span>}
      {r.e.draft > 0 && <span className="nd-b nd-warn">{r.e.draft} chờ duyệt</span>}
      {r.thin && <span className="nd-b nd-warn">{r.lv[3] + r.lv[4] === 0 ? 'thiếu L4–L5' : 'ít câu'}</span>}
    </>
  );

  return (
    <div className="adm-stack nd">
      {!embed && <>
      <div className="adm-head nd-head">
        <div>
          <h1>Nội dung học</h1>
          <p>Một chỗ cho mọi bài và câu hỏi học sinh đang học: bài có sẵn trong app, câu Claude / quản trị soạn thêm, bài giáo viên gửi.</p>
        </div>
        <div className="adm-actions">
          <Link className="adm-btn" href={`/quan-tri/soan-cau?lop=${grade}&mon=${subject}`}><Wand2 size={16} aria-hidden="true" /> Soạn câu mới</Link>
          <Link className="adm-btn" href="/quan-tri/tro-ly-claude"><Bot size={16} aria-hidden="true" /> Giao việc cho Claude</Link>
        </div>
      </div>

      <div className="nd-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} className={tab === t.k ? 'is-on' : ''} onClick={() => go(t.k)}>
            {t.label}
            {t.k === 'moi' && new7 > 0 && <span className="nd-b nd-cl">{new7}</span>}
            {t.k === 'duyet' && pending > 0 && <span className="nd-b nd-warn">{pending > 99 ? '99+' : pending}</span>}
          </button>
        ))}
      </div>
      </>}
      {msg &&<p className={`adm-alert ${msg.ok ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}

      {(tab === 'tong-quan' || tab === 'bai') && (
        <div className="nd-filter">
          <label className="adm-field"><span>Lớp</span>
            <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}</select>
          </label>
          {!embed && <label className="adm-field"><span>Môn</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value as SubjectCode)}>{SUBJECTS.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select>
          </label>}
          {tab === 'bai' && <>
            <label className="adm-field"><span>Hiện</span>
              <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
                <option value="all">Mọi bài</option><option value="new">Có câu mới (14 ngày) / chờ duyệt</option><option value="thin">Thiếu câu</option>
              </select>
            </label>
            <label className="adm-field nd-grow"><span>Tìm bài</span>
              <span className="nd-search"><Search size={16} aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên bài" /></span>
            </label>
          </>}
        </div>
      )}

      {tab === 'tong-quan' && <>
        <div className="nd-metrics">
          <div className="nd-metric"><p>Bài trong app · {SUBJ_NAME[subject]} {grade}</p><b>{rows.length}</b></div>
          <div className="nd-metric"><p>Câu có sẵn</p><b>{totalOwn.toLocaleString('vi-VN')}</b></div>
          <div className="nd-metric"><p>Câu soạn thêm đã dùng</p><b>{totalExtra.toLocaleString('vi-VN')}</b></div>
          <div className="nd-metric"><p>Câu mới 7 ngày (mọi lớp)</p><b>+{new7}</b></div>
          <div className="nd-metric is-warn"><p>Chờ duyệt</p><b>{pending > 99 ? '99+' : pending}</b></div>
        </div>
        <section className="adm-card nd-card">
          <h2>Nhãn nguồn câu hỏi</h2>
          <div className="nd-legend">
            <span className="nd-b nd-app">Có sẵn trong app</span><span className="nd-b nd-cl">Claude soạn</span><span className="nd-b nd-qt">Quản trị soạn</span>
            <span className="nd-b nd-gv">Giáo viên gửi</span><span className="nd-b nd-warn">Chờ duyệt</span><span className="nd-b nd-ok">Đã xuất bản</span>
          </div>
        </section>
        <section className="adm-card nd-card">
          <h2>Bài cần thêm câu · {SUBJ_NAME[subject]} {grade}</h2>
          {needy.length === 0 ? <p className="adm-muted">Các bài của khối này đã đủ câu.</p> : needy.map((r) => (
            <div key={r.l.id} className="nd-row">
              <span className="nd-title">{r.l.title}</span><Badges r={r} />
              <span className="nd-act">
                <Link className="adm-btn is-primary" href={vaBaiLink(r.l.subject, r.l.id, weakLevel(r))}>Vá bài này (L{weakLevel(r)})</Link>
                <button type="button" className="adm-btn" onClick={() => giveClaude(r.l)}><Bot size={14} aria-hidden="true" /> Giao Claude</button>
                <Link className="adm-btn" href={soanLink(r.l)}>Soạn tay</Link>
              </span>
            </div>
          ))}
        </section>
      </>}

      {tab === 'bai' && (
        <section className="adm-card nd-card">
          {rows.length === 0 && <p className="adm-muted">Đang nạp bài của khối…</p>}
          {rows.length > 0 && shown.length === 0 && <p className="adm-muted">Không có bài nào khớp bộ lọc.</p>}
          {[...byTopic.entries()].map(([code, list]) => (
            <div key={code} className="nd-topic">
              <h3>{topicTitle(code)}</h3>
              {list.map((r) => (
                <div key={r.l.id} className="nd-row">
                  <span className="nd-title">{r.l.title}{kindOf(r.l) && <small className="adm-muted"> · {kindOf(r.l)}</small>}</span>
                  <Badges r={r} />
                  <span className="nd-act">
                    <button type="button" className="adm-btn" onClick={() => giveClaude(r.l)} aria-label={`Giao Claude soạn thêm câu cho ${r.l.title}`}><Bot size={14} aria-hidden="true" /></button>
                    {r.thin && <Link className="adm-btn" href={vaBaiLink(r.l.subject, r.l.id, weakLevel(r))}>Vá</Link>}
                    <Link className="adm-btn" href={soanLink(r.l)}>Soạn</Link>
                  </span>
                </div>
              ))}
            </div>
          ))}
          <p className="adm-muted nd-foot">Danh mục chủ đề / yêu cầu cần đạt chi tiết: <Link href="/quan-tri/chuong-trinh">Chương trình (chi tiết YCCĐ)</Link>.</p>
        </section>
      )}

      {tab === 'moi' && (
        <section className="adm-card nd-card">
          <p className="adm-muted">30 ngày gần nhất, mới nhất ở trên.</p>
          {groups.length === 0 && <p className="adm-muted">Chưa có cập nhật nào.</p>}
          {groups.map((g, i) => g.kind === 'q' ? (
            <div key={i} className="nd-row">
              <span className={`nd-b ${g.src === 'claude' ? 'nd-cl' : 'nd-qt'}`}>{g.src === 'claude' ? 'Claude' : 'Quản trị'}</span>
              <span className="nd-title">{SUBJ_NAME[g.subject] ?? g.subject} {g.grade} · {titleOf(g.lesson)} — {g.n} câu</span>
              <span className="nd-time">{when(g.at)}</span>
              <span className={`nd-b ${g.draft ? 'nd-warn' : 'nd-ok'}`}>{g.draft ? `${g.draft} chờ duyệt` : 'đã xuất bản'}</span>
            </div>
          ) : (
            <div key={i} className="nd-row">
              <span className="nd-b nd-gv">Giáo viên</span>
              <span className="nd-title">{subjOf(g.t) ? `${subjOf(g.t)!.name} ${subjOf(g.t)!.grade} · ` : ''}{g.t.title}</span>
              <span className="nd-time">{when(g.at)}</span>
              <span className={`nd-b ${g.t.status === 'review' ? 'nd-warn' : 'nd-ok'}`}>{g.t.status === 'review' ? 'chờ duyệt' : 'đã xuất bản'}</span>
            </div>
          ))}
        </section>
      )}

      {tab === 'duyet' && <>
        <section className="adm-card nd-card">
          <h2>Câu Claude soạn <small className="adm-muted">{draftsS.length} lô</small></h2>
          {draftsS.length === 0 ? <p className="adm-muted">Không có lô nào chờ duyệt.</p> : draftsS.map((d) => (
            <div key={d.id} className="nd-row">
              <span className="nd-b nd-cl">Claude</span>
              <span className="nd-title">{d.lesson_id ? titleOf(d.lesson_id) : d.title} · {d.question_count} câu nháp</span>
              <span className="nd-time">{when(d.created_at)}</span>
              <span className="nd-act"><Link className="adm-btn is-primary" href="/quan-tri/tro-ly-claude">Xem và xuất bản</Link></span>
            </div>
          ))}
        </section>
        {qtDrafts.length > 0 && (
          <section className="adm-card nd-card">
            <h2>Câu quản trị lưu nháp</h2>
            {qtDrafts.map((g, i) => g.kind === 'q' && (
              <div key={i} className="nd-row">
                <span className="nd-b nd-qt">Quản trị</span>
                <span className="nd-title">{SUBJ_NAME[g.subject] ?? g.subject} {g.grade} · {titleOf(g.lesson)} — {g.draft} câu nháp</span>
                <span className="nd-act"><Link className="adm-btn" href={`/quan-tri/soan-cau?lop=${g.grade}&mon=${g.subject}&bai=${g.lesson}`}>Mở Soạn câu</Link></span>
              </div>
            ))}
          </section>
        )}
        <section className="adm-card nd-card">
          <h2>Bài giáo viên gửi <small className="adm-muted">{tReviewS} bài chờ duyệt</small></h2>
          {tLessonsS.filter((t) => t.status === 'review').slice(0, 15).map((t) => (
            <div key={t.id} className="nd-row">
              <span className="nd-b nd-gv">Giáo viên</span>
              <span className="nd-title">{subjOf(t) ? `${subjOf(t)!.name} ${subjOf(t)!.grade} · ` : ''}{t.title}</span>
              <span className="nd-time">{when(t.updated_at)}</span>
              <span className="nd-act"><Link className="adm-btn" href={`/quan-tri/bai-hoc/${t.id}`}>Duyệt bài</Link></span>
            </div>
          ))}
          <p className="adm-muted nd-foot">Bài giáo viên gửi nằm ở bảng riêng, chưa trộn vào bài học sinh đang học. <Link href="/quan-tri/bai-hoc?tt=review">Xem tất cả {tReviewS} bài chờ duyệt</Link>.</p>
        </section>
      </>}
    </div>
  );
}
