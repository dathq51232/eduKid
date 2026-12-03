// "Mẫu của tôi" cho thư khen / nhãn vở: thầy cô lưu cách trình bày đang dùng thành mẫu riêng (đặt tên, sửa, xoá)
// và ẩn các mẫu có sẵn không vừa ý. Lưu trong trình duyệt trên máy giáo viên (localStorage), không gửi đi đâu.

export type MyTemplate<T> = { id: string; name: string; data: T };
export type TemplateLibrary<T> = { mine: MyTemplate<T>[]; hidden: string[] };

/** mã mẫu riêng luôn bắt đầu bằng "my-" để không trùng mẫu có sẵn */
export const MY_PREFIX = 'my-';
export const isMyId = (id: string) => id.startsWith(MY_PREFIX);
export const newMyId = () => `${MY_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const MAX_MINE = 40;

export function readLibrary<T>(key: string, clean: (v: unknown) => T | null): TemplateLibrary<T> {
  try {
    const raw = localStorage.getItem(key);
    const v = raw ? (JSON.parse(raw) as Partial<TemplateLibrary<unknown>>) : null;
    const mine: MyTemplate<T>[] = [];
    for (const m of Array.isArray(v?.mine) ? v.mine : []) {
      const it = m as Partial<MyTemplate<unknown>>;
      const data = clean(it?.data);
      if (typeof it?.id === 'string' && isMyId(it.id) && typeof it.name === 'string' && data) mine.push({ id: it.id, name: it.name.slice(0, 60), data });
    }
    const hidden = Array.isArray(v?.hidden) ? v.hidden.filter((h): h is string => typeof h === 'string') : [];
    return { mine: mine.slice(0, MAX_MINE), hidden };
  } catch {
    return { mine: [], hidden: [] };
  }
}

/** trả về câu báo lỗi khi bộ nhớ trình duyệt đầy */
export function writeLibrary<T>(key: string, lib: TemplateLibrary<T>): string | null {
  try { localStorage.setItem(key, JSON.stringify(lib)); return null; } catch { return 'Bộ nhớ trình duyệt đầy — thầy cô xoá bớt mẫu riêng (hoặc ảnh tải lên) rồi lưu lại nhé.'; }
}

/** vị trí tuỳ chỉnh (toạ độ góc trên trái) — kiểm số hợp lệ */
export function cleanPos(v: unknown): { x: number; y: number } | null {
  const p = v as { x?: unknown; y?: unknown } | null;
  return p && typeof p.x === 'number' && typeof p.y === 'number' && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null;
}
/** cỡ logo: 0.5 – 3 lần */
export const clampScale = (k: unknown) => (typeof k === 'number' && Number.isFinite(k) ? Math.min(3, Math.max(0.5, k)) : 1);
