// Vẽ thư khen lên canvas ngay trên trình duyệt (không gửi dữ liệu đi đâu, không dùng thư viện ngoài).
// Cùng một hàm vẽ cho: ảnh xem trước, ảnh PNG, trang PDF và bản in.
import { LETTER_H, LETTER_W, isMascotSticker, type PraiseTemplate } from './templates';
import { characterById, characterSrc } from '@/lib/creative/characters';
import { CHAR_BASE_W, type CharacterPlacement } from '@/lib/creative/types';
import { drawPhoto, slotBox, type LetterPhoto } from './photos';
import { PRINT_FONTS, RANGE_LATIN, RANGE_VI, SUBSETS, fontFaces, fontStack, fontUrl, type FontKey, type LetterFonts, type TextRole } from './fonts';
import { EMOJIS, adjOf, fillVars, type BlockAdj, type BlockKey, type DesignItem, type PraiseDesign } from './design';

export type BrandCorner = 'tl' | 'tr' | 'bl' | 'br';
export const BRAND_CORNERS: { id: BrandCorner; label: string }[] = [
  { id: 'bl', label: 'Dưới trái' }, { id: 'br', label: 'Dưới phải' }, { id: 'tl', label: 'Trên trái' }, { id: 'tr', label: 'Trên phải' },
];
const BRAND_MARK = '/brand/logo-mark-print.png';
const BRAND_WORD = '/brand/logo-word-print.png';

export type LetterData = {
  school: string;
  lead: string;
  name: string;
  className: string;
  extra: string;
  reason: string;
  wish: string;
  /** dòng nơi, ngày đã ghép sẵn */
  placeDate: string;
  role: string;
  teacher: string;
  /** lời kết phía trên chữ ký (mẫu trang trọng), vd "Yêu thương và trân trọng" */
  closing: string;
  /** ảnh chữ ký (tùy chọn) — chỉ nằm trên máy giáo viên */
  signature?: HTMLImageElement | null;
  /** ảnh học sinh trong khung (tùy chọn) — chỉ nằm trên máy giáo viên */
  photo?: LetterPhoto | null;
  /** góc gắn logo + chữ EduChain Kids (bỏ trống = không gắn; mẫu có logo sẵn thì bỏ qua) */
  brand?: BrandCorner | null;
  /** vị trí logo thầy cô kéo tới (góc trên trái, px của thư) — có thì bỏ qua góc */
  brandPos?: { x: number; y: number } | null;
  /** cỡ logo (1 = mặc định, 0.5 – 3) */
  brandK?: number;
  /** phông theo vai chữ thầy cô chọn (bỏ trống = theo mẫu) */
  fonts?: LetterFonts | null;
};

/** Tên phông dùng khi vẽ (có phông dự phòng nếu chưa tải được) — danh mục ở fonts.ts */
export const FF = Object.fromEntries(PRINT_FONTS.map((f) => [f.key, fontStack(f)])) as Record<FontKey, string>;

/** phông thầy cô chọn cho từng vai chữ của lần vẽ hiện tại (vẽ là đồng bộ nên giữ ở biến module) */
let OV: LetterFonts = {};
const applyFonts = (f?: LetterFonts | null) => { OV = f ?? {}; };
/** phông của một vai chữ: theo lựa chọn của thầy cô, không có thì theo mẫu */
const R = (role: TextRole, def: string) => { const k = OV[role]; return k ? FF[k] : def; };

let fontsReady: Promise<void> | null = null;
/** Tải phông của thư khen (một lần). Lỗi tải phông thì vẫn vẽ bằng phông dự phòng. */
export function loadPraiseFonts(): Promise<void> {
  if (!fontsReady) {
    fontsReady = Promise.all(
      PRINT_FONTS.flatMap((f) => fontFaces(f).flatMap(({ weight, style }) =>
        SUBSETS.map(async (sub) => {
          const face = new FontFace(f.family, `url(${fontUrl(f, sub, weight, style)}) format('woff2')`, {
            weight, style, unicodeRange: sub === 'latin' ? RANGE_LATIN : RANGE_VI,
          });
          try { await face.load(); document.fonts.add(face); } catch { /* lỗi một file: phông dự phòng */ }
        }),
      )),
    ).then(() => undefined, () => undefined);
  }
  return fontsReady;
}

