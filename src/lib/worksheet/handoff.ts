'use client';

// Cầu nối "Thiết kế trong Studio": phiếu bài tập, đề, phiếu chính tả gửi bộ phiếu (đã đổi thành phần tử) sang Studio phiếu của lớp.
// Chỉ giữ ở trình duyệt (bộ nhớ + sessionStorage để lỡ tải lại trang) — không gửi đi đâu.
import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { WsDeck } from './types';

const KEY = 'studio-phieu:cho-mo';
let pending: WsDeck | null = null;

export const studioHref = (classId: string) => `/giao-vien/lop/${classId}/studio-phieu`;

export const STUDIO_OPEN_EVENT = 'studio-phieu:open';

export function sendToStudio(deck: WsDeck) {
  pending = deck;
  try { sessionStorage.setItem(KEY, JSON.stringify(deck)); } catch { /* đầy bộ nhớ: vẫn còn bản trong bộ nhớ */ }
  // Nếu Studio của lớp đã được mount sẵn, phát sự kiện để thay bộ phiếu ngay
  // thay vì chờ useEffect chạy lại (Next.js có thể giữ nguyên route/component).
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<WsDeck>(STUDIO_OPEN_EVENT, { detail: deck }));
  }
}

/** Studio lấy bộ phiếu đang chờ (lấy một lần) */
export function takeForStudio(): WsDeck | null {
  let d = pending;
  pending = null;
  try {
    if (!d) { const v = sessionStorage.getItem(KEY); if (v) d = JSON.parse(v) as WsDeck; }
    sessionStorage.removeItem(KEY);
  } catch { /* bỏ qua */ }
  return d;
}

/** Nút "Thiết kế trong Studio": gọi với hàm tạo bộ phiếu (có thể nạp động) — null nếu không ở trang của lớp */
export function useOpenInStudio(): ((make: () => WsDeck | Promise<WsDeck>) => void) | null {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const id = params?.id;
  return useMemo(() => (id ? (make: () => WsDeck | Promise<WsDeck>) => {
    void Promise.resolve(make()).then((d) => { sendToStudio(d); router.push(studioHref(id)); });
  } : null), [id, router]);
}
