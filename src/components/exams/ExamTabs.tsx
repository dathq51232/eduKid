'use client';

// Trang Đề kiểm tra: 2 tab — đề từ ngân hàng câu hỏi (ExamBuilder) và ma trận theo mạch kiến thức, kĩ năng (mẫu nhà trường)
import { useState } from 'react';
import ExamBuilder from './ExamBuilder';
import StrandMatrixStudio from './StrandMatrixStudio';
import '@/styles/mx.css';

export default function ExamTabs({ classId, className, grade }: { classId: string; className: string; grade: number }) {
  const [tab, setTab] = useState<'de' | 'mach'>('de');
  return (
    <>
      <div className="mx-tabs no-print" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'de'} className={tab === 'de' ? 'is-on' : ''} onClick={() => setTab('de')}>Đề từ ngân hàng câu hỏi</button>
        <button type="button" role="tab" aria-selected={tab === 'mach'} className={tab === 'mach' ? 'is-on' : ''} onClick={() => setTab('mach')}>Ma trận theo mạch (mẫu nhà trường)</button>
      </div>
      {tab === 'de' ? <ExamBuilder classId={classId} className={className} grade={grade} /> : <StrandMatrixStudio classId={classId} grade={grade} />}
    </>
  );
}
