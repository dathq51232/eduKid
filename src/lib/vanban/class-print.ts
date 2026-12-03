// In theo lớp: dựng HTML từ danh sách học sinh — danh sách lớp (điểm danh tháng, ký nhận, nộp tiền, tuỳ chọn),
// nhãn vở, thẻ tên để bàn, trộn thư (một mẫu → mỗi em một trang). Thuần hàm, chạy trên trình duyệt; không gửi dữ liệu đi đâu.

import { characterSrc } from '@/lib/creative/characters';
import { fontByKey, fontFaceCss, fontStack, type FontKey } from '@/lib/praise/fonts';

export type Pupil = { id: string; name: string };
export type Ctx = { unit: string; className: string; teacher: string; place: string; date: string };
/** Kết quả: HTML phần thân + CSS @page riêng (khổ giấy, lề) */
export type Printable = { html: string; css: string; landscape: boolean };

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BREAK = '<div style="break-before:page;page-break-before:always"></div>';
/** Ngắt trang hiểu được cả khi in lẫn khi xuất Word */
const WORD_BREAK = '<br style="page-break-before:always" />';

export function dateLine(place: string, iso: string) {
  const [y, m, d] = iso.split('-');
  return `${place.trim() || '……………'}, ngày ${d ?? '…'} tháng ${m ?? '…'} năm ${y ?? '……'}`;
}

/** Năm học theo ngày: từ tháng 8 trở đi là năm học mới */
export function schoolYear(iso: string) {
  const [y, m] = iso.split('-').map(Number);
  const start = (m ?? 1) >= 8 ? y : y - 1;
  return `${start} – ${start + 1}`;
}

// ------------------------------------------------------------------ danh sách lớp
export type RosterKind = 'diem-danh' | 'ky-nhan' | 'nop-tien' | 'tuy-chon';
export const ROSTER_KINDS: { id: RosterKind; label: string; hint: string; title: string; cols: string }[] = [
  { id: 'diem-danh', label: 'Điểm danh tháng', hint: 'Ô từng ngày, khổ ngang', title: 'BẢNG ĐIỂM DANH', cols: '' },
  { id: 'ky-nhan', label: 'Ký nhận', hint: 'Sách, đồ dùng, giấy tờ', title: 'DANH SÁCH KÝ NHẬN', cols: 'Nội dung nhận, Phụ huynh ký, Ghi chú' },
  { id: 'nop-tien', label: 'Theo dõi nộp tiền', hint: 'Số tiền, ngày nộp, ký nhận', title: 'DANH SÁCH THEO DÕI NỘP TIỀN', cols: 'Số tiền, Ngày nộp, Người nộp ký, Ghi chú' },
  { id: 'tuy-chon', label: 'Cột tuỳ chọn', hint: 'Tự đặt tên cột', title: 'DANH SÁCH HỌC SINH', cols: 'Ghi chú' },
];

/** Cột danh sách có thể kèm giá trị điền hàng loạt: "Tên cột {giá trị}" → ô của mọi em điền sẵn giá trị.
 *  Trong {} gõ chữ thường (vd {Sách Toán 3}, {150000}) hoặc ô tự điền: {ngay} {stt} {ten} {lop} {gvcn} {truong} (gõ có dấu cũng được). */
export type RosterCol = { name: string; fill: string };
export const ROSTER_FIELDS: { key: string; label: string }[] = [
  { key: 'ngay', label: 'Ngày in (dd/mm/yyyy)' },
  { key: 'stt', label: 'Số thứ tự' },
  { key: 'ten', label: 'Họ tên học sinh' },
  { key: 'lop', label: 'Lớp' },
  { key: 'gvcn', label: 'Giáo viên chủ nhiệm' },
];

/** Tách danh sách cột theo dấu phẩy / chấm phẩy / xuống dòng — dấu phẩy nằm trong {} không tính (vd "Nội dung nhận {Sách, vở}") */
export function splitCols(s: string, max = 12): string[] {
  const out: string[] = [];
  let cur = '';
  let depth = 0;
  for (const ch of s) {
    if (ch === '{') depth++;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    if (depth === 0 && /[,;\n]/.test(ch)) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean).slice(0, max);
}

export function parseCol(spec: string): RosterCol {
  const m = spec.match(/^(.*?)\s*\{([^{}]*)\}[\s.,;:]*$/); // bỏ qua dấu chấm / phẩy thừa sau }
  return m && m[1].trim() ? { name: m[1].trim(), fill: m[2].trim() } : { name: spec.trim(), fill: '' };
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, '');
const ddmmyyyy = (iso: string) => { const [y, m, d] = iso.split('-'); return d && m && y ? `${d}/${m}/${y}` : ''; };

/** Giá trị ô của một em theo phần {…} của cột: ô tự điền → giá trị riêng từng em; còn lại giữ nguyên chữ */
export function colValue(fill: string, p: Pupil, i: number, ctx: Ctx): string {
  if (!fill) return '';
  const v: Record<string, string> = {
    ngay: ddmmyyyy(ctx.date), homnay: ddmmyyyy(ctx.date), stt: String(i + 1), ten: p.name, hoten: p.name,
    lop: ctx.className, gvcn: ctx.teacher, truong: ctx.unit,
  };
  return v[fold(fill)] ?? fill;
}

