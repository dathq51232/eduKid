// Thư viện nhân vật của Xưởng mẫu (thư khen, nhãn vở). Ảnh nền trong suốt, mỗi nhân vật có một hay nhiều biểu cảm.
// Hiện có gia đình Milo (public/brand/milo-*.webp + bản -sm cho lưới chọn). Thêm nhân vật / biểu cảm mới: thả ảnh
// WebP/PNG nền trong suốt (cạnh dài ≥ 600px để in nét) vào public/brand rồi khai báo ở đây.
import type { TemplateType } from './types';

export type CharacterExpression = { id: string; label: string; src: string; thumb: string };
export type Character = {
  id: string;
  name: string;
  /** nhóm hiển thị trong thư viện */
  group: string;
  hint: string;
  expressions: CharacterExpression[];
  /** loại mẫu dùng được nhân vật này */
  compat: TemplateType[];
  /** tỉ lệ cao / rộng của ảnh (để đặt chỗ trước khi ảnh tải xong) */
  aspect: number;
};

const milo = (id: string, file: string, name: string, hint: string): Character => ({
  id, name, group: 'Gia đình Milo', hint, compat: ['certificate', 'notebook_label'], aspect: 1.38,
  expressions: [{ id: 'vui', label: 'Vui vẻ', src: `/brand/${file}.webp`, thumb: `/brand/${file}-sm.webp` }],
});

export const CHARACTERS: Character[] = [
  milo('milo', 'milo', 'Milo', 'Bạn cú dẫn đường — hợp mọi thư khen'),
  milo('milo-giao-su', 'milo-professor', 'Milo giáo sư', 'Toán, nhà khoa học nhỏ, ham đọc sách'),
  milo('milo-hoa-si', 'milo-artist', 'Milo họa sĩ', 'Tiếng Việt, vẽ đẹp, sáng tạo'),
  milo('milo-phi-hanh-gia', 'milo-astronaut', 'Milo phi hành gia', 'Tiếng Anh, khám phá, vươn xa'),
  milo('milo-bac-si', 'milo-doctor', 'Milo bác sĩ', 'Chăm ngoan, biết giúp đỡ bạn'),
  milo('milo-robot', 'milo-robot', 'Milo robot', 'Tin học, công nghệ, tư duy'),
];

export const characterById = (id?: string | null) => CHARACTERS.find((c) => c.id === id) ?? null;
/** Biểu cảm theo id; không có thì lấy biểu cảm đầu tiên */
export const expressionOf = (c: Character, exprId?: string | null) => c.expressions.find((e) => e.id === exprId) ?? c.expressions[0];
/** Ảnh nhân vật theo lựa chọn; null nếu không tìm thấy */
export function characterSrc(id?: string | null, exprId?: string | null, small = false): string | null {
  const c = characterById(id);
  if (!c) return null;
  const e = expressionOf(c, exprId);
  return small ? e.thumb : e.src;
}
