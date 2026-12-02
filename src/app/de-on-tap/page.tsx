import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, FileText } from 'lucide-react';
import LearnHeader from '@/components/LearnHeader';
import { DE_ON_TAP, deHref } from '@/lib/de-on-tap/catalog';
import { GRADES } from '@/lib/data';
import '@/styles/btn.css';
import '@/styles/hl.css';

export const metadata: Metadata = {
  title: 'Đề ôn tập cuối học kì 1, học kì 2 lớp 1–5 có đáp án · Toán, Tiếng Việt, Tiếng Anh · EduChain Kids',
  description: 'Đề ôn tập, đề kiểm tra cuối học kì 1 và cuối học kì 2 lớp 1, 2, 3, 4, 5 theo ma trận 3 mức (Thông tư 27): Toán, Tiếng Việt (Kết nối tri thức), Tiếng Anh (Global Success). Có đáp án, in được, làm trực tuyến miễn phí.',
  alternates: { canonical: '/de-on-tap' },
};

const TONE: Record<string, string> = { toan: 'is-math', 'tieng-viet': 'is-viet', 'tieng-anh': 'is-eng' };

/** Danh mục đề ôn tập: lớp → môn × học kì */
export default function DeOnTapIndex() {
  const all = DE_ON_TAP();
  return (
    <>
      <LearnHeader />
      <main className="wrap hl">
        <nav className="hl-crumbs" aria-label="Đường dẫn"><Link href="/">Trang chủ</Link><ChevronRight aria-hidden="true" /><span>Đề ôn tập</span></nav>
        <header className="hl-head">
          <h1>Đề ôn tập cuối học kì lớp 1–5 có đáp án</h1>
          <p>Mỗi trang có 2 đề theo ma trận 3 mức (Nhận biết – Kết nối – Vận dụng), bám sát các bài đã học trong học kì. Xem đáp án từng câu, in ra giấy, hoặc cho con luyện trực tuyến cùng Milo — miễn phí.</p>
        </header>
        {GRADES.map((grade) => {
          const list = all.filter((d) => d.grade === grade);
          if (!list.length) return null;
          return (
            <section key={grade} className="hl-grade" aria-labelledby={`lop-${grade}`}>
              <h2 id={`lop-${grade}`}>Lớp {grade}</h2>
              <div className="hl-cards">
                {list.map((d) => (
                  <Link key={d.slug} href={deHref(d)} className={`hl-card ${TONE[d.subject]}`}>
                    <FileText aria-hidden="true" />
                    <span><b>{d.name}</b><small>Cuối học kì {d.hk} · {d.papers.length} đề</small></span>
                    <ChevronRight aria-hidden="true" className="hl-go" />
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}