export const daysInMonth = (month: number, year: number) => new Date(year, month, 0).getDate();
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function rosterHtml(o: {
  kind: RosterKind; title: string; cols: string[]; month: number; year: number; students: Pupil[]; ctx: Ctx; weekends?: boolean;
}): Printable {
  const { kind, ctx, students } = o;
  const landscape = kind === 'diem-danh' || o.cols.length > 4;
  const cell = 'border:1px solid #000;padding:3px 4px';
  const th = `${cell};text-align:center;font-weight:bold;background:#f2f2f2;-webkit-print-color-adjust:exact;print-color-adjust:exact`;
  let head: string[];
  let row: (i: number, p: Pupil) => string;
  if (kind === 'diem-danh') {
    const n = daysInMonth(o.month, o.year);
    const days = Array.from({ length: n }, (_, i) => i + 1).filter((d) => o.weekends || ![0, 6].includes(new Date(o.year, o.month - 1, d).getDay()));
    head = ['STT', 'Họ và tên', ...days.map((d) => `${d}<br/><small>${WD[new Date(o.year, o.month - 1, d).getDay()]}</small>`), 'P', 'K'];
    row = (i, p) => `<td style="${cell};text-align:center">${i + 1}</td><td style="${cell};white-space:nowrap">${esc(p.name)}</td>${days.map(() => `<td style="${cell}"></td>`).join('')}<td style="${cell}"></td><td style="${cell}"></td>`;
  } else {
    const cols = o.cols.map(parseCol);
    head = ['STT', 'Họ và tên', ...cols.map((c) => esc(c.name))];
    row = (i, p) => `<td style="${cell};text-align:center">${i + 1}</td><td style="${cell};white-space:nowrap">${esc(p.name)}</td>${cols.map((c) => `<td style="${cell}">${esc(colValue(c.fill, p, i, ctx))}</td>`).join('')}`;
  }
  const size = kind === 'diem-danh' ? '10pt' : '13pt';
  const pad = kind === 'diem-danh' ? '2px' : '7px';
  const sub = kind === 'diem-danh' ? `Lớp ${esc(ctx.className)} — Tháng ${o.month}/${o.year}` : `Lớp ${esc(ctx.className)} — Năm học ${schoolYear(ctx.date)}`;
  const html = `<div style="font-family:'Times New Roman',serif;font-size:${size}">
<p style="margin:0;font-weight:bold;text-transform:uppercase">${esc(ctx.unit || 'TRƯỜNG ……………………')}</p>
<p style="margin:10pt 0 0;text-align:center;font-weight:bold;font-size:15pt">${esc(o.title.trim() || 'DANH SÁCH HỌC SINH')}</p>
<p style="margin:2pt 0 8pt;text-align:center;font-style:italic">${sub}</p>
<table style="width:100%;border-collapse:collapse"><thead><tr>${head.map((h, i) => `<th style="${th}${i === 1 ? ';min-width:42mm' : ''}">${h}</th>`).join('')}</tr></thead>
<tbody>${students.map((p, i) => `<tr style="height:${pad === '2px' ? '6mm' : '9mm'}">${row(i, p)}</tr>`).join('')}</tbody></table>
<p style="margin:6pt 0 0">Tổng số: ${students.length} học sinh.${kind === 'diem-danh' ? ' Ký hiệu: <b>P</b> vắng có phép, <b>K</b> vắng không phép.' : ''}</p>
<table style="width:100%;margin-top:10pt;border:0"><tr><td style="width:50%"></td><td style="text-align:center"><i>${esc(dateLine(ctx.place, ctx.date))}</i><br/><b>GIÁO VIÊN CHỦ NHIỆM</b><br/><br/><br/><br/><b>${esc(ctx.teacher)}</b></td></tr></table>
</div>`;
  return { html, landscape, css: `@page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: ${landscape ? '10mm 10mm' : '15mm 15mm 15mm 20mm'}; }` };
}

// ------------------------------------------------------------------ nhãn vở
export type LabelStyle = 'xanh' | 'hong' | 'vang' | 'den';
export const LABEL_STYLES: { id: LabelStyle; label: string; color: string }[] = [
  { id: 'xanh', label: 'Xanh', color: '#2457c5' },
  { id: 'hong', label: 'Hồng', color: '#e64980' },
  { id: 'vang', label: 'Cam vàng', color: '#e67700' },
  { id: 'den', label: 'Đen trắng (tiết kiệm mực)', color: '#000000' },
];

export type LabelThemeId =
  | 'milo-mon'
  | 'hoc-tap-xanh'
  | 'nang-huong-duong'
  | 'hoa-anh-dao'
  | 'khu-rung-xanh'
  | 'vu-tru'
  | 'dai-duong'
  | 'khoa-hoc'
  | 'milo-sang-tao'
  | 'cau-vong'
  | 'so-lo-xo'
  | 'ruy-bang-xanh-vang'
  | 'song-xanh-cam'
  | 'khung-do' | 'khung-nguyet-que' | 'khung-hong' | 'khung-navy' | 'khung-san-ho' | 'khung-xanh'
  | 'den';

