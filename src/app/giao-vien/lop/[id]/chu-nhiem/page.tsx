import type { Metadata } from 'next';
import { Suspense } from 'react';
import LearnHeader from '@/components/LearnHeader';
import NotConfigured from '@/components/classroom/NotConfigured';
import HomeroomBook from '@/components/classroom/HomeroomBook';
import ClassProgress from '@/components/classroom/ClassProgress';
import { ClassLeaderboard } from '@/components/achievements/LiveAchievements';
import { loadClassPage } from '@/lib/classroom/class-page';
import { classLessonRows } from '@/lib/classroom/lesson-stats';

export const metadata: Metadata = { title: 'Sổ chủ nhiệm · EduChain Kids', robots: { index: false } };
export const dynamic = 'force-dynamic';

// Sổ chủ nhiệm: mục tiêu năm, kế hoạch tháng / tuần, mốc sắp tới, bạn điểm cao nhất, tiến độ theo bài,
// theo dõi em cần quan tâm. Quyền: giáo viên của lớp.
export default async function HomeroomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await loadClassPage(id, 'chu-nhiem');
  if (p.state === 'not_configured') return (<><LearnHeader /><main className="dash wrap"><NotConfigured title="Sổ chủ nhiệm" /></main></>);
  return (
    <>
      <LearnHeader />
      <main className="dash wrap ct-page">
        <HomeroomBook classId={p.cls.id} className={p.cls.name} grade={p.cls.grade} students={p.students}
          extra={<>
            <ClassLeaderboard classId={p.cls.id} />
            <Suspense fallback={<p className="dash-muted">Đang tải tiến độ theo bài…</p>}>
              <Progress page={p} />
            </Suspense>
          </>} />
      </main>
    </>
  );
}

// Tiến độ theo bài tải sau (Suspense) để phần sổ hiện ngay, không chờ truy vấn tổng hợp.
async function Progress({ page }: { page: Extract<Awaited<ReturnType<typeof loadClassPage>>, { state: 'ok' }> }) {
  const rows = await classLessonRows(page.supabase, page.cls.id, page.students.map((s) => s.id));
  const names = new Map(page.students.map((s) => [s.id, s.name]));
  return <ClassProgress classId={page.cls.id} className={page.cls.name} rows={rows} names={names} />;
}
