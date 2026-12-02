import { Suspense } from 'react';
import ToChuyenMon from '@/components/admin/ToChuyenMon';

export const metadata = { title: 'Tổ chuyên môn — Quản trị' };

export default function ToChuyenMonPage() {
  return (
    <Suspense fallback={null}>
      <ToChuyenMon />
    </Suspense>
  );
}
