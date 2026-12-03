// Mẫu thư khen. Phần lớn hình trang trí tự vẽ bằng SVG, cộng thêm sticker 3D có sẵn của app (public/stickers).
// Các mẫu "Tranh vẽ" dùng ảnh nền có sẵn (public/praise/*.webp, đã xoá chữ tiếng nước ngoài, thay bằng nhãn tiếng Việt).
// Khổ chuẩn 1414 × 1000 (tỉ lệ A4 ngang).
import type { StickerId } from '@/lib/stickers';

export const LETTER_W = 1414;
export const LETTER_H = 1000;

export type PraiseTemplateId = 'ong-vang' | 'bau-troi' | 'vuon-hoa' | 'huy-chuong' | 'do-vang' | 'pastel' | 'vien-vang' | 'bong-bay' | 'song-xanh'
  | 'ong-mat' | 'giai-nhat' | 'cu-meo' | 'tot-nghiep' | 'cong-chua' | 'mu-xanh' | 'sac-mau' | 'ban-be' | 'bang-go'
  | 'vinh-danh' | 'hong-do' | 'ngoc-bich' | 'tim-oai' | 'la-xanh'
  | 'milo-mat-xich' | 'cay-tri-thuc' | 'cu-vang-educhain' | 'vinh-danh-xanh-vang'
  | 'khung-do-truyen-thong' | 'khung-do-nguyet-que' | 'khung-hong-pastel' | 'khung-navy-vang' | 'khung-san-ho' | 'khung-xanh-hien-dai';

/** Chữ trang trí cố định trên ảnh nền (thay cho chữ tiếng nước ngoài trong mẫu gốc); \n để xuống dòng */
export type PraiseLabel = { text: string; x: number; y: number; size: number; color: string; rot?: number; font?: 'baloo' | 'oswald' | 'script'; stroke?: string };

export type PraiseTemplate = {
  id: PraiseTemplateId;
  label: string;
  /** khối lớp được gợi ý */
  grades: number[];
  tag: string;
  /** nhóm hiển thị: Vui nhộn / Trang trọng */
  style: 'Vui nhộn' | 'Trang trọng' | 'Tranh vẽ';
  /** SVG nền + họa tiết (vẽ trước, dưới chữ) */
  art: () => string;
  /** ảnh nền thay cho SVG (mẫu tranh vẽ) */
  bg?: string;
  /** vùng chữ theo chiều ngang [trái, phải] — mặc định lấy theo side */
  area?: [number, number];
  /** mép dưới tối đa của khối chữ (mặc định 748) */
  bottom?: number;
  /** khoảng trống thêm sau tiêu đề THƯ KHEN */
  gap?: number;
  /** dòng đầu của khối ký tên (mặc định 790) và độ rộng tối đa của chữ ký tên */
  footY?: number;
  signW?: number;
  /** nền trắng mờ dưới khối chữ cho ảnh nền nhiều màu */
  panel?: { x: number; y: number; w: number; h: number; alpha: number };
  labels?: PraiseLabel[];
  stickers: { id?: StickerId; src?: string; x: number; y: number; w: number; rot?: number }[];
  /** chỗ gợi ý đặt nhân vật (toạ độ 0–1, góc trên trái; scale 1 = rộng 16% trang) — không có thì dùng góc dưới trái */
  charSlot?: { x: number; y: number; scale: number };
  ink: string;
  title: { fill: string; ring: string; size: number };
  name: { fill: string; ring: string };
  wish: string;
  /** mép trên của tiêu đề THƯ KHEN */
  top: number;
  /** lề hai bên của khối chữ (px) — chữ luôn căn giữa trang */
  side: number;
  /** 'fun': kiểu vui nhộn (tên in hoa viền màu, ký tên bên phải); 'formal': kiểu trang trọng (tên chữ viết tay, hàng dưới: lớp – ngày | lời kết – người ký) */
  layout: 'fun' | 'formal' | 'card';
  /** màu đường kẻ trang trí (kiểu trang trọng) */
  accent: string;
  /** tâm 2 cột hàng dưới (kiểu trang trọng) */
  cols?: [number, number];
  /** mẫu có dòng tên trường */
  school: boolean;
  /** tâm khối ký tên theo trục ngang */
  signX: number;
  /** chữ tiêu đề lớn thay cho "THƯ KHEN" (vd "VINH DANH") */
  heading?: string;
  /** dòng danh hiệu dưới tiêu đề (kiểu trang trọng): có bg = ruy băng, không có = chữ có nét hai bên */
  sub?: { text: string; color: string; bg?: string; edge?: string };
  /** khung ảnh học sinh mặc định của mẫu (vd Vinh danh: bật sẵn, khung tròn trong vòng nguyệt quế bên phải) */
  slot?: { x: number; y: number; size: number; border: string; bw?: number; on?: boolean; empty?: 'hide' | 'frame' };
  /** kiểu thẻ ngang: vị trí cố định từng dòng chữ, khớp với hình trang trí */
  card?: {
    cx: number;
    school: { y: number; size: number; color: string; maxW: number };
    heading: { y: number; size: number; color: string; font: 'ball' | 'serif' | 'hand'; weight: string; gold?: boolean };
    sub?: { y: number; size: number; color: string; weight: string; spacing: number; maxW: number };
    lead: { y: number; size: number; color: string; weight: string };
    name: { y: number; size: number; color: string; font: 'ball' | 'serif' | 'hand'; weight: string; maxW: number };
    lines: { y: number; size: number; color: string; wish: string; maxW: number };
    sign: { x: number; y: number; w: number; color: string; nameFont: 'serif' | 'hand'; nameSize: number };
  };
  /** mẫu mới thêm: hiện nhãn "Mới" */
  isNew?: boolean;
};

