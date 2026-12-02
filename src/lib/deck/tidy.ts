// Phong cách "Thanh lịch" cho bài thao giảng: tiết chế trang trí của bộ sinh tự động.
// Nền giấy phẳng, mỗi môn một màu nhấn, chữ thường (không IN HOA viền dày), Milo chỉ ở bìa và trang cuối,
// hiệu ứng hiện dần ngắn, không âm thanh; thêm trang "Hôm nay em sẽ…" (mục tiêu) sau bìa.
import { fit } from './fit';
import { FX_BY_ID, uid, type Anim, type El, type Slide } from './types';

export const CLEAN_BG = '#faf8f3';
const INK = '#1f2937', MUTED = '#64748b', LINE = '#e7e2d8';
/** màu nhấn theo môn (đủ tương phản trên nền giấy) */
const ACCENT: Record<string, string> = { toan: '#1d4ed8', 'tieng-viet': '#b45309', 'tieng-anh': '#0f766e', 'dao-duc': '#be185d', tnxh: '#15803d', 'khoa-hoc': '#15803d', 'tin-hoc': '#4338ca' };
export const cleanAccent = (subject?: string) => (subject && ACCENT[subject]) || '#334155';

/** màu đủ tối để đọc trên nền giấy (độ sáng < 0.3) */
function dark(c: string) {
  const m = /^#([0-9a-f]{6})/i.exec(c); if (!m) return true;
  const n = parseInt(m[1], 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum < 0.3;
}
const isMilo =(e: El) => e.kind === 'img' && e.src.includes('/brand/milo');
const KEEP_FONT = new Set(['hand', 'script']);
/** "PHÉP CỘNG CÓ NHỚ" → "Phép cộng có nhớ" (chỉ đổi chữ viết hoa toàn bộ) */
function sentence(t: string) {
  const letters = t.replace(/[^\p{L}]/gu, '');
  if (letters.length < 4 || letters !== letters.toUpperCase()) return t;
  const low = t.toLocaleLowerCase('vi');
  return low.replace(/(^|[\n.:!?]\s*)(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('vi'));
}

function tidyEl(e: El, ac: string, keepMilo: boolean): El | null {
  if (e.role === 'tape' || e.role === 'deco' || e.role === 'cardback' || e.role === 'card' || e.role === 'photo') return null;
  if (isMilo(e) && !keepMilo) return null;
  if (e.group === 'tien-trinh') {
    if (e.kind === 'shape') return { ...e, fill: e.op === 1 ? ac : '#d6d3cc', op: 1 };
    if (e.kind === 'text') return { ...e, font: 'quick' };
    return e;
  }
  if (e.kind === 'text') {
    const head = e.role === 'title' || e.role === 'divider';
    const t: El = { ...e, text: sentence(e.text), stroke: undefined, strokeW: 0, shadow: false, italic: false };
    if (head) return { ...t, color: e.bg ? e.color : ac, font: 'baloo' };
    if (e.role === 'badge') return { ...t, bg: ac, color: '#ffffff', font: 'quick' };
    if (e.role === 'mode') return { ...t, bg: '', color: MUTED, font: 'quick' };
    // chữ trơn (không nền) màu sặc theo cảnh nền cũ → về màu nhấn (chữ lớn) hoặc xám (chữ nhỏ)
    const color = e.bg || dark(e.color) || /^#f{3,6}$/i.test(e.color) ? e.color : e.size >= 44 ? ac : MUTED;
    return { ...t, color, font: KEEP_FONT.has(e.font) ? e.font : 'quick' };
  }
  if (e.kind === 'shape') {
    const s = { ...e, shadow: false, shape: e.shape === 'bubble' || e.shape === 'cloud' ? 'round' as const : e.shape };
    return s.sw > 0 && !s.drag ? { ...s, stroke: s.fill === '#ffffff' ? LINE : s.stroke, sw: Math.min(s.sw, 3) } : s;
  }
  if (e.kind === 'img') return { ...e, shadow: false };
  return e;
}

function tidyAnims(a: Anim[], ids: Set<string>): Anim[] {
  return a.filter((x) => ids.has(x.el)).flatMap((x): Anim[] => {
    const g = FX_BY_ID[x.fx]?.group;
    if (g === 'em' && !x.trigger) return []; // rung, nhấp nháy, quay… bỏ hết
    const fx = g === 'in' ? 'fade' : x.fx;
    return [{ ...x, fx, dur: g === 'out' ? 0.5 : 0.6, delay: Math.min(x.delay, 0.3), ease: 'smooth', sound: undefined, rep: undefined }];
  });
}

/** Một trang → kiểu Thanh lịch. keepMilo: bìa và trang cuối */
export function tidySlide(s: Slide, ac: string, keepMilo: boolean, cover = s.sceneVariant === 'cover'): Slide {
  const els = s.els.map((e) => tidyEl(e, ac, keepMilo)).filter((e): e is El => !!e);
  // tối đa 1 hình dán trang trí mỗi trang (hình làm nội dung: kéo thả / bấm được thì giữ)
  let stickers = 0;
  const kept = els.filter((e) => e.kind !== 'img' || isMilo(e) || e.drag || e.link !== undefined || ++stickers <= 1);
  const ids = new Set(kept.map((e) => e.id));
  if (cover) kept.unshift({ id: uid(), kind: 'shape', shape: 'rect', x: 100, y: 150, w: 96, h: 8, rot: 0, fill: ac, stroke: ac, sw: 0, lock: true } as El);
  return { ...s, bg: CLEAN_BG, scene: undefined, sceneVariant: undefined, sceneBare: undefined, sound: undefined, trans: 'fade', els: kept, anims: tidyAnims(s.anims, ids) };
}

/** Cả bài: Milo chỉ ở trang đầu và trang cuối */
export function tidySlides(slides: Slide[], subject?: string): Slide[] {
  const ac = cleanAccent(subject);
  return slides.map((s, i) => tidySlide(s, ac, i === 0 || i === slides.length - 1, i === 0 || s.sceneVariant === 'cover'));
}

/** Rút gọn mục tiêu: bỏ gạch đầu dòng, cắt ở ranh giới từ */
function goalLine(t: string, n = 110) {
  const s = t.replace(/^[-–•+*\d.)\s]+/, '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s.replace(/[.;]$/, '');
  return s.slice(0, s.lastIndexOf(' ', n)).replace(/[,;:]$/, '') + '…';
}
export function goalsFrom(texts: (string | undefined)[], topic: string): string[] {
  const out: string[] = [];
  for (const t of texts) for (const l of (t ?? '').split('\n')) {
    const g = goalLine(l);
    if (g.length >= 8 && !/thầy cô ghi|^yêu cầu cần đạt/i.test(g) && !out.includes(g)) out.push(g);
    if (out.length >= 3) return out;
  }
  if (out.length) return out;
  return [`Hiểu và nói lại được nội dung bài “${topic}”`, 'Làm đúng các bài luyện tập trong tiết học', 'Vận dụng điều đã học vào cuộc sống hằng ngày'];
}

/** Trang "Hôm nay em sẽ…": 3 mục tiêu đánh số, căn trái theo trục x = 100 */
export function goalSlide(goals: string[], subject?: string): Slide {
  const ac = cleanAccent(subject);
  const els: El[] = [], anims: Anim[] = [];
  const text = (text: string, x: number, y: number, w: number, h: number, size: number, color: string, o: Partial<El> = {}) => {
    const e = { id: uid(), kind: 'text', x, y, w, h, rot: 0, text, size, color, font: 'quick', align: 'left', bg: '', ...o } as El;
    els.push(e); return e;
  };
  els.push({ id: uid(), kind: 'shape', shape: 'rect', x: 100, y: 96, w: 96, h: 8, rot: 0, fill: ac, stroke: ac, sw: 0, lock: true } as El);
  text('Mục tiêu tiết học', 100, 120, 900, 60, 32, MUTED);
  text('Hôm nay em sẽ…', 100, 176, 1200, 110, 76, ac, { font: 'baloo', role: 'title' });
  const n = goals.length, top = 330, rowH = Math.min(150, 480 / n);
  goals.forEach((g, i) => {
    const y = top + i * rowH;
    const dot = { id: uid(), kind: 'shape', shape: 'circle', x: 100, y: y + 8, w: 72, h: 72, rot: 0, fill: ac, stroke: ac, sw: 0, lock: true, text: String(i + 1), color: '#ffffff', size: 38 } as El;
    els.push(dot);
    const t = text(g, 200, y, 1260, rowH - 16, fit(g, 1240, rowH - 24, 44, 28), INK);
    anims.push({ id: uid(), el: dot.id, fx: 'fade', start: i ? 'click' : 'with', delay: 0, dur: 0.6, ease: 'smooth' },
      { id: uid(), el: t.id, fx: 'fade', start: 'with', delay: 0, dur: 0.6, ease: 'smooth' });
  });
  els.push({ id: uid(), kind: 'shape', shape: 'rect', x: 100, y: 820, w: 1400, h: 2, rot: 0, fill: LINE, stroke: LINE, sw: 0, lock: true } as El);
  return { id: uid(), bg: CLEAN_BG, els, anims, trans: 'fade', phase: 'bia', notes: 'Đọc mục tiêu cùng học sinh. Cuối tiết quay lại trang này: em đã làm được điều nào?' };
}
