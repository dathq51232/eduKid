// Kiểm tra 3 mức Khởi động / Nâng cao / Đỉnh cao của MỌI chuyên đề nâng cao (Toán, Tiếng Việt, Tiếng Anh lớp 1–5):
//   - Đỉnh cao có ít nhất 6/10 câu cấp L4–L5, không có câu dưới L2;
//   - độ khó trung bình tăng dần: Đỉnh cao cao hơn Khởi động ít nhất 1 cấp;
//   - bộ theo mức không lặp quá 1 câu của bộ câu gốc (em đã làm bộ gốc rồi).
// Chạy: npx tsx scripts/check-muc-nc.ts   (nằm trong npm run check:noi-dung)
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
};

import { getQuestionSet } from '../src/lib/data';
import '../src/lib/content';
import '../src/lib/practice';
import { demoQuestions } from '../src/lib/demo-data';
import { isPracticeId, questionById } from '../src/lib/practice';
import { coreSig, type Muc } from '../src/lib/sets';
import { ADV_TOPICS } from '../src/lib/practice/advanced/lessons';
import { advId } from '../src/lib/content/knowledge-nc';

const coreOf = (q: { id: string; prompt: string }) => {
  const g = isPracticeId(q.id) ? questionById(q.id) : null;
  return coreSig(g ?? { prompt: q.prompt, key: demoQuestions().find((d) => d.id === q.id)?.answerKey });
};

const SEEDS = [11, 2027, 90001];
const problems: string[] = [];
let lessons = 0;
for (const t of ADV_TOPICS) {
  for (const grade of t.grades) {
    const id = advId(grade, t.slug);
    lessons++;
    store.clear();
    const goc = new Set(getQuestionSet(id).questions.map(coreOf));
    const avg: Record<Muc, number> = { 1: 0, 2: 0, 3: 0 };
    for (const muc of [1, 2, 3] as Muc[]) {
      for (const seed of SEEDS) {
        const qs = getQuestionSet(id, seed + muc, muc).questions;
        const lv = qs.map((q) => q.level);
        avg[muc] += lv.reduce((a, b) => a + b, 0) / Math.max(1, lv.length) / SEEDS.length;
        const fromGoc = qs.filter((q) => goc.has(coreOf(q))).length;
        if (fromGoc > 1) problems.push(`${id} mức ${muc} (seed ${seed}): ${fromGoc} câu lặp lại bộ câu gốc`);
        if (muc === 3) {
          const hard = lv.filter((x) => x >= 4).length;
          const low = lv.filter((x) => x < 2).length;
          if (hard < 6) problems.push(`${id} Đỉnh cao (seed ${seed}): chỉ ${hard}/${qs.length} câu L4–L5`);
          if (low) problems.push(`${id} Đỉnh cao (seed ${seed}): có ${low} câu L1`);
        }
      }
    }
    if (avg[3] - avg[1] < 1) problems.push(`${id}: độ khó TB Khởi động ${avg[1].toFixed(1)} → Đỉnh cao ${avg[3].toFixed(1)} (cần tăng ít nhất 1 cấp)`);
    if (avg[2] < avg[1] || avg[3] < avg[2]) problems.push(`${id}: độ khó TB không tăng dần (${avg[1].toFixed(1)} / ${avg[2].toFixed(1)} / ${avg[3].toFixed(1)})`);
  }
}
if (problems.length) {
  console.log(problems.map((p) => `✗ ${p}`).join('\n'));
  console.log(`\n✗ ${problems.length} lỗi mức độ ở ${lessons} chuyên đề nâng cao.`);
  process.exit(1);
}
console.log(`✓ ${lessons} chuyên đề nâng cao: 3 mức tăng dần độ khó, Đỉnh cao đủ câu L4–L5, không lặp bộ câu gốc.`);
