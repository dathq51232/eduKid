// Bộ nhận diện bài giảng (design kit) — dựng trang theo KHUÔN CÓ Ô: bộ sinh chỉ điền nội dung (tiêu đề, nhãn, ý, ảnh, ý chốt),
// vị trí / màu / phông do khuôn quyết định → cả bài đều tay. Bộ đầu tiên: "Khám phá – ảnh thật"
// (tiêu đề 2 dòng 2 màu + vạch cam, nhãn mục dạng thẻ, khung ảnh lớn bên phải, dải sóng 3 màu ở chân trang, số trang).
// Ảnh: khung "Ảnh minh hoạ" (role photo, ẩn khi trình chiếu nếu còn trống) đặt trên nền hình 3D theo chủ đề → chưa có ảnh vẫn đẹp.
import { shrinkToFit } from './fit';
import { F3D_VI, f3dSrc } from './f3d-catalog';
import { tidySlide } from './tidy';
import { PHOTO_TOPICS, photoSrc, rankTopics } from './photo-bank';
import { pickNlsTask } from './nang-luc-so';
import { PHOTO_SRC, uid, type Anim, type El, type Slide } from './types';

export type KitId = 'kham-pha' | 'pastel' | 'van-hoa';
/** head: kiểu tiêu đề — 'two-tone' (2 dòng 2 màu IN HOA + vạch dưới), 'bar-top' (vạch nhấn ở trên, IN HOA 1 màu, nhỏ gọn), 'script' (chữ thư pháp, không in hoa)
 *  bgs: nền đổi lần lượt theo trang (pastel); band: dải chân trang; frame: khung trang trí phủ cả trang (nằm dưới nội dung) */
export type Kit = {
  id: KitId; name: string; sub: string; emoji: string; bg: string; ink: string; c1: string; c2: string; muted: string; tint: string; line: string;
  head: 'two-tone' | 'bar-top' | 'script'; band?: string; frame?: string; bgs?: string[];
};
export const KITS: Kit[] = [
  { id: 'kham-pha', name: 'Khám phá – ảnh thật', sub: 'Ảnh lớn · tiêu đề 2 màu · dải sóng', emoji: '🌾', bg: '#fbfaf6', ink: '#1e3a5f', c1: '#4d8b31', c2: '#f08a24', muted: '#475569', tint: '#eef3e6', line: '#d9e2cf', head: 'two-tone', band: '/deck/kit/song-kham-pha.svg' },
  // nền pastel mỗi trang một màu, vạch cam trên tiêu đề, ảnh trong khung bo mềm — Tiếng Việt, Đạo đức, Trải nghiệm
  { id: 'pastel', name: 'Pastel kể chuyện', sub: 'Nền pastel đổi màu · khung ảnh bo mềm', emoji: '🎨', bg: '#dcecf7', ink: '#1e3a5f', c1: '#2f6f9f', c2: '#f08a3c', muted: '#475569', tint: '#ffffff', line: '#cbd5e1', head: 'bar-top', bgs: ['#dcecf7', '#fdf1d8', '#e3f1e0', '#f9e3e6', '#ece6f6'] },
  // nền giấy dó, tiêu đề thư pháp đỏ son, khung lá tre + núi xa + thềm gỗ — truyện cổ, ca dao, Tết, lễ hội, lịch sử
  { id: 'van-hoa', name: 'Khung văn hoá', sub: 'Thư pháp đỏ son · khung lá tre', emoji: '🎋', bg: '#f8f4e6', ink: '#3b3a2e', c1: '#3f7d6b', c2: '#c8402f', muted: '#5b5a4a', tint: '#fffdf5', line: '#9cc3b4', head: 'script', frame: '/deck/kit/khung-van-hoa.svg' },
];
export const kitOf = (id: KitId) => KITS.find((k) => k.id === id) ?? KITS[0];

/** thông tin bài để điền khuôn */
export type KitInfo = { title: string; sub: string; tiet?: number; subject?: string; points: string[]; example?: string; goals: string[] };

