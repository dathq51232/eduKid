// Ngân sách dung lượng JS (đã nén gzip) tải lần đầu của từng trang — chạy SAU `npm run build`:
//   npm run build && npm run check:bundle
// Đọc .next/app-build-manifest.json, cộng các file .js của trang (kể cả phần dùng chung), so với ngân sách ở
// scripts/bundle-budget.json. Vượt ngân sách → thoát mã 1 (không merge cho tới khi giải thích được hoặc sửa).
// Quy tắc đầy đủ: docs/QUY-TAC-HIEU-NANG.md
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const NEXT = '.next';
const manifestPath = join(NEXT, 'app-build-manifest.json');
if (!existsSync(manifestPath)) {
  console.error('Chưa có .next/app-build-manifest.json — chạy `npm run build` trước.');
  process.exit(2);
}
const pages = JSON.parse(readFileSync(manifestPath, 'utf8')).pages;
const budget = JSON.parse(readFileSync('scripts/bundle-budget.json', 'utf8'));

const cache = new Map();
const gz = (f) => {
  if (!cache.has(f)) { try { cache.set(f, gzipSync(readFileSync(join(NEXT, f))).length); } catch { cache.set(f, 0); } }
  return cache.get(f);
};
const limitFor = (route) => {
  let best = null;
  for (const [pat, kb] of Object.entries(budget.routes)) {
    const re = new RegExp(`^${pat.replace(/[.+?^${}()|\\]/g, '\\$&').replace(/\*\*/g, '.*').replace(/\[[^\]]+\]/g, '[^/]+')}$`);
    if (re.test(route) && (!best || pat.length > best[0].length)) best = [pat, kb];
  }
  return best ? best[1] : budget.default;
};

const rows = [];
for (const [key, files] of Object.entries(pages)) {
  if (!key.endsWith('/page')) continue;
  const route = key.slice(0, -'/page'.length) || '/';
  if (route.startsWith('/dev-')) continue; // trang thử nghiệm nội bộ
  const kb = Math.round(files.filter((f) => f.endsWith('.js')).reduce((a, f) => a + gz(f), 0) / 1024);
  rows.push({ route, kb, limit: limitFor(route) });
}
rows.sort((a, b) => b.kb - a.kb);
const over = rows.filter((r) => r.kb > r.limit);
console.log('JS tải lần đầu (gzip) — 15 trang nặng nhất:');
for (const r of rows.slice(0, 15)) console.log(`  ${String(r.kb).padStart(4)} kB / ${String(r.limit).padStart(3)}  ${r.kb > r.limit ? '✗' : '✓'}  ${r.route}`);
if (over.length) {
  console.error(`\n✗ ${over.length} trang vượt ngân sách:`);
  for (const r of over) console.error(`  ${r.route}: ${r.kb} kB > ${r.limit} kB`);
  console.error('Xem docs/QUY-TAC-HIEU-NANG.md (tải chậm bằng import(), tách dữ liệu lớn, không gói Supabase / three.js khi chưa cần).');
  process.exit(1);
}
console.log(`\n✓ ${rows.length} trang đều trong ngân sách.`);
