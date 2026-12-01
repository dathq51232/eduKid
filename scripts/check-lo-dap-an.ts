// Kiểm tra ĐỀ LỘ ĐÁP ÁN: câu điền chỗ chấm ("…ính") mà phần gợi ý trong ngoặc lại viết sẵn cả từ ("(đeo kính)").
// Quét câu soạn sẵn + câu sinh ngẫu nhiên của mọi bài Tiếng Việt, Tiếng Anh.
// Chạy: npx tsx scripts/check-lo-dap-an.ts   (nằm trong npm run check:noi-dung)
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } };
import { CONTENT } from '../src/lib/content';
import '../src/lib/practice';
import { generateOne } from '../src/lib/practice/core';
import { generatorFor } from '../src/lib/sets';

const N = Number(process.argv[2] ?? 30);
const low = (s: string) => s.toLowerCase();
const leaks = new Map<string, string>();
function check(id: string, q: { prompt: string; key: unknown }) {
  const k = q.key as { correct?: unknown; accepted?: string[] };
  const ans = typeof k.correct === 'string' ? [k.correct] : k.accepted ?? [];
  const hints = [...q.prompt.matchAll(/\(([^)]*)\)/g)].map((m) => low(m[1]));
  if (!hints.length) return;
  for (const a of ans) {
    if (!a || a.length > 8 || /^\d/.test(a)) continue;
    for (const m of q.prompt.matchAll(/…([\p{L}]*)/gu)) {
      const word = low(a + m[1]);
      const re = new RegExp(`(^|[^\p{L}])${word}([^\p{L}]|$)`, 'u');
      if (hints.some((h) => re.test(h))) leaks.set(`${id}: ${q.prompt.replace(/\s+/g, ' ').slice(0, 90)}`, a);
    }
  }
}
for (const l of CONTENT.filter((x) => x.subject !== 'toan')) {
  l.questions.forEach((q) => check(l.id, q));
  const g = generatorFor(l.id);
  if (g) for (const lv of [1, 2, 3, 4, 5] as const) for (let i = 0; i < N; i++) { const q = generateOne(g, i * 7919 + lv, lv); if (q) check(l.id, q); }
}
if (leaks.size) {
  console.log([...leaks].slice(0, 30).map(([k, v]) => `✗ ${k}  (đáp án "${v}" nằm sẵn trong gợi ý)`).join('\n'));
  console.log(`\n✗ ${leaks.size} câu lộ đáp án trong gợi ý.`);
  process.exit(1);
}
console.log('✓ Không câu điền chỗ chấm nào lộ đáp án trong phần gợi ý.');