const images = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => { images.delete(src); reject(new Error(`Không tải được ảnh ${src}`)); };
      im.src = src;
    });
    images.set(src, p);
  }
  return p;
}
const artSrc = (t: PraiseTemplate) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(t.art())}`;

export type LetterAssets = { art: HTMLImageElement; stickers: HTMLImageElement[]; items?: Map<string, HTMLImageElement> };

/** Bản nét cao (đã phóng to bằng AI, gấp đôi) của hình nền, sticker, biểu tượng — chỉ dùng khi xuất PDF / ảnh / in */
const HD_EMOJI = new Set(EMOJIS);
export function hdSrc(src: string): string | null {
  let m = /^\/praise\/([\w-]+)\.webp$/.exec(src);
  if (m) return `/praise/hd/${m[1]}.webp`;
  m = /^\/stickers\/([\w-]+)\.webp$/.exec(src);
  if (m) return `/stickers/hd/${m[1]}.webp`;
  m = /^\/emoji\/([\w-]+)\.png$/.exec(src);
  if (m && HD_EMOJI.has(m[1])) return `/emoji/hd/${m[1]}.webp`;
  return null;
}
/** hd: thử bản nét cao trước, lỗi thì dùng bản thường */
const loadBest = (src: string, hd: boolean) => {
  const h = hd ? hdSrc(src) : null;
  return h ? loadImage(h).catch(() => loadImage(src)) : loadImage(src);
};

/** Tải sẵn hình nền + sticker của một mẫu, và ảnh trong thiết kế tuỳ chỉnh (nếu có). hd = true khi xuất file / in */
export async function loadTemplateAssets(t: PraiseTemplate, design?: PraiseDesign | null, hd = false): Promise<LetterAssets> {
  const [art, ...stickers] = await Promise.all([t.bg ? loadBest(t.bg, hd) : loadImage(artSrc(t)), ...t.stickers.map((s) => loadBest(s.src ?? `/stickers/${s.id}.webp`, hd))]);
  return { art, stickers, items: await loadItemImages(design, hd) };
}
export async function loadItemImages(design?: PraiseDesign | null, hd = false) {
  const items = new Map<string, HTMLImageElement>();
  const ch = characterSrc(design?.character?.id, design?.character?.expression);
  // logo EduChain Kids luôn tải sẵn (2 ảnh nhỏ, có cache) để gắn góc thư
  const srcs = [...new Set([...(design?.items ?? []).filter((i) => i.kind === 'image').map((i) => (i as { src: string }).src), ...(ch ? [ch] : []), BRAND_MARK, BRAND_WORD])];
  await Promise.all(srcs.map(async (src) => { try { items.set(src, await loadBest(src, hd)); } catch { /* ảnh lỗi: bỏ qua */ } }));
  return items;
}

const upper = (s: string) => s.toLocaleUpperCase('vi-VN');

/** Ngắt dòng theo chiều rộng; giữ các dòng người dùng tự xuống */
export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && ctx.measureText(next).width > maxW) { out.push(line); line = w; } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

const CONTENT_BOTTOM = 748;

type Ctx = CanvasRenderingContext2D;
function ringText(ctx: Ctx, text: string, x: number, y: number, fill: string, ring: string, width: number) {
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeStyle = ring;
  ctx.lineWidth = width;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

type Part = 'all' | 'title' | 'rest';
/** chữ tiêu đề lớn của mẫu (mặc định THƯ KHEN) */
const headingOf = (t: PraiseTemplate) => t.heading ?? 'THƯ KHEN';
/** tiêu đề kiểu trang trọng: chữ có chân đậm (Playfair Display) */
const formalTitleFont = (ts: number) => `700 ${ts * 0.9}px ${R('title', FF.serif)}`;
/** vị trí khối tiêu đề của lần vẽ gần nhất (để dời / phóng to riêng) */
const LAY = { titleTop: 0, titleBottom: 0 };

/** Phần chữ chính; trả về mép dưới. dry = chỉ đo, không vẽ; part = chỉ vẽ tiêu đề hoặc phần còn lại */
function drawBody(ctx: Ctx, t: PraiseTemplate, d: LetterData, s: number, dry: boolean, part: Part = 'all'): number {
  const rest = !dry && part !== 'title', ttl = !dry && part !== 'rest';
  const [x0, x1] = t.area ?? [t.side, LETTER_W - t.side];
  const cx = (x0 + x1) / 2;
  const maxW = x1 - x0;
  const hasSchool = t.school && d.school.trim().length > 0;
  let y = t.top - (hasSchool ? 60 : 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = (font: string, text: string, size: number, lh: number, color: string, transform = false) => {
    ctx.font = font;
    const ls = wrapLines(ctx, transform ? upper(text) : text, maxW);
    for (const l of ls) {
      if (rest) { ctx.fillStyle = color; ctx.fillText(l, cx, y + (size * lh) / 2); }
      y += size * lh;
    }
  };

  if (hasSchool) lines(`700 ${40 * s}px ${R('school', FF.serif)}`, d.school, 40 * s, 1.3, t.ink, true);

  const ts = t.title.size * s;
  ctx.font = `800 ${ts}px ${R('title', FF.baloo)}`;
  LAY.titleTop = y;
  if (ttl) ringText(ctx, headingOf(t), cx, y + ts * 0.55, t.title.fill, t.title.ring, 18 * s);
  y += ts * 1.04 + (t.gap ?? 0) * s;
  LAY.titleBottom = y;

  y += 12 * s;
  if (d.lead.trim()) lines(`italic 600 ${42 * s}px ${R('lead', FF.serif)}`, d.lead, 42 * s, 1.3, t.ink);

  y += 14 * s;
  if (rest) {
    ctx.save();
    ctx.strokeStyle = '#f5b04a';
    ctx.lineWidth = 7 * s;
    ctx.setLineDash([22 * s, 10 * s]);
    const half = Math.min(310 * s, maxW * 0.36);
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y); ctx.stroke();
    ctx.restore();
  }
  y += 14 * s;

  // Tên + lớp: một dòng, tự thu nhỏ khi tên dài
  const nameText = `${upper(d.name.trim())}${d.className ? ` – ${upper(d.className)}` : ''}`;
  let ns = 84 * s;
  ctx.font = `800 ${ns}px ${R('name', FF.baloo)}`;
  while (ctx.measureText(nameText).width > maxW - 10 && ns > 38 * s) {
    ns -= 2 * s;
    ctx.font = `800 ${ns}px ${R('name', FF.baloo)}`;
  }
  if (rest) ringText(ctx, nameText, cx, y + ns * 0.66, t.name.fill, t.name.ring, 10 * s);
  y += ns * 1.28;

  if (d.extra.trim()) lines(`700 ${44 * s}px ${R('body', FF.baloo)}`, d.extra, 44 * s, 1.18, t.ink);
  if (d.reason.trim()) { y += 4 * s; lines(`600 ${42 * s}px ${R('body', FF.script)}`, d.reason, 42 * s, 1.25, t.ink); }
  if (d.wish.trim()) { y += 12 * s; lines(`600 ${36 * s}px ${R('body', FF.script)}`, d.wish, 36 * s, 1.32, t.wish); }
  return y;
}

const FORMAL_BOTTOM = 772;

/** Kiểu trang trọng: mọi dòng căn giữa trang, tên viết tay có gạch chân */
function drawFormalBody(ctx: Ctx, t: PraiseTemplate, d: LetterData, s: number, dry: boolean, part: Part = 'all'): number {
  const rest = !dry && part !== 'title', ttl = !dry && part !== 'rest';
  const cx = LETTER_W / 2;
  const maxW = LETTER_W - 2 * t.side;
  let y = t.top;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = (font: string, text: string, size: number, lh: number, color: string, transform = false) => {
    ctx.font = font;
    for (const l of wrapLines(ctx, transform ? upper(text) : text, maxW)) {
      if (rest) { ctx.fillStyle = color; ctx.fillText(l, cx, y + (size * lh) / 2); }
      y += size * lh;
    }
  };

  const ts = t.title.size * s;
  ctx.font = formalTitleFont(ts);
  LAY.titleTop = y;
  if (ttl) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.12)';
    ctx.shadowOffsetY = 4 * s;
    ctx.fillStyle = t.title.fill;
    ctx.fillText(headingOf(t), cx, y + ts * 0.56);
    ctx.restore();
  }
  y += ts * 1.02;

  // mẫu có dòng danh hiệu (vd "HỌC SINH TIÊU BIỂU"): ruy băng / dòng chữ có nét hai bên thay cho đường kẻ hoa văn
  if (t.sub) {
    y += 8 * s;
    const fs = 40 * s;
    ctx.font = `800 ${fs}px ${FF.oswald}`;
    const tw = ctx.measureText(t.sub.text).width;
    const h = fs * 1.5, cy = y + h / 2;
    if (ttl) {
      ctx.save();
      if (t.sub.bg) {
        // ruy băng: thân chữ nhật + hai đuôi gấp
        const w = tw + 90 * s, x = cx - w / 2, tail = 34 * s;
        ctx.fillStyle = t.sub.edge ?? t.sub.bg;
        for (const dir of [-1, 1]) {
          const ex = dir < 0 ? x + 14 * s : x + w - 14 * s;
          ctx.beginPath();
          ctx.moveTo(ex, cy - h * 0.32); ctx.lineTo(ex + dir * (tail + 26 * s), cy - h * 0.32);
          ctx.lineTo(ex + dir * 26 * s, cy + h * 0.12); ctx.lineTo(ex + dir * (tail + 26 * s), cy + h * 0.58); ctx.lineTo(ex, cy + h * 0.58);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = t.sub.bg;
        ctx.beginPath(); ctx.roundRect(x, cy - h / 2, w, h, 6 * s); ctx.fill();
        ctx.strokeStyle = t.sub.edge ?? t.accent; ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.roundRect(x + 7 * s, cy - h / 2 + 7 * s, w - 14 * s, h - 14 * s, 4 * s); ctx.stroke();
      } else {
        ctx.strokeStyle = t.accent; ctx.lineWidth = 3 * s;
        const half = tw / 2 + 24 * s, len = 120 * s;
        ctx.beginPath(); ctx.moveTo(cx - half - len, cy); ctx.lineTo(cx - half, cy); ctx.moveTo(cx + half, cy); ctx.lineTo(cx + half + len, cy); ctx.stroke();
      }
      ctx.fillStyle = t.sub.color;
      ctx.fillText(t.sub.text, cx, cy + 2 * s);
      ctx.restore();
    }
    y += h + 14 * s;
    LAY.titleBottom = y;
  } else {
  // đường kẻ hoa văn: hai nét thanh + hình thoi ở giữa
  y += 10 * s;
  if (ttl) {
    ctx.save();
    ctx.strokeStyle = t.accent;
    ctx.fillStyle = t.accent;
    ctx.lineWidth = 3 * s;
    const half = 230 * s, gap = 22 * s;
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx - gap, y); ctx.moveTo(cx + gap, y); ctx.lineTo(cx + half, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, y - 9 * s); ctx.lineTo(cx + 12 * s, y); ctx.lineTo(cx, y + 9 * s); ctx.lineTo(cx - 12 * s, y); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  y += 18 * s;
  LAY.titleBottom = y;
  }

  if (t.school && d.school.trim()) lines(`700 ${34 * s}px ${R('school', FF.serif)}`, d.school.trim(), 34 * s, 1.35, t.ink, true);
  if (d.lead.trim()) { y += 4 * s; lines(`italic 600 ${36 * s}px ${R('lead', FF.serif)}`, d.lead, 36 * s, 1.35, t.ink); }

  // Tên học sinh: chữ viết tay, tự thu nhỏ cho vừa một dòng, gạch chân
  const name = d.name.trim();
  let ns = 104 * s;
  ctx.font = `400 ${ns}px ${R('name', FF.hand)}`;
  while (ctx.measureText(name).width > maxW - 40 && ns > 44 * s) { ns -= 2 * s; ctx.font = `400 ${ns}px ${R('name', FF.hand)}`; }
  const nw = ctx.measureText(name).width;
  if (rest) { ctx.fillStyle = t.name.fill; ctx.fillText(name, cx, y + ns * 0.62); }
  y += ns * 1.18;
  if (rest) {
    ctx.save();
    ctx.strokeStyle = t.name.fill;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2.5 * s;
    const half = Math.min(maxW / 2, nw / 2 + 50 * s);
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y); ctx.stroke();
    ctx.restore();
  }
  y += 16 * s;

  if (d.extra.trim()) lines(`600 ${36 * s}px ${R('body', FF.script)}`, d.extra, 38 * s, 1.22, t.ink);
  if (d.reason.trim()) lines(`600 ${36 * s}px ${R('body', FF.script)}`, d.reason, 36 * s, 1.3, t.ink);
  if (d.wish.trim()) { y += 6 * s; lines(`600 ${39 * s}px ${R('body', FF.script)}`, d.wish, 39 * s, 1.3, t.wish); }
  return y;
}

/** Hàng dưới kiểu trang trọng: trái "Lớp …, nơi – ngày"; phải lời kết + người ký */
function drawFormalFooter(ctx: Ctx, t: PraiseTemplate, d: LetterData) {
  const [lx, rx] = t.cols ?? [320, 1094];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.ink;
  let ly = 812;
  if (d.className.trim()) {
    fitFont(ctx, `Lớp ${d.className}`, '700', R('sign', FF.serif), 34, 380);
    ctx.fillText(`Lớp ${d.className}`, lx, ly);
    ly += 48;
  }
  const pd = d.placeDate.trim();
  if (pd) {
    const cut = pd.indexOf(', ');
    const parts = cut > 0 ? [pd.slice(0, cut + 1), pd.slice(cut + 2)] : [pd];
    for (const part of parts) {
      fitFont(ctx, part, 'italic 400', R('sign', FF.serif), 26, 400);
      ctx.fillText(part, lx, ly);
      ly += 36;
    }
  }
  let ry = 812;
  if (d.closing.trim()) {
    fitFont(ctx, d.closing.trim(), 'italic 600', R('sign', FF.serif), 30, 480);
    ctx.fillText(d.closing.trim(), rx, ry);
    ry += 40;
  }
  // chức vụ (chữ nghiêng) → chữ ký (ảnh, hoặc tên viết tay) → họ tên
  signStack(ctx, d, rx, ry, 460, true);
}

/** Khối ký tên chung: "Giáo viên chủ nhiệm" (nghiêng) → chữ ký → họ tên. y = dòng chức vụ. */
/** compact: chỗ thấp (mẫu trang trọng) — chưa có ảnh chữ ký thì chỉ ghi tên viết tay, không thêm dòng họ tên in */
function signStack(ctx: Ctx, d: LetterData, x: number, y: number, maxW: number, compact = false) {
  if (d.role.trim()) { fitFont(ctx, roleText(d.role), 'italic 600', R('sign', FF.serif), 28, maxW); ctx.fillText(roleText(d.role), x, y); }
  const name = d.teacher.trim();
  if (d.signature) {
    const im = d.signature;
    const k = Math.min(Math.min(260, maxW) / im.naturalWidth, 64 / im.naturalHeight);
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    ctx.drawImage(im, x - w / 2, y + 20, w, h);
    if (name) { fitFont(ctx, name, 'italic 400', R('sign', FF.serif), 28, maxW); ctx.fillText(name, x, y + 20 + h + 22); }
  } else if (name) {
    fitFont(ctx, name, '400', R('sign', FF.hand), 48, maxW);
    ctx.fillText(name, x, y + (compact ? 50 : 56));
    if (compact) return;
    fitFont(ctx, name, 'italic 400', R('sign', FF.serif), 24, maxW);
    ctx.fillText(name, x, y + 102);
  }
}

// ------------------------------------------------------------------ kiểu thẻ ngang (Vinh danh, Hồng đô)
// Mọi dòng chữ đặt ở vị trí cố định khớp với hình trang trí của mẫu (ruy băng, khung tên, đường kẻ).
type CardSpec = NonNullable<PraiseTemplate['card']>;
const ROLE_FULL: Record<string, string> = { gvcn: 'Giáo viên chủ nhiệm', gvbm: 'Giáo viên bộ môn', ht: 'Hiệu trưởng' };
const roleText = (r: string) => ROLE_FULL[r.trim().toLowerCase()] ?? r.trim();
const cardFont = (k: CardSpec['heading']['font']) => (k === 'ball' ? FF.ball : k === 'hand' ? FF.hand : FF.serif);

/** Chữ có giãn cách (canvas cũ không có letterSpacing thì vẽ thường) */
function spaced(ctx: Ctx, text: string, x: number, y: number, px: number) {
  const c = ctx as Ctx & { letterSpacing?: string };
  if (px && 'letterSpacing' in c) { const old = c.letterSpacing; c.letterSpacing = `${px}px`; ctx.fillText(text, x + px / 2, y); c.letterSpacing = old; }
  else ctx.fillText(text, x, y);
}

/** Vẽ phần chữ của mẫu thẻ ngang; part: title (trường, tiêu đề, danh hiệu) / body (lời dẫn, tên, lời khen) / sign (nơi ngày, chức vụ, ký tên) */
function drawCard(ctx: Ctx, t: PraiseTemplate, d: LetterData, part: BlockKey, dry = false): number {
  const c = t.card!;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (part === 'title') {
    if (d.school.trim()) {
      ctx.fillStyle = c.school.color;
      fitFont(ctx, upper(d.school.trim()), '700', R('school', FF.serif), c.school.size, c.school.maxW);
      if (!dry) spaced(ctx, upper(d.school.trim()), c.cx, c.school.y, 1.5);
    }
    const h = c.heading, text = t.heading ?? 'THƯ KHEN';
    const fs = fitFont(ctx, text, h.weight, R('title', cardFont(h.font)), h.size, 760);
    if (!dry) {
      ctx.save();
      if (h.gold) {
        // chữ vàng ánh kim: tô dải màu theo chiều đứng, viền nâu đậm, đổ bóng nhẹ
        const g = ctx.createLinearGradient(0, h.y - fs * 0.5, 0, h.y + fs * 0.4);
        g.addColorStop(0, '#fbe7a1'); g.addColorStop(0.45, '#d9a336'); g.addColorStop(1, '#8a5a12');
        ctx.shadowColor = 'rgba(60,35,0,.35)'; ctx.shadowOffsetY = 4; ctx.shadowBlur = 6;
        ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#6b4208';
        ctx.strokeText(text, c.cx, h.y);
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = g;
      } else {
        ctx.shadowColor = 'rgba(0,0,0,.12)'; ctx.shadowOffsetY = 3;
        ctx.fillStyle = h.color;
      }
      ctx.fillText(text, c.cx, h.y);
      ctx.restore();
    }
    if (t.sub && c.sub) {
      ctx.fillStyle = c.sub.color;
      fitFont(ctx, t.sub.text, c.sub.weight, FF.serif, c.sub.size, c.sub.maxW);
      if (!dry) spaced(ctx, t.sub.text, c.cx, c.sub.y, c.sub.spacing);
    }
    return c.sub?.y ?? h.y;
  }
  if (part === 'body') {
    let y = c.lead.y;
    if (d.lead.trim()) {
      ctx.fillStyle = c.lead.color;
      fitFont(ctx, d.lead.trim(), c.lead.weight, R('lead', FF.serif), c.lead.size, c.lines.maxW);
      if (!dry) ctx.fillText(d.lead.trim(), c.cx, y);
    }
    // tên học sinh: một dòng, tự thu nhỏ cho vừa khung
    const n = c.name, name = d.name.trim();
    ctx.fillStyle = n.color;
    fitFont(ctx, name, n.weight, R('name', cardFont(n.font)), n.size, n.maxW);
    if (!dry) ctx.fillText(name, c.cx, n.y);
    // lời khen (+ dòng riêng) tối đa 2 dòng, rồi lời chúc
    y = c.lines.y;
    const L = c.lines;
    const say = (text: string, color: string) => {
      ctx.font = `600 ${L.size}px ${R('body', FF.script)}`;
      let ls = wrapLines(ctx, text, L.maxW);
      let fs = L.size;
      while (ls.length > 2 && fs > 22) { fs -= 1; ctx.font = `600 ${fs}px ${R('body', FF.script)}`; ls = wrapLines(ctx, text, L.maxW); }
      for (const l of ls) { if (!dry) { ctx.fillStyle = color; ctx.fillText(l, c.cx, y); } y += fs * 1.32; }
    };
    const why = [d.reason.trim(), d.extra.trim()].filter(Boolean).join('. ');
    if (why) say(why, L.color);
    if (d.wish.trim()) say(d.wish.trim(), L.wish);
    return y;
  }
  // khối ký tên (cột phải)
  const S = c.sign;
  let y = S.y;
  ctx.fillStyle = S.color;
  const pd = [d.className.trim() ? `Lớp ${d.className.trim()}` : '', d.placeDate.trim()].filter(Boolean).join(' – ');
  if (pd) { fitFont(ctx, pd, 'italic 400', R('sign', FF.serif), 22, S.w); if (!dry) ctx.fillText(pd, S.x, y - 36); }
  if (d.role.trim()) { fitFont(ctx, roleText(d.role), 'italic 600', R('sign', FF.serif), 27, S.w); if (!dry) ctx.fillText(roleText(d.role), S.x, y); }
  y += 30;
  if (d.signature) {
    const im = d.signature;
    const k = Math.min(240 / im.naturalWidth, 70 / im.naturalHeight);
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    if (!dry) ctx.drawImage(im, S.x - w / 2, y, w, h);
    y += h + 26;
  } else if (d.teacher.trim()) {
    // chưa có ảnh chữ ký: tên viết tay thay chữ ký
    fitFont(ctx, d.teacher.trim(), '400', R('sign', FF.hand), 50, S.w);
    if (!dry) ctx.fillText(d.teacher.trim(), S.x, y + 32);
    y += 78;
  }
  if (d.teacher.trim()) { fitFont(ctx, d.teacher.trim(), S.nameFont === 'hand' ? '400' : 'italic 400', R('sign', cardFont(S.nameFont)), S.nameSize, S.w); if (!dry) ctx.fillText(d.teacher.trim(), S.x, y); }
  return y + 20;
}

/** Khung 3 khối của mẫu thẻ ngang (để dời / phóng to trong trình chỉnh sửa) */
function cardBoxes(ctx: Ctx, c: CardSpec, d: LetterData): { title: Box; body: Box; sign: Box } {
  const t0 = (d.school.trim() ? c.school.y : c.heading.y - c.heading.size * 0.5) - 30;
  const t1 = (c.sub?.y ?? c.heading.y + c.heading.size * 0.4) + 34;
  const bw = Math.max(c.lines.maxW, c.name.maxW) + 20;
  const bodyEnd = drawCard(ctx, { card: c } as PraiseTemplate, d, 'body', true);
  return {
    title: { x: c.cx - 400, y: t0, w: 800, h: t1 - t0 },
    body: { x: c.cx - bw / 2, y: c.lead.y - 30, w: bw, h: Math.max(60, bodyEnd - c.lead.y + 10) },
    sign: { x: c.sign.x - c.sign.w / 2 - 10, y: c.sign.y - 60, w: c.sign.w + 20, h: 200 },
  };
}

/** Thu nhỏ một dòng chữ cho vừa chiều rộng */
function fitFont(ctx: Ctx, text: string, weight: string, family: string, size: number, maxW: number) {
  let fs = size;
  ctx.font = `${weight} ${fs}px ${family}`;
  while (ctx.measureText(text).width > maxW && fs > 16) { fs -= 1; ctx.font = `${weight} ${fs}px ${family}`; }
  return fs;
}

/** Mẫu sau khi áp màu chữ tuỳ chỉnh */
function withColors(t: PraiseTemplate, design?: PraiseDesign | null): PraiseTemplate {
  const c = design?.colors;
  if (!c) return t;
  return {
    ...t,
    ink: c.ink ?? t.ink,
    wish: c.wish ?? t.wish,
    title: { ...t.title, fill: c.title ?? t.title.fill, ring: c.titleRing ?? t.title.ring },
    name: { ...t.name, fill: c.name ?? t.name.fill },
  };
}

/** Khung (trước khi dời) của 3 khối có sẵn, kèm tâm để phóng to quanh tâm */
export type Box = { x: number; y: number; w: number; h: number };
function baseBoxes(ctx: Ctx, t: PraiseTemplate, d: LetterData): { s: number; title: Box; body: Box; sign: Box } {
  if (t.layout === 'card' && t.card) return { s: 1, ...cardBoxes(ctx, t.card, d) };
  if (t.layout === 'formal') {
    let s = 1;
    while (s > 0.6 && drawFormalBody(ctx, t, d, s, true) > FORMAL_BOTTOM) s -= 0.03;
    const end = drawFormalBody(ctx, t, d, s, true);
    const ts = t.title.size * s;
    ctx.font = formalTitleFont(ts);
    const tw = Math.max(ctx.measureText(headingOf(t)).width, 460 * s) + 30;
    const [lx, rx] = t.cols ?? [320, 1094];
    return {
      s,
      title: { x: LETTER_W / 2 - tw / 2, y: LAY.titleTop, w: tw, h: LAY.titleBottom - LAY.titleTop },
      body: { x: t.side, y: LAY.titleBottom, w: LETTER_W - 2 * t.side, h: Math.max(40, end - LAY.titleBottom) },
      sign: { x: lx - 220, y: 784, w: rx - lx + 440, h: 176 },
    };
  }
  let s = 1;
  const bottom = t.bottom ?? CONTENT_BOTTOM;
  while (s > 0.5 && drawBody(ctx, t, d, s, true) > bottom) s -= 0.03;
  const end = drawBody(ctx, t, d, s, true);
  const [x0, x1] = t.area ?? [t.side, LETTER_W - t.side];
  const ts = t.title.size * s;
  ctx.font = `800 ${ts}px ${R('title', FF.baloo)}`;
  const tw = ctx.measureText(headingOf(t)).width + 40;
  const cx = (x0 + x1) / 2;
  const fy = (t.footY ?? 790) - 790;
  const sw = Math.min(t.signW ?? 560, 520);
  return {
    s,
    title: { x: cx - tw / 2, y: LAY.titleTop, w: tw, h: LAY.titleBottom - LAY.titleTop },
    body: { x: x0, y: LAY.titleBottom, w: x1 - x0, h: Math.max(40, end - LAY.titleBottom) },
    sign: { x: t.signX - sw / 2, y: 768 + fy, w: sw, h: 180 },
  };
}
/** Áp dời / phóng to (quanh tâm khung) cho một khung */
const adjBox = (b: Box, a: BlockAdj): Box => {
  const cx = b.x + b.w / 2 + a.dx, cy = b.y + b.h / 2 + a.dy;
  return { x: cx - (b.w * a.k) / 2, y: cy - (b.h * a.k) / 2, w: b.w * a.k, h: b.h * a.k };
};
function withAdj(ctx: Ctx, b: Box, a: BlockAdj, fn: () => void) {
  if (a.hide) return;
  ctx.save();
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  ctx.translate(cx + a.dx, cy + a.dy);
  ctx.scale(a.k, a.k);
  ctx.translate(-cx, -cy);
  fn();
  ctx.restore();
}

let measureCtx: Ctx | null = null;
const mctx = () => (measureCtx ??= document.createElement('canvas').getContext('2d')!);

/** Khung trên thư (đã dời) của các khối có sẵn — cho trình chỉnh sửa */
export function blockBoxes(t: PraiseTemplate, d: LetterData, design?: PraiseDesign | null): Record<BlockKey, Box> {
  const tt = withColors(t, design);
  applyFonts(d.fonts);
  const b = baseBoxes(mctx(), tt, d);
  return { title: adjBox(b.title, adjOf(design, 'title')), body: adjBox(b.body, adjOf(design, 'body')), sign: adjBox(b.sign, adjOf(design, 'sign')) };
}

const itemVars = (d: LetterData) => ({ name: d.name.trim(), className: d.className, placeDate: d.placeDate, school: d.school, teacher: d.teacher });
const textOf = (it: Extract<DesignItem, { kind: 'text' }>, d: LetterData) => { const v = fillVars(it.text, itemVars(d)); return it.upper ? upper(v) : v; };

/** Khung (chưa xoay) của một đồ vật thêm vào, tâm (x, y) */
export function itemBox(it: DesignItem, d: LetterData, assets?: LetterAssets | null): Box {
  if (it.kind === 'text') {
    const ctx = mctx();
    ctx.font = `${it.bold ? 800 : 600} ${it.size}px ${FF[it.font]}`;
    const rows = textOf(it, d).split('\n');
    const w = Math.max(20, ...rows.map((r) => ctx.measureText(r).width)) + 12;
    const h = rows.length * it.size * 1.15 + 8;
    return { x: it.x - w / 2, y: it.y - h / 2, w, h };
  }
  if (it.kind === 'image') {
    const im = assets?.items?.get(it.src);
    const h = im ? (it.w * im.naturalHeight) / im.naturalWidth : it.w;
    return { x: it.x - it.w / 2, y: it.y - h / 2, w: it.w, h };
  }
  return { x: it.x - it.w / 2, y: it.y - it.h / 2, w: it.w, h: it.h };
}

function starPath(ctx: Ctx, w: number, h: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2, r = i % 2 ? 0.45 : 1;
    const x = Math.cos(a) * r * (w / 2), y = Math.sin(a) * r * (h / 2) + h * 0.05;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function heartPath(ctx: Ctx, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.bezierCurveTo(-w * 0.62, -h * 0.05, -w * 0.38, -h * 0.62, 0, -h * 0.22);
  ctx.bezierCurveTo(w * 0.38, -h * 0.62, w * 0.62, -h * 0.05, 0, h * 0.42);
  ctx.closePath();
}

/** Vẽ một đồ vật thêm vào (chữ, ảnh, hình) */
export function drawItem(ctx: Ctx, it: DesignItem, d: LetterData, assets?: LetterAssets | null) {
  const b = itemBox(it, d, assets);
  ctx.save();
  ctx.translate(it.x, it.y);
  if (it.rot) ctx.rotate((it.rot * Math.PI) / 180);
  ctx.globalAlpha = it.opacity ?? 1;
  if (it.kind === 'text') {
    ctx.font = `${it.bold ? 800 : 600} ${it.size}px ${FF[it.font]}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = it.align;
    const ax = it.align === 'left' ? -b.w / 2 + 6 : it.align === 'right' ? b.w / 2 - 6 : 0;
    const rows = textOf(it, d).split('\n');
    rows.forEach((row, i) => {
      const yy = (i - (rows.length - 1) / 2) * it.size * 1.15;
      if (it.ring) ringText(ctx, row, ax, yy, it.color, it.ring, Math.max(4, it.size * 0.16));
      else { ctx.fillStyle = it.color; ctx.fillText(row, ax, yy); }
    });
  } else if (it.kind === 'image') {
    const im = assets?.items?.get(it.src);
    if (im) ctx.drawImage(im, -b.w / 2, -b.h / 2, b.w, b.h);
  } else {
    const { w, h } = it;
    ctx.fillStyle = it.fill;
    ctx.strokeStyle = it.stroke;
    ctx.lineWidth = it.sw;
    ctx.lineJoin = 'round';
    if (it.shape === 'line') {
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0);
      ctx.strokeStyle = it.stroke === 'transparent' ? it.fill : it.stroke;
      ctx.lineWidth = Math.max(2, it.sw || h);
      ctx.stroke();
    } else {
      if (it.shape === 'rect') { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, it.radius ?? 24); }
      else if (it.shape === 'circle') { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); }
      else if (it.shape === 'star') starPath(ctx, w, h);
      else heartPath(ctx, w, h);
      if (it.fill !== 'transparent') ctx.fill();
      if (it.sw > 0 && it.stroke !== 'transparent') ctx.stroke();
    }
  }
  ctx.restore();
}