/* ---------- hình 3D theo chủ đề (dự phòng khi chưa có ảnh) ---------- */
const SUBJ_ICON: Record<string, string[]> = { toan: ['abacus', 'straight-ruler', 'triangular-ruler', 'pencil'], 'tieng-viet': ['open-book', 'pencil', 'notebook', 'books'], 'tieng-anh': ['speech-balloon', 'books', 'headphone', 'notebook'], tnxh: ['seedling', 'deciduous-tree', 'sunflower', 'droplet'], 'khoa-hoc': ['microscope', 'light-bulb', 'droplet', 'seedling'], 'dao-duc': ['red-heart', 'waving-hand', 'house-with-garden', 'books'], hdtn: ['backpack', 'school', 'camping', 'kite'] };
// tên trùng từ thường ("chăm sóc", "bò" = trườn, "cua"…) bỏ qua
const SKIP = /^hình |^mặt |^cô|^người$|^tai$|^mũi$|^mắt$|^sóc$|^bò$|^cua$|^ốc$|^gió$|^cân$|^kéo$|^ghế$/;
const norm = (s: string) => ` ${s.toLocaleLowerCase('vi').replace(/[^\p{L}\d]+/gu, ' ')} `;
/** hình 3D khớp chữ của trang (tên tiếng Việt dài nhất trùng nguyên từ), không có thì hình của môn */
export function topicIcon(text: string, subject?: string, n = 0): string {
  const t = norm(text);
  let best = '', len = 0;
  for (const [id, vi] of Object.entries(F3D_VI)) {
    for (const name of vi.split(/\s{2,}|,/)) {
      const n = name.trim();
      if (n.length < 3 || n.length <= len || SKIP.test(n)) continue;
      if (t.includes(` ${n} `)) { best = id; len = n.length; }
    }
  }
  const fb = SUBJ_ICON[subject ?? ''] ?? ['books', 'pencil', 'open-book', 'notebook'];
  return f3dSrc(n === 0 && best ? best : fb[n % fb.length]);
}

/* ---------- phần tử ---------- */
/** nội dung dừng trên dòng số trang (y 800) và dải sóng */
const BOTTOM = 790;
/** chiều cao khối chữ 38px rộng 740: mỗi dòng xuống hàng tính riêng */
const lineH = (l: string, max: number) => Math.min(max, Math.max(64, l.split('\n').reduce((n, x) => n + Math.max(1, Math.ceil(x.length / 32)), 0) * 54));
type Mk = { els: El[]; anims: Anim[] };
const mk = (): Mk => ({ els: [], anims: [] });
function text(m: Mk, t: string, x: number, y: number, w: number, h: number, size: number, color: string, o: Partial<El> = {}): El {
  const e = { id: uid(), kind: 'text', x, y, w, h, rot: 0, text: t, size, color, font: 'quick', align: 'left', bg: '', ...o } as El;
  if (e.kind === 'text') e.size = shrinkToFit(t, w, h, size, !!e.bg, 28);
  m.els.push(e); return e;
}
function box(m: Mk, x: number, y: number, w: number, h: number, fill: string, o: Partial<El> = {}): El {
  const e = { id: uid(), kind: 'shape', shape: 'round', x, y, w, h, rot: 0, fill, stroke: fill, sw: 0, lock: true, ...o } as El;
  m.els.push(e); return e;
}
const fade = (m: Mk, e: El, start: Anim['start'] = 'click') => m.anims.push({ id: uid(), el: e.id, fx: 'fade', start, delay: 0, dur: 0.6, ease: 'smooth' });