// ------------------------------------------------------------------ hình vẽ dùng chung
function flower(cx: number, cy: number, r: number, petal: string, center: string, rot = 0) {
  let s = `<g transform="translate(${cx} ${cy}) rotate(${rot})">`;
  for (let i = 0; i < 5; i++) s += `<ellipse cx="0" cy="${-r * 0.62}" rx="${r * 0.42}" ry="${r * 0.6}" fill="${petal}" transform="rotate(${i * 72})"/>`;
  return `${s}<circle r="${r * 0.3}" fill="${center}"/><circle r="${r * 0.13}" fill="#5b3415"/></g>`;
}
function star(cx: number, cy: number, r: number, fill: string, rot = 0) {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    p.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<path d="M${p.join('L')}Z" fill="${fill}" transform="rotate(${rot} ${cx} ${cy})"/>`;
}
function laurel(cx: number, cy: number, R: number, c1: string, c2: string) {
  let s = '';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = (200 - i * 17) * (Math.PI / 180);
      const x = (cx - side * R * Math.cos(a)).toFixed(1);
      const y = (cy - R * Math.sin(a) + 10).toFixed(1);
      const rot = side * (i * 17 - 20) + side * 35;
      s += `<ellipse cx="${x}" cy="${y}" rx="11" ry="26" fill="${i % 2 ? c1 : c2}" transform="rotate(${rot} ${x} ${y})"/>`;
    }
  }
  return s;
}
function trophy(x: number, y: number, k: number) {
  return `<g transform="translate(${x} ${y}) scale(${k})">
    ${star(18, 8, 13, '#e2483d')}${star(56, 2, 9, '#8b5cf6')}${star(92, 0, 8, '#ffc83d')}${star(128, 2, 9, '#8b5cf6')}${star(166, 8, 13, '#ffc83d')}
    <path d="M40 60 C-10 60 0 140 60 140" fill="none" stroke="#7c4ddf" stroke-width="12" stroke-linecap="round"/>
    <path d="M144 60 C194 60 184 140 124 140" fill="none" stroke="#7c4ddf" stroke-width="12" stroke-linecap="round"/>
    <path d="M38 40 H146 C146 120 120 160 92 168 C64 160 38 120 38 40Z" fill="#ffc83d"/>
    <path d="M92 168 C120 160 146 120 146 40 H120 C120 110 108 150 92 168Z" fill="#f5a524"/>
    <ellipse cx="92" cy="42" rx="54" ry="10" fill="#2a2f7a"/>
    ${star(92, 96, 26, '#fff')}
    <rect x="80" y="166" width="24" height="26" fill="#f5a524"/>
    <path d="M52 192 H132 L140 222 H44Z" fill="#e2483d"/><rect x="62" y="202" width="60" height="8" rx="4" fill="#fff"/>
  </g>`;
}
function bee(x: number, y: number, k: number) {
  return `<g transform="translate(${x} ${y}) scale(${-k} ${k})">
    <path d="M-6 -88 Q-20 -120 -34 -126 M14 -88 Q22 -122 38 -128" stroke="#3b2414" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="-34" cy="-126" r="6" fill="#3b2414"/><circle cx="38" cy="-128" r="6" fill="#3b2414"/>
    <ellipse cx="-46" cy="-10" rx="40" ry="24" fill="#cfeaff" opacity=".9" transform="rotate(-25 -46 -10)"/>
    <ellipse cx="52" cy="-14" rx="40" ry="24" fill="#cfeaff" opacity=".9" transform="rotate(25 52 -14)"/>
    <ellipse cx="4" cy="20" rx="48" ry="62" fill="#ffcf33"/>
    <path d="M-44 10 Q4 22 50 10 L52 26 Q4 40 -46 26Z M-40 44 Q4 56 46 44 L40 60 Q4 72 -34 60Z" fill="#4a2c17"/>
    <circle cx="4" cy="-50" r="44" fill="#ffd84a"/>
    <path d="M-16 -54 q6 -6 12 0 M12 -54 q6 -6 12 0" stroke="#3b2414" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M-8 -36 q12 10 24 0" stroke="#3b2414" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="-22" cy="-40" r="7" fill="#ff9b7a" opacity=".6"/><circle cx="30" cy="-40" r="7" fill="#ff9b7a" opacity=".6"/>
    <path d="M-20 80 l-6 22 M24 80 l6 22" stroke="#3b2414" stroke-width="4" stroke-linecap="round"/>
  </g>`;
}
/** Huy chương hoa thị vàng có hai dải ruy băng */
function rosette(cx: number, cy: number, r: number, ribbon = '#f5b82e', ribbon2 = '#e29a12') {
  let petals = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    petals += `<circle cx="${(cx + Math.cos(a) * r * 0.92).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 0.92).toFixed(1)}" r="${(r * 0.16).toFixed(1)}" fill="#f5b82e"/>`;
  }
  return `<g>
    <path d="M${cx - r * 0.55} ${cy + r * 0.4} L${cx - r * 0.95} ${cy + r * 1.75} L${cx - r * 0.55} ${cy + r * 1.55} L${cx - r * 0.3} ${cy + r * 1.9} L${cx - r * 0.05} ${cy + r * 0.6}Z" fill="${ribbon}"/>
    <path d="M${cx + r * 0.55} ${cy + r * 0.4} L${cx + r * 0.95} ${cy + r * 1.75} L${cx + r * 0.55} ${cy + r * 1.55} L${cx + r * 0.3} ${cy + r * 1.9} L${cx + r * 0.05} ${cy + r * 0.6}Z" fill="${ribbon2}"/>
    ${petals}
    <circle cx="${cx}" cy="${cy}" r="${r * 0.9}" fill="url(#gold)"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.66}" fill="#ffd54a" stroke="#fff6cf" stroke-width="${(r * 0.05).toFixed(1)}" stroke-dasharray="${(r * 0.12).toFixed(1)} ${(r * 0.08).toFixed(1)}"/>
  </g>`;
}
/** Cành nguyệt quế hai bên tiêu đề: thân cong theo cung tròn tâm (cx, cy), lá mọc đôi dọc thân */
function laurelPair(cx: number, cy: number, R: number, c1: string, c2: string) {
  let one = `<path d="${[163, 172, 180, 190, 199].map((a, i) => `${i ? 'L' : 'M'}${(cx + R * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(cy + R * Math.sin((a * Math.PI) / 180)).toFixed(1)}`).join(' ')}" fill="none" stroke="${c1}" stroke-width="4" stroke-linecap="round"/>`;
  for (let i = 0; i < 8; i++) {
    const a = 165 + i * 4.6, r = (a * Math.PI) / 180;
    const x = cx + R * Math.cos(r), y = cy + R * Math.sin(r), tan = a + 90;
    for (const [off, c] of [[-38, c1], [38, c2]] as const) {
      const lx = x + 18 * Math.cos(((tan + off) * Math.PI) / 180), ly = y + 18 * Math.sin(((tan + off) * Math.PI) / 180);
      one += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="9" ry="22" fill="${c}" transform="rotate(${(tan + off + 90).toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})"/>`;
    }
  }
  return `<g>${one}</g><g transform="translate(${2 * cx} 0) scale(-1 1)">${one}</g>`;
}
/** Vương miện nhỏ trên tiêu đề */
function crown(cx: number, cy: number, k: number) {
  return `<g transform="translate(${cx} ${cy}) scale(${k})">
    <path d="M-60 30 L-70 -30 L-35 0 L0 -44 L35 0 L70 -30 L60 30Z" fill="url(#gold)" stroke="#b8860b" stroke-width="3" stroke-linejoin="round"/>
    <rect x="-62" y="30" width="124" height="16" rx="4" fill="#d4a72c" stroke="#b8860b" stroke-width="3"/>
    <circle cx="-70" cy="-34" r="8" fill="#f7c534"/><circle cx="0" cy="-48" r="9" fill="#f7c534"/><circle cx="70" cy="-34" r="8" fill="#f7c534"/>
    <circle cx="0" cy="12" r="7" fill="#1d4f91"/><circle cx="-34" cy="16" r="5" fill="#b3121f"/><circle cx="34" cy="16" r="5" fill="#b3121f"/>
  </g>`;
}
/** Chồng sách (góc trái dưới) */
function books(x: number, y: number, cs = ['#7a1f3d', '#1f6b4a', '#1d2a5c']) {
  const row = (dy: number, w: number, c: string, dx: number) =>
    `<rect x="${x + dx}" y="${y + dy}" width="${w}" height="34" rx="5" fill="${c}"/><rect x="${x + dx + 10}" y="${y + dy + 6}" width="${w - 20}" height="4" fill="#e9c46a" opacity=".85"/><rect x="${x + dx + w - 10}" y="${y + dy + 4}" width="6" height="26" fill="#fff8e7"/>`;
  return row(0, 190, cs[0], 14) + row(36, 210, cs[1], 0) + row(72, 200, cs[2], 8);
}
/** Cành hoa nhiều bông (góc dưới) */
function bouquet(x: number, y: number, petal: string, center: string, k = 1) {
  const leaves = [[-50, 30, -30], [40, 36, 30], [-20, 60, -60], [70, 0, 50]]
    .map(([dx, dy, r]) => `<ellipse cx="${x + dx * k}" cy="${y + dy * k}" rx="${12 * k}" ry="${30 * k}" fill="#5c9a5a" transform="rotate(${r} ${x + dx * k} ${y + dy * k})"/>`).join('');
  return leaves + [[0, 0, 34], [-58, -10, 26], [52, -22, 28], [-20, -54, 24], [30, 36, 22]]
    .map(([dx, dy, r], i) => flower(x + dx * k, y + dy * k, r * k, petal, center, i * 23)).join('');
}
/** Kệ sách mờ phía sau (góc trái) */
function shelf(x: number, y: number, tone = '#e6d6b8') {
  let s = `<g opacity=".55"><rect x="${x}" y="${y}" width="330" height="14" rx="3" fill="${tone}"/><rect x="${x}" y="${y + 170}" width="330" height="14" rx="3" fill="${tone}"/>`;
  const cs = ['#c9b18a', '#b9c7d8', '#d8b4b4', '#c4d3b7', '#e0c98f'];
  for (let i = 0; i < 9; i++) s += `<rect x="${x + 12 + i * 34}" y="${y - 96 + (i % 3) * 8}" width="26" height="${96 - (i % 3) * 8}" rx="3" fill="${cs[i % 5]}"/>`;
  for (let i = 0; i < 8; i++) s += `<rect x="${x + 20 + i * 38}" y="${y + 80 + (i % 2) * 10}" width="30" height="${90 - (i % 2) * 10}" rx="3" fill="${cs[(i + 2) % 5]}"/>`;
  return `${s}</g>`;
}
/** Hai nét kẻ mảnh + trái tim ở giữa */
function ruleHeart(cx: number, y: number, half: number, c: string) {
  return `<path d="M${cx - half} ${y} H${cx - 18} M${cx + 18} ${y} H${cx + half}" stroke="${c}" stroke-width="2"/>
    <path d="M${cx} ${y + 8} C${cx - 14} ${y - 2} ${cx - 10} ${y - 12} ${cx} ${y - 5} C${cx + 10} ${y - 12} ${cx + 14} ${y - 2} ${cx} ${y + 8}Z" fill="${c}"/>`;
}
/** Nét kẻ + quyển sách mở ở giữa */
function ruleBook(cx: number, y: number, half: number, c: string) {
  return `<path d="M${cx - half} ${y} H${cx - 30} M${cx + 30} ${y} H${cx + half}" stroke="${c}" stroke-width="2"/>
    <path d="M${cx - 20} ${y - 10} q10 -5 20 2 q10 -7 20 -2 v20 q-10 -5 -20 2 q-10 -7 -20 -2Z" fill="${c}"/>`;
}
/** Nét kẻ + bông sen nhỏ ở giữa */
function ruleLotus(cx: number, y: number, half: number, c: string) {
  return `<path d="M${cx - half} ${y} H${cx - 34} M${cx + 34} ${y} H${cx + half}" stroke="${c}" stroke-width="2"/>
    <path d="M${cx} ${y - 16} q9 10 0 22 q-9 -12 0 -22Z M${cx - 4} ${y + 6} q-16 -2 -22 -14 q14 0 22 14Z M${cx + 4} ${y + 6} q16 -2 22 -14 q-14 0 -22 14Z" fill="${c}"/>`;
}
/** Hoa văn uốn lượn dưới tên (hai cuộn + trái tim) */
function flourish(cx: number, y: number, c: string) {
  return `<g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round">
    <path d="M${cx - 230} ${y} C${cx - 170} ${y - 16} ${cx - 90} ${y + 14} ${cx - 26} ${y}"/><path d="M${cx + 230} ${y} C${cx + 170} ${y - 16} ${cx + 90} ${y + 14} ${cx + 26} ${y}"/>
    <path d="M${cx - 230} ${y} q-16 -14 -2 -22 q12 -4 10 10"/><path d="M${cx + 230} ${y} q16 -14 2 -22 q-12 -4 -10 10"/></g>
    <path d="M${cx} ${y + 10} C${cx - 16} ${y - 2} ${cx - 12} ${y - 14} ${cx} ${y - 6} C${cx + 12} ${y - 14} ${cx + 16} ${y - 2} ${cx} ${y + 10}Z" fill="${c}"/>`;
}
/** Vòng nguyệt quế vàng quanh khung ảnh */
function wreath(cx: number, cy: number, r: number) {
  let s = `<circle cx="${cx}" cy="${cy}" r="${r - 22}" fill="none" stroke="url(#gl)" stroke-width="7"/>`;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const a = ((98 + i * 11.5) * Math.PI) / 180;
      const x = cx + side * r * Math.cos(a), y = cy + r * Math.sin(a);
      const rot = side * ((98 + i * 11.5) + 90) + (side < 0 ? 180 : 0);
      s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="17" fill="${i % 2 ? '#e3c25e' : '#c9a23a'}" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
  }
  return s;
}
/** Nơ ruy băng (dưới khung ảnh) */
function bow(cx: number, cy: number, c: string) {
  return `<path d="M${cx - 8} ${cy} L${cx - 60} ${cy + 96} L${cx - 34} ${cy + 88} L${cx - 22} ${cy + 112} L${cx + 4} ${cy + 10}Z M${cx + 8} ${cy} L${cx + 60} ${cy + 96} L${cx + 34} ${cy + 88} L${cx + 22} ${cy + 112} L${cx - 4} ${cy + 10}Z" fill="${c}"/>
    <path d="M${cx} ${cy} C${cx - 40} ${cy - 46} ${cx - 104} ${cy - 30} ${cx - 92} ${cy + 6} C${cx - 82} ${cy + 36} ${cx - 30} ${cy + 22} ${cx} ${cy}Z M${cx} ${cy} C${cx + 40} ${cy - 46} ${cx + 104} ${cy - 30} ${cx + 92} ${cy + 6} C${cx + 82} ${cy + 36} ${cx + 30} ${cy + 22} ${cx} ${cy}Z" fill="${c}"/>
    <path d="M${cx} ${cy} C${cx - 30} ${cy - 28} ${cx - 76} ${cy - 20} ${cx - 72} ${cy + 2}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="5"/>
    <ellipse cx="${cx}" cy="${cy}" rx="17" ry="19" fill="${c}" stroke="#0e1535" stroke-width="2"/>`;
}
/** Ống bút chì */
function cup(x: number, y: number) {
  const pen = (dx: number, h: number, c: string, rot: number) => `<g transform="rotate(${rot} ${x + dx} ${y + 40})"><rect x="${x + dx - 6}" y="${y + 40 - h}" width="12" height="${h}" fill="${c}"/><path d="M${x + dx - 6} ${y + 40 - h} l6 -16 l6 16Z" fill="#f3d3a0"/></g>`;
  return pen(26, 110, '#2457c5', -10) + pen(44, 130, '#e2483d', 0) + pen(62, 105, '#16a34a', 9) + pen(78, 120, '#f5b82e', 15)
    + `<path d="M${x} ${y + 30} H${x + 104} L${x + 96} ${y + 140} H${x + 8}Z" fill="url(#gold)" stroke="#b8860b" stroke-width="2"/>`;
}
/** Chậu hoa vàng */
function pot(x: number, y: number) {
  return `<path d="M${x - 56} ${y - 20} H${x + 56} L${x + 44} ${y + 70} H${x - 44}Z" fill="url(#gold)" stroke="#b8860b" stroke-width="2"/><rect x="${x - 62}" y="${y - 30}" width="124" height="18" rx="5" fill="#d4a72c"/>`;
}
/** Nhành lá vàng */
function sprig(x: number, y: number, rot: number) {
  let s = `<path d="M0 0 C30 -10 70 -10 110 0" fill="none" stroke="#c9a23a" stroke-width="3"/>`;
  for (let i = 0; i < 5; i++) {
    const px = 18 + i * 20;
    s += `<ellipse cx="${px}" cy="-12" rx="6" ry="14" fill="#d9b24a" transform="rotate(40 ${px} -12)"/><ellipse cx="${px + 8}" cy="9" rx="6" ry="14" fill="#c9a23a" transform="rotate(-40 ${px + 8} 9)"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${rot})">${s}</g>`;
}
/** Con dấu huy chương vàng viền răng cưa, giữa có quyển sách */
function seal(cx: number, cy: number, r: number) {
  const p: string[] = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, rr = i % 2 ? r : r * 0.92; p.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`); }
  return `<path d="M${p.join('L')}Z" fill="url(#gold)" stroke="#b8860b" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.74}" fill="none" stroke="#fff3c4" stroke-width="3"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.66}" fill="#e8bf4a"/>
    ${laurelPair(cx, cy + r * 0.1, r * 0.48, '#a5781a', '#b8861f')}
    <path d="M${cx - 30} ${cy - 12} q15 -8 30 3 q15 -11 30 -3 v32 q-15 -8 -30 3 q-15 -11 -30 -3Z" fill="#7a1f3d"/><path d="M${cx} ${cy - 9} v32" stroke="#f9e29a" stroke-width="2"/>`;
}
/** Nền mẫu thẻ ngang dùng chung (bố cục theo thư "Vinh danh"): tên trường + nét kẻ, tiêu đề có nguyệt quế,
 *  ruy băng danh hiệu, nét kẻ dưới lời dẫn, khung / hoa văn dưới tên, khung ảnh nguyệt quế, góc lượn, sách – bút – hoa.
 *  cx: tâm khối chữ; photo: tâm khung ảnh (bên nào thì đồ trang trí sang bên kia). */
type CardArtOpts = {
  bg: [string, string, string]; deep: [string, string]; ink: string; cx: number;
  photo?: { x: number; y: number }; laurel: boolean; ribbon: boolean; frame: boolean;
  seal?: { x: number; y: number }; petal: string; books: [string, string, string];
};
function cardArt(o: CardArtOpts) {
  const right = !o.photo || o.photo.x > 707; // ảnh bên phải → sách, bút ở góc trái
  const cx = o.cx;
  const corner = `<path d="M0 0 H620 Q360 40 190 150 Q80 220 0 330Z" fill="url(#dp)"/>
      <path d="M620 0 Q362 42 192 152 Q84 222 0 332 V300 Q90 196 200 128 Q370 26 560 0Z" fill="url(#gl)"/>`;
  // ảnh bên trái: bỏ kệ sách, sách – bút (nhường chỗ nguyệt quế tiêu đề và cột ký tên); dải lượn dưới cũng lật
  const deco = right ? `${shelf(30, 250, o.bg[2])}${books(40, 812, o.books)}${cup(300, 812)}` : '';
  return svg(`<defs>${GOLD_DEFS}
      <radialGradient id="bg" cx=".55" cy=".35" r=".9"><stop offset="0" stop-color="${o.bg[0]}"/><stop offset=".6" stop-color="${o.bg[1]}"/><stop offset="1" stop-color="${o.bg[2]}"/></radialGradient>
      <linearGradient id="dp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.deep[0]}"/><stop offset="1" stop-color="${o.deep[1]}"/></linearGradient>
      <linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8861f"/><stop offset=".5" stop-color="#f9e29a"/><stop offset="1" stop-color="#c8952a"/></linearGradient>
      <linearGradient id="rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.deep[0]}"/><stop offset="1" stop-color="${o.deep[1]}"/></linearGradient></defs>
    <rect width="1414" height="1000" fill="url(#bg)"/>
    ${[[180, 160, 140], [1180, 120, 120], [420, 760, 110]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".45"/>`).join('')}
    <path d="M${right ? '470 30 H1384 V700' : '944 30 H30 V700'}" fill="none" stroke="url(#gl)" stroke-width="3"/>
    ${right ? corner : `<g transform="translate(1414 0) scale(-1 1)">${corner}</g>`}
    ${right ? deco : `<g transform="translate(1414 0) scale(-1 1)">${deco}</g>`}
    ${ruleHeart(cx, 94, 150, o.ink)}
    ${o.laurel ? `${laurelPair(cx, 235, 360, '#b8892a', '#e3c25e')}${crown(cx + 155, 112, 0.5)}` : ''}
    ${o.ribbon
      ? `<path d="M${cx - 342} 326 L${cx - 280} 326 L${cx - 298} 362 L${cx - 280} 398 L${cx - 342} 398 L${cx - 322} 362Z" fill="${o.deep[1]}"/><path d="M${cx + 342} 326 L${cx + 280} 326 L${cx + 298} 362 L${cx + 280} 398 L${cx + 342} 398 L${cx + 322} 362Z" fill="${o.deep[1]}"/>
         <path d="M${cx - 295} 318 Q${cx} 300 ${cx + 295} 318 V406 Q${cx} 388 ${cx - 295} 406Z" fill="url(#rb)" stroke="url(#gl)" stroke-width="4"/>`
      : ruleLotus(cx, 378, 170, '#c9a23a')}
    ${ruleHeart(cx, 486, 120, o.ink)}
    ${o.frame
      ? `<rect x="${cx - 320}" y="500" width="640" height="122" fill="#fff" fill-opacity=".55" stroke="url(#gl)" stroke-width="3"/><rect x="${cx - 308}" y="512" width="616" height="98" fill="none" stroke="#c9a23a" stroke-width="1.2"/>${sprig(cx - 340, 618, 160)}${sprig(cx + 340, 504, -20)}`
      : flourish(cx, 632, '#c9a23a')}
    ${o.photo ? `${wreath(o.photo.x, o.photo.y, 168)}${crown(o.photo.x, o.photo.y - 180, 0.75)}${bow(o.photo.x, o.photo.y + 166, o.deep[0])}` : ''}
    ${o.seal ? seal(o.seal.x, o.seal.y, 84) : ''}
    <g${right ? '' : ' transform="translate(1414 0) scale(-1 1)"'}><path d="M0 1000 V930 Q520 960 900 930 Q1180 905 1414 820 V1000Z" fill="url(#dp)"/>
    <path d="M0 930 Q520 960 900 930 Q1180 905 1414 820 V850 Q1180 935 900 958 Q520 988 0 958Z" fill="url(#gl)"/></g>
    ${bouquet(right ? 520 : 894, 905, o.petal, '#f5c542', 0.95)}
    ${pot(right ? 1322 : 92, 900)}${bouquet(right ? 1322 : 92, 820, o.petal, '#f5c542', 0.85)}
    ${[[cx - 190, 250], [cx + 270, 470], [cx - 230, 620], [1110, 860]].map(([x, y]) => star(x, y, 10, '#e3c25e')).join('')}`);
}
/** Thông số chữ mẫu thẻ ngang (khớp với cardArt cùng cx) */
function cardSpec(cx: number, ink: string, nameColor: string, o: { gold: boolean; headingFont: 'ball' | 'serif'; subColor: string; ribbon: boolean; frame: boolean; signX: number; nameFont?: 'hand' | 'serif' }): NonNullable<PraiseTemplate['card']> {
  const serifName = o.nameFont === 'serif';
  return {
    cx,
    school: { y: 58, size: 34, color: ink, maxW: 640 },
    heading: { y: o.headingFont === 'ball' ? 222 : 212, size: o.headingFont === 'ball' ? 150 : 120, color: nameColor, font: o.headingFont, weight: o.headingFont === 'ball' ? '400' : '700', gold: o.gold },
    sub: { y: o.ribbon ? 362 : 330, size: o.ribbon ? 36 : 38, color: o.subColor, weight: o.ribbon ? '700' : '400', spacing: o.ribbon ? 2 : 4, maxW: 520 },
    lead: { y: 448, size: 36, color: ink, weight: 'italic 600' },
    name: { y: o.frame ? 562 : 555, size: serifName ? 76 : 106, color: nameColor, font: serifName ? 'serif' : 'hand', weight: serifName ? 'italic 400' : '400', maxW: o.frame ? 580 : 680 },
    lines: { y: 684, size: 27, color: ink, wish: ink, maxW: 780 },
    sign: { x: o.signX, y: 806, w: 360, color: ink, nameFont: 'serif', nameSize: 28 },
  };
}
const GOLD_DEFS = `<radialGradient id="gold" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff2b0"/><stop offset=".55" stop-color="#f7c534"/><stop offset="1" stop-color="#d49a10"/></radialGradient>`;
function balloon(x: number, y: number, rx: number, color: string) {
  return `<path d="M${x} ${y + rx * 1.2} Q${x - 18} ${y + rx * 2.2} ${x + 6} ${y + rx * 3.2}" stroke="#b9a7c9" stroke-width="2.5" fill="none"/>
    <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 1.2}" fill="${color}" opacity=".85"/>
    <ellipse cx="${x - rx * 0.35}" cy="${y - rx * 0.45}" rx="${rx * 0.22}" ry="${rx * 0.34}" fill="#fff" opacity=".55"/>
    <path d="M${x - 7} ${y + rx * 1.22} h14 l-7 -10Z" fill="${color}"/>`;
}
const cloud = (x: number, y: number, k: number, fill: string) =>
  `<path transform="translate(${x} ${y}) scale(${k})" fill="${fill}" d="M20 60 C0 60 0 30 24 30 C26 8 60 4 70 22 C80 6 116 10 116 36 C140 36 140 60 118 60Z"/>`;
const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${LETTER_W}" height="${LETTER_H}" viewBox="0 0 ${LETTER_W} ${LETTER_H}">${body}</svg>`;

// ------------------------------------------------------------------ 4 mẫu

/** Mẫu tranh vẽ: ảnh nền + chữ đặt trong vùng trống của tranh */
type PicOpts = Pick<PraiseTemplate, 'area' | 'top' | 'bottom' | 'gap' | 'footY' | 'signW' | 'ink' | 'panel' | 'labels'> & {
  signX?: number; title: [fill: string, ring: string, size: number]; name: [fill: string, ring: string];
};
function pic(id: PraiseTemplateId, label: string, grades: number[], o: PicOpts): PraiseTemplate {
  const tag = grades.length === 5 ? 'Lớp 1 – 5' : `Lớp ${grades[0]} – ${grades[grades.length - 1]}`;
  return {
    id, label, grades, tag, style: 'Tranh vẽ', art: () => '', bg: `/praise/${id}.webp`, stickers: [],
    ink: o.ink, title: { fill: o.title[0], ring: o.title[1], size: o.title[2] }, name: { fill: o.name[0], ring: o.name[1] }, wish: o.name[0],
    top: o.top, side: 100, layout: 'fun', accent: o.ink, school: false, signX: o.signX ?? 707,
    area: o.area, bottom: o.bottom, gap: o.gap, footY: o.footY, signW: o.signW, panel: o.panel, labels: o.labels,
  };
}

// ------------------------------------------------------------------ bộ khung viền + con dấu (SVG A4 ngang 3508 × 2480)
// Khung ở public/praise/khung/<tên>.svg (bản -nhan.svg bỏ nguyệt quế cho tem nhãn vở), con dấu ở public/praise/dau/<tên>.svg.
// Con dấu đặt giữa hàng ký tên; tâm trống của dấu ghi một ngôi sao.
export type StampId = 'hoa-do' | 'hoa-navy' | 'hoa-hong' | 'nguyet-que-vang' | 'khien-hoc-duong' | 'vong-vang-kep';
/** tỉ lệ cao / rộng và tâm trống (theo tỉ lệ ảnh) của từng con dấu */
export const STAMPS: { id: StampId; label: string; aspect: number; cy: number; r: number }[] = [
  { id: 'hoa-do', label: 'Huy chương đỏ', aspect: 620 / 600, cy: 230 / 620, r: 0.15 },
  { id: 'hoa-navy', label: 'Huy chương xanh navy', aspect: 620 / 600, cy: 230 / 620, r: 0.15 },
  { id: 'hoa-hong', label: 'Huy chương hồng', aspect: 620 / 600, cy: 230 / 620, r: 0.15 },
  { id: 'nguyet-que-vang', label: 'Dấu nguyệt quế vàng', aspect: 1, cy: 0.5, r: 0.2 },
  { id: 'khien-hoc-duong', label: 'Khiên học đường', aspect: 1, cy: 0.47, r: 0.2 },
  { id: 'vong-vang-kep', label: 'Vòng vàng kép', aspect: 1, cy: 0.5, r: 0.24 },
];
export const stampSrc = (id: StampId) => `/praise/dau/${id}.svg`;

type KhungOpts = { id: PraiseTemplateId; label: string; file: string; stamp: StampId; grades: number[]; tag: string; ink: string; title: string; name: string; wish: string; accent: string; star: string };
function khung(o: KhungOpts): PraiseTemplate {
  const st = STAMPS.find((x) => x.id === o.stamp)!;
  const w = 160, x = 707 - w / 2, y = 774;
  return {
    id: o.id, style: 'Trang trọng', label: o.label, grades: o.grades, tag: o.tag, isNew: true,
    ink: o.ink, title: { fill: o.title, ring: '', size: 124 }, name: { fill: o.name, ring: '' }, wish: o.wish,
    top: 118, side: 230, layout: 'formal', accent: o.accent, cols: [330, 1084], school: true, signX: 0,
    art: () => '', bg: `/praise/khung/${o.file}.svg`,
    stickers: [{ src: stampSrc(o.stamp), x, y, w }],
    labels: [{ text: '★', x: 707, y: y + w * st.aspect * st.cy + 1, size: Math.round(w * st.r * 1.25), color: o.star, font: 'baloo' }],
  };
}

export const PRAISE_TEMPLATES: PraiseTemplate[] = [
  {
    id: 'ong-vang', style: 'Vui nhộn', label: 'Ong vàng', grades: [1, 2], tag: 'Lớp 1 – 2',
    ink: '#5a3418', title: { fill: '#5a3418', ring: '#fcd38a', size: 150 }, name: { fill: '#e04e2b', ring: '#f8c9b9' }, wish: '#e04e2b',
    top: 120, side: 90, layout: 'fun', accent: '#f5b04a', school: false, signX: 830,
    art: () => svg(`<rect width="1414" height="1000" fill="#fffaf1"/>
      <path d="M0 0 H380 C300 40 250 120 170 160 C100 200 60 280 0 300Z" fill="#f5a524"/>
      <path d="M0 0 H250 C200 40 150 60 90 110 C50 140 30 170 0 180Z" fill="#f18f1c"/>
      <path d="M1414 0 H1010 C1100 60 1200 90 1260 170 C1300 230 1360 280 1414 300Z" fill="#ffc93c"/>
      <path d="M1414 1000 H1080 C1150 940 1240 920 1300 840 C1340 790 1380 740 1414 720Z" fill="#f5a524"/>
      <path d="M0 1000 H340 C280 960 200 960 140 900 C90 850 50 800 0 790Z" fill="#ffc93c"/>
      <path d="M30 50 C80 120 0 160 40 230 C70 280 140 250 170 300" fill="none" stroke="#fff3df" stroke-width="7" stroke-linecap="round"/>
      ${[[80, 820], [1330, 120], [1300, 880], [240, 90]].map(([x, y], i) => flower(x, y, 30, i % 2 ? '#fff3b0' : '#ffd23f', '#f08a24', i * 20)).join('')}
      ${[[120, 420], [1280, 420], [200, 700], [1240, 640], [640, 60], [900, 960]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="18" fill="#efe8dc"/>`).join('')}
      ${bee(1210, 860, 1.05)}
      ${laurel(330, 862, 122, '#f5c518', '#f5a524')}<circle cx="330" cy="862" r="108" fill="#fff" stroke="#bfe6fb" stroke-width="6"/>`),
    stickers: [{ id: 'sunflower', x: 250, y: 782, w: 160 }, { id: 'butterfly', x: 1154, y: 150, w: 110, rot: 12 }],
  },
  {
    id: 'bau-troi', style: 'Vui nhộn', label: 'Bầu trời', grades: [1, 2, 3], tag: 'Lớp 1 – 3',
    ink: '#24477a', title: { fill: '#2a4a7c', ring: '#fcd38a', size: 150 }, name: { fill: '#e04e2b', ring: '#bfe6fb' }, wish: '#e04e2b',
    top: 100, side: 230, layout: 'fun', accent: '#f5b04a', school: false, signX: 860,
    art: () => svg(`<rect width="1414" height="1000" fill="#b6e3f5"/>
      <rect x="22" y="48" width="1370" height="904" fill="#fff9ef"/>
      <path d="M1414 0 H1250 C1230 80 1240 170 1300 210 C1350 240 1390 230 1414 228Z" fill="#4a9be0"/>
      <path d="M0 0 C40 40 110 30 130 90 C150 150 90 180 40 170 C10 160 0 140 0 120Z" fill="none" stroke="#ec6a5e" stroke-width="22" stroke-linecap="round"/>
      <path d="M0 1000 V760 C60 760 100 820 100 880 C100 940 70 980 110 1000Z" fill="#e8904a"/>
      <path d="M1414 1000 C1330 1000 1300 940 1320 890 C1340 840 1400 840 1414 860Z" fill="none" stroke="#1f4f99" stroke-width="22" stroke-linecap="round"/>
      ${cloud(820, 70, 1.6, '#cdeefb')}${star(860, 120, 20, '#ffc83d', 10)}${star(940, 170, 14, '#ffc83d')}${star(1320, 90, 12, '#fff')}${star(1350, 150, 9, '#fff')}
      ${[0, 1, 2, 3, 4].map((i) => star(470 + i * 60, 62, 14, '#f5b82e')).join('')}
      ${trophy(250, 750, 1)}`),
    stickers: [{ id: 'rocket', x: 1190, y: 250, w: 170, rot: 14 }, { id: 'planet', x: 1205, y: 520, w: 140 }],
  },
  {
    id: 'vuon-hoa', style: 'Vui nhộn', label: 'Vườn hoa', grades: [2, 3, 4], tag: 'Lớp 2 – 4',
    ink: '#1e4a8f', title: { fill: '#11649a', ring: '#fcd38a', size: 128 }, name: { fill: '#e04e2b', ring: '#bfe6fb' }, wish: '#e04e2b',
    top: 150, side: 220, layout: 'fun', accent: '#f5b04a', school: true, signX: 860,
    art: () => svg(`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde7d9"/><stop offset=".4" stop-color="#e3f1f8"/><stop offset=".7" stop-color="#fff4d6"/><stop offset="1" stop-color="#e9f4fb"/></linearGradient></defs>
      <rect width="1414" height="1000" fill="url(#g)"/>
      <path d="M0 520 L560 0 H700 L0 650Z" fill="#cfe6f6" opacity=".7"/>
      <path d="M800 1000 L1414 380 V520 L940 1000Z" fill="#fde2b0" opacity=".6"/>
      <rect x="70" y="40" width="1280" height="920" rx="22" fill="#fbfdff" fill-opacity=".72" stroke="#3f78a8" stroke-width="7"/>
      ${[[60, 90, 34], [120, 180, 26], [40, 300, 30], [150, 40, 22]].map(([x, y, r], i) => flower(x, y, r, i % 2 ? '#8fc4ef' : '#f8b331', '#e0861b', i * 30)).join('')}
      ${[[1350, 880, 38], [1270, 960, 28], [1380, 740, 26], [1200, 920, 22]].map(([x, y, r], i) => flower(x, y, r, i % 2 ? '#8fc4ef' : '#f8b331', '#e0861b', i * 25)).join('')}
      <path d="M90 60 C140 140 120 260 70 330 M120 120 c30 10 40 30 40 50 M80 230 c30 -10 50 0 60 20" stroke="#4f9a5a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M1330 940 C1290 860 1300 760 1360 700 M1310 820 c-30 -10 -40 -30 -40 -50" stroke="#4f9a5a" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${trophy(255, 760, 0.8)}`),
    stickers: [{ id: 'rainbow', x: 1109, y: 80, w: 210 }, { id: 'balloon', x: 1195, y: 470, w: 100 }],
  },
  {
    id: 'huy-chuong', style: 'Vui nhộn', label: 'Huy chương', grades: [4, 5], tag: 'Lớp 4 – 5',
    ink: '#1d2f5a', title: { fill: '#1d2f5a', ring: '#f3d27a', size: 128 }, name: { fill: '#b8321f', ring: '#f6e3b0' }, wish: '#e04e2b',
    top: 140, side: 200, layout: 'fun', accent: '#f5b04a', school: true, signX: 900,
    art: () => svg(`<rect width="1414" height="1000" fill="#1d2f5a"/>
      <rect x="30" y="30" width="1354" height="940" fill="#fffdf6"/>
      <rect x="52" y="52" width="1310" height="896" fill="none" stroke="#c9a23a" stroke-width="5"/>
      <rect x="66" y="66" width="1282" height="868" fill="none" stroke="#c9a23a" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
      ${[[52, 52], [1362, 52], [52, 948], [1362, 948]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(45)"><rect x="-16" y="-16" width="32" height="32" fill="#c9a23a"/><rect x="-8" y="-8" width="16" height="16" fill="#1d2f5a"/></g>`).join('')}
      <g transform="translate(250 815) scale(.82)">
        <path d="M-40 -10 L-70 130 L-30 110 L-10 150 L10 0Z" fill="#2f6fed"/><path d="M40 -10 L70 130 L30 110 L10 150 L-10 0Z" fill="#e2483d"/>
        <circle r="78" fill="#f5c542" stroke="#b8862a" stroke-width="6"/><circle r="60" fill="#ffd96a" stroke="#c9a23a" stroke-width="3" stroke-dasharray="6 6"/>
        ${star(0, 0, 40, '#fff6cf')}
      </g>
      ${laurel(250, 806, 98, '#c9a23a', '#ad8526')}`),
    stickers: [{ id: 'crown', x: 1139, y: 95, w: 170 }, { id: 'lucky', x: 1220, y: 520, w: 100 }],
  },
  // ---------------------------------------------------------------- kiểu trang trọng (chữ căn giữa, tên viết tay)
  {
    id: 'do-vang', style: 'Trang trọng', label: 'Đỏ vàng', grades: [3, 4, 5], tag: 'Lớp 3 – 5',
    ink: '#3a2a20', title: { fill: '#a3141b', ring: '', size: 128 }, name: { fill: '#2b1d16', ring: '' }, wish: '#a3141b',
    top: 100, side: 215, layout: 'formal', accent: '#c9a23a', cols: [330, 1000], school: true, signX: 0,
    art: () => svg(`<defs>${GOLD_DEFS}
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f4e6cb"/></linearGradient>
        <linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4142c"/><stop offset="1" stop-color="#7a0a12"/></linearGradient>
        <linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#d9b04a"/><stop offset="1" stop-color="#fbe7a6"/></linearGradient></defs>
      <rect width="1414" height="1000" fill="url(#bg)"/>
      <rect x="58" y="58" width="1298" height="884" fill="none" stroke="#a3141b" stroke-width="4"/>
      <rect x="74" y="74" width="1266" height="852" fill="none" stroke="#a3141b" stroke-width="1.5"/>
      <path d="M0 0 H340 Q250 40 190 110 Q120 190 0 270Z" fill="url(#red)"/>
      <path d="M340 0 Q252 42 192 112 Q150 162 118 236 Q232 176 302 94 Q336 52 340 0Z" fill="url(#gl)"/>
      <path d="M560 1000 Q960 950 1180 900 Q1330 862 1414 760 V1000Z" fill="url(#gl)"/>
      <path d="M640 1000 Q1000 962 1200 918 Q1340 884 1414 800 V1000Z" fill="url(#red)"/>
      <path d="M900 1000 Q1150 975 1300 935 Q1380 910 1414 880 V1000Z" fill="#7a0a12"/>
      ${rosette(1190, 160, 66, '#b3121f', '#8e0c16')}`),
    stickers: [],
  },
  {
    id: 'pastel', style: 'Trang trọng', label: 'Hoa pastel', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5',
    ink: '#1d3f6e', title: { fill: '#c0161b', ring: '', size: 128 }, name: { fill: '#1d4f91', ring: '' }, wish: '#b3261e',
    top: 96, side: 215, layout: 'formal', accent: '#4a86b5', cols: [320, 1094], school: true, signX: 0,
    art: () => svg(`<defs>${GOLD_DEFS}</defs>
      <rect width="1414" height="1000" fill="#eef5fb"/>
      <path d="M0 330 L420 0 H600 L0 470Z" fill="#d6ecf8"/><path d="M0 760 L760 0 H860 L0 860Z" fill="#fde3cf" opacity=".8"/>
      <path d="M560 1000 L1414 210 V360 L760 1000Z" fill="#fff1c9" opacity=".9"/><path d="M1000 1000 L1414 620 V760 L1160 1000Z" fill="#d6ecf8"/>
      <rect x="60" y="48" width="1294" height="904" rx="16" fill="#fbfdff" fill-opacity=".8" stroke="#4a86b5" stroke-width="6"/>
      ${[[70, 80, 40, 1], [150, 30, 28, 0], [40, 200, 30, 0], [130, 150, 22, 1], [60, 330, 26, 1]].map(([x, y, r, b], i) => flower(x, y, r, b ? '#8fc4ef' : '#f8b331', '#e0861b', i * 30)).join('')}
      ${[[1344, 80, 40, 0], [1264, 30, 28, 1], [1374, 200, 30, 1], [1284, 150, 22, 0], [1354, 330, 26, 0]].map(([x, y, r, b], i) => flower(x, y, r, b ? '#8fc4ef' : '#f8b331', '#e0861b', i * 25)).join('')}
      <path d="M20 40 C90 120 60 260 110 360 M180 20 C150 90 170 160 120 230" stroke="#4f9a5a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M1394 40 C1324 120 1354 260 1304 360 M1234 20 C1264 90 1244 160 1294 230" stroke="#4f9a5a" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${rosette(707, 845, 56)}`),
    stickers: [{ id: 'butterfly', x: 90, y: 520, w: 110, rot: -10 }, { id: 'sunflower', x: 1205, y: 430, w: 120 }],
  },
  {
    id: 'vien-vang', style: 'Trang trọng', label: 'Viền vàng', grades: [3, 4, 5], tag: 'Lớp 3 – 5',
    ink: '#4a3d2e', title: { fill: '#9a2b2b', ring: '', size: 128 }, name: { fill: '#8e1c1c', ring: '' }, wish: '#b3261e',
    top: 110, side: 215, layout: 'formal', accent: '#c9a23a', cols: [320, 1094], school: true, signX: 0,
    art: () => svg(`<defs>${GOLD_DEFS}</defs>
      <rect width="1414" height="1000" fill="#ffffff"/>
      <path d="M0 0 H200 L0 130Z" fill="#2b3150"/><path d="M1414 0 H1214 L1414 130Z" fill="#2b3150"/>
      <path d="M0 1000 V880 Q330 960 640 1000Z" fill="#2b3150"/><path d="M1414 1000 V880 Q1084 960 774 1000Z" fill="#2b3150"/>
      <path d="M0 1000 V930 Q300 985 520 1000Z" fill="#f5b82e"/><path d="M1414 1000 V930 Q1114 985 894 1000Z" fill="#f5b82e"/>
      <rect x="70" y="58" width="1274" height="872" fill="none" stroke="#c9a23a" stroke-width="4"/>
      <rect x="86" y="74" width="1242" height="840" fill="none" stroke="#c9a23a" stroke-width="1.5"/>
      ${[[70, 58], [1344, 58], [70, 930], [1344, 930]].map(([x, y]) => `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" fill="#fff" stroke="#c9a23a" stroke-width="3" transform="rotate(45 ${x} ${y})"/>`).join('')}
      <path d="M20 150 Q260 60 520 18" stroke="#2b3150" stroke-width="3" fill="none"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const t = (i + 0.5) / 8, x = (1 - t) * (1 - t) * 20 + 2 * (1 - t) * t * 260 + t * t * 520, y = (1 - t) * (1 - t) * 150 + 2 * (1 - t) * t * 60 + t * t * 18;
        const c = ['#e2483d', '#2f6fed', '#f5b82e', '#1f9d6b'][i % 4];
        return `<path d="M${(x - 24).toFixed(1)} ${(y - 4).toFixed(1)} L${(x + 24).toFixed(1)} ${(y - 4).toFixed(1)} L${x.toFixed(1)} ${(y + 52).toFixed(1)}Z" fill="${c}" transform="rotate(${(-22 + i * 3).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>${star(x, y + 14, 8, '#fff')}`;
      }).join('')}
      <path d="M560 236 H660 M754 236 H854" stroke="#c9a23a" stroke-width="3"/>
      ${rosette(707, 840, 58)}`),
    stickers: [{ id: 'apple', x: 110, y: 690, w: 110 }, { id: 'kite', x: 1170, y: 150, w: 150, rot: 10 }],
  },
  {
    id: 'bong-bay', style: 'Trang trọng', label: 'Bóng bay', grades: [1, 2, 3], tag: 'Lớp 1 – 3',
    ink: '#1d3f6e', title: { fill: '#c0161b', ring: '', size: 128 }, name: { fill: '#1d4f91', ring: '' }, wish: '#b3261e',
    top: 96, side: 215, layout: 'formal', accent: '#4a86b5', cols: [320, 1094], school: true, signX: 0,
    art: () => svg(`<defs>${GOLD_DEFS}</defs>
      <rect width="1414" height="1000" fill="#ffffff"/>
      <path d="M760 0 H1414 V120 Q1250 160 1120 120 Q980 80 760 0Z" fill="#fff1a8"/>
      <path d="M1340 140 H1414 V1000 H1340Z" fill="#e6dcf5"/>
      <path d="M0 640 Q160 560 330 620 Q520 690 560 1000 H0Z" fill="#cfe3f5"/>
      <path d="M560 1000 Q700 780 960 820 Q1180 850 1414 760 V1000Z" fill="#d9f0d9"/>
      <path d="M50 52 H170 L150 72 H72 V150 L50 172Z" fill="#f59a2e"/><path d="M50 948 H170 L150 928 H72 V850 L50 828Z" fill="#f59a2e"/>
      ${[0, 1, 2, 3, 4].map((i) => star(170 + i * 42, 160, 14, '#f5a524')).join('')}
      ${balloon(1180, 110, 50, '#f9a8c9')}${balloon(1260, 80, 46, '#a8d8f9')}${balloon(1330, 150, 44, '#c9b5f5')}${balloon(1220, 200, 48, '#fbe38a')}${balloon(1300, 250, 42, '#ffb3a7')}
      ${rosette(707, 845, 56)}`),
    stickers: [{ id: 'dino', x: 70, y: 330, w: 150 }, { id: 'turtle', x: 1180, y: 600, w: 150 }],
  },
  {
    id: 'song-xanh', style: 'Trang trọng', label: 'Sóng xanh', grades: [2, 3, 4, 5], tag: 'Lớp 2 – 5',
    ink: '#2a3f6e', title: { fill: '#c0161b', ring: '', size: 128 }, name: { fill: '#1d4f91', ring: '' }, wish: '#b3261e',
    top: 100, side: 215, layout: 'formal', accent: '#3b8fd0', cols: [320, 1094], school: true, signX: 0,
    art: () => svg(`<defs>${GOLD_DEFS}</defs>
      <rect width="1414" height="1000" fill="#ffffff"/>
      ${[[300, 160, 60, '#fde6a8'], [1060, 160, 70, '#f8c9d0'], [250, 520, 90, '#fde6a8'], [1180, 470, 55, '#cfe3f5'], [420, 320, 50, '#f8c9d0'], [980, 640, 80, '#cfe3f5'], [1260, 760, 70, '#f8c9d0'], [520, 900, 40, '#cfe3f5']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".45"/>`).join('')}
      <rect x="50" y="44" width="1314" height="912" fill="none" stroke="#2a3f7a" stroke-width="3"/>
      <path d="M760 0 H1414 V270 Q1270 120 1080 92 Q900 66 760 0Z" fill="#2a3f7a"/>
      <path d="M900 0 H1414 V200 Q1280 80 1110 52 Q990 34 900 0Z" fill="#3bb0c0"/>
      <path d="M0 860 Q220 930 470 965 Q560 980 620 1000 H0Z" fill="#2a3f7a"/>
      <path d="M0 910 Q180 965 380 985 Q440 992 480 1000 H0Z" fill="#3bb0c0"/>
      ${rosette(150, 150, 62)}`),
    stickers: [{ id: 'whale', x: 1190, y: 330, w: 150 }, { id: 'goldfish', x: 80, y: 560, w: 120 }],
  },

  // ------------------------------------------------------------------ mẫu mới 12/2026, kiểu thẻ ngang: Vinh danh (navy – vàng), Hồng đô
  {
    id: 'vinh-danh', style: 'Trang trọng', label: 'Vinh danh', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    heading: 'Vinh danh', sub: { text: 'HỌC SINH TIÊU BIỂU', color: '#f6d77a' },
    slot: { on: true, empty: 'frame', x: 1236, y: 540, size: 250, border: '#d4a72c', bw: 10 },
    ink: '#1d2a5c', title: { fill: '#b07b16', ring: '', size: 150 }, name: { fill: '#b3121f', ring: '' }, wish: '#1d2a5c',
    top: 0, side: 0, layout: 'card', accent: '#c9a23a', school: true, signX: 0,
    card: {
      cx: 750,
      school: { y: 58, size: 34, color: '#1d2a5c', maxW: 640 },
      heading: { y: 222, size: 150, color: '#b07b16', font: 'ball', weight: '400', gold: true },
      sub: { y: 362, size: 36, color: '#f6d77a', weight: '700', spacing: 2, maxW: 500 },
      lead: { y: 448, size: 36, color: '#1d2a5c', weight: 'italic 600' },
      name: { y: 555, size: 112, color: '#b3121f', font: 'hand', weight: '400', maxW: 680 },
      lines: { y: 684, size: 27, color: '#1d2a5c', wish: '#1d2a5c', maxW: 780 },
      sign: { x: 960, y: 806, w: 360, color: '#1d2a5c', nameFont: 'serif', nameSize: 28 },
    },
    art: () => svg(`<defs>${GOLD_DEFS}
        <radialGradient id="bg" cx=".55" cy=".35" r=".9"><stop offset="0" stop-color="#fffdf7"/><stop offset=".6" stop-color="#fbf3e3"/><stop offset="1" stop-color="#efe0c3"/></radialGradient>
        <linearGradient id="nv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c3f86"/><stop offset="1" stop-color="#121a42"/></linearGradient>
        <linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8861f"/><stop offset=".5" stop-color="#f9e29a"/><stop offset="1" stop-color="#c8952a"/></linearGradient>
        <linearGradient id="rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3f86"/><stop offset="1" stop-color="#16204f"/></linearGradient></defs>
      <rect width="1414" height="1000" fill="url(#bg)"/>
      ${[[180, 160, 140], [1180, 120, 120], [420, 760, 110]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".45"/>`).join('')}
      ${shelf(30, 250)}
      <path d="M470 30 H1384 V700" fill="none" stroke="url(#gl)" stroke-width="3"/>
      <path d="M0 0 H620 Q360 40 190 150 Q80 220 0 330Z" fill="url(#nv)"/>
      <path d="M620 0 Q362 42 192 152 Q84 222 0 332 V300 Q90 196 200 128 Q370 26 560 0Z" fill="url(#gl)"/>
      <path d="M0 380 Q60 300 160 236 Q90 320 0 420Z" fill="url(#gl)" opacity=".9"/>
      ${ruleHeart(750, 94, 150, '#1d2a5c')}
      ${laurelPair(750, 235, 360, '#b8892a', '#e3c25e')}
      ${crown(905, 112, 0.5)}
      <path d="M408 326 L470 326 L452 362 L470 398 L408 398 L428 362Z" fill="#121a42"/><path d="M1092 326 L1030 326 L1048 362 L1030 398 L1092 398 L1072 362Z" fill="#121a42"/>
      <path d="M455 318 Q750 300 1045 318 V406 Q750 388 455 406Z" fill="url(#rb)" stroke="url(#gl)" stroke-width="4"/>
      ${ruleHeart(750, 486, 120, '#1d2a5c')}
      ${flourish(750, 632, '#c9a23a')}
      ${wreath(1236, 540, 168)}
      ${crown(1236, 360, 0.75)}
      ${bow(1236, 706, '#1d2a5c')}
      <path d="M0 1000 V930 Q520 960 900 930 Q1180 905 1414 820 V1000Z" fill="url(#nv)"/>
      <path d="M0 930 Q520 960 900 930 Q1180 905 1414 820 V850 Q1180 935 900 958 Q520 988 0 958Z" fill="url(#gl)"/>
      ${books(40, 812)}
      ${cup(300, 812)}
      ${bouquet(520, 905, '#ffffff', '#f5c542', 0.95)}
      ${pot(1322, 900)}
      ${bouquet(1322, 820, '#ffffff', '#f5c542', 0.85)}
      ${[[560, 250], [1020, 470], [520, 620], [1110, 860]].map(([x, y]) => star(x, y, 10, '#e3c25e')).join('')}`),
    stickers: [],
  },
  {
    id: 'hong-do', style: 'Trang trọng', label: 'Hồng đô', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    sub: { text: 'HỌC SINH TIÊU BIỂU', color: '#7a1f3d' },
    slot: { x: 1210, y: 560, size: 220, border: '#d4a72c', bw: 8 },
    ink: '#4a2a35', title: { fill: '#7a1f3d', ring: '', size: 138 }, name: { fill: '#7a1f3d', ring: '' }, wish: '#8a3b12',
    top: 0, side: 0, layout: 'card', accent: '#c9a23a', school: true, signX: 0,
    card: {
      cx: 790,
      school: { y: 66, size: 30, color: '#7a1f3d', maxW: 640 },
      heading: { y: 200, size: 118, color: '#7a1f3d', font: 'serif', weight: '700' },
      sub: { y: 330, size: 40, color: '#7a1f3d', weight: '400', spacing: 4, maxW: 560 },
      lead: { y: 440, size: 42, color: '#4a2a35', weight: '400' },
      name: { y: 538, size: 82, color: '#7a1f3d', font: 'serif', weight: 'italic 400', maxW: 580 },
      lines: { y: 668, size: 27, color: '#8a3b12', wish: '#8a3b12', maxW: 780 },
      sign: { x: 1090, y: 836, w: 380, color: '#4a2a35', nameFont: 'serif', nameSize: 32 },
    },
    art: () => svg(`<defs>${GOLD_DEFS}
        <radialGradient id="bg" cx=".55" cy=".4" r=".9"><stop offset="0" stop-color="#fffafb"/><stop offset=".65" stop-color="#fbeef1"/><stop offset="1" stop-color="#f3d9e0"/></radialGradient>
        <linearGradient id="bd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b2c50"/><stop offset="1" stop-color="#5e1730"/></linearGradient>
        <linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8861f"/><stop offset=".5" stop-color="#f9e29a"/><stop offset="1" stop-color="#c8952a"/></linearGradient></defs>
      <rect width="1414" height="1000" fill="url(#bg)"/>
      ${[[200, 180, 160], [640, 120, 90], [300, 640, 130]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".5"/>`).join('')}
      ${shelf(30, 230, '#e8c3cd')}
      <rect x="28" y="28" width="1358" height="944" fill="none" stroke="url(#gl)" stroke-width="3"/>
      <rect x="40" y="40" width="1334" height="920" fill="none" stroke="url(#gl)" stroke-width="1.2"/>
      ${ruleBook(790, 106, 170, '#7a1f3d')}
      <path d="M520 278 H1060" stroke="url(#gl)" stroke-width="3"/>
      ${ruleLotus(790, 378, 170, '#c9a23a')}
      <rect x="470" y="470" width="640" height="136" fill="#fff" fill-opacity=".55" stroke="url(#gl)" stroke-width="3"/>
      <rect x="482" y="482" width="616" height="112" fill="none" stroke="#c9a23a" stroke-width="1.2"/>
      ${sprig(476, 604, 160)}${sprig(1104, 472, -20)}
      ${ruleLotus(790, 764, 120, '#c9a23a')}
      <path d="M1000 0 H1150 L1414 300 V470Z" fill="url(#bd)"/>
      <path d="M1150 0 H1186 L1414 258 V300Z" fill="url(#gl)"/>
      <path d="M965 0 H1000 L1414 470 V510Z" fill="url(#gl)"/>
      <path d="M1222 230 L1196 380 L1236 352 L1258 392 L1270 236Z" fill="#7a1f3d"/><path d="M1302 230 L1324 380 L1286 352 L1262 392 L1252 236Z" fill="#5e1730"/>
      ${seal(1262, 168, 92)}
      <path d="M1414 850 Q1340 930 1200 968 Q1120 988 1040 1000 H1414Z" fill="url(#bd)"/>
      <path d="M1414 822 Q1330 912 1190 952 Q1100 978 1010 1000 H1046 Q1130 986 1206 966 Q1346 926 1414 852Z" fill="url(#gl)"/>
      ${sprig(1330, 690, 200)}
      ${books(40, 838, ['#c45c7c', '#f2c9d4', '#9b2c50'])}
      ${cup(296, 840)}
      ${bouquet(120, 760, '#f4a7bb', '#f5c542', 1.15)}
      ${bouquet(210, 690, '#ffffff', '#f5c542', 0.9)}
      ${[[150, 120], [1320, 640], [640, 930], [420, 300]].map(([x, y]) => star(x, y, 9, '#e3c25e')).join('')}`),
    stickers: [],
  },
  // thẻ ngang cùng bố cục, khác màu / vị trí ảnh (12/2026)
  {
    id: 'ngoc-bich', style: 'Trang trọng', label: 'Ngọc bích', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    heading: 'Vinh danh', sub: { text: 'HỌC SINH XUẤT SẮC', color: '#f6d77a' },
    slot: { on: true, empty: 'frame', x: 178, y: 540, size: 250, border: '#d4a72c', bw: 10 },
    ink: '#0f4c4f', title: { fill: '#b07b16', ring: '', size: 150 }, name: { fill: '#b3121f', ring: '' }, wish: '#0f4c4f',
    top: 0, side: 0, layout: 'card', accent: '#c9a23a', school: true, signX: 0,
    card: cardSpec(800, '#0f4c4f', '#b3121f', { gold: true, headingFont: 'ball', subColor: '#f6d77a', ribbon: true, frame: false, signX: 1150 }),
    art: () => cardArt({ bg: ['#fbfffd', '#eef8f4', '#d8ece6'], deep: ['#167a7e', '#0b3f44'], ink: '#0f4c4f', cx: 800, photo: { x: 178, y: 540 }, laurel: true, ribbon: true, frame: false, petal: '#ffffff', books: ['#167a7e', '#c9a23a', '#7a1f3d'] }),
    stickers: [],
  },
  {
    id: 'tim-oai', style: 'Trang trọng', label: 'Tím oải hương', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    sub: { text: 'HỌC SINH TIÊU BIỂU', color: '#4c2a7a' },
    slot: { x: 1210, y: 560, size: 220, border: '#d4a72c', bw: 8 },
    ink: '#3b2560', title: { fill: '#4c2a7a', ring: '', size: 120 }, name: { fill: '#4c2a7a', ring: '' }, wish: '#3b2560',
    top: 0, side: 0, layout: 'card', accent: '#c9a23a', school: true, signX: 0,
    card: cardSpec(760, '#3b2560', '#4c2a7a', { gold: false, headingFont: 'serif', subColor: '#4c2a7a', ribbon: false, frame: true, signX: 1060, nameFont: 'serif' }),
    art: () => cardArt({ bg: ['#fdfbff', '#f3eefb', '#e3d8f3'], deep: ['#6d4bb0', '#3b2560'], ink: '#3b2560', cx: 760, laurel: false, ribbon: false, frame: true, seal: { x: 1250, y: 170 }, petal: '#d8c7f2', books: ['#6d4bb0', '#e3d8f3', '#3b2560'] }),
    stickers: [],
  },
  {
    id: 'la-xanh', style: 'Trang trọng', label: 'Lá xanh', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    heading: 'Thư khen', sub: { text: 'BÉ CHĂM NGOAN', color: '#fff3c4' },
    slot: { on: true, empty: 'frame', x: 1236, y: 540, size: 250, border: '#d4a72c', bw: 10 },
    ink: '#1f4d33', title: { fill: '#b07b16', ring: '', size: 150 }, name: { fill: '#c2410c', ring: '' }, wish: '#1f4d33',
    top: 0, side: 0, layout: 'card', accent: '#c9a23a', school: true, signX: 0,
    card: cardSpec(750, '#1f4d33', '#c2410c', { gold: true, headingFont: 'ball', subColor: '#fff3c4', ribbon: true, frame: false, signX: 960 }),
    art: () => cardArt({ bg: ['#fffef6', '#f4f8e6', '#e2eccb'], deep: ['#2f7d4f', '#17432a'], ink: '#1f4d33', cx: 750, photo: { x: 1236, y: 540 }, laurel: true, ribbon: true, frame: false, petal: '#ffd24a', books: ['#2f7d4f', '#f5b82e', '#c2410c'] }),
    stickers: [],
  },
  // ------------------------------------------------------------------ bộ mẫu bản sắc EduChain Kids
  {
    id: 'milo-mat-xich', style: 'Vui nhộn', label: 'Milo & Mắt xích', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    ink: '#1e3a8a', title: { fill: '#2457c5', ring: '#ffffff', size: 142 }, name: { fill: '#e8590c', ring: '#fff3d1' }, wish: '#1e3a8a',
    top: 108, side: 130, layout: 'fun', accent: '#2457c5', school: true, signX: 880,
    labels: [{ text: 'EduChain Kids', x: 707, y: 954, size: 22, color: '#2457c5', font: 'baloo' }],
    art: () => svg(`<defs>
        <pattern id="ec-grid" width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M36 0H0V36" fill="none" stroke="#dbeafe" stroke-width="1.4"/>
        </pattern>
      </defs>
      <rect width="1414" height="1000" fill="#f4f8ff"/>
      <rect width="1414" height="1000" fill="url(#ec-grid)"/>
      <line x1="92" y1="0" x2="92" y2="1000" stroke="#fda4af" stroke-width="3" opacity=".7"/>
      <rect x="28" y="28" width="1358" height="944" rx="34" fill="none" stroke="#2457c5" stroke-width="6"/>
      <rect x="44" y="44" width="1326" height="912" rx="26" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="14 10"/>
      <path d="M0 0 H1414 V64 Q1060 92 707 72 Q354 52 0 76Z" fill="#2457c5" opacity=".1"/>
      <g fill="none" stroke="#2457c5" stroke-width="5" opacity=".32">
        <rect x="120" y="64" width="44" height="22" rx="11"/><rect x="152" y="64" width="44" height="22" rx="11"/><rect x="184" y="64" width="44" height="22" rx="11"/>
        <rect x="1186" y="64" width="44" height="22" rx="11"/><rect x="1218" y="64" width="44" height="22" rx="11"/><rect x="1250" y="64" width="44" height="22" rx="11"/>
      </g>
      ${star(140, 180, 18, '#f59e0b', 12)}${star(1270, 180, 18, '#f59e0b', -12)}${star(1240, 390, 12, '#60a5fa', 20)}`),
    stickers: [
      { src: '/brand/milo.webp', x: 140, y: 745, w: 220, rot: -4 },
      { id: 'lucky', x: 1210, y: 245, w: 115, rot: 10 },
      { src: '/brand/logo-mark-print.png', x: 1205, y: 780, w: 120 },
    ],
  },
  {
    id: 'cay-tri-thuc', style: 'Vui nhộn', label: 'Cây tri thức', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    ink: '#14532d', title: { fill: '#15803d', ring: '#fef3c7', size: 142 }, name: { fill: '#c2410c', ring: '#ffedd5' }, wish: '#166534',
    top: 105, side: 130, layout: 'fun', accent: '#16a34a', school: true, signX: 870,
    labels: [{ text: 'Mỗi ngày một mắt xích', x: 707, y: 954, size: 22, color: '#15803d', font: 'baloo' }],
    art: () => svg(`<rect width="1414" height="1000" fill="#f7fcf7"/>
      <path d="M0 1000 V830 Q350 780 707 840 Q1064 900 1414 820 V1000Z" fill="#dcfce7"/>
      <path d="M0 0 H310 C250 90 160 140 0 180Z" fill="#bbf7d0"/>
      <path d="M1414 0 H1104 C1164 90 1254 140 1414 180Z" fill="#fef08a"/>
      <rect x="30" y="30" width="1354" height="940" rx="34" fill="none" stroke="#16a34a" stroke-width="5"/>
      <rect x="46" y="46" width="1322" height="908" rx="26" fill="none" stroke="#eab308" stroke-width="2.5"/>
      ${flower(120, 120, 34, '#fde047', '#f59e0b', 15)}${flower(1294, 120, 34, '#86efac', '#16a34a', -15)}
      ${star(220, 250, 14, '#f59e0b')}${star(1190, 260, 14, '#22c55e')}`),
    stickers: [
      { id: 'tree', x: 145, y: 745, w: 200 },
      { src: '/brand/milo-artist.webp', x: 1185, y: 730, w: 185, rot: 4 },
      { id: 'sunflower', x: 1205, y: 210, w: 125, rot: 8 },
    ],
  },
  {
    id: 'cu-vang-educhain', style: 'Trang trọng', label: 'Vinh danh Cú Vàng', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    heading: 'Vinh danh', sub: { text: 'HUY HIỆU CÚ VÀNG · EDUCHAIN KIDS', color: '#fef3c7' },
    slot: { on: true, empty: 'frame', x: 178, y: 540, size: 250, border: '#d4a72c', bw: 10 },
    ink: '#1e3a8a', title: { fill: '#b07b16', ring: '', size: 150 }, name: { fill: '#2457c5', ring: '' }, wish: '#1e3a8a',
    top: 0, side: 0, layout: 'card', accent: '#c9a23a', school: true, signX: 0,
    card: cardSpec(800, '#1e3a8a', '#2457c5', { gold: true, headingFont: 'ball', subColor: '#fef3c7', ribbon: true, frame: false, signX: 1150 }),
    art: () => cardArt({ bg: ['#ffffff', '#f4f8ff', '#dbeafe'], deep: ['#2457c5', '#1e3a8a'], ink: '#1e3a8a', cx: 800, photo: { x: 178, y: 540 }, laurel: true, ribbon: true, frame: false, petal: '#fde047', books: ['#2457c5', '#f59e0b', '#16a34a'] }),
    stickers: [
      { src: '/brand/milo-professor.webp', x: 1235, y: 140, w: 130 },
    ],
  },
  {
    id: 'vinh-danh-xanh-vang', style: 'Trang trọng', label: 'Vinh danh Xanh Vàng', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', isNew: true,
    heading: 'VINH DANH', sub: { text: 'HỌC SINH TIÊU BIỂU THÁNG', color: '#1e293b' },
    slot: { on: true, empty: 'frame', x: 1200, y: 540, size: 245, border: '#d4a72c', bw: 10 },
    ink: '#0f2a6e', title: { fill: '#0f2a6e', ring: '', size: 120 }, name: { fill: '#0f2a6e', ring: '' }, wish: '#1e293b',
    top: 0, side: 0, layout: 'card', accent: '#d4a72c', school: true, signX: 0,
    card: cardSpec(685, '#0f2a6e', '#0f2a6e', { gold: false, headingFont: 'serif', subColor: '#1e293b', ribbon: true, frame: false, signX: 980 }),
    art: () => svg(`<defs>
        ${GOLD_DEFS}
        <linearGradient id="vd-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f8fafc"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>
        <linearGradient id="vd-nv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e40af"/><stop offset="1" stop-color="#0f235c"/></linearGradient>
        <linearGradient id="vd-gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3d678"/><stop offset=".5" stop-color="#fff2b0"/><stop offset="1" stop-color="#c99a28"/></linearGradient>
      </defs>
      <rect width="1414" height="1000" fill="url(#vd-bg)"/>
      <path d="M0 0 H340 Q210 56 0 118Z" fill="url(#vd-nv)"/>
      <path d="M0 118 Q210 56 340 0 H376 Q220 74 0 140Z" fill="url(#vd-gl)"/>
      <path d="M1200 0 H1380 V230 L1290 192 L1200 230Z" fill="url(#vd-nv)" stroke="url(#vd-gl)" stroke-width="5"/>
      <circle cx="1290" cy="112" r="56" fill="url(#gold)" stroke="#9a7214" stroke-width="4"/>
      ${star(1290, 112, 30, '#fef08a')}
      ${crown(685, 118, 0.82)}
      <path d="M390 318 Q685 304 980 318 V402 Q685 388 390 402Z" fill="url(#vd-gl)" stroke="#b07b16" stroke-width="3"/>
      ${star(364, 360, 14, '#0f2a6e')}${star(1006, 360, 14, '#0f2a6e')}
      ${ruleHeart(685, 486, 120, '#0f2a6e')}
      ${flourish(685, 632, '#c9a23a')}
      ${wreath(1200, 540, 165)}
      ${bow(1200, 706, '#1e40af')}
      ${books(28, 760, ['#1d4ed8', '#f59e0b', '#0f766e'])}
      <path d="M0 1000 V920 Q480 960 920 920 Q1200 895 1414 810 V1000Z" fill="url(#vd-nv)"/>
      <path d="M0 920 Q480 960 920 920 Q1200 895 1414 810 V838 Q1200 925 920 948 Q480 988 0 948Z" fill="url(#vd-gl)"/>`),
    stickers: [
      { src: '/brand/milo.webp', x: 54, y: 455, w: 235 },
    ],
  },
  // ------------------------------------------------------------------ mẫu tranh vẽ (ảnh nền)
  ...[
    pic('ong-mat', 'Ong mật', [1, 2], { area: [480, 1050], top: 150, bottom: 680, footY: 718, signX: 575, signW: 280, ink: '#6b3d12', title: ['#6b3d12', '#fde68a', 100], name: ['#d9480f', '#fff3c4'],
      labels: [{ text: 'Ong chăm\nchỉ', x: 248, y: 618, size: 26, color: '#6b3d12' }, { text: 'Cô tự hào\nvề con!', x: 721, y: 905, size: 21, color: '#8a4b10' }] }),
    pic('giai-nhat', 'Giải nhất', [3, 4, 5], { area: [385, 1105], top: 168, bottom: 752, ink: '#1d2a5c', title: ['#1d2a5c', '#f6c445', 120], name: ['#c2410c', '#fde68a'],
      labels: [{ text: 'VINH DANH', x: 737, y: 126, size: 40, color: '#1d2a5c', font: 'oswald' }, { text: 'CHĂM\nHỌC', x: 186, y: 724, size: 26, color: '#6b3d12' }, { text: 'CON\nGIỎI\nLẮM!', x: 1112, y: 835, size: 21, color: '#1d2a5c' }, { text: 'TUYỆT\nVỜI!', x: 1247, y: 920, size: 18, color: '#fde68a' }] }),
    pic('cu-meo', 'Cú mèo', [1, 2, 3], { area: [375, 1185], top: 60, bottom: 760, signX: 785, ink: '#1e3a8a', title: ['#1e3a8a', '#fde68a', 128], name: ['#db2777', '#fce7f3'],
      labels: [{ text: 'Ước mơ lớn', x: 205, y: 720, size: 32, color: '#ffffff', rot: -5, stroke: '#7c3aed' }, { text: 'Chăm chỉ', x: 208, y: 797, size: 32, color: '#ffffff', rot: -5, stroke: '#16a34a' }, { text: 'Tốt bụng', x: 220, y: 870, size: 32, color: '#ffffff', rot: -5, stroke: '#db2777' }, { text: 'Con thật\ntuyệt vời!', x: 1300, y: 640, size: 36, color: '#e11d48', rot: -12 }] }),
    pic('tot-nghiep', 'Bé tốt nghiệp', [1, 2, 3, 4, 5], { area: [455, 960], top: 168, bottom: 690, footY: 715, signW: 420, ink: '#1e3a5f', title: ['#e8502a', '#ffffff', 108], name: ['#1e3a8a', '#fde68a'] }),
    pic('cong-chua', 'Công chúa', [1, 2, 3], { area: [410, 1005], top: 168, bottom: 745, signX: 528, signW: 260, ink: '#6b2148', title: ['#db2777', '#ffffff', 128], name: ['#7e22ce', '#fae8ff'] }),
    pic('mu-xanh', 'Mũ cử nhân', [3, 4, 5], { area: [330, 1085], top: 105, bottom: 640, footY: 700, signX: 975, signW: 270, ink: '#1e3a8a', title: ['#1e3a8a', '#dbeafe', 128], name: ['#b91c1c', '#ffffff'] }),
    pic('sac-mau', 'Sắc màu', [1, 2, 3, 4, 5], { area: [380, 1000], top: 115, bottom: 760, signX: 790, signW: 270, ink: '#1e293b', title: ['#7c3aed', '#ffffff', 120], name: ['#e11d48', '#ffffff'], panel: { x: 360, y: 95, w: 660, h: 700, alpha: 0.55 } }),
    pic('ban-be', 'Bạn bè', [1, 2, 3, 4, 5], { area: [150, 1000], top: 45, bottom: 520, footY: 440, signX: 1160, signW: 300, ink: '#1e3a5f', title: ['#2563eb', '#ffffff', 120], name: ['#e11d48', '#ffffff'] }),
    pic('bang-go', 'Bảng gỗ', [1, 2, 3, 4, 5], { area: [270, 1190], top: 288, bottom: 610, footY: 640, signX: 735, signW: 420, ink: '#5b3415', title: ['#7c2d12', '#fde68a', 100], name: ['#b91c1c', '#fff7ed'] }),
  ],
  // ------------------------------------------------------------------ bộ khung viền + con dấu
  khung({ id: 'khung-do-truyen-thong', label: 'Khung đỏ truyền thống', file: 'do-truyen-thong', stamp: 'hoa-do', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', ink: '#3a2a20', title: '#a3141b', name: '#8b0e14', wish: '#a3141b', accent: '#c9a23a', star: '#c81d25' }),
  khung({ id: 'khung-do-nguyet-que', label: 'Nguyệt quế đỏ vàng', file: 'do-nguyet-que', stamp: 'nguyet-que-vang', grades: [3, 4, 5], tag: 'Lớp 3 – 5', ink: '#3a2a20', title: '#9e1b24', name: '#660e15', wish: '#9e1b24', accent: '#c9a23a', star: '#a67418' }),
  khung({ id: 'khung-hong-pastel', label: 'Hồng pastel', file: 'hong-pastel', stamp: 'hoa-hong', grades: [1, 2, 3], tag: 'Lớp 1 – 3', ink: '#5b2440', title: '#d63a73', name: '#c2185b', wish: '#d63a73', accent: '#f48fb1', star: '#ec407a' }),
  khung({ id: 'khung-navy-vang', label: 'Navy vàng kim', file: 'navy-vang', stamp: 'hoa-navy', grades: [3, 4, 5], tag: 'Lớp 3 – 5', ink: '#14284b', title: '#14284b', name: '#a67418', wish: '#14284b', accent: '#c9a23a', star: '#14284b' }),
  khung({ id: 'khung-san-ho', label: 'San hô ấm áp', file: 'san-ho-vang', stamp: 'vong-vang-kep', grades: [1, 2, 3, 4, 5], tag: 'Lớp 1 – 5', ink: '#4a2a1f', title: '#c85a3f', name: '#b4462b', wish: '#c85a3f', accent: '#e0a15f', star: '#e07a5f' }),
  khung({ id: 'khung-xanh-hien-dai', label: 'Xanh hiện đại', file: 'xanh-hien-dai', stamp: 'khien-hoc-duong', grades: [2, 3, 4, 5], tag: 'Lớp 2 – 5', ink: '#1e3a8a', title: '#1d4ed8', name: '#1e3a8a', wish: '#1d4ed8', accent: '#c9a23a', star: '#c9a23a' }),
];

/** Sticker Milo gắn sẵn trong mẫu — được thay bằng nhân vật thầy cô chọn */
export const isMascotSticker = (st: PraiseTemplate['stickers'][number]) => !!st.src?.startsWith('/brand/milo');
/** Chỗ gợi ý đặt nhân vật: charSlot của mẫu → chỗ của sticker Milo có sẵn → góc dưới trái */
export function charSlotOf(t: PraiseTemplate): { x: number; y: number; scale: number } {
  if (t.charSlot) return t.charSlot;
  const m = t.stickers.find(isMascotSticker);
  if (m) {
    const scale = +(m.w / (LETTER_W * 0.16)).toFixed(2);
    // giữ trọn nhân vật trong trang (ảnh Milo cao ≈ 1,38 lần rộng)
    const maxY = 1 - (m.w * 1.38) / LETTER_H - 0.02;
    return { x: +(m.x / LETTER_W).toFixed(3), y: +Math.min(m.y / LETTER_H, maxY).toFixed(3), scale };
  }
  return { x: 0.035, y: 0.56, scale: 1 };
}

export const templateById = (id: string): PraiseTemplate => PRAISE_TEMPLATES.find((t) => t.id === id) ?? PRAISE_TEMPLATES[0];

/** Mẫu gợi ý theo khối */
export function defaultTemplateFor(grade: number): PraiseTemplateId {
  if (grade <= 2) return 'ong-vang';
  if (grade === 3) return 'bau-troi';
  if (grade === 4) return 'vien-vang';
  return 'do-vang';
}

/** Câu khen có sẵn; {ky} được thay bằng thời gian khen (vd "tháng 9", "học kì I") */
export const PRAISE_REASONS = [
  'Đã hoàn thành xuất sắc nhiệm vụ học tập {ky}',
  'Đã có nhiều cố gắng và tiến bộ trong học tập {ky}',
  'Là tấm gương chăm ngoan, học tốt {ky}',
  'Đã tích cực tham gia các hoạt động của lớp {ky}',
  'Đã hoàn thành xuất sắc chặng Mùa Mắt Xích {ky}',
  'Đã chăm chỉ rèn luyện và tiến bộ rõ rệt từng kỹ năng {ky}',
] as const;

export const fillReason = (text: string, ky: string) => text.replace('{ky}', ky.trim()).replace(/\s+/g, ' ').trim();
