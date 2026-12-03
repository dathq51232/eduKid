// Con dấu SVG (public/praise/dau) dùng chung cho thư khen và tem nhãn vở — file nhỏ, tách riêng để trang in không phải tải cả bộ mẫu thư khen.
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
