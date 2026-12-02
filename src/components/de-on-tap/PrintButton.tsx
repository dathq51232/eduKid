'use client';

import { Printer } from 'lucide-react';

/** Nút in đề (trang /de-on-tap): in bản đề, ẩn thanh trên và nút bấm (dot.css @media print) */
export default function PrintButton() {
  return (
    <button type="button" className="btn btn-outline dot-noprint" onClick={() => window.print()}>
      <Printer aria-hidden="true" /> In đề
    </button>
  );
}
