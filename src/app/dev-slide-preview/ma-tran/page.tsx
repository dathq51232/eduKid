// Xem thử trình soạn "Ma trận theo mạch" không cần đăng nhập — chỉ chạy ở máy dev (bản chạy thật trả 404)
// /dev-slide-preview/ma-tran?lop=1
import { notFound } from 'next/navigation';
import StrandMatrixStudio from '@/components/exams/StrandMatrixStudio';

export default async function Page({ searchParams }: { searchParams: Promise<{ lop?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const sp = await searchParams;
  return <main className="dash wrap"><StrandMatrixStudio classId="00000000-0000-0000-0000-000000000000" grade={Number(sp.lop) || 1} /></main>;
}
