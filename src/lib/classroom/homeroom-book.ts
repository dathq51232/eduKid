// Dữ liệu Sổ chủ nhiệm (class_tool_state, tool = 'chu-nhiem', migration 0077) — dùng chung cho trang sổ
// và ô tóm tắt ở trang chủ giáo viên. Nhiệm vụ tháng có ngày → tính được tiến độ tháng / tuần / hôm nay.
import { schoolYear, uid } from '@/lib/classroom/use-class-tool';
import { daysBetween, iso, parseIso, presetEvents, startYear, yearOfMonth, type Ev } from '@/lib/classroom/homeroom-events';

export type Note = { id: string; date: string; text: string };
export type Watch = { id: string; studentId: string; issue: string; steps: string; notes: Note[]; done: boolean };
/** Nhiệm vụ của tháng; date = '' khi chưa đặt ngày */
export type Task = { id: string; text: string; date: string; done: boolean };
export type Book = {
  year: string; goals: string;
  /** ghi chú tự do của tháng */
  months: Record<string, string>;
  tasks: Record<string, Task[]>;
  weeks: Record<string, string>;
  events: Ev[];
  watch: Watch[];
};

export const MONTHS = ['9', '10', '11', '12', '1', '2', '3', '4', '5'];
// Gợi ý theo nhịp năm học tiểu học — giáo viên sửa lại cho lớp mình
export const HINT: Record<string, string> = {
  '9': 'Ổn định nề nếp, bầu ban cán sự lớp\nHọp phụ huynh đầu năm, lập danh bạ\nNắm hoàn cảnh từng em',
  '10': 'Rèn chữ viết, tư thế ngồi học\nTheo dõi em tiếp thu chậm, kèm thêm\nĐánh giá nề nếp tháng',
  '11': 'Thi đua chào mừng 20/11\nKiểm tra nề nếp, vở sạch chữ đẹp\nTổng kết thi đua tháng',
  '12': 'Sinh hoạt chủ điểm: Uống nước nhớ nguồn\nÔn tập, kiểm tra cuối học kỳ I\nTrao đổi phụ huynh em cần hỗ trợ\nTổng kết, đánh giá tháng',
  '1': 'Họp phụ huynh cuối học kỳ I\nNhận xét học kỳ I, khen thưởng\nĐánh giá nề nếp tháng',
  '2': 'Ổn định sau Tết, nhắc nề nếp\nAn toàn giao thông, vệ sinh\nTổng kết tháng',
  '3': 'Thi đua chào mừng 8/3, 26/3\nĐọc sách, sinh hoạt tập thể\nTổng kết tháng',
  '4': 'Ôn tập cuối năm\nTheo dõi sát em chưa hoàn thành\nTổng kết tháng',
  '5': 'Kiểm tra cuối năm, nhận xét học bạ\nHọp phụ huynh cuối năm, dặn dò hè\nTổng kết năm học',
};

/** Rải các dòng gợi ý thành nhiệm vụ có ngày trong tháng (đều từ đầu đến cuối tháng). */
export function hintTasks(m: string, y0: number): Task[] {
  const lines = (HINT[m] ?? '').split('\n').filter(Boolean);
  const y = yearOfMonth(Number(m), y0);
  const last = new Date(y, Number(m), 0).getDate();
  return lines.map((text, i) => ({ id: uid(), text, done: false, date: iso(new Date(y, Number(m) - 1, Math.max(1, Math.round(((i + 1) * last) / lines.length)))) }));
}

const cleanTask = (t: Partial<Task>): Task => ({ id: t.id || uid(), text: String(t.text ?? ''), date: /^\d{4}-\d{2}-\d{2}$/.test(t.date ?? '') ? t.date! : '', done: !!t.done });

export function normBook(raw: Partial<Book> | null): Book {
  const year = raw?.year || schoolYear();
  const months: Record<string, string> = raw?.months && typeof raw.months === 'object' ? { ...raw.months } : {};
  const tasks: Record<string, Task[]> = {};
  const rawTasks = raw?.tasks && typeof raw.tasks === 'object' ? raw.tasks : null;
  for (const m of MONTHS) {
    const list = rawTasks?.[m];
    if (Array.isArray(list)) tasks[m] = list.map(cleanTask);
    else if (!rawTasks && months[m]?.trim()) {
      // sổ cũ: mỗi dòng kế hoạch tháng thành một nhiệm vụ (chưa có ngày)
      tasks[m] = months[m].split('\n').map((s) => s.trim()).filter(Boolean).map((text) => cleanTask({ text }));
      months[m] = '';
    }
  }
  return {
    year, goals: raw?.goals ?? '', months, tasks,
    weeks: raw?.weeks && typeof raw.weeks === 'object' ? raw.weeks : {},
    // sổ chưa có mốc → gieo mốc gợi ý (dự kiến) của năm học
    events: Array.isArray(raw?.events) ? raw.events.filter((e) => e && typeof e.date === 'string' && typeof e.title === 'string') : presetEvents(startYear(year)),
    watch: Array.isArray(raw?.watch) ? raw.watch.map((w: Partial<Watch>) => ({ id: w.id || uid(), studentId: w.studentId ?? '', issue: w.issue ?? '', steps: w.steps ?? '', done: !!w.done, notes: Array.isArray(w.notes) ? w.notes : [] })) : [],
  };
}

