// Đề ôn tập công khai /de-on-tap (SEO mùa thi): mỗi môn – lớp – học kì một trang, 2 đề theo ma trận 3 mức (TT27),
// dựng sẵn lúc build bằng bộ ra đề của giáo viên (src/lib/exams/matrix.ts) với seed cố định → nội dung ổn định cho Google.
// Chỉ dùng ở máy chủ: kéo cả 5 khối nội dung.
import 'server-only';
import '@/lib/content'; // nạp đủ 5 khối vào CONTENT_LIVE cho bộ ra đề
import { bookLessons, buildPaper, defaultMatrix, type Paper } from '@/lib/exams/matrix';
import { SUBJECT_NAME, SUBJECT_ORDER, slugify } from '@/lib/hoc/catalog';
import type { SubjectCode } from '@/lib/types';

export type DeOnTap = {
  slug: string; subject: SubjectCode; grade: number; hk: 1 | 2;
  name: string; // "Toán lớp 2"
  title: string; // "Đề ôn tập cuối học kì 1 Toán lớp 2"
  units: string[];
  papers: Paper[];
};

const TOTAL = (grade: number) => (grade <= 2 ? 10 : 12);
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

function build(): DeOnTap[] {
  const out: DeOnTap[] = [];
  for (let grade = 1; grade <= 5; grade++) {
    for (const subject of SUBJECT_ORDER) {
      for (const hk of [1, 2] as const) {
        const lessons = bookLessons(subject, grade).filter((l) => (l.semester ?? 1) === hk);
        if (lessons.length < 3) continue;
        const name = `${SUBJECT_NAME[subject]} lớp ${grade}`;
        const slug = slugify(`${SUBJECT_NAME[subject]} lop ${grade} cuoi hoc ki ${hk}`);
        const m = defaultMatrix(lessons, TOTAL(grade));
        const a = buildPaper(m, hash(`${slug}#1`), 'Đề 1');
        const b = buildPaper(m, hash(`${slug}#2`), 'Đề 2', new Set(a.slots.map((s) => s.q.key)));
        const papers = [a, b].filter((p) => p.slots.length >= 5);
        if (!papers.length) continue;
        out.push({ slug, subject, grade, hk, name, title: `Đề ôn tập cuối học kì ${hk} ${name}`, units: [...new Set(lessons.map((l) => l.unit.title))], papers });
      }
    }
  }
  return out;
}

let cache: DeOnTap[] | null = null;
export const DE_ON_TAP = (): DeOnTap[] => (cache ??= build());
export const deOnTap = (slug: string) => DE_ON_TAP().find((d) => d.slug === slug);
export const deHref = (d: Pick<DeOnTap, 'slug'>) => `/de-on-tap/${d.slug}`;