/** tiêu đề theo bộ: 'two-tone' 2 dòng 2 màu + vạch cam dưới; 'bar-top' vạch cam trên + IN HOA một màu, cỡ vừa; 'script' thư pháp đỏ son + gạch mảnh */
function heading(m: Mk, k: Kit, t: string, x: number, y: number, w: number, big = false): number {
  const clean = t.replace(/\s+/g, ' ').trim();
  if (k.head === 'two-tone') return headTwoTone(m, k, clean, x, y, w);
  const script = k.head === 'script', max = script ? (big ? 112 : 92) : (big ? 84 : 64), lh = script ? 1.4 : 1.25;
  if (!script) { box(m, x + 4, y, 72, 8, k.c2, { shape: 'rect' }); y += 30; }
  // thư pháp viết chữ thường ("LIÊN HỆ THỰC TẾ" → "Liên hệ thực tế"); kiểu kia IN HOA
  const low = clean.toLocaleLowerCase('vi');
  const s = !script ? clean.toLocaleUpperCase('vi') : clean === clean.toLocaleUpperCase('vi') ? low.charAt(0).toLocaleUpperCase('vi') + low.slice(1) : clean;
  // ước bề ngang ở cỡ lớn nhất: vượt khung thì cho xuống 2 dòng (shrinkToFit lo phần còn lại)
  const lines = s.length * max * (script ? 0.5 : 0.62) > w ? 2 : 1;
  const size = shrinkToFit(s, w, max * lh * lines, max, false, 40);
  text(m, s, x, y, w, size * lh * lines, size, script ? k.c2 : k.ink, { font: script ? 'script' : 'baloo', role: 'title' });
  let yy = y + size * lh * lines;
  if (script) { box(m, x + 4, yy + 6, 120, 3, k.c1, { shape: 'rect' }); yy += 12; }
  return yy + 36;
}
function headTwoTone(m: Mk, k: Kit, t: string, x: number, y: number, w: number): number {
  const words = t.toLocaleUpperCase('vi').split(' ');
  const total = words.join(' ').length;
  // tên dài (> 40 chữ cái): dòng 1 ngắn (≈ 1/3), dòng 2 màu nhấn xuống hàng thành 2 dòng
  const two = total > 40;
  let cut = words.length > 2 ? Math.ceil(words.length / 2) : words.length;
  const maxA = two ? Math.max(14, total / 3 + 4) : 0;
  while (cut > 1 && (two ? words.slice(0, cut).join(' ').length > maxA : words.slice(0, cut).join(' ').length > words.slice(cut).join(' ').length + 8)) cut--;
  const a = words.slice(0, cut).join(' '), b = words.slice(cut).join(' ');
  const size = Math.min(shrinkToFit(a, w, 104, 86, false, 40), b ? shrinkToFit(b, w, two ? 208 : 104, 86, false, 40) : 86);
  text(m, a, x, y, w, size * 1.25, size, k.ink, { font: 'baloo', role: 'title' });
  let yy = y + size * 1.25;
  if (b) { const bh = size * 1.25 * (two ? 2 : 1); text(m, b, x, yy, w, bh, size, k.c1, { font: 'baloo', role: 'title' }); yy += bh; }
  box(m, x + 4, yy + 10, 90, 8, k.c2, { shape: 'rect' });
  return yy + 44;
}
/** khung ảnh lớn: nền nhạt + hình 3D chủ đề + khung "Ảnh minh hoạ" để cô thay ảnh thật */
function photo(m: Mk, k: Kit, icon: string, x: number, y: number, w: number, h: number) {
  // pastel: tấm kính trắng mờ bo tròn, ảnh lùi vào trong; văn hoá: viền mảnh màu ngọc; khám phá: nền nhạt
  const pad = k.head === 'bar-top' ? 24 : k.head === 'script' ? 14 : 0, rad = k.head === 'bar-top' ? 28 : k.head === 'script' ? 4 : 10;
  box(m, x, y, w, h, k.tint, k.head === 'bar-top' ? { rad, op: 0.6 } : k.head === 'script' ? { rad, stroke: k.line, sw: 3 } as Partial<El> : { rad });
  const s = Math.min(w, h) * 0.62;
  m.els.push({ id: uid(), kind: 'img', src: icon, x: x + (w - s) / 2, y: y + (h - s) / 2, w: s, h: s, rot: 0, lock: true, name: 'Hình chủ đề' } as El);
  m.els.push({ id: uid(), kind: 'img', src: PHOTO_SRC, x: x + pad, y: y + pad, w: w - 2 * pad, h: h - 2 * pad, rot: 0, rad: Math.max(4, rad - 8), hide: true, role: 'photo', name: 'Ảnh minh hoạ' } as El);
}
/** nhãn mục dạng thẻ màu */
function tag(m: Mk, label: string, x: number, y: number, color: string) {
  const w = Math.min(560, 60 + label.length * 17);
  return text(m, label.toLocaleUpperCase('vi'), x, y, w, 52, 26, '#ffffff', { bg: color, align: 'center', font: 'baloo', role: 'badge' });
}
function chrome(m: Mk, k: Kit) {
  if (k.band) m.els.unshift({ id: uid(), kind: 'img', src: k.band, x: 0, y: 856, w: 1600, h: 44, rot: 0, lock: true, name: 'Dải sóng' } as El);
  if (k.frame) m.els.unshift({ id: uid(), kind: 'img', src: k.frame, x: 0, y: 0, w: 1600, h: 900, rot: 0, lock: true, name: 'Khung trang trí' } as El);
  // pastel: vạch cam mảnh góc trái dưới (cùng hàng số trang)
  if (!k.band && !k.frame) m.els.push({ id: uid(), kind: 'shape', shape: 'rect', x: 96, y: 832, w: 120, h: 5, rot: 0, fill: k.c2, stroke: k.c2, sw: 0, op: 0.7, lock: true, name: 'Vạch chân trang' } as El);
}
const slide = (m: Mk, k: Kit, notes = '', id = uid()): Slide => ({ id, bg: k.bg, els: m.els, anims: m.anims, trans: 'fade', notes });

