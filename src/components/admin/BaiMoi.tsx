'use client';

// Tổ chuyên môn › Soạn mới › BÀI / CHUYÊN ĐỀ MỚI (migration 0094 + app_topics 0088):
//   - khai báo BÀI MỚI THEO SÁCH (chưa có trong app): lớp, học kì, bộ sách, số bài, tên, mô tả, chủ đề, đặt sau bài nào;
//   - xem độ đủ câu của mọi bài mới / chuyên đề mới của tổ: học sinh chỉ thấy khi ĐÃ XUẤT BẢN và có ≥ 8 câu đã xuất bản phủ đủ
//     L1–L5 (extras.ts › isReady); nút "Soạn câu" mở trang Soạn câu đúng bài.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loadGrade } from '@/lib/grade-loader';
import { CONTENT_LIVE } from '@/lib/content/store';
import { TOPICS_BY_GRADE } from '@/lib/curriculum';
import { isReady, newLessonId, READY_MIN, topicLessonId, type AppLessonRow, type AppTopicRow } from '@/lib/content/extras';
import { slugOf } from '@/lib/admin/soan-cau';
import type { SubjectCode } from '@/lib/types';
import '@/styles/adm.css';
import '@/styles/nd.css';

const BOOK: Record<SubjectCode, string> = { toan: 'Kết nối tri thức', 'tieng-viet': 'Kết nối tri thức', 'tieng-anh': 'Global Success' };
type Item = { kind: 'bai' | 'cd'; id: string; lessonId: string; grade: number; title: string; status: string };

