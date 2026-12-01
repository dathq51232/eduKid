'use client';

// CHƯƠNG TRÌNH — số liệu THẬT của app (bài & câu học sinh đang làm), không phải bản sao trên Supabase:
// danh mục chủ đề / YCCĐ ở src/lib/curriculum, bài & câu soạn sẵn ở src/lib/content, bộ sinh câu ở src/lib/practice,
// cộng câu / chuyên đề quản trị soạn thêm đã xuất bản (app_questions, app_topics — nạp cùng khối).
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Wand2 } from 'lucide-react';
import { loadGrade } from '@/lib/grade-loader';
import { CONTENT_LIVE } from '@/lib/content/store';
import { TOPICS_BY_GRADE } from '@/lib/curriculum';
import { STAGE_LABEL } from '@/lib/curriculum/grade1';
import { generatorFor } from '@/lib/sets';
import type { ContentLesson } from '@/lib/content/types';
import type { SubjectCode } from '@/lib/types';
import '@/styles/adm.css';

const SUBJECTS: { code: SubjectCode; name: string; tone: string }[] = [
  { code: 'toan', name: 'Toán', tone: 'math' },
  { code: 'tieng-viet', name: 'Tiếng Việt', tone: 'viet' },
  { code: 'tieng-anh', name: 'Tiếng Anh', tone: 'english' },
];
const LV = [1, 2, 3, 4, 5] as const;
type Count = { lv: number[]; extra: number; lessons: Set<string> };
const empty = (): Count => ({ lv: [0, 0, 0, 0, 0], extra: 0, lessons: new Set() });
const kindOf = (l: ContentLesson) => (/^nc\d-x-/.test(l.id) ? 'Chuyên đề mới' : /^nc\d-/.test(l.id) ? 'Nâng cao' : l.kind === 'review' ? 'Ôn tập' : 'Theo sách');