/** "Số có ba chữ số gồm trăm, chục, đơn vị: 472 gồm…" → nhãn + phần giải thích */
function splitPoint(p: string): [string, string] {
  const i = p.indexOf(':');
  return i > 3 && i <= 42 ? [p.slice(0, i).trim(), p.slice(i + 1).trim()] : ['', p.trim()];
}
const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + '…');

/* ---------- khuôn trang ---------- */
export function kitCover(k: Kit, info: KitInfo, id?: string): Slide {
  const m = mk();
  tag(m, `${info.sub}${info.tiet ? ` · Tiết ${info.tiet}` : ''}`, 96, 92, k.c1);
  const y = heading(m, k, info.title, 96, 190, 760, true);
  if (info.points[0]) text(m, clip(splitPoint(info.points[0])[0] || info.points[0], 90), 100, Math.min(y, 640), 740, 120, 36, k.muted);
  photo(m, k, topicIcon(`${info.title} ${info.points.join(' ')}`, info.subject), 900, 90, 610, 700);
  chrome(m, k);
  return slide(m, k, '', id);
}

export function kitGoals(k: Kit, info: KitInfo): Slide {
  const m = mk();
  const y0 = heading(m, k, 'Hôm nay em sẽ', 96, 70, 760);
  const n = info.goals.length, rowH = Math.min(170, (800 - y0) / Math.max(1, n));
  info.goals.forEach((g, i) => {
    const y = y0 + i * rowH;
    const dot = box(m, 96, y + 6, 64, 64, i % 2 ? k.c1 : k.ink, { shape: 'circle', text: String(i + 1), color: '#ffffff', size: 32 } as Partial<El>);
    const t = text(m, g, 184, y, 680, rowH - 20, 40, k.ink);
    if (i < n - 1) box(m, 184, y + rowH - 10, 660, 2, k.line, { shape: 'rect' });
    fade(m, dot, i ? 'click' : 'with'); fade(m, t, 'with');
  });
  photo(m, k, topicIcon(`${info.title} ${info.goals.join(' ')}`, info.subject, 1), 920, 110, 580, 660);
  chrome(m, k);
  return slide(m, k, 'Đọc mục tiêu cùng học sinh. Cuối tiết quay lại trang này: em đã làm được điều nào?');
}