export default function BaiMoi({ subject }: { subject: SubjectCode }) {
  const sb = useMemo(() => createClient(), []);
  const [grade, setGrade] = useState(2);
  const [semester, setSemester] = useState(1);
  const [book, setBook] = useState(BOOK[subject]);
  const [ref, setRef] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [topic, setTopic] = useState('');
  const [after, setAfter] = useState('');
  const [ready, setReady] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [levels, setLevels] = useState<Map<string, number[]>>(new Map());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => { let live = true; loadGrade(grade).then(() => live && setReady((v) => v + 1)); return () => { live = false; }; }, [grade]);
  const lessons = useMemo(() => CONTENT_LIVE.filter((l) => l.grade === grade && l.subject === subject && l.kind !== 'review' && !/^nc\d-/.test(l.id) && (l.semester ?? 1) === semester),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [grade, subject, semester, ready]);
  const topics = TOPICS_BY_GRADE[grade]?.[subject] ?? [];

  const load = useCallback(async () => {
    const [b, t] = await Promise.all([
      sb.from('app_lessons').select('*').eq('subject', subject).neq('status', 'archived').order('grade').order('created_at'),
      sb.from('app_topics').select('*').eq('subject', subject).neq('status', 'archived').order('grade').order('created_at'),
    ]);
    if (b.error?.code === '42P01') setMissing(true);
    const list: Item[] = [
      ...((b.data ?? []) as AppLessonRow[]).map((r) => ({ kind: 'bai' as const, id: r.id, lessonId: r.lesson_id, grade: r.grade, title: `${r.ref ? `${r.ref}. ` : ''}${r.title}`, status: r.status })),
      ...((t.data ?? []) as AppTopicRow[]).map((r) => ({ kind: 'cd' as const, id: r.id, lessonId: topicLessonId(r.grade, r.slug), grade: r.grade, title: r.name, status: r.status })),
    ];
    setItems(list);
    if (!list.length) { setLevels(new Map()); return; }
    const { data } = await sb.from('app_questions').select('lesson_id, level').in('lesson_id', list.map((x) => x.lessonId)).eq('status', 'published').limit(10000);
    const m = new Map<string, number[]>();
    for (const r of (data ?? []) as { lesson_id: string; level: number }[]) m.set(r.lesson_id, [...(m.get(r.lesson_id) ?? []), r.level]);
    setLevels(m);
  }, [sb, subject]);
  useEffect(() => { void load(); }, [load]);

  const create = async () => {
    const slug = slugOf(title);
    if (title.trim().length < 2 || slug.length < 2) { setMsg({ ok: false, text: 'Nhập tên bài.' }); return; }
    const lesson_id = newLessonId(subject, grade, slug);
    const { error } = await sb.from('app_lessons').insert({
      lesson_id, subject, grade, semester, book: book.trim(), ref: ref.trim(), title: title.trim(), description: desc.trim(), topic_code: topic, after_lesson: after || null, status: 'draft',
    });
    if (error) { setMsg({ ok: false, text: error.code === '23505' ? 'Đã có bài cùng tên ở lớp này.' : error.message }); return; }
    setMsg({ ok: true, text: `Đã tạo bài nháp ${lesson_id}. Bấm "Soạn câu" để thêm ít nhất ${READY_MIN} câu phủ đủ L1–L5, rồi Xuất bản.` });
    setTitle(''); setRef(''); setDesc('');
    void load();
  };
  const setStatus = async (it: Item, status: string) => {
    const { error } = it.kind === 'bai'
      ? await sb.from('app_lessons').update({ status, updated_at: new Date().toISOString() }).eq('id', it.id)
      : await sb.from('app_topics').update({ status, updated_at: new Date().toISOString() }).eq('id', it.id);
    if (error) setMsg({ ok: false, text: error.message });
    void load();
  };

  if (missing) return <p className="adm-alert is-error">Chưa chạy migration 0094_app_lessons.sql trên Supabase.</p>;
  return (
    <>
      {msg && <p className={`adm-alert ${msg.ok ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}
      <section className="adm-card nd-card">
        <h2>Bài mới theo sách</h2>
        <p className="adm-muted">Dùng khi sách có bài mà app chưa có. Bài mới chưa có bộ sinh câu — câu học sinh làm là câu tổ soạn; cần ít nhất {READY_MIN} câu đã xuất bản phủ đủ L1–L5 thì bài mới hiện cho học sinh. Chuyên đề nâng cao mới tạo ở <i>Soạn theo ma trận › Chuyên đề mới</i>, cùng điều kiện.</p>
        <div className="nd-filter">
          <label className="adm-field"><span>Lớp</span>
            <select value={grade} onChange={(e) => { setGrade(Number(e.target.value)); setTopic(''); setAfter(''); }}>{[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}</select>
          </label>
          <label className="adm-field"><span>Học kì</span>
            <select value={semester} onChange={(e) => { setSemester(Number(e.target.value)); setAfter(''); }}><option value={1}>HK1</option><option value={2}>HK2</option></select>
          </label>
          <label className="adm-field"><span>Bộ sách</span><input value={book} maxLength={60} onChange={(e) => setBook(e.target.value)} /></label>
          <label className="adm-field"><span>Số bài</span><input value={ref} maxLength={40} onChange={(e) => setRef(e.target.value)} placeholder="Bài 12" /></label>
          <label className="adm-field nd-grow"><span>Tên bài</span><input value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="Tên bài như trong sách" /></label>
        </div>
        <div className="nd-filter">
          <label className="adm-field nd-grow"><span>Chủ đề (yêu cầu cần đạt)</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">— Chọn chủ đề —</option>
              {topics.map((t) => <option key={t.code} value={t.code}>{t.title}</option>)}
            </select>
          </label>
          <label className="adm-field nd-grow"><span>Đặt sau bài</span>
            <select value={after} onChange={(e) => setAfter(e.target.value)}>
              <option value="">— Cuối danh sách —</option>
              {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </label>
        </div>
        <label className="adm-field"><span>Mô tả ngắn (nội dung bài)</span><input value={desc} maxLength={400} onChange={(e) => setDesc(e.target.value)} /></label>
        <div className="adm-actions"><button type="button" className="adm-btn is-primary" onClick={create}><Plus size={16} aria-hidden="true" /> Tạo bài nháp</button></div>
      </section>

      <section className="adm-card nd-card">
        <h2>Bài mới & chuyên đề mới của tổ <small className="adm-muted">{items.length}</small></h2>
        {items.length === 0 && <p className="adm-muted">Chưa có.</p>}
        {items.map((it) => {
          const lv = levels.get(it.lessonId) ?? [];
          const per = [1, 2, 3, 4, 5].map((v) => lv.filter((x) => x === v).length);
          const ok = isReady(lv.map((level) => ({ level })));
          const lack = [1, 2, 3, 4, 5].filter((v) => !per[v - 1]).map((v) => `L${v}`);
          return (
            <div key={`${it.kind}-${it.id}`} className="nd-row">
              <span className="nd-b nd-app">{it.kind === 'bai' ? 'Bài mới' : 'Chuyên đề'}</span>
              <span className="nd-title">Lớp {it.grade} · {it.title} <small className="adm-muted">({it.lessonId})</small></span>
              <span className="nd-b nd-app">L1–L5: {per.join('/')}</span>
              <span className={`nd-b ${ok ? 'nd-ok' : 'nd-warn'}`}>{ok ? 'đủ điều kiện' : lv.length < READY_MIN ? `cần ≥ ${READY_MIN} câu (có ${lv.length})` : `thiếu ${lack.join(', ')}`}</span>
              <span className={`nd-b ${it.status === 'published' ? 'nd-ok' : 'nd-warn'}`}>{it.status === 'published' ? (ok ? 'học sinh đang thấy' : 'đã xuất bản, chờ đủ câu') : 'nháp'}</span>
              <span className="nd-act">
                <Link className="adm-btn" href={`/quan-tri/to-chuyen-mon?mon=${subject}&tab=soan&cach=ma-tran&lop=${it.grade}&bai=${encodeURIComponent(it.lessonId)}`}>Soạn câu</Link>
                {it.status !== 'published'
                  ? <button type="button" className="adm-btn is-primary" onClick={() => setStatus(it, 'published')}>Xuất bản</button>
                  : <button type="button" className="adm-btn" onClick={() => setStatus(it, 'draft')}>Gỡ xuống</button>}
              </span>
            </div>
          );
        })}
      </section>
    </>
  );
}
