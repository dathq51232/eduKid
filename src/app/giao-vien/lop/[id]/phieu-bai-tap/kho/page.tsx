import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import LearnHeader from '@/components/LearnHeader';
import WorksheetLibrary from '@/components/exams/WorksheetLibrary';
import { loadClassPage } from '@/lib/classroom/class-page';
import '@/styles/dash.css';

export const metadata: Metadata = { title: 'Kho lưu trữ phiếu & đề · EduChain Kids' };
export const dynamic = 'force-dynamic';

export default async function WorksheetLibraryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await loadClassPage(id, 'phieu-bai-tap');
  if (p.state === 'not_configured') return <><LearnHeader /><main className="dash wrap"><p>Chưa cấu hình Supabase.</p></main></>;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: cls } = await p.supabase.from('classes').select('id,name,grade').eq('id', id).maybeSingle();
  if (!cls) notFound();
  return <><LearnHeader /><main className="dash wrap">
    <Link href={`/giao-vien/lop/${id}/phieu-bai-tap`} className="dash-back"><ArrowLeft aria-hidden="true"/> Quay lại Phiếu bài tập</Link>
    <p className="dash-kicker">Lớp {cls.name} · Khối {cls.grade}</p>
    <WorksheetLibrary classId={id} onEditExam={(examId) => { window; }} />
  </main></>;
}