export default function AppCurriculum() {
  const [grade, setGrade] = useState(1);
  const [subject, setSubject] = useState<SubjectCode>('toan');
  const [ready, setReady] = useState(0);
  const [coreOnly, setCoreOnly] = useState(false);

  useEffect(() => {
    let live = true;
    loadGrade(grade).then(() => live && setReady((v) => v + 1));
    return () => { live = false; };
  }, [grade]);

  const data = useMemo(() => {
    const lessons = CONTENT_LIVE.filter((l) => l.grade === grade && l.subject === subject);
    const byOutcome = new Map<string, Count>();
    let base = 0, extra = 0;
    for (const l of lessons) {
      for (const q of l.questions) {
        const c = byOutcome.get(q.outcome) ?? empty();
        byOutcome.set(q.outcome, c);
        c.lessons.add(l.id);
        if (q.extra) { c.extra++; extra++; } else { c.lv[q.level - 1]++; base++; }
      }
    }
    const rows = lessons.map((l) => ({
      l, kind: kindOf(l), base: l.questions.filter((q) => !q.extra).length, extra: l.questions.filter((q) => q.extra).length,
      lv: LV.map((v) => l.questions.filter((q) => !q.extra && q.level === v).length), gen: Boolean(generatorFor(l.id)),
    }));
    return { lessons, rows, byOutcome, base, extra };
    // ready: CONTENT_LIVE thay đổi tại chỗ khi nạp khối xong
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, subject, ready]);

  const topics = (TOPICS_BY_GRADE[grade]?.[subject] ?? []).filter((t) => !coreOnly || t.isCore !== false);
  const outcomes = topics.flatMap((t) => t.outcomes);
  const covered = outcomes.filter((o) => (data.byOutcome.get(o.code)?.lessons.size ?? 0) > 0).length;
  const loaded = data.lessons.length > 0;
  const soan = (q: string) => `/quan-tri/soan-cau?lop=${grade}&mon=${subject}${q}`;

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <h1>Chương trình</h1>
          <p>Số liệu thật của app: bài và câu học sinh đang làm (soạn sẵn + bộ sinh câu + câu quản trị soạn thêm).</p>
        </div>
        <div className="adm-filters">
          <label className="adm-field is-inline">
            <span>Lớp</span>
            <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
            </select>
          </label>
          <Link className="adm-btn is-primary" href={soan('')}><Wand2 size={16} aria-hidden="true" /> Soạn câu mới</Link>
        </div>
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Môn học">
        {SUBJECTS.map((s) => (
          <button key={s.code} type="button" role="tab" aria-selected={subject === s.code} className={`adm-tab ${s.tone}`} onClick={() => setSubject(s.code)}>
            <span className="adm-dot" aria-hidden="true" /> {s.name} {grade}
          </button>
        ))}
      </div>

      {!loaded ? <p className="adm-muted">Đang nạp bài của lớp {grade}…</p> : (
        <>
          <div className="adm-stats">
            <div className="adm-stat"><span className="adm-stat-label">Chủ đề · YCCĐ</span><strong className="adm-stat-value">{topics.length} · {outcomes.length}</strong></div>
            <div className="adm-stat"><span className="adm-stat-label">YCCĐ đã có câu</span><strong className="adm-stat-value">{covered}/{outcomes.length}</strong></div>
            <div className="adm-stat"><span className="adm-stat-label">Bài học (có bộ sinh câu)</span><strong className="adm-stat-value">{data.rows.length} ({data.rows.filter((r) => r.gen).length})</strong></div>
            <div className="adm-stat"><span className="adm-stat-label">Câu soạn sẵn · quản trị thêm</span><strong className="adm-stat-value">{data.base} · {data.extra}</strong></div>
          </div>

          <div className="adm-actions">
            <label className="adm-check"><input type="checkbox" checked={coreOnly} onChange={(e) => setCoreOnly(e.target.checked)} /> Chỉ hiện nội dung cốt lõi</label>
          </div>

          {topics.map((t) => (
            <section key={t.code} className="adm-card adm-topic">
              <div className="adm-card-head">
                <div>
                  <p className="adm-muted">{t.code}</p>
                  <h2>{t.title} {t.isCore === false && <span className="adm-tag is-ext">Mở rộng</span>}</h2>
                  <p className="adm-muted">{t.description}</p>
                </div>
              </div>
              <div className="adm-table-wrap">
                <table className="adm-table adm-outcome-table">
                  <thead>
                    <tr>
                      <th scope="col">Mã</th>
                      <th scope="col">Yêu cầu cần đạt</th>
                      <th scope="col">Giai đoạn</th>
                      <th scope="col" title="Số bài có câu gắn YCCĐ này">Bài</th>
                      <th scope="col" title="Câu soạn sẵn theo cấp L1 / L2 / L3 / L4 / L5 (+ câu quản trị thêm)">Câu (L1/L2/L3/L4/L5)</th>
                      <th scope="col"><span className="sr-only">Soạn câu</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.outcomes.filter((o) => !coreOnly || o.isCore !== false).map((o) => {
                      const c = data.byOutcome.get(o.code);
                      return (
                        <tr key={o.code} className={!c ? 'is-gap' : ''}>
                          <td className="adm-outcome-code">{o.code}</td>
                          <td>{o.text} {o.isCore === false && <span className="adm-tag is-ext">Mở rộng</span>}</td>
                          <td>{STAGE_LABEL[o.stage]}</td>
                          <td>{c?.lessons.size ?? 0}</td>
                          <td>
                            {!c ? <span className="adm-tag is-warn">Chưa có câu</span>
                              : <span className="adm-levels">{c.lv.join(' / ')}{c.extra ? <b className="adm-extra"> +{c.extra}</b> : null}</span>}
                          </td>
                          <td className="adm-row-tools"><Link className="adm-link" href={soan(`&yccd=${o.code}`)}>Soạn câu</Link></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          <section className="adm-card">
            <div className="adm-card-head">
              <div>
                <h2>Bài học trong app · {SUBJECTS.find((s) => s.code === subject)?.name} {grade}</h2>
                <p className="adm-muted">Câu gốc = bộ câu soạn sẵn của bài. Bài có bộ sinh câu thì mỗi lần “Đổi bộ câu hỏi” ra đề mới không giới hạn.</p>
              </div>
              <Link className="adm-btn" href={soan('&moi=1')}><Sparkles size={16} aria-hidden="true" /> Thêm chuyên đề mới</Link>
            </div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th scope="col">Bài</th>
                    <th scope="col">Loại</th>
                    <th scope="col">Câu gốc (L1/L2/L3/L4/L5)</th>
                    <th scope="col">Quản trị thêm</th>
                    <th scope="col">Bộ sinh câu</th>
                    <th scope="col"><span className="sr-only">Soạn câu</span></th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.l.id}>
                      <td>{r.l.title}<br /><small className="adm-muted">{r.l.id}</small></td>
                      <td><span className={`adm-tag${r.kind === 'Theo sách' ? ' is-soft' : ''}`}>{r.kind}</span></td>
                      <td><span className="adm-levels">{r.base} ({r.lv.join('/')})</span></td>
                      <td>{r.extra || '—'}</td>
                      <td>{r.gen ? 'Có' : <span className="adm-tag is-warn">Không</span>}</td>
                      <td className="adm-row-tools"><Link className="adm-link" href={soan(`&bai=${r.l.id}`)}>Soạn câu</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
