'use client';

// Bản xem trước trang giấy tự co giãn theo khung chứa: đo bề rộng khung (ResizeObserver) rồi ghi tỉ lệ vào biến CSS
// --fit-p (giấy dọc), --fit-l (giấy ngang), --fit-v (trang văn bản 640px). Ghi thẳng vào style, không setState → không vẽ lại React.
// Trả về callback ref: khung bị tháo / gắn lại (đổi thẻ) thì tự theo dõi khung mới.
import { useCallback, useRef } from 'react';

const A4_P = 793.7; // 210mm ở 96dpi
const A4_L = 1122.5; // 297mm
const VB_PAPER = 640; // .vb-paper max-width

export function useFitZoom<T extends HTMLElement>() {
  const ro = useRef<ResizeObserver | null>(null);
  return useCallback((el: T | null) => {
    ro.current?.disconnect();
    ro.current = null;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let last = -1;
    const apply = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (w <= 0 || Math.abs(w - last) < 2) return; // chỉ cập nhật khi bề rộng đổi thật
      last = w;
      el.style.setProperty('--fit-p', Math.min(1, w / A4_P).toFixed(3));
      el.style.setProperty('--fit-l', Math.min(1, w / A4_L).toFixed(3));
      el.style.setProperty('--fit-v', Math.max(1, Math.min(1.4, w / VB_PAPER)).toFixed(3));
    };
    apply();
    ro.current = new ResizeObserver(apply);
    ro.current.observe(el);
  }, []);
}
