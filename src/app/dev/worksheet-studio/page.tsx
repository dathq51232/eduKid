import WorksheetStudio from '@/components/exams/WorksheetStudio';
import type { WsDeck } from '@/lib/worksheet/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Studio phiếu · Chế độ demo', robots: { index: false } };

const demoDeck: WsDeck = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Phiếu luyện tập Toán lớp 1 — Bản demo',
  updatedAt: '2026-12-06T00:00:00.000Z',
  library: { documentType: 'worksheet', subject: 'toan', grade: 1, topic: 'Phép cộng trong phạm vi 10' },
  pages: [
    {
      id: 'demo-page-1',
      theme: 'green',
      showStudentBar: true,
      elements: [
        { id: 'demo-header', kind: 'header', x: 70, y: 55, w: 650, h: 105, title: 'PHIẾU LUYỆN TẬP TOÁN', sub: 'Lớp 1 · Phép cộng trong phạm vi 10', showStudentInfo: true, nameLabel: 'Họ và tên:', classLabel: 'Lớp:' },
        { id: 'demo-prompt-1', kind: 'prompt', x: 75, y: 205, w: 630, h: 100, num: '1', mascot: 'owl', text: 'Tính: 3 + 2 = ?', questionSource: { provider: 'generated', questionId: 'demo-question-1', version: 1 }, questionSnapshot: { type: 'short_answer', prompt: 'Tính: 3 + 2 = ?', options: [], answer: { value: 5 }, explanation: 'Đếm thêm 2 từ 3: 4, 5.' } },
        { id: 'demo-text-1', kind: 'text', x: 95, y: 330, w: 590, h: 70, text: 'Em hãy trình bày cách làm của mình vào dòng bên dưới.', size: 20, color: '#334155', bold: false, align: 'left' },
        { id: 'demo-lines', kind: 'lines', x: 95, y: 420, w: 590, h: 150, style: 'oli', rows: 4, color: '#94a3b8' },
        { id: 'demo-prompt-2', kind: 'prompt', x: 75, y: 625, w: 630, h: 110, num: '2', mascot: 'bee', text: 'Điền số thích hợp: 4 + □ = 7', questionSource: { provider: 'generated', questionId: 'demo-question-2', version: 1 }, questionSnapshot: { type: 'fill_blank', prompt: 'Điền số thích hợp: 4 + □ = 7', options: [], answer: { value: 3 }, explanation: '7 bớt 4 còn 3.' } },
        { id: 'demo-mcq', kind: 'mcq', x: 95, y: 790, w: 590, h: 150, items: [{ q: 'Chọn kết quả đúng', opts: ['A. 2', 'B. 3', 'C. 4', 'D. 5'] }], cols: 2, bullet: 'star', sideImg: 'none' }
      ]
    },
    {
      id: 'demo-page-2',
      theme: 'blue',
      showStudentBar: true,
      elements: [
        { id: 'demo-header-2', kind: 'header', x: 70, y: 55, w: 650, h: 105, title: 'THỬ THÁCH TƯ DUY', sub: 'Trang 2 · Ôn tập và vận dụng', showStudentInfo: false, nameLabel: 'Họ và tên:', classLabel: 'Lớp:' },
        { id: 'demo-prompt-3', kind: 'prompt', x: 75, y: 220, w: 630, h: 115, num: '3', mascot: 'turtle', text: 'Viết tiếp số còn thiếu: 2, 4, 6, __, __.', questionSource: { provider: 'generated', questionId: 'demo-question-3', version: 1 }, questionSnapshot: { type: 'sequence', prompt: 'Viết tiếp số còn thiếu: 2, 4, 6, __, __.', options: [], answer: { values: [8, 10] }, explanation: 'Mỗi số tăng thêm 2.' } },
        { id: 'demo-text-2', kind: 'text', x: 95, y: 390, w: 590, h: 70, text: 'Chúc em hoàn thành thật tốt!', size: 24, color: '#1e5fa8', bold: true, align: 'center' }
      ]
    }
  ]
};

export default function WorksheetStudioDemoPage() {
  return <WorksheetStudio deckId="local-demo-deck" classId="local-demo-class" initial={demoDeck} demoMode />;
}
