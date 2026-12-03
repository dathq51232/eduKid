// Tiến độ theo bài của cả lớp (dùng ở Sổ chủ nhiệm). Database tổng hợp sẵn (teacher_class_lesson_stats, migration 0078)
// → vài chục dòng thay vì 5.000 dòng kết quả. Chưa chạy 0078 thì quay về cách cũ: tải kết quả rồi gom ở máy chủ web.
import { lessonsOfClass, type ClassLessonRow, type LessonResult } from '@/lib/classroom/progress';
import type { createClient } from '@/lib/supabase/server';

type StatRow = { lesson_code: string; title: string; subject: string | null; students: number; attempts: number; avg_best: number; low_students: string[] | null; last: string };

export async function classLessonRows(supabase: Awaited<ReturnType<typeof createClient>>, classId: string, studentIds: string[]): Promise<ClassLessonRow[]> {
  const { data, error } = await supabase.rpc('teacher_class_lesson_stats', { p_class: classId });
  if (!error) {
    return ((data ?? []) as StatRow[]).map((r) => ({ lesson_code: r.lesson_code, title: r.title, subject: r.subject, students: r.students, attempts: r.attempts, avgBestPercent: r.avg_best, lowStudents: r.low_students ?? [], last: r.last }));
  }
  if (!studentIds.length) return [];
  const { data: res } = await supabase.from('lesson_results')
    .select('id, student_id, lesson_code, lesson_title, subject_code, grade, muc, score, total, points, duration_ms, created_at')
    .in('student_id', studentIds).order('created_at', { ascending: false }).limit(5000);
  return lessonsOfClass((res ?? []) as LessonResult[]);
}
