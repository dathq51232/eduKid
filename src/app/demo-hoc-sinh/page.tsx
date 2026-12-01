import type { Metadata } from 'next';
import StudentHomeDemo from '@/components/student/StudentHomeDemo';
import { mapBundle } from '@/components/student/knowledge-map-progress';

export const metadata: Metadata = {
  title: 'Demo trang chủ học sinh · EduChain Kids',
  robots: { index: false, follow: false },
};

/** Trang demo (dữ liệu mẫu): trang chủ học sinh theo hướng kết hợp — lớp 1–2 "Lớp học của Milo", lớp 3–5 thẻ học có tiến độ */
export default function DemoStudentHomePage() {
  // bản đồ kiến thức mẫu: mọi khối × 3 môn, dựng ở máy chủ (không gửi dữ liệu bài học xuống trình duyệt)
  const maps = Object.fromEntries([1, 2, 3, 4, 5].map((g) => [g, (['toan', 'tieng-viet', 'tieng-anh'] as const)
    .flatMap((s) => { const b = mapBundle(s, g); return b ? [{ subject: s, def: b.def }] : []; })]));
  return <StudentHomeDemo maps={maps} />;
}
