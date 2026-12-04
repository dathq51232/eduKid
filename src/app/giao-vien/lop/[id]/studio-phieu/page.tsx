import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import LearnHeader from '@/components/LearnHeader';
import NotConfigured from '@/components/classroom/NotConfigured';
import StudioLoader from '@/components/worksheet/StudioLoader';
import { getViewer } from '@/lib/auth/viewer';
import { classRow, warmClass } from '@/lib/classroom/class-page';

export const metadata: Metadata = { title: 'Studio phiếu · EduChain Kids' };
export const dynamic = 'force-dynamic';

// Studio phiếu & đề A4 (Canva thu nhỏ): thiết kế lại phiếu bài tập / đề / phiếu chính tả đã sinh, hoặc soạn từ mẫu. Quyền: giáo viên.
export default async function StudioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  warmClass(id);
  const viewer = await getViewer();
  if (viewer.state === 'not_configured') return (<><LearnHeader /><main className="dash wrap"><NotConfigured title="Studio phiếu" /></main></>);
  if (viewer.state === 'signed_out') redirect(`/dang-nhap?next=/giao-vien/lop/${id}/studio-phieu`);
  if (!viewer.isTeacher && !viewer.isAdmin) redirect('/giao-vien');
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { data: cls } = await classRow(id);
  if (!cls) notFound();
  const c = cls as { id: string; name: string };

  return (
    <>
      <LearnHeader />
      <StudioLoader classId={c.id} className={c.name} />
    </>
  );
}