/** Kiến thức: ≥3 ý → thẻ 3 cột có biểu tượng; ít hơn → chữ trái (nhãn mục + ý) + ảnh phải */
export function kitKnowledge(k: Kit, info: KitInfo, id?: string): Slide {
  const m = mk();
  const pts = info.points.slice(0, 3);
  if (pts.length >= 3) {
    const y0 = heading(m, k, 'Kiến thức cần nhớ', 96, 64, 1400);
    const gap = 32, w = (1408 - 2 * gap) / 3, h = BOTTOM - y0;
    pts.forEach((p, i) => {
      const [lb, body] = splitPoint(p), x = 96 + i * (w + gap), col = [k.c1, k.ink, k.c2][i];
      const card = box(m, x, y0, w, h, '#ffffff', { stroke: k.line, sw: 3, rad: 6 } as Partial<El>);
      box(m, x, y0, w, 10, col, { shape: 'rect' });
      m.els.push({ id: uid(), kind: 'img', src: topicIcon(p, info.subject), x: x + 28, y: y0 + 36, w: 88, h: 88, rot: 0, lock: true, name: 'Biểu tượng' } as El);
      const t1 = lb ? text(m, lb, x + 28, y0 + 140, w - 56, 110, 34, col, { font: 'baloo' }) : null;
      const t2 = text(m, body, x + 28, y0 + (lb ? 256 : 150), w - 56, h - (lb ? 280 : 174), 32, k.ink);
      fade(m, card, i ? 'click' : 'with'); if (t1) fade(m, t1, 'with'); fade(m, t2, 'with');
    });
  } else {
    const y0 = heading(m, k, 'Kiến thức cần nhớ', 96, 64, 760);
    let y = y0;
    const secs: [string, string[]][] = [['Ghi nhớ', pts], ...(info.example ? [['Ví dụ', [info.example]] as [string, string[]]] : [])];
    secs.forEach(([lb, lines], s) => {
      fade(m, tag(m, lb, 96, y, s ? k.c2 : k.c1), s ? 'click' : 'with'); y += 70;
      for (const l of lines) { const h = lineH(l, 170); if (y + h > BOTTOM) break; fade(m, text(m, l, 100, y, 740, h, 38, k.ink), 'with'); y += h + 10; }
      y += 16;
    });
    photo(m, k, topicIcon(`${info.title} ${pts.join(' ')}`, info.subject, 2), 920, 110, 580, 660);
  }
  chrome(m, k);
  return slide(m, k, 'Bấm “Tiếp” để hiện từng ý, cho học sinh nhắc lại bằng lời của mình.', id);
}

/** Tóm tắt: 4 thẻ ngang, mỗi thẻ ô hình + vạch màu + nhãn + một dòng */
export function kitSummary(k: Kit, info: KitInfo): Slide {
  const m = mk();
  const items = (info.points.length >= 2 ? info.points : info.goals).slice(0, 4);
  const y0 = heading(m, k, 'Điều em đã học', 96, 64, 1400);
  const cols = items.length === 3 ? 1 : 2, gap = 32, w = cols === 1 ? 1408 : (1408 - gap) / 2, rows = Math.ceil(items.length / cols), h = Math.min(250, (BOTTOM - y0 - (rows - 1) * gap) / rows);
  items.forEach((p, i) => {
    const x = 96 + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (h + gap), col = [k.c1, k.ink, k.c2, k.c1][i];
    const card = box(m, x, y, w, h, '#ffffff', { stroke: k.line, sw: 3, rad: 6 } as Partial<El>);
    box(m, x, y, h, h, k.tint, { shape: 'rect' });
    m.els.push({ id: uid(), kind: 'img', src: topicIcon(p, info.subject), x: x + h * 0.18, y: y + h * 0.18, w: h * 0.64, h: h * 0.64, rot: 0, lock: true, name: 'Biểu tượng' } as El);
    box(m, x + h, y, 8, h, col, { shape: 'rect' });
    const [lb, body] = splitPoint(p);
    const tx = x + h + 32, tw = w - h - 56;
    if (lb && h >= 200) { text(m, lb, tx, y + 18, tw, 64, 32, col, { font: 'baloo' }); text(m, clip(body, 80), tx, y + 84, tw, h - 100, 28, k.ink); }
    else text(m, clip(lb ? p : body, 110), tx, y + 18, tw, h - 36, 32, k.ink);
    fade(m, card, i ? 'click' : 'with');
  });
  chrome(m, k);
  return slide(m, k, 'Cả lớp cùng nhắc lại: mỗi thẻ một điều đã học. Quay lại trang mục tiêu để tự đánh giá.');
}

