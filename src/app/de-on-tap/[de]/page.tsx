import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, ChevronRight, Play } from 'lucide-react';
import LearnHeader from '@/components/LearnHeader';
import PrintButton from '@/components/de-on-tap/PrintButton';
import { DE_ON_TAP, deHref, deOnTap, type DeOnTap } from '@/lib/de-on-tap/catalog';
import { HOC_GROUPS, blank, hocHref } from '@/lib/hoc/catalog';
import { MUC_NAME, type ExamQuestion } from '@/lib/exams/matrix';
import { answerText } from '@/lib/exams/word';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import '@/styles/btn.css';
import '@/styles/hl.css';
import '@/styles/dot.css';

type Params = { params: Promise<{ de: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return DE_ON_TAP().map((d) => ({ de: d.slug }));
}

const book = (d: DeOnTap) => (d.subject === 'tieng-anh' ? 'Global Success' : 'Kết nối tri thức');

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const d = deOnTap((await params).de);
  if (!d) return {};
  const title = `${d.title} có đáp án (${book(d)}) · ${d.papers.length} đề`;
  const description = `${d.papers.length} đề ôn tập, đề kiểm tra cuối học kì ${d.hk} ${d.name} theo ma trận 3 mức (Thông tư 27), sách ${book(d)}: ${d.units.slice(0, 4).join(', ')}. Có đáp án, in được, luyện trực tuyến miễn phí.`.slice(0, 300);
  return { title, description, alternates: { canonical: deHref(d) }, openGraph: { title, description, url: deHref(d) } };
}

const LETTERS = 'ABCDEFGH';
const HINT: Partial<Record<ExamQuestion['type'], string>> = {
  single_choice: 'Khoanh vào chữ đặt trước câu trả lời đúng.',
  multiple_choice: 'Khoanh vào chữ đặt trước các câu trả lời đúng (có thể nhiều hơn một).',
  true_false: 'Đúng ghi Đ, sai ghi S.',
  true_false_table: 'Đúng ghi Đ, sai ghi S.',
  grouping: 'Xếp mỗi thẻ vào đúng nhóm.',
  matching: 'Nối mỗi ý ở cột trái với ý phù hợp ở cột phải.',
  pair_grid: 'Nối mỗi ý ở cột trái với ý phù hợp ở cột phải.',
  ordering: 'Sắp xếp theo thứ tự đúng.',
};

function Question({ q }: { q: ExamQuestion }) {
  const opts = q.options;
  return (
    <>
      <p className="dot-q">{blank(q.prompt.replace(/_{3,}/g, '……'))}<span className="dot-muc">M{q.muc}</span></p>
      {HINT[q.type] && <p className="hl-note">{HINT[q.type]}</p>}
      {q.blanks?.length ? <ul className="hl-opts">{q.blanks.map((b, i) => <li key={i}>{b.replace(/\{\}/g, '……')}</li>)}</ul> : null}
      {q.statements?.length ? <ol className="dot-keys">{q.statements.map((s, i) => <li key={i}>{s} ☐</li>)}</ol> : null}
      {q.left?.length ? (
        <div className="dot-cols">
          <ol>{q.left.map((t, i) => <li key={i}>{t}</li>)}</ol>
          {q.type === 'grouping' ? <p>Nhóm: {opts.join(' · ')}</p> : <ol className="is-alpha">{opts.map((o, i) => <li key={i}>{o}</li>)}</ol>}
        </div>
      ) : opts.length > 0 && q.type !== 'true_false' ? (
        <ul className="hl-opts">{opts.map((o, i) => <li key={i}>{q.type === 'ordering' ? '☐' : <b>{LETTERS[i]}.</b>} {o}</li>)}</ul>
      ) : null}
      <details className="hl-ans">
        <summary>Xem đáp án</summary>
        <p><b>Đáp án:</b> {answerText(q) || '—'}</p>
        {q.explanation && <p>{q.explanation}</p>}
      </details>
    </>
  );
}

export default async function DeOnTapPage({ params }: Params) {
  const d = deOnTap((await params).de);
  if (!d) notFound();
  const hoc = HOC_GROUPS.find((g) => g.subject === d.subject && g.grade === d.grade);
  const others = DE_ON_TAP().filter((x) => x.grade === d.grade && x.slug !== d.slug);
  const url = `${SITE_URL}${deHref(d)}`;
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'LearningResource',
      name: d.title, url, inLanguage: 'vi-VN', learningResourceType: 'Đề ôn tập',
      educationalLevel: `Lớp ${d.grade}`, about: d.name, isAccessibleForFree: true,
      provider: { '@type': 'EducationalOrganization', name: SITE_NAME, url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Đề ôn tập', item: `${SITE_URL}/de-on-tap` },
        { '@type': 'ListItem', position: 2, name: d.title, item: url },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <LearnHeader />
      <main className="wrap hl hl-lesson">
        <nav className="hl-crumbs" aria-label="Đường dẫn">
          <Link href="/de-on-tap">Đề ôn tập</Link><ChevronRight aria-hidden="true" /><span>{d.name} · Cuối học kì {d.hk}</span>
        </nav>
        <header className="hl-head">
          <p className="hl-eyebrow">{d.name} · {book(d)} · Ma trận 3 mức (Thông tư 27)</p>
          <h1>{d.title}</h1>
          <p>{d.papers.length} đề, mỗi đề {d.papers[0].slots.length} câu, đi từ {MUC_NAME[1]} đến {MUC_NAME[3]}. Bấm “Xem đáp án” dưới mỗi câu, hoặc in đề ra giấy cho con làm.</p>
          <p className="dot-units"><b>Nội dung:</b> {d.units.join(' · ')}</p>
          <div className="dot-actions">
            <PrintButton />
            {hoc && <Link href={hocHref(hoc)} className="btn btn-primary dot-noprint"><Play aria-hidden="true" /> Luyện từng bài cùng Milo</Link>}
          </div>
        </header>

        {d.papers.map((p) => (
          <section key={p.code} className="hl-box dot-paper" aria-labelledby={`de-${p.code}`}>
            <h2 id={`de-${p.code}`}>{p.code} <small>· {p.slots.length} câu</small></h2>
            <ol className="hl-qs">
              {p.slots.map((s, i) => <li key={i}><Question q={s.q} /></li>)}
            </ol>
          </section>
        ))}

        <div className="hl-cta-box">
          <p><b>Muốn biết con hổng chỗ nào?</b> Cho con luyện trực tuyến: Milo chấm ngay, giải thích từng câu, ba mẹ xem kết quả ở Góc phụ huynh.</p>
          <Link href="/dang-ky" className="btn btn-primary"><BookOpen aria-hidden="true" /> Tạo tài khoản miễn phí</Link>
        </div>

        {others.length > 0 && (
          <p className="hl-other dot-noprint">Đề khác của lớp {d.grade}: {others.map((x, i) => (
            <span key={x.slug}>{i ? ' · ' : ''}<Link href={deHref(x)}>{x.name} cuối HK{x.hk}</Link></span>
          ))}</p>
        )}
      </main>
    </>
  );
}
