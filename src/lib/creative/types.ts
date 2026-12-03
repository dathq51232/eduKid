// Hợp đồng tích hợp của Xưởng mẫu: một "bộ phối" = mẫu + nhân vật + chỉnh sửa. Bộ phối được chuyển cho luồng
// sẵn có (thư khen: PraiseLetters/render.ts; nhãn vở: labelsHtml) — luồng đó vẫn lo nạp học sinh, điền tên, xuất PDF/PNG/in.
import type { PraiseDesign } from '@/lib/praise/design';

export type TemplateType = 'certificate' | 'notebook_label';

/** Vị trí nhân vật theo toạ độ chuẩn hoá 0–1 của trang: (x, y) là góc trên trái, scale = 1 ứng với rộng mặc định */
export type CharacterPlacement = { id: string; expression: string; position: { x: number; y: number; scale: number }; flip?: boolean };

export type Composition = {
  templateId: string;
  templateVersion: number;
  templateType: TemplateType;
  character?: CharacterPlacement;
  design?: PraiseDesign;
};

/** Rộng mặc định của nhân vật (tỉ lệ theo bề ngang trang) khi scale = 1 */
export const CHAR_BASE_W = 0.16;
export const DEFAULT_CHAR_SLOT = { x: 0.035, y: 0.56, scale: 1 };

export function toComposition(templateId: string, templateType: TemplateType, design?: PraiseDesign | null, templateVersion = 1): Composition {
  const c: Composition = { templateId, templateVersion, templateType };
  if (design?.character) c.character = design.character;
  if (design) c.design = design;
  return c;
}
