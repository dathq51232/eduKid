// Hằng số và hàm nhỏ dùng chung, KHÔNG kéo theo ngân hàng câu hỏi (giúp trang Kết quả… tải nhẹ).
// data.ts và sets.ts xuất lại các tên này nên mã cũ vẫn dùng như trước.
import type { Level } from './content/types';
import type { SubjectCode } from './types';

export function isSubjectCode(value: string | null): value is SubjectCode {
  return value === 'toan' || value === 'tieng-viet' || value === 'tieng-anh';
}

export function parseGrade(value: string | null): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 1;
}

export type Muc = 1 | 2 | 3;
export const MUC_LIST: Muc[] = [1, 2, 3];
export const MUC: Record<Muc, { name: string; describe: string; minLevel: Level; quota: Partial<Record<Level, number>> }> = {
  1: { name: 'Cơ bản', describe: 'Đủ các mức, từ dễ đến khó (L1 → L5)', minLevel: 1, quota: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 1 } },
  2: { name: 'Khá', describe: 'Bỏ câu dễ nhất, từ L2 trở lên', minLevel: 2, quota: { 2: 3, 3: 3, 4: 2, 5: 2 } },
  3: { name: 'Giỏi', describe: 'Chỉ câu vận dụng và thử thách (L3 → L5)', minLevel: 3, quota: { 3: 3, 4: 3, 5: 4 } },
};
export const parseMuc = (v: string | null | undefined): Muc => (v === '2' ? 2 : v === '3' ? 3 : 1);

type MucInfo = (typeof MUC)[Muc];
/**
 * Tab "Nâng cao" (bài chuyên đề nc…): 3 cấp riêng, khó dần như các vòng ôn sân chơi trí tuệ
 * (Khởi động ≈ ôn cấp trường · Nâng cao ≈ cấp huyện · Đỉnh cao ≈ cấp tỉnh — "hơn nâng cao").
 */
export const MUC_NC: Record<Muc, MucInfo> = {
  1: { name: 'Khởi động', describe: 'Làm quen dạng bài nâng cao, từ dễ đến khó (L1 → L4)', minLevel: 1, quota: { 1: 2, 2: 3, 3: 3, 4: 2 } },
  2: { name: 'Nâng cao', describe: 'Vận dụng, kết hợp nhiều kỹ năng (L2 → L5)', minLevel: 2, quota: { 2: 2, 3: 4, 4: 3, 5: 1 } },
  3: { name: 'Đỉnh cao', describe: 'Hơn nâng cao: câu nhiều bước, dễ nhầm (L3 → L5)', minLevel: 3, quota: { 3: 2, 4: 4, 5: 4 } },
};
/** Bảng mức của một bài: chuyên đề nâng cao dùng MUC_NC, bài theo sách dùng MUC */
export const mucTable = (lessonId?: string | null): Record<Muc, MucInfo> => (/^nc[1-5]-/.test(lessonId ?? '') ? MUC_NC : MUC);

/** Số câu một bộ (em / thầy cô chọn); mặc định 10 */
export const COUNT_LIST = [10, 15, 20, 30] as const;
export const DEFAULT_COUNT = 10;
export const parseCount = (v: string | null | undefined): number => {
  const n = Number(v);
  return (COUNT_LIST as readonly number[]).includes(n) ? n : DEFAULT_COUNT;
};
/** Co giãn hạn mức từng cấp độ (tổng 10) thành tổng n câu: giữ tỉ lệ, làm tròn theo phần dư lớn nhất */
export function scaleQuota(q: Partial<Record<Level, number>>, n: number): Partial<Record<Level, number>> {
  const lv = (Object.keys(q) as unknown as Level[]).map(Number) as Level[];
  const sum = lv.reduce((a, l) => a + (q[l] ?? 0), 0);
  if (!sum || n === sum) return q;
  const raw = lv.map((l) => ({ l, v: ((q[l] ?? 0) * n) / sum }));
  const out: Partial<Record<Level, number>> = {};
  let left = n;
  for (const x of raw) { out[x.l] = Math.floor(x.v); left -= Math.floor(x.v); }
  for (const x of [...raw].sort((a, b) => (b.v % 1) - (a.v % 1)).slice(0, left)) out[x.l] = (out[x.l] ?? 0) + 1;
  return out;
}

/** Khối lớp của một bài theo mã bài (toan2-…, tv3-…, ta4-…, lt-toan1-…); không nhận ra thì null */
export function lessonGradeFromId(lessonId: string | null | undefined): number | null {
  const m = /^(?:lt-)?(?:toan|tv|ta)([1-5])-/.exec(lessonId ?? '');
  return m ? Number(m[1]) : null;
}
