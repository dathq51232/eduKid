import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import LearnHeader from '@/components/LearnHeader';
import NotConfigured from '@/components/classroom/NotConfigured';
import StudentHomeView, { type StudentResult } from '@/components/student/StudentHomeView';
import { mapBundle, mapHrefs, mapState } from '@/components/student/knowledge-map-progress';
import { getViewer } from '@/lib/auth/viewer';
import { learningGate } from '@/lib/auth/gate';
import { inFamilyClass, myMemberships, pickCurrentClass, validGrade } from '@/lib/auth/student-grade';
import { lessonHref, type MyAssignment } from '@/lib/classroom/assignments';
import { type MyRoom } from '@/lib/classroom/rooms';
import { createClient } from '@/lib/supabase/server';
import { learningStreak } from '@/lib/streak';
import type { SubjectCode } from '@/lib/types';
import '@/styles/dash.css';

export const metadata: Metadata = { title: 'Trang của em · EduChain Kids' };
export const dynamic = 'force-dynamic';

type Result = StudentResult;
/** Mục tiêu mỗi tuần: số ngày có học */
const WEEK_GOAL = 5;

export default async function StudentHome({ searchParams }: { searchParams: Promise<{ phong?: string }> }) {
  const viewer = await getViewer();
  if (viewer.state === 'not_configured') return (<><LearnHeader /><main className="dash wrap"><NotConfigured title="Trang của em" /></main></>);
  // quét mã QR phòng thi khi chưa đăng nhập: đăng nhập xong quay lại đúng phòng
  const sp = await searchParams;
  const phong = (sp.phong ?? '').replace(/[^0-9A-Za-z]/g, '').slice(0, 8);
  if (viewer.state === 'signed_out') redirect(`/dang-nhap?next=${encodeURIComponent(phong ? `/hoc-sinh?phong=${phong}` : '/hoc-sinh')}`);
  if (!viewer.isStudent || !viewer.studentId) redirect('/sau-dang-nhap');

  const supabase = await createClient();
  // RLS chỉ trả dữ liệu của chính học sinh đang đăng nhập
  const [{ data: me }, { data: memberships }, { data: results }, { data: gameRows, count: games }, { data: assigned }, { data: roomRows }, gate] = await Promise.all([
    supabase.from('students').select('display_name, grade').eq('id', viewer.studentId).maybeSingle(),
    // lớp em đang học: đọc theo đúng thẻ thành viên của em (không lấy "lớp mới tạo nhất" em thấy được)
    myMemberships(supabase, viewer.studentId),
    supabase.from('lesson_results').select('id, lesson_title, lesson_code, subject_code, grade, muc, score, total, points, created_at').order('created_at', { ascending: false }).limit(300),
    supabase.from('game_results').select('created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(200),
    // Bài thầy cô giao (migration 0017). Chưa chạy migration thì bỏ qua, trang vẫn hiện bình thường.
    supabase.rpc('student_my_assignments'),
    // Phòng thi lớp (migration 0062). Chưa chạy migration thì danh sách rỗng.
    supabase.rpc('student_my_rooms'),
    // Học phí (migration 0018) — hỏi cùng lượt với các truy vấn trên
    learningGate(supabase, viewer.userId),
  ]);
  const rooms = ((roomRows ?? []) as MyRoom[]);
  const nowMs = Date.now();
  // Học phí (migration 0018): hết hạn thì mọi nút học dẫn tới trang đóng phí (máy chủ cũng chặn ở middleware + API)
  const locked = gate.is_student && !gate.active;
  // Bài cô giao + phòng thi lớp: hết học phí vẫn làm được (migration 0075); chỉ khoá khi em bị tạm khoá vì gói của thầy cô
  const classLocked = gate.reason === 'plan_locked';
  const workHref = (t: { id: string; kind: string; status: string; lesson_code: string | null; subject: SubjectCode | null; grade: number; muc: number | null }) =>
    classLocked ? PAY
      : t.kind === 'exam' ? `/hoc-sinh/de/${t.id}`
      : t.lesson_code && t.subject ? (locked && t.status !== 'open' ? PAY : lessonHref(t.lesson_code, t.subject, t.grade, t.muc)) : null;
  // Học phí là việc của ba mẹ: em chỉ được nhắc mở Góc Phụ huynh (thẻ học phí ở đó)
  // Con trong tài khoản gia đình: ba mẹ đăng nhập bằng email ở trang riêng → không đưa em sang Góc Phụ huynh
  const familyChild = inFamilyClass(memberships);
  const PAY = gate.reason === 'plan_locked' ? '/hoc-sinh#tam-khoa' : familyChild ? '/hoc-sinh#nho-ba-me' : '/phu-huynh#hoc-phi';
  const tasks = ((assigned ?? []) as MyAssignment[]);
  const todo = tasks.filter((t) => t.status === 'open' && !t.done)
    .sort((a, b) => (a.due_at ?? '9999').localeCompare(b.due_at ?? '9999'));
  const list = (results ?? []) as Result[];
  const best = new Map<string, number>();
  for (const r of list) best.set(r.lesson_code, Math.max(best.get(r.lesson_code) ?? 0, r.points));
  const points = [...best.values()].reduce((a, b) => a + b, 0);
  // Khối theo lớp em đang học (năm sau lên lớp thì theo lớp mới), không có lớp thì theo hồ sơ học sinh
  const cls = pickCurrentClass(memberships);
  // lớp gia đình (do phụ huynh tạo) không mang khối của em → dùng khối trong hồ sơ
  const grade = (cls?.gradeOf ? cls.grade : null) ?? validGrade((me as { grade?: number } | null)?.grade) ?? 1;
  const name = (me as { display_name?: string } | null)?.display_name ?? 'em';
  const firstName = name.trim().split(/\s+/).slice(-1)[0];

  // Chuỗi ngày học: tính cả làm bài và chơi game trí tuệ
  const st = learningStreak([...list.map((r) => r.created_at), ...((gameRows ?? []) as { created_at: string }[]).map((g) => g.created_at)]);
  const todayCount = list.filter((r) => r.created_at && new Date(r.created_at).getTime() + 7 * 3600_000 >= Date.parse(`${st.today}T00:00:00Z`)).length;

  // Gợi ý ôn: bài gần đây em làm đúng dưới 80% và chưa làm lại tốt hơn
  const bestRatio = new Map<string, number>();
  for (const r of list) bestRatio.set(r.lesson_code, Math.max(bestRatio.get(r.lesson_code) ?? 0, r.score / r.total));
  const review = list.find((r) => r.subject_code && (bestRatio.get(r.lesson_code) ?? 1) < 0.8);
  const reviewHref = review?.subject_code ? lessonHref(review.lesson_code, review.subject_code, review.grade ?? grade, review.muc) : null;


  // Bản đồ kiến thức theo khối của em (tự nhận ở trên) cho từng môn: Toán, Tiếng Việt, Tiếng Anh.
  // Mức từng trạm tính từ bài em đã làm; hết học phí thì nút luyện dẫn tới trang đóng phí.
  const maps = (['toan', 'tieng-viet', 'tieng-anh'] as const).flatMap((subject) => {
    const b = mapBundle(subject, grade);
    if (!b) return [];
    const state = mapState(b, list);
    const hrefs = locked ? Object.fromEntries(b.def.nodes.map((n) => [n.id, PAY])) : mapHrefs(b, state, list);
    return [{ subject, def: b.def, state, hrefs }];
  });

  return (
    <>
      <LearnHeader hideParent={familyChild} />
      <StudentHomeView
        familyChild={familyChild}
        firstName={firstName}
        classLabel={cls ? `Lớp ${cls.name}` : `Lớp ${grade}`}
        grade={grade}
        gate={{ reason: gate.reason ?? null, until: gate.until ?? null }}
        locked={locked}
        classLocked={classLocked}
        payHref={PAY}
        nowMs={nowMs}
        streak={st}
        weekGoal={WEEK_GOAL}
        todayCount={todayCount}
        tasks={tasks}
        todo={todo}
        workHref={workHref}
        review={review}
        reviewHref={reviewHref}
        maps={maps}
        lessonsDone={best.size}
        points={points}
        games={games ?? 0}
        rooms={rooms}
        results={list}
      />
    </>
  );
}