// tỉ lệ ảnh logo (rộng / cao) — logo-mark-print 256×256, logo-word-print 810×120
const MARK_AR = 1, WORD_AR = 810 / 120;
/** Khung logo + chữ EduChain Kids (px của thư): cao 34px ≈ 7 mm trên A4 ngang ở cỡ 1; mặc định sát góc trong lề trang */
export function brandBox(d: Pick<LetterData, 'brand' | 'brandPos' | 'brandK'>): Box | null {
  if (!d.brand) return null;
  const k = Math.min(3, Math.max(0.5, d.brandK ?? 1));
  const h = 34 * k, w = (8 + 26 * MARK_AR + 6 + 14 * WORD_AR + 12) * k, inset = 30;
  if (d.brandPos) {
    return { x: Math.min(LETTER_W - w, Math.max(0, d.brandPos.x)), y: Math.min(LETTER_H - h, Math.max(0, d.brandPos.y)), w, h };
  }
  const at = d.brand;
  return { x: at[1] === 'l' ? inset : LETTER_W - inset - w, y: at[0] === 't' ? inset : LETTER_H - inset - h, w, h };
}
function drawBrand(ctx: Ctx, d: LetterData, assets: LetterAssets) {
  const mark = assets.items?.get(BRAND_MARK), word = assets.items?.get(BRAND_WORD);
  const b = brandBox(d);
  if (!mark || !word || !b) return;
  const k = b.h / 34, mh = 26 * k, wh = 14 * k, mw = mh * MARK_AR, ww = wh * WORD_AR;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.12)';
  ctx.shadowBlur = 6 * k;
  ctx.shadowOffsetY = 2 * k;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fill();
  ctx.restore();
  ctx.drawImage(mark, b.x + 8 * k, b.y + (b.h - mh) / 2, mw, mh);
  ctx.drawImage(word, b.x + (8 + 6) * k + mw, b.y + (b.h - wh) / 2, ww, wh);
}

