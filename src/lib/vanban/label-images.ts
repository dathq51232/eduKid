// Hình đặt ở góc tem nhãn vở: thầy cô chọn từ Milo, sticker, con dấu, biểu tượng 3D — hoặc tải ảnh riêng.
// '' = theo mẫu tem (mỗi mẫu có hình riêng, "Milo theo môn" tự đổi theo môn).
import { CHARACTERS } from '@/lib/creative/characters';
import { STICKERS } from '@/lib/stickers';
import { STAMPS, stampSrc } from '@/lib/praise/stamps';
import { EMOJIS } from '@/lib/praise/design';

export type LabelImage = { src: string; name: string };
export type LabelImageGroup = { id: string; label: string; items: LabelImage[] };

export const LABEL_IMAGE_GROUPS: LabelImageGroup[] = [
  { id: 'milo', label: 'Milo', items: CHARACTERS.filter((c) => c.compat.includes('notebook_label')).map((c) => ({ src: c.expressions[0].thumb, name: c.name })) },
  { id: 'sticker', label: 'Con vật & đồ vật', items: STICKERS.map((s) => ({ src: `/stickers/${s.id}.webp`, name: s.name })) },
  { id: 'dau', label: 'Con dấu', items: STAMPS.map((s) => ({ src: stampSrc(s.id), name: s.label })) },
  { id: 'bieu-tuong', label: 'Biểu tượng 3D', items: EMOJIS.map((e) => ({ src: `/emoji/${e}.png`, name: e.replace(/-/g, ' ') })) },
];

/** Tên hiển thị của hình đang chọn ('' = theo mẫu tem; ảnh tải lên = data URL) */
export function labelImageName(src: string): string {
  if (!src) return 'Theo mẫu tem';
  if (src.startsWith('data:')) return 'Ảnh của thầy cô';
  for (const g of LABEL_IMAGE_GROUPS) { const it = g.items.find((i) => i.src === src); if (it) return it.name; }
  return 'Hình đã chọn';
}
