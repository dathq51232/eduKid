// Chép dữ kiện ĐÃ DUYỆT ở kho dữ kiện (bảng fact_bank, migration 0091) vào src/lib/practice/data/du-kien.json.
// Không dùng AI. Chạy: npx tsx scripts/nap-du-kien.ts   (cần NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY trong
// môi trường hoặc .env.local). Sau đó: npm run check:noi-dung → commit → PR. GitHub Action .github/workflows/nap-du-kien.yml
// làm tự động hằng tuần (hoặc bấm Run workflow) và mở PR.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { CONTENT } from '../src/lib/content';
import type { Fact } from '../src/lib/practice/facts';

const OUT = 'src/lib/practice/data/du-kien.json';

function env(name: string): string {
  if (process.env[name]) return process.env[name] as string;
  if (existsSync('.env.local')) {
    const m = readFileSync('.env.local', 'utf8').match(new RegExp(`^${name}\\s*=\\s*"?([^"\\r\\n]*)"?`, 'm'));
    if (m) return m[1].trim();
  }
  return '';
}

async function main() {
  const url = env('NEXT_PUBLIC_SUPABASE_URL');
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.');
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await sb.from('fact_bank').select('lesson_id, level, question, answer, wrongs').eq('status', 'approved').limit(20000);
  if (error) throw new Error(error.message);

  const ids = new Set(CONTENT.map((l) => l.id));
  const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
  const out: Fact[] = [];
  const skipped: string[] = [];
  for (const r of data ?? []) {
    const f: Fact = { l: r.lesson_id, v: r.level, q: clean(r.question), a: clean(r.answer), w: (r.wrongs as string[]).map(clean) };
    const why = !ids.has(f.l) ? 'mã bài không có trong app'
      : !(f.v >= 1 && f.v <= 5) ? 'cấp sai'
      : f.w.length < 2 || f.w.includes(f.a) ? 'đáp án sai trùng đáp án đúng / thiếu đáp án sai'
      : new Set([f.a, ...f.w]).size !== f.w.length + 1 ? 'phương án trùng nhau'
      : '';
    if (why) skipped.push(`${f.l} · ${f.q}: ${why}`); else out.push(f);
  }
  out.sort((a, b) => (a.l + a.v + a.q).localeCompare(b.l + b.v + b.q, 'vi'));
  writeFileSync(OUT, `${JSON.stringify(out, null, 1)}\n`);
  console.log(`Đã ghi ${out.length} dữ kiện vào ${OUT}.`);
  if (skipped.length) console.log(`Bỏ qua ${skipped.length}:\n- ${skipped.join('\n- ')}`);
}

main().catch((e) => { console.error(`✗ ${(e as Error).message}`); process.exit(1); });