export type TaskState = 'done' | 'late' | 'doing' | 'todo';
export const TASK_LABEL: Record<TaskState, string> = { done: 'Hoàn thành', late: 'Quá hạn', doing: 'Đang thực hiện', todo: 'Chưa thực hiện' };
/** Trạng thái: xong · quá hạn · trong 7 ngày tới (đang làm) · chưa tới */
export function taskState(t: Task, now: Date): TaskState {
  if (t.done) return 'done';
  if (!t.date) return 'todo';
  const left = daysBetween(now, parseIso(t.date));
  return left < 0 ? 'late' : left <= 7 ? 'doing' : 'todo';
}

/** Thứ Hai → Chủ nhật của tuần chứa ngày d */
export function weekOf(d: Date): { from: Date; to: Date } {
  const from = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
  return { from, to };
}

export type Count = { done: number; total: number };
const count = (l: Task[]): Count => ({ done: l.filter((t) => t.done).length, total: l.length });
export const pct = (c: Count) => (c.total ? Math.round((c.done * 100) / c.total) : 0);
export const allTasks = (b: Book) => MONTHS.flatMap((m) => b.tasks[m] ?? []);

/** Tiến độ tháng hiện tại, tuần này, hôm nay (tuần / ngày tính theo nhiệm vụ có ngày). */
export function progressNow(b: Book, now: Date) {
  const m = String(now.getMonth() + 1);
  const today = iso(now);
  const { from, to } = weekOf(now);
  const dated = allTasks(b).filter((t) => t.date);
  return {
    month: m,
    monthList: b.tasks[m] ?? [],
    monthC: count(b.tasks[m] ?? []),
    weekList: dated.filter((t) => { const d = parseIso(t.date); return d >= from && d <= to; }),
    weekC: count(dated.filter((t) => { const d = parseIso(t.date); return d >= from && d <= to; })),
    todayList: dated.filter((t) => t.date === today),
    todayC: count(dated.filter((t) => t.date === today)),
    late: dated.filter((t) => !t.done && t.date < today),
  };
}

export type Upcoming = { id: string; title: string; date: string; kind: 'task' | Ev['kind']; estimate?: boolean };
/** Việc / mốc sắp tới (chưa xong, từ hôm nay) — sắp theo ngày */
export function upcoming(b: Book, now: Date, days = 45): Upcoming[] {
  const today = iso(now);
  const inRange = (d: string) => d >= today && daysBetween(now, parseIso(d)) <= days;
  return [
    ...allTasks(b).filter((t) => !t.done && t.date && inRange(t.date)).map((t) => ({ id: t.id, title: t.text, date: t.date, kind: 'task' as const })),
    ...b.events.filter((e) => !e.hidden && inRange(e.date)).map((e) => ({ id: e.id, title: e.title, date: e.date, kind: e.kind, estimate: e.estimate })),
  ].sort((a, c) => a.date.localeCompare(c.date));
}

/** Lời nhắc của Milo dựa trên số liệu sổ (không gọi AI). */
export function miloTip(b: Book, now: Date): string {
  const p = progressNow(b, now);
  const left = p.monthC.total - p.monthC.done;
  const next = upcoming(b, now, 30).find((u) => u.kind !== 'task');
  const parts: string[] = [];
  if (p.late.length) parts.push(`Có ${p.late.length} việc đã quá hạn — thầy cô xem lại nhé.`);
  if (!p.monthC.total) parts.push(`Tháng ${p.month} chưa có nhiệm vụ. Bấm “Điền gợi ý” để có khung sẵn.`);
  else if (left) parts.push(`Tháng ${p.month}, lớp còn ${left} nhiệm vụ chưa hoàn thành.`);
  else parts.push(`Tháng ${p.month} đã xong hết nhiệm vụ. Tuyệt vời!`);
  if (next) parts.push(`Sắp tới: ${next.title} (${parseIso(next.date).getDate()}/${parseIso(next.date).getMonth() + 1}${next.estimate ? ', dự kiến' : ''}).`);
  return parts.join(' ');
}