export type LabelThemeGroup = 'Milo & học tập' | 'Thiên nhiên & vui nhộn' | 'Khung viền & con dấu' | 'Tiết kiệm mực';
export const LABEL_THEME_GROUPS: LabelThemeGroup[] = ['Milo & học tập', 'Thiên nhiên & vui nhộn', 'Khung viền & con dấu', 'Tiết kiệm mực'];
export const LABEL_THEMES: { id: LabelThemeId; label: string; hint: string; color: string; group: LabelThemeGroup }[] = [
  { id: 'milo-mon', label: 'Milo theo môn', hint: 'Tự đổi Milo & màu theo môn', color: '#e8590c', group: 'Milo & học tập' },
  { id: 'hoc-tap-xanh', label: 'Học tập Xanh', hint: 'Bút chì, thước ê-ke, mũ cử nhân', color: '#2563eb', group: 'Milo & học tập' },
  { id: 'nang-huong-duong', label: 'Nắng & Hướng dương', hint: 'Ông mặt trời & hoa hướng dương', color: '#eab308', group: 'Thiên nhiên & vui nhộn' },
  { id: 'hoa-anh-dao', label: 'Hoa anh đào', hint: 'Viền sóng hồng & hoa anh đào', color: '#ec4899', group: 'Thiên nhiên & vui nhộn' },
  { id: 'khu-rung-xanh', label: 'Khu rừng xanh', hint: 'Tán cây xanh & Milo đọc sách', color: '#16a34a', group: 'Thiên nhiên & vui nhộn' },
  { id: 'vu-tru', label: 'Vũ trụ & Tên lửa', hint: 'Hành tinh, sao & tên lửa', color: '#3730a3', group: 'Thiên nhiên & vui nhộn' },
  { id: 'dai-duong', label: 'Đại dương xanh', hint: 'Sóng biển, cá voi & bọt nước', color: '#0284c7', group: 'Thiên nhiên & vui nhộn' },
  { id: 'khoa-hoc', label: 'Khoa học', hint: 'Nguyên tử & bình thí nghiệm', color: '#0ea5e9', group: 'Milo & học tập' },
  { id: 'milo-sang-tao', label: 'Milo Sáng tạo', hint: 'Bóng đèn ý tưởng & chồng sách', color: '#f59e0b', group: 'Milo & học tập' },
  { id: 'cau-vong', label: 'Cầu vồng & Mây', hint: 'Cầu vồng pastel & mây bông', color: '#38bdf8', group: 'Thiên nhiên & vui nhộn' },
  { id: 'so-lo-xo', label: 'Sổ lò xo & Ba lô', hint: 'Gáy lò xo, kẹp giấy & hộp bút', color: '#3b82f6', group: 'Milo & học tập' },
  { id: 'ruy-bang-xanh-vang', label: 'Ruy băng Xanh Vàng', hint: 'Trang trọng, viền xanh navy – vàng kim', color: '#1e3a8a', group: 'Khung viền & con dấu' },
  { id: 'song-xanh-cam', label: 'Sóng Xanh Cam', hint: 'Hiện đại, chấm bi & dải sóng', color: '#1d4ed8', group: 'Thiên nhiên & vui nhộn' },
  { id: 'khung-do', label: 'Khung đỏ truyền thống', hint: 'Viền đỏ – vàng kim, huy chương đỏ', color: '#c81d25', group: 'Khung viền & con dấu' },
  { id: 'khung-nguyet-que', label: 'Nguyệt quế đỏ vàng', hint: 'Góc cong vàng kim, dấu nguyệt quế', color: '#9e1b24', group: 'Khung viền & con dấu' },
  { id: 'khung-hong', label: 'Khung hồng pastel', hint: 'Viền hồng, sao vàng, huy chương hồng', color: '#ec407a', group: 'Khung viền & con dấu' },
  { id: 'khung-navy', label: 'Khung navy vàng', hint: 'Viền xanh navy, góc vàng kim', color: '#14284b', group: 'Khung viền & con dấu' },
  { id: 'khung-san-ho', label: 'Khung san hô', hint: 'Viền san hô ấm, tim nhỏ, vòng vàng', color: '#e07a5f', group: 'Khung viền & con dấu' },
  { id: 'khung-xanh', label: 'Khung xanh hiện đại', hint: 'Viền xanh dương, khiên học đường', color: '#1d4ed8', group: 'Khung viền & con dấu' },
  { id: 'den', label: 'Đen trắng', hint: 'Tiết kiệm mực máy laser', color: '#111827', group: 'Tiết kiệm mực' },
];

type LabelPalette = {
  border: string;
  bg: string;
  headBg: string;
  headInk: string;
  ink: string;
  line: string;
  img: string;
  svgBg?: string;
  grid?: string;
  badgeBg: string;
  badgeInk: string;
  /** khung viền SVG (public/praise/khung/*-nhan.svg) thay cho viền kẻ của tem */
  frame?: string;
};

/** Tem dùng bộ khung viền + con dấu của thư khen */
const KHUNG_LABEL: Partial<Record<LabelThemeId, { file: string; stamp: string; head: string; ink: string; line: string; badgeBg: string; badgeInk: string }>> = {
  'khung-do': { file: 'do-truyen-thong', stamp: 'hoa-do', head: '#b3171f', ink: '#7a0d12', line: '#e2b24a', badgeBg: '#fff3c4', badgeInk: '#8b0e14' },
  'khung-nguyet-que': { file: 'do-nguyet-que', stamp: 'nguyet-que-vang', head: '#8b1820', ink: '#660e15', line: '#e2b24a', badgeBg: '#fff3c4', badgeInk: '#660e15' },
  'khung-hong': { file: 'hong-pastel', stamp: 'hoa-hong', head: '#ec407a', ink: '#9d174d', line: '#f8bbd0', badgeBg: '#fff3c4', badgeInk: '#ad1457' },
  'khung-navy': { file: 'navy-vang', stamp: 'hoa-navy', head: '#14284b', ink: '#14284b', line: '#e2b24a', badgeBg: '#fff3c4', badgeInk: '#14284b' },
  'khung-san-ho': { file: 'san-ho-vang', stamp: 'vong-vang-kep', head: '#d0674b', ink: '#8a3a26', line: '#f2b8a6', badgeBg: '#fff3c4', badgeInk: '#a3452e' },
  'khung-xanh': { file: 'xanh-hien-dai', stamp: 'khien-hoc-duong', head: '#1d4ed8', ink: '#1e3a8a', line: '#93c5fd', badgeBg: '#fff3c4', badgeInk: '#1e3a8a' },
};

