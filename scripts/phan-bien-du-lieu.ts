// PHẢN BIỆN BẰNG DỮ LIỆU BÀI LÀM — không dùng AI. Gom kết quả từng câu (lesson_results.answers: q, ok, t) 60 ngày gần nhất
// theo "mẫu câu" (src/lib/practice/pattern.ts), ghi cờ vào bảng question_flags (migration 0092), và ghi các mẫu sinh câu
// "nghi sai đáp án" vào src/lib/practice/data/an-mau.json để bộ sinh bỏ qua (qua PR có check:noi-dung).
// Chạy: npx tsx scripts/phan-bien-du-lieu.ts [--thu = chỉ đọc, không ghi]  (cần NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY — môi trường hoặc .env.local)
// GitHub Action .github/workflows/phan-bien-du-lieu.yml chạy hằng tuần và mở PR khi an-mau.json đổi.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import '../src/lib/practice';
import { CONTENT } from '../src/lib/content';
import { demoQuestions } from '../src/lib/demo-data';
import { isPracticeId, questionById } from '../src/lib/practice/core';
import { patternOf } from '../src/lib/practice/pattern';

const DAYS = 60;
const N_MIN = 30; // ít lượt hơn thì chưa kết luận
const OUT = 'src/lib/practice/data/an-mau.json';
const DRY = process.argv.includes('--thu'); // chạy thử: chỉ đọc, in kết quả, không ghi gì

function env(name: string): string {
  if (process.env[name]) return process.env[name] as string;
  if (existsSync('.env.local')) {
    const m = readFileSync('.env.local', 'utf8').match(new RegExp(`^${name}\\s*=\\s*"?([^"\\r\\n]*)"?`, 'm'));
    if (m) return m[1].trim();
  }
  return '';
}

type Agg = { lesson: string; level: number; type: string; sample: string; gen: boolean; n: number; ok: number; wrong: number; traps: Map<number, number> };

