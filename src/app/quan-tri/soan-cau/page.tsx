import { Suspense } from 'react';
import SoanCau from '@/components/admin/SoanCau';

export default function SoanCauPage() {
  return (
    <Suspense fallback={null}>
      <SoanCau />
    </Suspense>
  );
}
