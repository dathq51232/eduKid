import { existsSync, statSync } from 'node:fs';
import {
  FONT_REGISTRY,
  TAP_FONTS,
  textSegments,
  type FontId,
} from '../src/lib/writing/sheet';

const ids = TAP_FONTS.map((font) => font.id);
const unique = new Set(ids);
if (unique.size !== ids.length) throw new Error('Font ID bị trùng');

for (const font of FONT_REGISTRY) {
  const path = `public/fonts/tap-viet/${font.id}.woff2`;
  if (!existsSync(path) || statSync(path).size === 0) {
    throw new Error(`Thiếu file font hoặc file rỗng: ${path}`);
  }
  if (!font.name || !font.family || !font.fileUrl || !font.previewText) {
    throw new Error(`Thiếu metadata registry: ${font.id}`);
  }
}

const composed = 'ắ';
const decomposed = 'a\u0306\u0301';
const composedSegments = textSegments(composed, 'hp5hn');
const decomposedSegments = textSegments(decomposed, 'hp5hn');
if (composedSegments.length !== 1 || decomposedSegments.length !== 1 ||
    composedSegments[0].t !== decomposedSegments[0].t ||
    !composedSegments[0].safe || !decomposedSegments[0].safe) {
  throw new Error('Chuẩn hoá NFC hoặc phân đoạn dấu tiếng Việt không đạt');
}

for (const id of ['hp4n', 'hp4b'] as FontId[]) {
  const z = textSegments('z', id);
  if (z.length !== 1 || z[0].safe) throw new Error(`Font cũ ${id} chưa fallback ký tự z`);
}
for (const id of ['hp4hn', 'hp4hb', 'hp5hn', 'hp5hb', 'hp30n', 'hp30b'] as FontId[]) {
  const z = textSegments('z', id);
  if (z.length !== 1 || !z[0].safe) throw new Error(`Font ${id} bị đánh dấu thiếu z ngoài dự kiến`);
}

console.log(`OK: ${FONT_REGISTRY.length} font có file, registry duy nhất, NFC tiếng Việt và fallback z.`);
console.log('Lưu ý: kiểm tra cmap glyph thực tế của WOFF2 cần bước kiểm định nhị phân riêng; trạng thái registry vẫn là unverified.');
