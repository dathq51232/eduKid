// Phông chữ in ấn dùng chung cho thư khen (canvas) và nhãn vở (HTML in). File nằm ở public/fonts/praise
// (bản con latin + vietnamese, giấy phép SIL OFL — xem LICENSE.txt). Nhẹ, không phụ thuộc gì để trang nào cũng import được.

export type FontKey = 'baloo' | 'oswald' | 'script' | 'serif' | 'hand' | 'ball' | 'vn' | 'noto';

export type PrintFont = {
  key: FontKey;
  /** tên hiển thị cho thầy cô */
  label: string;
  /** tên họ phông khi nạp (FontFace / @font-face) */
  family: string;
  /** phông dự phòng khi chưa tải xong */
  fallback: string;
  file: string;
  weights: string[];
  italics?: string[];
};

export const PRINT_FONTS: PrintFont[] = [
  { key: 'vn', label: 'Hiện đại (Be Vietnam Pro)', family: 'PraiseVN', fallback: 'Arial, sans-serif', file: 'be-vietnam-pro', weights: ['400', '500', '600', '700'] },
  { key: 'noto', label: 'Có chân rõ (Noto Serif)', family: 'PraiseNoto', fallback: 'Georgia, serif', file: 'noto-serif', weights: ['400', '600', '700'] },
  { key: 'serif', label: 'Có chân sang (Playfair)', family: 'PraiseSerif', fallback: '"Times New Roman", serif', file: 'playfair-display', weights: ['400', '700'], italics: ['400', '600'] },
  { key: 'baloo', label: 'Tròn (Baloo)', family: 'PraiseBaloo', fallback: 'sans-serif', file: 'baloo-2', weights: ['600', '700', '800'] },
  { key: 'oswald', label: 'Đứng (Oswald)', family: 'PraiseOswald', fallback: 'sans-serif', file: 'oswald', weights: ['500', '600'] },
  { key: 'script', label: 'Viết tay (Dancing Script)', family: 'PraiseScript', fallback: 'cursive', file: 'dancing-script', weights: ['500', '600', '700'] },
  { key: 'hand', label: 'Viết tay hoa mỹ (Great Vibes)', family: 'PraiseHand', fallback: 'cursive', file: 'great-vibes', weights: ['400'] },
  { key: 'ball', label: 'Chữ lượn (Playball)', family: 'PraiseBall', fallback: 'cursive', file: 'playball', weights: ['400'] },
];

export const fontByKey = (k?: string | null) => PRINT_FONTS.find((f) => f.key === k) ?? null;
export const isFontKey = (k: unknown): k is FontKey => typeof k === 'string' && PRINT_FONTS.some((f) => f.key === k);
/** Chuỗi font-family (có dự phòng) để vẽ / in */
export const fontStack = (f: PrintFont) => `${f.family}, ${f.fallback}`;

export const RANGE_LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
export const RANGE_VI = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';
export const SUBSETS = ['latin', 'vietnamese'] as const;
export const fontUrl = (f: PrintFont, sub: string, weight: string, style = 'normal') => `/fonts/praise/${f.file}-${sub}-${weight}-${style}.woff2`;

/** Các file (họ, trọng lượng, kiểu) của một phông */
export function fontFaces(f: PrintFont): { weight: string; style: 'normal' | 'italic' }[] {
  return [...f.weights.map((weight) => ({ weight, style: 'normal' as const })), ...(f.italics ?? []).map((weight) => ({ weight, style: 'italic' as const }))];
}

/** Khai báo @font-face (cho trang in HTML) của các phông đã chọn */
export function fontFaceCss(keys: FontKey[]): string {
  let css = '';
  for (const k of [...new Set(keys)]) {
    const f = fontByKey(k);
    if (!f) continue;
    for (const { weight, style } of fontFaces(f)) {
      for (const sub of SUBSETS) {
        css += `@font-face{font-family:'${f.family}';src:url('${fontUrl(f, sub, weight, style)}') format('woff2');font-weight:${weight};font-style:${style};unicode-range:${sub === 'latin' ? RANGE_LATIN : RANGE_VI};}`;
      }
    }
  }
  return css;
}

// ------------------------------------------------------------------ phông theo vai chữ trên thư khen
export type TextRole = 'title' | 'school' | 'lead' | 'name' | 'body' | 'sign';
export const TEXT_ROLES: { id: TextRole; label: string }[] = [
  { id: 'title', label: 'Tiêu đề THƯ KHEN' },
  { id: 'school', label: 'Tên trường' },
  { id: 'lead', label: 'Lời dẫn' },
  { id: 'name', label: 'Tên học sinh' },
  { id: 'body', label: 'Lời khen, lời chúc' },
  { id: 'sign', label: 'Ngày tháng, ký tên' },
];
/** phông thầy cô chọn cho từng vai (bỏ trống = theo mẫu) */
export type LetterFonts = Partial<Record<TextRole, FontKey>>;

/** Bộ chữ gợi ý (bộ chữ chứng nhận EduChain Kids) */
export const FONT_PRESETS: { id: string; label: string; fonts: LetterFonts }[] = [
  { id: 'mau', label: 'Theo mẫu thư', fonts: {} },
  { id: 'educhain', label: 'Chứng nhận EduChain Kids', fonts: { title: 'serif', school: 'noto', lead: 'vn', name: 'script', body: 'vn', sign: 'script' } },
  { id: 'trang-trong', label: 'Trang trọng có chân', fonts: { title: 'serif', school: 'noto', lead: 'noto', name: 'hand', body: 'noto', sign: 'noto' } },
  { id: 'hien-dai', label: 'Hiện đại dễ đọc', fonts: { title: 'vn', school: 'vn', lead: 'vn', name: 'vn', body: 'vn', sign: 'vn' } },
  { id: 'vui-nhon', label: 'Vui nhộn tròn', fonts: { title: 'baloo', school: 'baloo', lead: 'baloo', name: 'baloo', body: 'baloo', sign: 'script' } },
];

/** Lọc dữ liệu đọc từ localStorage */
export function cleanLetterFonts(v: unknown): LetterFonts {
  const out: LetterFonts = {};
  if (v && typeof v === 'object') for (const r of TEXT_ROLES) { const k = (v as Record<string, unknown>)[r.id]; if (isFontKey(k)) out[r.id] = k; }
  return out;
}