const foldSubject = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** an toàn trong url('…') của thuộc tính style: mã hoá nháy đơn, nháy kép */
const cssUrl = (u: string) => u.replace(/'/g, '%27').replace(/"/g, '%22');

function svgDataUrl(body: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 196" preserveAspectRatio="none">${body}</svg>`)}`;
}

function themePalette(theme: LabelThemeId, subject: string, idx: number): LabelPalette {
  const k = KHUNG_LABEL[theme];
  if (k) {
    return {
      border: 'transparent', bg: '#fffdf8', headBg: k.head, headInk: '#ffffff', ink: k.ink, line: k.line,
      img: `/praise/dau/${k.stamp}.svg`, frame: `/praise/khung/${k.file}-nhan.svg`, badgeBg: k.badgeBg, badgeInk: k.badgeInk,
    };
  }
  if (theme === 'den') {
    return {
      border: '#111827', bg: '#ffffff', headBg: '#111827', headInk: '#ffffff',
      ink: '#111827', line: '#555555', img: '/brand/logo-mark-print.png',
      badgeBg: '#f3f4f6', badgeInk: '#111827',
    };
  }
  if (theme === 'milo-mon') {
    const f = foldSubject(subject);
    if (/toan|hinh|tinh/.test(f)) {
      return {
        border: '#2457c5', bg: '#f4f8ff', headBg: '#2457c5', headInk: '#ffffff',
        ink: '#1e3a8a', line: '#93c5fd', img: '/brand/milo-professor-sm.webp',
        grid: 'rgba(36,87,197,.07)', badgeBg: '#dbeafe', badgeInk: '#1e40af',
      };
    }
    if (/viet|van|doc|chinh ta|tap viet/.test(f)) {
      return {
        border: '#e8590c', bg: '#fff7f2', headBg: '#e8590c', headInk: '#ffffff',
        ink: '#9a3412', line: '#fdba74', img: '/brand/milo-artist-sm.webp',
        grid: 'rgba(232,89,12,.06)', badgeBg: '#ffedd5', badgeInk: '#9a3412',
      };
    }
    if (/anh|english/.test(f)) {
      return {
        border: '#16a34a', bg: '#f2fbf5', headBg: '#16a34a', headInk: '#ffffff',
        ink: '#14532d', line: '#86efac', img: '/brand/milo-astronaut-sm.webp',
        grid: 'rgba(22,163,74,.06)', badgeBg: '#dcfce7', badgeInk: '#166534',
      };
    }
    return {
      border: '#7c3aed', bg: '#f7f4ff', headBg: '#7c3aed', headInk: '#ffffff',
      ink: '#4c1d95', line: '#c4b5fd', img: '/brand/milo-sm.webp',
      grid: 'rgba(124,58,237,.06)', badgeBg: '#ede9fe', badgeInk: '#5b21b6',
    };
  }
  if (theme === 'hoc-tap-xanh') {
    return {
      border: '#2563eb', bg: '#ffffff', headBg: 'linear-gradient(90deg,#2563eb,#3b82f6)', headInk: '#ffffff',
      ink: '#1e40af', line: '#93c5fd', img: '/brand/milo-professor-sm.webp',
      badgeBg: '#fef3c7', badgeInk: '#92400e',
      svgBg: svgDataUrl(`<path d="M0 0 H340 V28 Q260 44 170 22 Q80 6 0 34Z" fill="#dbeafe"/>
        <path d="M0 196 V164 Q90 150 180 174 Q260 190 340 162 V196Z" fill="#bfdbfe"/>
        <rect x="10" y="10" width="320" height="176" rx="14" fill="none" stroke="#60a5fa" stroke-width="1.5" stroke-dasharray="6 4"/>
        <polygon points="28,176 58,176 28,146" fill="none" stroke="#f59e0b" stroke-width="3"/>`),
    };
  }
  if (theme === 'nang-huong-duong') {
    return {
      border: '#eab308', bg: '#fffef7', headBg: 'linear-gradient(90deg,#f59e0b,#eab308)', headInk: '#ffffff',
      ink: '#854d0e', line: '#fde047', img: idx % 2 === 0 ? '/stickers/sun.webp' : '/stickers/sunflower.webp',
      badgeBg: '#fef08a', badgeInk: '#713f12',
      svgBg: svgDataUrl(`<path d="M0 0 H340 V28 Q240 10 140 28 Q60 42 0 24Z" fill="#fef08a"/>
        <path d="M0 196 V164 Q100 146 210 168 Q280 182 340 156 V196Z" fill="#bbf7d0"/>`),
    };
  }
  if (theme === 'hoa-anh-dao') {
    return {
      border: '#ec4899', bg: '#fff9fc', headBg: 'linear-gradient(90deg,#ec4899,#f472b6)', headInk: '#ffffff',
      ink: '#9d174d', line: '#f9a8d4', img: idx % 2 === 0 ? '/stickers/butterfly.webp' : '/stickers/rainbow.webp',
      badgeBg: '#fce7f3', badgeInk: '#9d174d',
      svgBg: svgDataUrl(`<path d="M0 0 H150 Q110 26 50 30 Q20 34 0 56Z" fill="#fbcfe8"/>
        <path d="M340 196 H190 Q240 172 290 166 Q320 162 340 140Z" fill="#fbcfe8"/>
        <circle cx="32" cy="24" r="6" fill="#f472b6"/><circle cx="48" cy="18" r="5" fill="#f9a8d4"/>`),
    };
  }
  if (theme === 'khu-rung-xanh') {
    return {
      border: '#16a34a', bg: '#f7fdf7', headBg: 'linear-gradient(90deg,#16a34a,#22c55e)', headInk: '#ffffff',
      ink: '#14532d', line: '#86efac', img: idx % 2 === 0 ? '/stickers/tree.webp' : '/brand/milo-sm.webp',
      badgeBg: '#dcfce7', badgeInk: '#166534',
      svgBg: svgDataUrl(`<path d="M0 0 H340 V22 Q250 38 170 20 Q80 6 0 28Z" fill="#bbf7d0"/>
        <path d="M0 196 V170 Q110 154 220 174 Q290 186 340 166 V196Z" fill="#86efac"/>
        <rect x="10" y="10" width="320" height="176" rx="14" fill="none" stroke="#4ade80" stroke-width="1.5" stroke-dasharray="5 4"/>`),
    };
  }
  if (theme === 'vu-tru') {
    return {
      border: '#3730a3', bg: '#f5f6ff', headBg: 'linear-gradient(90deg,#312e81,#4f46e5)', headInk: '#ffffff',
      ink: '#1e1b4b', line: '#a5b4fc', img: idx % 2 === 0 ? '/stickers/rocket.webp' : '/stickers/planet.webp',
      badgeBg: '#e0e7ff', badgeInk: '#312e81',
      svgBg: svgDataUrl(`<path d="M0 0 H340 V24 Q240 12 130 28 Q50 38 0 20Z" fill="#c7d2fe"/>
        <path d="M0 196 V168 Q90 184 200 164 Q280 152 340 174 V196Z" fill="#c7d2fe"/>
        <circle cx="30" cy="36" r="3" fill="#eab308"/><circle cx="310" cy="32" r="3.5" fill="#eab308"/>`),
    };
  }
  if (theme === 'dai-duong') {
    return {
      border: '#0284c7', bg: '#f4fbff', headBg: 'linear-gradient(90deg,#0284c7,#38bdf8)', headInk: '#ffffff',
      ink: '#0c4a6e', line: '#7dd3fc', img: idx % 2 === 0 ? '/stickers/whale.webp' : '/stickers/goldfish.webp',
      badgeBg: '#e0f2fe', badgeInk: '#0369a1',
      svgBg: svgDataUrl(`<path d="M0 196 V162 Q60 148 120 164 T240 164 T340 158 V196Z" fill="#bae6fd"/>
        <circle cx="36" cy="40" r="6" fill="none" stroke="#38bdf8" stroke-width="1.5"/><circle cx="48" cy="28" r="4" fill="none" stroke="#38bdf8" stroke-width="1.5"/>`),
    };
  }
  if (theme === 'khoa-hoc') {
    return {
      border: '#0ea5e9', bg: '#f8fcff', headBg: 'linear-gradient(90deg,#0369a1,#0ea5e9)', headInk: '#ffffff',
      ink: '#0c4a6e', line: '#7dd3fc', img: '/brand/milo-professor-sm.webp',
      grid: 'rgba(14,165,233,.06)', badgeBg: '#e0f2fe', badgeInk: '#075985',
      svgBg: svgDataUrl(`<path d="M0 196 V172 Q120 154 230 176 Q290 186 340 168 V196Z" fill="#bae6fd"/>`),
    };
  }
  if (theme === 'milo-sang-tao') {
    return {
      border: '#f59e0b', bg: '#fffdf5', headBg: 'linear-gradient(90deg,#d97706,#f59e0b)', headInk: '#ffffff',
      ink: '#78350f', line: '#fcd34d', img: '/brand/milo-artist-sm.webp',
      badgeBg: '#fef3c7', badgeInk: '#92400e',
      svgBg: svgDataUrl(`<path d="M0 196 V168 Q100 184 210 166 Q290 154 340 172 V196Z" fill="#fde68a"/>`),
    };
  }
  if (theme === 'cau-vong') {
    return {
      border: '#38bdf8', bg: '#f7fcff', headBg: 'linear-gradient(90deg,#0ea5e9,#ec4899)', headInk: '#ffffff',
      ink: '#0369a1', line: '#bae6fd', img: idx % 2 === 0 ? '/stickers/rainbow.webp' : '/stickers/cloud.webp',
      badgeBg: '#e0f2fe', badgeInk: '#0369a1',
      svgBg: svgDataUrl(`<path d="M0 196 V164 Q55 144 110 164 Q170 142 230 166 Q290 146 340 164 V196Z" fill="#e0f2fe"/>`),
    };
  }
  if (theme === 'so-lo-xo') {
    return {
      border: '#3b82f6', bg: '#ffffff', headBg: 'linear-gradient(90deg,#2563eb,#60a5fa)', headInk: '#ffffff',
      ink: '#1e3a8a', line: '#93c5fd', img: idx % 2 === 0 ? '/stickers/apple.webp' : '/brand/milo-sm.webp',
      grid: 'rgba(59,130,246,.07)', badgeBg: '#dbeafe', badgeInk: '#1e40af',
      svgBg: svgDataUrl(`<g fill="#93c5fd">${Array.from({ length: 14 }, (_, k) => `<circle cx="${22 + k * 23}" cy="8" r="3.5"/>`).join('')}</g>`),
    };
  }
  if (theme === 'ruy-bang-xanh-vang') {
    return {
      border: '#1e3a8a', bg: '#ffffff', headBg: 'linear-gradient(90deg,#1e3a8a,#2563eb)', headInk: '#fef3c7',
      ink: '#1e3a8a', line: '#cbd5e1', img: '/brand/logo-mark-print.png',
      badgeBg: '#fef3c7', badgeInk: '#92400e',
      svgBg: svgDataUrl(`<polygon points="0,0 82,0 0,56" fill="#1e3a8a"/>
        <polygon points="0,56 82,0 92,0 0,63" fill="#eab308"/>
        <polygon points="340,196 248,196 340,144" fill="#1e3a8a"/>
        <polygon points="340,144 248,196 238,196 340,137" fill="#eab308"/>
        <rect x="8" y="8" width="324" height="180" rx="10" fill="none" stroke="#93c5fd" stroke-width="1"/>`),
    };
  }
  // song-xanh-cam
  return {
    border: '#1d4ed8', bg: '#ffffff', headBg: 'linear-gradient(90deg,#1d4ed8,#f59e0b)', headInk: '#ffffff',
    ink: '#1e3a8a', line: '#93c5fd', img: '/brand/milo-astronaut-sm.webp',
    badgeBg: '#fef3c7', badgeInk: '#92400e',
    svgBg: svgDataUrl(`<path d="M0 196 V136 Q90 176 220 196Z" fill="#1d4ed8"/>
      <path d="M0 156 Q80 182 175 196 H150 Q70 184 0 166Z" fill="#f59e0b"/>
      <path d="M340 0 V58 Q265 20 155 0Z" fill="#f59e0b" opacity=".88"/>`),
  };
}

/** Mỗi trang A4 dọc 10 nhãn (2 cột × 5 hàng, 90 × 52 mm) — in lên giấy decal A4 rồi cắt */
export function labelsHtml(o: {
  students: Pupil[];
  subjects: string[];
  copies: number;
  theme?: LabelThemeId;
  style?: LabelStyle;
  schoolYearText?: string;
  showBrand?: boolean;
  /** nhân vật của Xưởng mẫu thay cho hình theo chủ đề (bỏ trống = theo chủ đề) */
  characterId?: string | null;
  /** hình góc tem thầy cô chọn (đường dẫn hoặc ảnh tải lên dạng data URL) — ưu tiên hơn nhân vật / hình theo mẫu */
  imageSrc?: string | null;
  /** tên trường in trên tem (bỏ trống = theo Tên đơn vị) */
  school?: string;
  /** phông chữ: tên học sinh / các chữ còn lại (bỏ trống = Baloo tròn) */
  fonts?: { name?: FontKey | null; text?: FontKey | null };
  /** logo kéo tới vị trí riêng: góc trên trái tính bằng mm từ góc tem (bỏ trống = góc phải dòng tên vở) */
  brandPos?: { x: number; y: number } | null;
  /** cỡ logo (1 = mặc định, 0.5 – 3) */
  brandK?: number;
  ctx: Ctx;
}): Printable {
  const fName = fontByKey(o.fonts?.name) ?? fontByKey('baloo')!;
  const fText = fontByKey(o.fonts?.text) ?? fontByKey('baloo')!;
  // nháy đơn: chuỗi nằm trong thuộc tính style="…"
  const famText = fontStack(fText).replace(/"/g, "'"), famName = fontStack(fName).replace(/"/g, "'");
  const theme: LabelThemeId = o.theme ?? (o.style === 'den' ? 'den' : o.style === 'hong' ? 'hoa-anh-dao' : o.style === 'vang' ? 'nang-huong-duong' : 'hoc-tap-xanh');
  const showBrand = o.showBrand !== false;
  const yearText = (o.schoolYearText ?? '').trim();
  const items: { name: string; subject: string }[] = [];
  for (const p of o.students) {
    if (o.subjects.length) for (const s of o.subjects) items.push({ name: p.name, subject: s });
    else for (let i = 0; i < Math.max(1, o.copies); i++) items.push({ name: p.name, subject: '' });
  }

  // logo + chữ EduChain Kids (ảnh bản in, đúng màu thương hiệu) trên nền trắng, góc phải dòng tên vở; tem đen trắng in xám
  // kéo tới chỗ riêng thì đặt tuyệt đối trong tem (trên mọi lớp), data-brand để trang xem trước bắt kéo thả
  const bk = Math.min(3, Math.max(0.5, o.brandK ?? 1));
  // khung logo ≈ 22.7 × 5.2 mm ở cỡ 1 — giữ trọn trong tem 90 × 52 mm
  const bp = o.brandPos ? { x: Math.min(90 - 22.7 * bk, Math.max(0, o.brandPos.x)), y: Math.min(52 - 5.2 * bk, Math.max(0, o.brandPos.y)) } : null;
  const mm = (v: number) => `${Math.round(v * bk * 100) / 100}mm`;
  const brand = `<span data-brand="1" style="${bp ? `position:absolute;left:${bp.x}mm;top:${bp.y}mm;z-index:3;` : ''}flex:none;display:inline-flex;align-items:center;gap:${mm(0.7)};padding:${mm(0.5)} ${mm(1.6)} ${mm(0.5)} ${mm(0.7)};border-radius:99px;background:#ffffff;box-shadow:0 0 0 0.25mm rgba(0,0,0,.08)${theme === 'den' ? ';filter:grayscale(1)' : ''}">` +
    `<img src="/brand/logo-mark-print.png" alt="" draggable="false" style="height:${mm(4.2)};width:auto;display:block" />` +
    `<img src="/brand/logo-word-print.png" alt="EduChain Kids" draggable="false" style="height:${mm(2.3)};width:auto;display:block" />` +
    `</span>`;
  const label = (it: { name: string; subject: string }, idx: number) => {
    const pal = themePalette(theme, it.subject, idx);
    const img = esc(o.imageSrc || characterSrc(o.characterId, null, true) || pal.img);
    const bgLayers = [
      // nháy đơn: chuỗi nằm trong thuộc tính style="…"
      pal.frame ? `url('${cssUrl(pal.frame)}') center/100% 100% no-repeat` : '',
      pal.svgBg ? `url('${cssUrl(pal.svgBg)}') center/100% 100% no-repeat` : '',
      pal.grid ? `linear-gradient(${pal.grid} 1px,transparent 1px) 0 0/4mm 4mm,linear-gradient(90deg,${pal.grid} 1px,transparent 1px) 0 0/4mm 4mm` : '',
    ].filter(Boolean).join(',');
    // gộp mọi lớp vào một thuộc tính background (vị trí / cỡ từng lớp), màu nền ở lớp cuối
    const bgStyle = `background:${bgLayers ? `${bgLayers},` : ''}${pal.bg};`;
    const line = (k: string, v: string, bold = false) =>
      `<div style="display:flex;gap:1.5mm;align-items:baseline;margin-top:1.7mm;line-height:1.15">` +
      `<span style="flex:none;color:${pal.ink};font-weight:700;font-size:9.5pt">${k}</span>` +
      `<span style="flex:1;border-bottom:1px dotted ${pal.line};min-height:4.2mm;padding-left:1mm;font-weight:${bold ? 800 : 700};font-size:${bold ? '10.5pt' : '9.5pt'};color:#111827;${k === 'Họ tên:' ? `font-family:${famName};` : ''}white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v)}</span>` +
      `</div>`;
    const title = it.subject ? `VỞ ${esc(it.subject.toUpperCase())}` : 'NHÃN VỞ';
    const school = (o.school ?? o.ctx.unit).replace(/^TRƯỜNG\s+/i, '').trim();
    // tem có khung SVG: bỏ viền kẻ, chừa lề cho khung, thu khối chữ cho vừa
    const fr = !!pal.frame;
    return `<div data-label="1" style="position:relative;box-sizing:border-box;width:90mm;height:52mm;padding:${fr ? '4.6mm 6.4mm' : '2.5mm 3.5mm'};border:${fr ? '0' : `1.8pt solid ${pal.border}`};border-radius:${fr ? '0' : '4.5mm'};${bgStyle}break-inside:avoid;page-break-inside:avoid;font-family:${famText},'Segoe UI',sans-serif;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact">` +
      `<div style="position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:2mm;padding:1.2mm 3mm;border-radius:2.8mm;background:${pal.headBg};color:${pal.headInk}">` +
      `<span style="font-weight:800;font-size:11.5pt;letter-spacing:.3pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</span>` +
      (showBrand && !bp ? brand : '') +
      `</div>` +
      `<div style="position:relative;z-index:1;display:flex;align-items:flex-end;gap:2mm;margin-top:${fr ? '1mm' : '1.5mm'};height:${fr ? '31.5mm' : '36mm'}">` +
      `<div style="flex:1;min-width:0;align-self:stretch;display:flex;flex-direction:column;justify-content:center">` +
      line('Họ tên:', it.name, true) +
      line('Lớp:', o.ctx.className, true) +
      line('Trường:', school) +
      (it.subject
        ? (yearText ? line('Năm học:', yearText) : '')
        : line('Vở:', '')) +
      `</div>` +
      `<div style="flex:none;width:16.5mm;height:21mm;display:flex;align-items:center;justify-content:center">` +
      `<img src="${img}" alt="" style="max-width:16.5mm;max-height:20mm;object-fit:contain;display:block" />` +
      `</div>` +
      `</div>` +
      (showBrand && bp ? brand : '') +
      `</div>`;
  };

  const pages: string[] = [];
  for (let i = 0; i < items.length; i += 10) {
    pages.push(`<div style="display:grid;grid-template-columns:90mm 90mm;grid-auto-rows:52mm;gap:3mm 6mm;justify-content:center">${items.slice(i, i + 10).map((it, k) => label(it, i + k)).join('')}</div>`);
  }
  const fontCss = fontFaceCss([fName.key, fText.key]);
  return { html: pages.join(BREAK), landscape: false, css: `${fontCss}\n@page { size: A4 portrait; margin: 10mm 8mm; }` };
}

// ------------------------------------------------------------------ thẻ tên để bàn
/** Mỗi em một tờ A4 ngang: gấp đôi theo đường giữa thành thẻ dựng trên bàn; nửa trên in ngược để nhìn từ hai phía */
export function tentHtml(o: { students: Pupil[]; ctx: Ctx; style: LabelStyle }): Printable {
  const color = LABEL_STYLES.find((s) => s.id === o.style)?.color ?? '#2457c5';
  const half = (p: Pupil, flip: boolean) => {
    const size = p.name.length > 24 ? 40 : p.name.length > 16 ? 52 : 64;
    return `<div style="height:96mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4mm;${flip ? 'transform:rotate(180deg);border-top:1px dashed #999;' : ''}">
<div style="font-size:${size}pt;font-weight:bold;color:${color};text-align:center;line-height:1.1;-webkit-print-color-adjust:exact;print-color-adjust:exact">${esc(p.name)}</div>
<div style="font-size:18pt;color:#333">Lớp ${esc(o.ctx.className)}</div></div>`;
  };
  const html = o.students.map((p) => `<div style="font-family:'Times New Roman',serif;break-inside:avoid">${half(p, true)}${half(p, false)}</div>`).join(BREAK);
  return { html, landscape: true, css: '@page { size: A4 landscape; margin: 9mm 10mm; }' };
}

// ------------------------------------------------------------------ trộn thư
export const MERGE_FIELDS: { key: string; label: string }[] = [
  { key: 'ten', label: 'Họ tên học sinh' },
  { key: 'stt', label: 'Số thứ tự' },
  { key: 'lop', label: 'Lớp' },
  { key: 'gvcn', label: 'Giáo viên chủ nhiệm' },
  { key: 'truong', label: 'Trường' },
  { key: 'ngay', label: 'Ngày, tháng (dòng ký)' },
];

export type MergePreset = { id: string; label: string; title: string; body: string };
export const MERGE_PRESETS: MergePreset[] = [
  {
    id: 'moi-hop', label: 'Giấy mời họp phụ huynh', title: 'GIẤY MỜI',
    body: 'Kính gửi: Phụ huynh em {ten} — lớp {lop}.\nGiáo viên chủ nhiệm lớp {lop} trân trọng kính mời quý phụ huynh đến dự buổi họp phụ huynh học sinh.\nThời gian: [giờ], ngày [ngày/tháng/năm].\nĐịa điểm: phòng học lớp {lop}.\nNội dung: thông báo kết quả học tập, rèn luyện của học sinh và trao đổi kế hoạch thời gian tới.\nRất mong quý phụ huynh đến dự đầy đủ, đúng giờ.',
  },
  {
    id: 'nop-tien', label: 'Giấy báo nộp tiền', title: 'GIẤY BÁO',
    body: 'Kính gửi: Phụ huynh em {ten} — lớp {lop}.\nGiáo viên chủ nhiệm xin thông báo khoản cần nộp:\n- Nội dung: [tên khoản].\n- Số tiền: [số tiền] đồng.\n- Hạn nộp: trước ngày [ngày/tháng].\nQuý phụ huynh vui lòng nộp cho giáo viên chủ nhiệm hoặc chuyển khoản theo thông tin đã thông báo. Trân trọng cảm ơn!',
  },
  {
    id: 'lien-lac', label: 'Phiếu liên lạc', title: 'PHIẾU LIÊN LẠC',
    body: 'Học sinh: {ten} — lớp {lop}.\nNhận xét của giáo viên:\n……………………………………………………………………………\n……………………………………………………………………………\nÝ kiến của phụ huynh:\n……………………………………………………………………………\n……………………………………………………………………………',
  },
];

export function fillFields(text: string, p: Pupil, i: number, ctx: Ctx) {
  const v: Record<string, string> = {
    ten: p.name, stt: String(i + 1), lop: ctx.className, gvcn: ctx.teacher, truong: ctx.unit || '……………', ngay: dateLine(ctx.place, ctx.date),
  };
  return text.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);
}

/** Một mẫu → mỗi em một phiếu. perPage 2 = hai phiếu A5 trên một tờ A4 (đường cắt ở giữa) để tiết kiệm giấy. forWord: ngắt trang kiểu Word */
export function mergeHtml(o: { title: string; body: string; students: Pupil[]; ctx: Ctx; perPage: 1 | 2; forWord?: boolean }): Printable {
  const small = o.perPage === 2;
  const one = (p: Pupil, i: number) => {
    const paras = fillFields(o.body, p, i, o.ctx).split('\n').map((l) => l.trim()).filter(Boolean)
      .map((l) => `<p style="margin:${small ? '3pt' : '6pt'} 0 0;text-align:justify${/^[-–•]/.test(l) ? ';text-indent:0' : ';text-indent:1cm'}">${esc(l)}</p>`).join('');
    return `<div style="font-family:'Times New Roman',serif;font-size:${small ? '12.5pt' : '14pt'};line-height:1.3;${small && !o.forWord ? 'box-sizing:border-box;height:128mm;overflow:hidden;' : ''}">
<table style="width:100%;border:0"><tr><td style="width:40%;text-align:center;vertical-align:top;font-size:12pt"><b style="text-transform:uppercase">${esc(o.ctx.unit || 'TRƯỜNG ……')}</b><br/>Lớp ${esc(o.ctx.className)}</td><td style="text-align:center;vertical-align:top;font-size:12pt"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br/><b style="font-size:13pt">Độc lập - Tự do - Hạnh phúc</b></td></tr></table>
<p style="margin:${small ? '6pt' : '12pt'} 0 0;text-align:center;font-weight:bold;font-size:${small ? '14pt' : '15pt'}">${esc(o.title.trim() || 'GIẤY BÁO')}</p>
${paras}
<table style="width:100%;margin-top:${small ? '4pt' : '10pt'};border:0"><tr><td style="width:50%"></td><td style="text-align:center"><i>${esc(dateLine(o.ctx.place, o.ctx.date))}</i><br/><b>GIÁO VIÊN CHỦ NHIỆM</b><br/>${small ? '<br/><br/>' : '<br/><br/><br/>'}<b>${esc(o.ctx.teacher)}</b></td></tr></table></div>`;
  };
  const brk = o.forWord ? WORD_BREAK : BREAK;
  const cut = '<div style="height:6mm;margin:3mm 0;border-top:1px dashed #888"></div>';
  const blocks = o.students.map(one);
  const html = o.perPage === 2
    ? Array.from({ length: Math.ceil(blocks.length / 2) }, (_, k) => blocks.slice(k * 2, k * 2 + 2).join(cut)).join(brk)
    : blocks.join(brk);
  return { html, landscape: false, css: `@page { size: A4 portrait; margin: ${small ? '10mm 15mm 8mm 20mm' : '20mm 15mm 20mm 30mm'}; }` };
}
