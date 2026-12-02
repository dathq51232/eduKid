// ĐO ĐỘ PHỦ & ĐỘ ĐA DẠNG của bộ câu: mỗi bài có bộ sinh không, sinh bao nhiêu câu KHÁC NHAU mỗi cấp, dạng câu nào, có cấp nào sinh hỏng.
// Chạy: npx tsx scripts/do-phu-bo-sinh.ts [số seed mỗi cấp = 80] > do-phu.json   (in tóm tắt ra stderr)
import '../src/lib/practice';
import { CONTENT } from '../src/lib/content';
import { generateOne, signature } from '../src/lib/practice/core';
import { generatorFor } from '../src/lib/sets';
import type { Level } from '../src/lib/content/types';

const N = Number(process.argv[2]) || 80;
const LV: Level[] = [1, 2, 3, 4, 5];
type Row = {
  id: string; grade: number; subject: string; title: string; kind: string; own: number; ownTypes: string[];
  gen: string | null; uniq: number[]; fail: number[]; types: Record<string, number>;
};
const rows: Row[] = [];
for (const l of CONTENT) {
  const g = generatorFor(l.id);
  const own = l.questions.filter((q) => !q.extra);
  const row: Row = {
    id: l.id, grade: l.grade, subject: l.subject, title: l.title, kind: /^nc\d-/.test(l.id) ? 'nang-cao' : l.kind === 'review' ? 'on-tap' : 'sach',
    own: own.length, ownTypes: [...new Set(own.map((q) => q.type))], gen: g, uniq: [0, 0, 0, 0, 0], fail: [0, 0, 0, 0, 0], types: {},
  };
  if (g) {
    LV.forEach((lv, i) => {
      const seen = new Set<string>();
      for (let s = 1; s <= N; s++) {
        const q = generateOne(g, s * 7919 + lv, lv);
        if (!q) { row.fail[i]++; continue; }
        seen.add(signature(q));
        row.types[q.type] = (row.types[q.type] ?? 0) + 1;
      }
      row.uniq[i] = seen.size;
    });
  }
  rows.push(row);
}
console.log(JSON.stringify(rows));

// ---- tóm tắt
const by = (f: (r: Row) => string) => rows.reduce<Record<string, Row[]>>((a, r) => { (a[f(r)] ??= []).push(r); return a; }, {});
const out: string[] = [];
for (const [k, list] of Object.entries(by((r) => `${r.subject} lớp ${r.grade} (${r.kind})`)).sort()) {
  const withGen = list.filter((r) => r.gen);
  const low = withGen.filter((r) => Math.min(...r.uniq) < N * 0.3); // < 30% số lần sinh ra câu khác nhau → nghèo
  const broken = withGen.filter((r) => r.fail.some((x) => x > N * 0.5));
  const thin = list.filter((r) => !r.gen && r.own < 12);
  out.push(`${k}: ${list.length} bài · có bộ sinh ${withGen.length} · bộ sinh nghèo ${low.length} · cấp sinh hỏng ${broken.length} · không bộ sinh & <12 câu ${thin.length}`);
}
console.error(out.join('\n'));