/** Khung nhân vật theo px của thư (1414 × 1000) */
export function charBox(c: CharacterPlacement, assets?: LetterAssets | null): Box {
  const src = characterSrc(c.id, c.expression);
  const im = src ? assets?.items?.get(src) : undefined;
  const aspect = im ? im.naturalHeight / im.naturalWidth : characterById(c.id)?.aspect ?? 1.38;
  const w = LETTER_W * CHAR_BASE_W * c.position.scale;
  return { x: c.position.x * LETTER_W, y: c.position.y * LETTER_H, w, h: w * aspect };
}
function drawCharacter(ctx: Ctx, c: CharacterPlacement, assets: LetterAssets) {
  const src = characterSrc(c.id, c.expression);
  const im = src ? assets.items?.get(src) : undefined;
  if (!im) return;
  const b = charBox(c, assets);
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  if (c.flip) ctx.scale(-1, 1);
  ctx.shadowColor = 'rgba(0,0,0,.14)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 7;
  ctx.drawImage(im, -b.w / 2, -b.h / 2, b.w, b.h);
  ctx.restore();
}

/** Vẽ trọn một thư lên ctx (hệ tọa độ 1414 × 1000; gọi ctx.scale trước nếu cần ảnh lớn hơn) */
export function drawLetter(ctx: Ctx, t0: PraiseTemplate, assets: LetterAssets, d: LetterData, design?: PraiseDesign | null) {
  const t = withColors(t0, design);
  applyFonts(d.fonts);
  ctx.save();
  ctx.clearRect(0, 0, LETTER_W, LETTER_H);
  ctx.drawImage(assets.art, 0, 0, LETTER_W, LETTER_H);
  if (!design?.hideStickers) t.stickers.forEach((st, i) => {
    const im = assets.stickers[i];
    if (!im || (design?.character && isMascotSticker(st))) return;
    const h = (st.w * im.naturalHeight) / im.naturalWidth;
    ctx.save();
    ctx.translate(st.x + st.w / 2, st.y + h / 2);
    if (st.rot) ctx.rotate((st.rot * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,.14)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(im, -st.w / 2, -h / 2, st.w, h);
    ctx.restore();
  });
  if (design?.character) drawCharacter(ctx, design.character, assets);
  if (t.panel) {
    const p = t.panel;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = '#ffffff';
    ctx.filter = 'blur(18px)';
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const lb of t.labels ?? []) {
    ctx.save();
    ctx.translate(lb.x, lb.y);
    if (lb.rot) ctx.rotate((lb.rot * Math.PI) / 180);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${lb.size}px ${FF[lb.font ?? 'baloo']}`;
    const rows = lb.text.split('\n');
    rows.forEach((row, i) => {
      const yy = (i - (rows.length - 1) / 2) * lb.size * 1.05;
      if (lb.stroke) ringText(ctx, row, 0, yy, lb.color, lb.stroke, lb.size * 0.22);
      else { ctx.fillStyle = lb.color; ctx.fillText(row, 0, yy); }
    });
    ctx.restore();
  }

  const B = baseBoxes(ctx, t, d);
  const s = B.s;
  const parts: [BlockKey, (c: Ctx) => void][] = t.layout === 'card' && t.card
    ? [['title', (c) => drawCard(c, t, d, 'title')], ['body', (c) => drawCard(c, t, d, 'body')], ['sign', (c) => drawCard(c, t, d, 'sign')]]
    : t.layout === 'formal'
    ? [['title', (c) => drawFormalBody(c, t, d, s, false, 'title')], ['body', (c) => drawFormalBody(c, t, d, s, false, 'rest')], ['sign', (c) => drawFormalFooter(c, t, d)]]
    : [['title', (c) => drawBody(c, t, d, s, false, 'title')], ['body', (c) => drawBody(c, t, d, s, false, 'rest')], ['sign', (c) => drawSign(c, t, d)]];
  // ảnh học sinh: chữ tự thu nhỏ / dời sang bên để không bị khung ảnh che
  const ph = d.photo, room = ph && ph.slot.on && ph.slot.wrap !== false && (ph.photo || ph.slot.empty === 'frame') ? slotBox(ph.slot) : null;
  for (const [k, draw] of parts) {
    const a = adjOf(design, k);
    const fit = room && !a.hide ? makeRoom(B[k], a, room, draw) : null;
    if (fit) { ctx.save(); ctx.translate(fit.cx2, fit.cy); ctx.scale(fit.k, fit.k); ctx.translate(-fit.cx, -fit.cy); }
    withAdj(ctx, B[k], a, () => draw(ctx));
    if (fit) ctx.restore();
  }
  if (d.photo) drawPhoto(ctx, d.photo);
  for (const it of design?.items ?? []) drawItem(ctx, it, d, assets);
  if (d.brand && !t.ownBrand) drawBrand(ctx, d, assets);
  ctx.restore();
}

/** Đo phần chữ thật của một khối (vẽ thử lên canvas nhỏ rồi tìm điểm có mực) */
let inkCanvas: HTMLCanvasElement | null = null;
function inkBox(b: Box, a: BlockAdj, draw: (c: Ctx) => void): Box | null {
  const K = 0.25, W = Math.ceil(LETTER_W * K), H = Math.ceil(LETTER_H * K);
  inkCanvas ??= document.createElement('canvas');
  inkCanvas.width = W; inkCanvas.height = H;
  const ic = inkCanvas.getContext('2d', { willReadFrequently: true });
  if (!ic) return null;
  ic.setTransform(K, 0, 0, K, 0, 0);
  ic.clearRect(0, 0, LETTER_W, LETTER_H);
  ic.save();
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  ic.translate(cx + a.dx, cy + a.dy); ic.scale(a.k, a.k); ic.translate(-cx, -cy);
  draw(ic);
  ic.restore();
  const data = ic.getImageData(0, 0, W, H).data;
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  return { x: x0 / K, y: y0 / K, w: (x1 - x0 + 1) / K, h: (y1 - y0 + 1) / K };
}
function makeRoom(b: Box, a: BlockAdj, P: { x: number; y: number; w: number; h: number }, draw: (c: Ctx) => void) {
  const r = inkBox(b, a, draw);
  if (!r) return null;
  const gap = 18;
  const overlapX = r.x < P.x + P.w + gap && r.x + r.w > P.x - gap, overlapY = r.y < P.y + P.h && r.y + r.h > P.y;
  if (!overlapX || !overlapY) return null;
  const A = adjBox(b, a);
  const left = P.x + P.w / 2 < r.x + r.w / 2; // ảnh ở bên trái phần chữ
  const lo = left ? P.x + P.w + gap : Math.min(A.x, r.x), hi = left ? Math.max(A.x + A.w, r.x + r.w) : P.x - gap;
  const free = hi - lo;
  if (free < r.w * 0.5) return null; // ảnh nằm giữa chữ: không cố nhường
  const k = Math.min(1, free / r.w);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const w2 = r.w * k;
  const cx2 = Math.min(hi - w2 / 2, Math.max(lo + w2 / 2, cx));
  return { cx, cy, cx2, k };
}

/** Khối ký tên (kiểu vui nhộn và tranh vẽ) */
function drawSign(ctx: Ctx, t: PraiseTemplate, d: LetterData) {
  const sx = t.signX;
  const fy = (t.footY ?? 790) - 790;
  const sw = t.signW ?? 560;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.ink;
  if (d.placeDate.trim()) {
    fitFont(ctx, d.placeDate, 'italic 400', R('sign', FF.serif), 26, sw);
    ctx.fillText(d.placeDate, sx, 790 + fy);
  }
  signStack(ctx, d, sx, 826 + fy, Math.min(520, sw));
}

/** Tạo canvas chứa một thư với hệ số phóng (1 = 1414 × 1000 px) */
export function renderLetterCanvas(t: PraiseTemplate, assets: LetterAssets, d: LetterData, scale: number, design?: PraiseDesign | null): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(LETTER_W * scale);
  c.height = Math.round(LETTER_H * scale);
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ vẽ ảnh (canvas).');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(scale, scale);
  drawLetter(ctx, t, assets, d, design);
  return c;
}

export function canvasBlob(c: HTMLCanvasElement, type: 'image/png' | 'image/jpeg', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Không tạo được ảnh.'))), type, quality));
}