/** Nhiệm vụ số (năng lực số, Thông tư 02/2025): tiêu đề nhiệm vụ, nhãn miền, 3 bước đánh số, sản phẩm; thẻ miền bên phải */
export function kitDigital(k: Kit, info: KitInfo, mien?: number): Slide {
  const t = pickNlsTask(info.title, info.subject, mien);
  const m = mk();
  let y = heading(m, k, t.title, 96, 70, 760);
  fade(m, tag(m, `Nhiệm vụ số · Miền ${t.domain.n}`, 96, y, k.c2), 'with'); y += 80;
  const tail = 112; // chỗ cho dòng sản phẩm
  const rowH = Math.min(130, (BOTTOM - tail - y) / t.steps.length);
  t.steps.forEach((s, i) => {
    const dot = box(m, 96, y + 4, 56, 56, i % 2 ? k.c1 : k.ink, { shape: 'circle', text: String(i + 1), color: '#ffffff', size: 28 } as Partial<El>);
    const tx = text(m, s, 176, y, 680, rowH - 12, 36, k.ink);
    fade(m, dot, 'click'); fade(m, tx, 'with');
    y += rowH;
  });
  const py = BOTTOM - tail + 12;
  box(m, 96, py, 760, tail - 12, k.tint, { stroke: k.line, sw: 2, rad: 8 } as Partial<El>);
  fade(m, text(m, `Sản phẩm: ${t.product}`, 120, py + 10, 716, tail - 32, 32, k.ink), 'click');
  // thẻ miền: hình 3D lớn + số miền + tên miền
  box(m, 920, 110, 580, 660, k.tint, { stroke: k.line, sw: 3, rad: k.head === 'bar-top' ? 28 : 10, op: k.head === 'bar-top' ? 0.6 : 1 } as Partial<El>);
  m.els.push({ id: uid(), kind: 'img', src: f3dSrc(t.domain.icon), x: 1080, y: 160, w: 260, h: 260, rot: 0, lock: true, name: 'Biểu tượng miền' } as El);
  text(m, `Năng lực số · Miền ${t.domain.n}`, 950, 450, 520, 50, 30, k.muted, { align: 'center' });
  text(m, t.domain.name, 950, 510, 520, 150, 44, k.c1, { align: 'center', font: 'baloo' });
  text(m, 'Khung năng lực số · TT 02/2025', 950, 680, 520, 50, 28, k.muted, { align: 'center' });
  chrome(m, k);
  return { ...slide(m, k, `Năng lực số — Miền ${t.domain.n}: ${t.domain.name} (Thông tư 02/2025/TT-BGDĐT, mức Cơ bản). ${t.note}`), phase: 'Năng lực số' };
}

