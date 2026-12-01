import type { SupabaseClient } from '@supabase/supabase-js';

// Tự nhận khối lớp của TÀI KHOẢN HỌC SINH (một chỗ dùng chung: Trang của em, middleware, API học phí).
// 1) Lớp em đang học: đọc theo thẻ thành viên của chính em (class_memberships đang hoạt động), không lấy
//    "lớp mới tạo nhất mà em thấy được". Em ở nhiều lớp (lớp năm trước chưa lưu trữ, lớp thử của cô…)
//    thì lấy lớp khối cao nhất — học sinh chỉ lên lớp; cùng khối thì lớp em vào gần nhất.
//    Bỏ qua lớp gia đình (classes.kind = 'family', migration 0047): một lớp chung cho mọi con của phụ huynh,
//    khối của lớp đó không phải khối của em (giống hàm student_access ở 0047).
// 2) Không có lớp: khối ghi trong hồ sơ học sinh.
// Đọc bằng phiên đăng nhập của chính em (RLS chỉ trả dữ liệu của em) — không tin tham số trên URL.

export type StudentClass = { name: string; grade: number };
type ClassRow = { name: string; grade: number; status: string; kind?: string | null };
type MembershipRow = { joined_at: string; classes: ClassRow | ClassRow[] | null };

export const validGrade = (g: unknown): number | null => {
  const n = Number(g);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

/** truy vấn thẻ thành viên đang hoạt động của em (kèm tên, khối lớp) */
export function myMemberships(supabase: SupabaseClient, studentId: string) {
  return supabase.from('class_memberships').select('joined_at, classes(name, grade, status, kind)').eq('student_id', studentId).eq('status', 'active');
}

/** chọn lớp em đang học từ kết quả myMemberships; gradeOf = false: lớp gia đình (chỉ để hiện tên, không lấy khối) */
export function pickCurrentClass(rows: unknown): (StudentClass & { gradeOf: boolean }) | null {
  const list = ((rows ?? []) as MembershipRow[])
    .map((r) => ({ c: Array.isArray(r.classes) ? r.classes[0] : r.classes, at: r.joined_at ?? '' }))
    .filter((x): x is { c: ClassRow; at: string } => !!x.c && x.c.status === 'active' && validGrade(x.c.grade) !== null)
    .map((x) => ({ ...x, school: x.c.kind !== 'family' }))
    // lớp ở trường trước lớp gia đình; rồi khối cao nhất; rồi lớp vào gần nhất
    .sort((a, b) => Number(b.school) - Number(a.school) || b.c.grade - a.c.grade || b.at.localeCompare(a.at));
  return list[0] ? { name: list[0].c.name, grade: list[0].c.grade, gradeOf: list[0].school } : null;
}

/** em là con trong tài khoản gia đình (phụ huynh tự đăng kí bằng email, lớp kind = 'family'): ba mẹ đã có trang riêng */
export function inFamilyClass(rows: unknown): boolean {
  return ((rows ?? []) as MembershipRow[]).some((r) => {
    const c = Array.isArray(r.classes) ? r.classes[0] : r.classes;
    return c?.kind === 'family' && c.status === 'active';
  });
}

export async function studentGradeOf(supabase: SupabaseClient, userId: string): Promise<number | null> {
  const { data: st } = await supabase.from('students').select('id, grade').eq('user_id', userId).eq('status', 'active').maybeSingle();
  if (!st) return null;
  const { data: rows } = await myMemberships(supabase, (st as { id: string }).id);
  const cls = pickCurrentClass(rows);
  return (cls?.gradeOf ? cls.grade : null) ?? validGrade((st as { grade?: number }).grade);
}
