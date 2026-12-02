import { Suspense } from 'react';
import NoiDungHoc from '@/components/admin/NoiDungHoc';

export const metadata = { title: 'Nội dung học — Quản trị' };

export default function NoiDungPage() {
  return (
    <Suspense fallback={null}>
      <NoiDungHoc />
    </Suspense>
  );
}