/** Trang chữ thưa (nhiệm vụ, liên hệ, thảo luận…) không có tương tác → đọc ra tiêu đề + các dòng để dựng lại theo khuôn */
function taskOf(s: Slide): { title: string; lines: string[] } | null {
  if (s.anims.some((a) => a.trigger)) return null;
  const els = s.els.filter((e) => e.group !== 'tien-trinh' && !e.hide);
  if (els.some((e) => e.kind !== 'text' && e.kind !== 'shape' && e.kind !== 'img') || els.some((e) => e.drag || e.link !== undefined)) return null;
  // chữ trong khung thoại / viên thuốc cũng là một dòng
  const texts = els.flatMap((e) => (e.kind === 'text' && e.text.trim() ? [{ text: e.text, x: e.x, y: e.y, role: e.role }] : e.kind === 'shape' && e.text?.trim() ? [{ text: e.text, x: e.x, y: e.y, role: e.role }] : [])).sort((a, b) => a.y - b.y || a.x - b.x);
  if (!texts.length || texts.length > 4 || texts.reduce((n, t) => n + t.text.length, 0) > 260) return null;
  // không có tiêu đề ngắn → tiêu đề là tên hoạt động, mọi chữ thành dòng
  const head = texts.find((t) => t.role === 'title') ?? (texts[0].text.length <= 40 ? texts[0] : null);
  if (!head) return { title: String(s.phase ?? 'Cùng suy nghĩ'), lines: texts.map((t) => t.text.replace(/\n/g, ' ')) };
  const lines = texts.filter((t) => t !== head).map((t) => t.text.replace(/^[①-⑳\d.)\s]+/, '').trim()).filter(Boolean);
  return { title: head.text.replace(/\n/g, ' '), lines: lines.length ? lines : [head.text] };
}

/** Khuôn nhiệm vụ: tiêu đề 2 màu, nhãn hoạt động, các dòng, khung ảnh phải */
export function kitTask(k: Kit, info: KitInfo, title: string, lines: string[], src: Slide, n: number): Slide {
  const m = mk();
  const [lead, rest] = /^([^:]{3,20}):\s*(.+)$/.exec(title)?.slice(1) ?? ['', title];
  let y = heading(m, k, rest, 96, 70, 760);
  if (lead || src.phase) { fade(m, tag(m, lead || String(src.phase), 96, y, n % 2 ? k.c2 : k.c1), 'with'); y += 74; }
  for (const l of lines.slice(0, 4)) {
    const h = lineH(l, 200);
    if (y + h > BOTTOM) break;
    fade(m, text(m, l, 100, y, 740, h, 38, k.ink), 'click'); y += h + 14;
  }
  photo(m, k, topicIcon(`${title} ${lines.join(' ')}`, info.subject, n), 920, 110, 580, 660);
  chrome(m, k);
  return { ...slide(m, k, src.notes, src.id), phase: src.phase, mins: src.mins };
}

/** Trang còn lại (trò chơi, câu hỏi…): tiết chế + màu bộ nhận diện + dải sóng */
export function kitReskin(s: Slide, k: Kit, keepMilo: boolean, cover = false): Slide {
  const t = tidySlide(s, k.ink, keepMilo, cover);
  const els = t.els.map((e) => (e.kind === 'text' && e.role === 'title' && !e.bg ? { ...e, color: k.ink } : e));
  const m = { els, anims: t.anims };
  chrome(m, k);
  return { ...t, bg: k.bg, els: m.els };
}

/** số trang "03 / 14" góc phải dưới (trên dải sóng) */
export function pageNumbers(slides: Slide[], k: Kit): Slide[] {
  const n = slides.length, pad = (x: number) => String(x).padStart(2, '0');
  return slides.map((s, i) => (i === 0 ? s : { ...s, els: [...s.els, { id: uid(), kind: 'text', x: 1380, y: 800, w: 140, h: 44, rot: 0, text: `${pad(i + 1)} / ${pad(n)}`, size: 22, color: k.muted, font: 'quick', align: 'right', bg: '', lock: true, name: 'Số trang' } as El] }));
}

