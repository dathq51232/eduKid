// 📚 KHO DỮ KIỆN (migration 0091, /quan-tri/kho-du-kien): dữ kiện "câu hỏi – đáp án – đáp án sai" quản trị đã DUYỆT,
// được scripts/nap-du-kien.ts chép vào data/du-kien.json (qua PR có check:noi-dung). Mỗi bài + cấp có dữ kiện được thêm
// một mẫu Chọn 1 lấy ngẫu nhiên một dữ kiện; bộ gộp (reskin.ts › bundle) tự nhân chúng thành Đúng/Sai, Nối.
// Nằm trong mã (không đọc Supabase) để trình duyệt và máy chủ sinh lại đúng cùng một câu khi chấm.
import type { ContentLesson, Level } from '../content/types';
import FACTS from './data/du-kien.json';
import { Q, type PracticeQuestion } from './kit';
import type { Rng } from './rng';

/** l: mã bài sách, v: cấp, q: câu hỏi, a: đáp án đúng, w: đáp án sai */
export type Fact = { l: string; v: number; q: string; a: string; w: string[] };

const BY = new Map<string, Fact[]>();
for (const f of FACTS as Fact[]) BY.set(`${f.l}|${f.v}`, [...(BY.get(`${f.l}|${f.v}`) ?? []), f]);

export const factsOf = (lessonId: string, level: Level) => BY.get(`${lessonId}|${level}`) ?? [];

type Tpl = (r: Rng, ctx: unknown, l: Level) => PracticeQuestion | null;

/** Mẫu Chọn 1 từ kho dữ kiện của bài + cấp (rỗng nếu chưa có dữ kiện) */
export function factTemplates(book: ContentLesson, level: Level): Tpl[] {
  const list = factsOf(book.id, level);
  if (!list.length) return [];
  const ref = book.questions.find((q) => q.level === level) ?? book.questions[0];
  return [(r: Rng) => {
    const f = r.pick(list);
    const e = `Đáp án đúng: ${f.a}.`;
    return Q.sc(f.q, r.shuffle([f.a, ...f.w]), f.a, { o: ref?.outcome ?? '', f: ref?.form ?? '', l: level, e, s: e, k: ref?.skill });
  }];
}