async function main() {
  const url = env('NEXT_PUBLIC_SUPABASE_URL');
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.');
  const sb = createClient(url, key, { auth: { persistSession: false } });

  const since = new Date(Date.now() - DAYS * 86_400_000).toISOString();
  const answers: { q: string; ok: boolean; t?: number }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('lesson_results').select('answers').gte('created_at', since).order('created_at').range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) if (Array.isArray(r.answers)) answers.push(...(r.answers as { q: string; ok: boolean; t?: number }[]));
    if (!data || data.length < 1000) break;
  }

  const demo = new Map(demoQuestions().map((d) => [d.id, d]));
  const agg = new Map<string, Agg>();
  let unknown = 0;
  for (const a of answers) {
    if (!a || typeof a.q !== 'string') continue;
    let book: string, pat: string, level: number, type: string, sample: string;
    const gen = isPracticeId(a.q);
    if (gen) {
      const g = questionById(a.q);
      if (!g) { unknown++; continue; }
      book = a.q.split('~')[0].replace(/^lt-/, '');
      pat = patternOf(book, g);
      ({ level, type } = g);
      sample = `${g.prompt}${g.statements ? ` | ${g.statements.join(' / ')}` : ''} | đáp án: ${JSON.stringify(g.key)}`;
    } else {
      const d = demo.get(a.q);
      if (!d) { unknown++; continue; }
      book = d.lessonId;
      pat = patternOf(book, { type: d.type, level: d.level, prompt: d.prompt, statements: d.statements, left: d.leftItems });
      ({ level, type } = d);
      sample = `${d.prompt} | đáp án: ${JSON.stringify(d.answerKey)}`;
    }
    const x = agg.get(pat) ?? { lesson: book, level, type, sample: sample.slice(0, 600), gen, n: 0, ok: 0, wrong: 0, traps: new Map<number, number>() };
    x.n++;
    if (a.ok) x.ok++; else { x.wrong++; if (typeof a.t === 'number') x.traps.set(a.t, (x.traps.get(a.t) ?? 0) + 1); }
    agg.set(pat, x);
  }

  const lessons = new Map(CONTENT.map((l) => [l.id, l]));
  const flags: Record<string, unknown>[] = [];
  for (const [pattern, x] of agg) {
    if (x.n < N_MIN) continue;
    const rate = x.ok / x.n;
    const l = lessons.get(x.lesson);
    const base = { lesson_id: x.lesson, subject: l?.subject ?? null, grade: l?.grade ?? null, level: x.level, qtype: x.type, pattern: pattern.slice(0, 200), sample: x.sample, n: x.n, correct_rate: Math.round(rate * 1000) / 1000, updated_at: new Date().toISOString() };
    const pct = `${Math.round(rate * 100)}% đúng / ${x.n} lượt`;
    if (rate < 0.1) flags.push({ ...base, key: `nghi-sai|${pattern}`.slice(0, 300), kind: 'nghi-sai', detail: `${pct} — nghi đáp án hoặc đề sai${x.gen ? '; mẫu sinh câu sẽ bị ẩn sau khi gộp PR nạp an-mau.json' : ''}` });
    else if (x.level <= 2 && rate < 0.35) flags.push({ ...base, key: `qua-kho|${pattern}`.slice(0, 300), kind: 'qua-kho', detail: `${pct} — khó so với cấp L${x.level}, cân nhắc nâng cấp` });
    else if (x.level >= 4 && rate > 0.95) flags.push({ ...base, key: `qua-de|${pattern}`.slice(0, 300), kind: 'qua-de', detail: `${pct} — dễ so với cấp L${x.level}, cân nhắc hạ cấp` });
    const top = [...x.traps.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top && x.wrong >= 15 && top[1] / x.wrong > 0.4) {
      flags.push({ ...base, key: `nhieu|${pattern}`.slice(0, 300), kind: 'nhieu-pho-bien', detail: `Lỗi sai phổ biến: ${Math.round((top[1] / x.wrong) * 100)}% lượt sai chọn cùng một phương án nhiễu (bẫy #${top[0] + 1}) — nên nhắc trong lời giải / báo giáo viên` });
    }
  }

  if (DRY) {
    console.log(`[chạy thử] ${answers.length} câu trả lời, ${agg.size} mẫu, ${unknown} không dựng lại được, ${flags.length} cờ.`);
    for (const f of flags.slice(0, 15)) console.log(`- ${f.kind} · ${f.lesson_id} L${f.level} · ${f.detail}
    ${String(f.sample).slice(0, 160)}`);
    return;
  }
  // Ghi cờ (không đổi trạng thái quản trị đã đặt: upsert không gửi cột status)
  for (let i = 0; i < flags.length; i += 500) {
    const { error } = await sb.from('question_flags').upsert(flags.slice(i, i + 500), { onConflict: 'key' });
    if (error) throw new Error(error.message);
  }

  // Mẫu sinh câu nghi sai → ẩn (trừ cờ quản trị đã "bỏ qua")
  const { data: ignored } = await sb.from('question_flags').select('key').eq('status', 'bo-qua').eq('kind', 'nghi-sai');
  const skip = new Set((ignored ?? []).map((r) => r.key as string));
  const block = [...agg.entries()]
    .filter(([p, x]) => x.gen && x.n >= N_MIN && x.ok / x.n < 0.1 && !skip.has(`nghi-sai|${p}`.slice(0, 300)))
    .map(([p]) => p).sort();
  writeFileSync(OUT, `${JSON.stringify(block, null, 1)}\n`);

  const by = (k: string) => flags.filter((f) => f.kind === k).length;
  console.log(`Đã đọc ${answers.length} câu trả lời (${DAYS} ngày), ${agg.size} mẫu câu, ${unknown} câu không dựng lại được.`);
  console.log(`Cờ: nghi sai ${by('nghi-sai')} · quá khó ${by('qua-kho')} · quá dễ ${by('qua-de')} · nhiễu phổ biến ${by('nhieu-pho-bien')}. Ẩn ${block.length} mẫu sinh câu.`);
}

main().catch((e) => { console.error(`✗ ${(e as Error).message}`); process.exit(1); });