/** Lắp cả bài theo bộ nhận diện: bìa, mục tiêu, kiến thức, … trò chơi / câu hỏi giữ nguyên tương tác, tóm tắt trước Củng cố */
export function kitSlides(out: Slide[], keys: (string | undefined)[], info: KitInfo, id: KitId, nls?: number | false): Slide[] {
  const k = kitOf(id);
  const res: Slide[] = [];
  let goalsDone = false, sumDone = false;
  // trang Nhiệm vụ số đứng ngay trước trang tóm tắt (cuối phần vận dụng)
  let digital: Slide | null = nls === false ? null : kitDigital(k, info, nls || undefined);
  const pushDigital = () => { if (digital) { res.push(digital); digital = null; } };
  out.forEach((s, i) => {
    const key = keys[i] ?? '';
    const prog = s.els.filter((e) => e.group === 'tien-trinh');
    const withProg = (x: Slide) => ({ ...x, els: [...x.els, ...prog] });
    if (!sumDone && key.startsWith('cc:')) { pushDigital(); res.push(kitSummary(k, info)); sumDone = true; }
    if (key === 'bia:cover') { res.push(kitCover(k, info, s.id)); if (info.goals.length) { res.push(kitGoals(k, info)); goalsDone = true; } return; }
    if (key === 'kp:goals' && !goalsDone) { res.push(withProg({ ...kitGoals(k, info), id: s.id })); goalsDone = true; return; }
    if (key === 'kp:goals') return;
    if (key === 'kp:know' && info.points.length) { res.push(withProg(kitKnowledge(k, info, s.id))); return; }
    const task = i < out.length - 1 ? taskOf(s) : null;
    if (task) { res.push(withProg(kitTask(k, info, task.title, task.lines, s, i))); return; }
    res.push(kitReskin(s, k, i === out.length - 1, false));
  });
  if (!sumDone && info.points.length + info.goals.length >= 2) { pushDigital(); res.push(kitSummary(k, info)); }
  // bài không có tóm tắt: chèn trước trang cuối (dặn dò)
  if (digital) res.splice(Math.max(1, res.length - 1), 0, digital);
  // pastel: mỗi trang một màu nền (lần lượt), bìa giữ màu đầu
  const tinted = k.bgs ? res.map((s, i) => (s.bg === k.bg ? { ...s, bg: k.bgs![i % k.bgs!.length] } : s)) : res;
  return pageNumbers(fillPhotos(tinted, info), k);
}

/** Lấp khung ảnh trống bằng ảnh kho theo chủ đề của trang (rồi của cả bài): không lặp ở 2 trang liền nhau, mỗi ảnh tối đa 2 trang */
export function fillPhotos(slides: Slide[], info: KitInfo): Slide[] {
  const deck = rankTopics(`${info.title} ${info.title} ${info.points.join(' ')} ${info.goals.join(' ')}`, info.subject);
  const uses = new Map<string, number>();
  let prev = '';
  return slides.map((s) => {
    const slot = s.els.find((e) => e.kind === 'img' && e.role === 'photo' && e.src === PHOTO_SRC);
    if (!slot) { prev = ''; return s; }
    const own = rankTopics(s.els.map((e) => (e.kind === 'text' ? e.text : e.kind === 'shape' ? e.text ?? '' : '')).join(' '), info.subject);
    // chủ đề riêng của trang chỉ được ưu tiên khi cũng thuộc chủ đề cả bài (tránh "3 phút" → đồng hồ)
    const pick = [...new Set([...own.filter((t) => deck.includes(t)), ...deck])].find((t) => t !== prev && (uses.get(t) ?? 0) < 3);
    prev = pick ?? '';
    if (!pick) return s;
    uses.set(pick, (uses.get(pick) ?? 0) + 1);
    const topic = PHOTO_TOPICS.find((p) => p.id === pick);
    return { ...s, els: s.els.filter((e) => !(e.kind === 'img' && e.name === 'Hình chủ đề')).map((e) => (e === slot ? { ...e, src: photoSrc(pick), hide: false, name: `Ảnh minh hoạ · ${topic?.label ?? pick}` } as El : e)) };
  });
}
