'use client';

import { useMemo, useState } from 'react';
import { FileDown, Printer, X } from 'lucide-react';
import { answerText } from '@/lib/exams/word';
import type { Paper } from '@/lib/exams/matrix';
import '@/styles/worksheet-studio.css';

type StudioTemplate = 'classic' | 'chibi' | 'minimal';

export type StudioWorkspaceProps = {
  title: string;
  school: string;
  subjectName: string;
  grade: number;
  className: string;
  topic?: string;
  duration?: number;
  papers: Paper[];
  documentType: 'exam' | 'worksheet';
  onClose: () => void;
};

const TEMPLATES: { id: StudioTemplate; name: string; description: string }[] = [
  { id: 'classic', name: 'Trang trọng', description: 'Phù hợp đề kiểm tra và tài liệu chính thức' },
  { id: 'chibi', name: 'EduChain vui nhộn', description: 'Màu sắc nhẹ, phù hợp phiếu luyện tập tiểu học' },
  { id: 'minimal', name: 'Tối giản', description: 'Nền trắng, tiết kiệm mực in' },
];

export default function StudioWorkspace(props: StudioWorkspaceProps) {
  const [template, setTemplate] = useState<StudioTemplate>('classic');
  const [showAnswers, setShowAnswers] = useState(false);
  const [showSchool, setShowSchool] = useState(true);
  const [documentTitle, setDocumentTitle] = useState(props.title);
  const [zoom, setZoom] = useState(100);

  const questionCount = useMemo(
    () => props.papers.reduce((sum, paper) => sum + paper.slots.length, 0),
    [props.papers],
  );

  const printDocument = () => window.print();

  return (
    <div className="worksheet-studio" role="dialog" aria-modal="true" aria-label="EduChain Kids Studio">
      <header className="worksheet-studio__toolbar no-print">
        <div className="worksheet-studio__brand">
          <span className="worksheet-studio__brand-mark">E</span>
          <div><strong>EduChain Kids Studio</strong><small>Thiết kế đề kiểm tra & phiếu học tập</small></div>
        </div>
        <div className="worksheet-studio__toolbar-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={printDocument}><Printer size={16} /> In / lưu PDF</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={printDocument}><FileDown size={16} /> Xuất bản in</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={props.onClose} aria-label="Đóng Studio"><X size={16} /> Đóng</button>
        </div>
      </header>

      <div className="worksheet-studio__body">
        <aside className="worksheet-studio__sidebar no-print">
          <section className="worksheet-studio__panel">
            <h2>Mẫu thiết kế</h2>
            <p className="worksheet-studio__muted">Chọn phong cách trình bày cho tài liệu.</p>
            <div className="worksheet-studio__templates">
              {TEMPLATES.map((item) => (
                <button key={item.id} type="button"
                  className={`worksheet-studio__template ${template === item.id ? 'is-active' : ''}`}
                  onClick={() => setTemplate(item.id)}>
                  <span className={`worksheet-studio__template-preview theme-${item.id}`}>
                    <i /><i /><i />
                  </span>
                  <span><strong>{item.name}</strong><small>{item.description}</small></span>
                </button>
              ))}
            </div>
          </section>

          <section className="worksheet-studio__panel">
            <h2>Thông tin tài liệu</h2>
            <label className="worksheet-studio__field">Tiêu đề
              <input value={documentTitle} onChange={(event) => setDocumentTitle(event.target.value)} />
            </label>
            <label className="worksheet-studio__check"><input type="checkbox" checked={showSchool} onChange={(event) => setShowSchool(event.target.checked)} /> Hiện tên trường</label>
            <label className="worksheet-studio__check"><input type="checkbox" checked={showAnswers} onChange={(event) => setShowAnswers(event.target.checked)} /> Hiện đáp án trong bản xem trước</label>
          </section>

          <section className="worksheet-studio__panel">
            <h2>Trang</h2>
            <div className="worksheet-studio__field">
              <label htmlFor="studio-zoom">Tỷ lệ xem trước</label>
              <select id="studio-zoom" value={zoom} onChange={(event) => setZoom(Number(event.target.value))}>
                <option value={75}>75%</option><option value={90}>90%</option><option value={100}>100%</option><option value={110}>110%</option>
              </select>
            </div>
            <p className="worksheet-studio__muted">{props.papers.length} phiên bản · {questionCount} câu hỏi</p>
          </section>
        </aside>

        <main className="worksheet-studio__canvas">
          <div className="worksheet-studio__canvas-heading no-print">
            <div><strong>Xem trước tài liệu</strong><span>A4 · Dọc · Nội dung từ công cụ tạo đề hiện tại</span></div>
            <span className="worksheet-studio__zoom">{zoom}%</span>
          </div>
          <div className="worksheet-studio__pages" style={{ '--studio-zoom': zoom / 100 } as React.CSSProperties}>
            {props.papers.map((paper, paperIndex) => (
              <article className={`worksheet-studio__page theme-${template}`} key={`${paper.code}-${paperIndex}`}>
                <div className="worksheet-studio__page-inner">
                  <header className="worksheet-studio__document-header">
                    {showSchool && <p className="worksheet-studio__school">{props.school || 'TRƯỜNG TIỂU HỌC ………………………'}</p>}
                    <h1>{documentTitle}</h1>
                    <p>{props.subjectName} · Lớp {props.grade}{props.className ? ` · ${props.className}` : ''}</p>
                    {props.topic && <p className="worksheet-studio__topic">{props.topic}</p>}
                    {props.duration ? <p>Thời gian: {props.duration} phút</p> : null}
                    {paper.code && <strong className="worksheet-studio__paper-code">ĐỀ {paper.code}</strong>}
                  </header>
                  <div className="worksheet-studio__student-info">Họ và tên: ............................................................................. Lớp: ............</div>
                  <ol className="worksheet-studio__questions">
                    {paper.slots.map((slot, index) => (
                      <li key={slot.q.key + index} className="worksheet-studio__question">
                        <div className="worksheet-studio__question-heading">
                          <strong>Câu {index + 1}.</strong>
                          <span>{slot.q.lessonTitle}</span>
                        </div>
                        <p className="worksheet-studio__prompt">{slot.q.prompt}</p>
                        {slot.q.options.length > 0 && (
                          <div className="worksheet-studio__options">
                            {slot.q.options.map((option, optionIndex) => <span key={optionIndex}>{'ABCDEFGH'[optionIndex]}. {option}</span>)}
                          </div>
                        )}
                        {(slot.q.blanks ?? []).map((line, lineIndex) => <p key={lineIndex}>{line.replace(/\{\}/g, '…………')}</p>)}
                        {(slot.q.statements ?? []).map((line, lineIndex) => <p key={lineIndex}>{line}　□ Đúng　□ Sai</p>)}
                        {slot.q.type === 'fill_blank' && <p className="worksheet-studio__answer-space">Trả lời: ........................................................................</p>}
                        {showAnswers && <p className="worksheet-studio__answer">Đáp án: {answerText(slot.q)}</p>}
                      </li>
                    ))}
                  </ol>
                  <footer className="worksheet-studio__page-footer">EDUCHAIN KIDS</footer>
                </div>
              </article>
            ))}
          </div>
        </main>

        <aside className="worksheet-studio__inspector no-print">
          <h2>Thuộc tính trang</h2>
          <div className="worksheet-studio__inspector-item"><span>Khổ giấy</span><strong>A4 (210 × 297 mm)</strong></div>
          <div className="worksheet-studio__inspector-item"><span>Hướng giấy</span><strong>Dọc</strong></div>
          <div className="worksheet-studio__inspector-item"><span>Phong cách</span><strong>{TEMPLATES.find((item) => item.id === template)?.name}</strong></div>
          <div className="worksheet-studio__inspector-item"><span>Phiên bản</span><strong>{props.papers.length}</strong></div>
          <p className="worksheet-studio__muted">Các công cụ chỉnh sửa chi tiết, kéo thả và quản lý tài nguyên mẫu sẽ được mở rộng ở các giai đoạn tiếp theo.</p>
        </aside>
      </div>
    </div>
  );
}
