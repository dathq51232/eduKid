'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ExamBuilder from './ExamBuilder';
import StrandMatrixStudio from './StrandMatrixStudio';
import WorksheetLibrary from './WorksheetLibrary';
import '@/styles/mx.css';

export default function ExamTabs({ classId, className, grade }: { classId: string; className: string; grade: number }) {
  const params = useSearchParams();
  const [tab, setTab] = useState<'de' | 'mach' | 'library'>('de');
  const [openExamId, setOpenExamId] = useState<string | null>(null);
  const [openMatrixId, setOpenMatrixId] = useState<string | null>(null);
  useEffect(() => {
    const exam = params.get('openExam');
    const matrix = params.get('openMatrix');
    const library = params.get('openLibrary');
    if (exam) { setOpenExamId(exam); setTab('de'); }
    if (matrix) { setOpenMatrixId(matrix); setTab('mach'); }
    if (library) setTab('library');
  }, [params]);
  return <>
    <div className="mx-tabs no-print" role="tablist" aria-label="Công cụ phiếu và đề">
      <button type="button" role="tab" aria-selected={tab === 'de'} className={tab === 'de' ? 'is-on' : ''} onClick={() => setTab('de')}>Đề từ ngân hàng câu hỏi</button>
      <button type="button" role="tab" aria-selected={tab === 'mach'} className={tab === 'mach' ? 'is-on' : ''} onClick={() => setTab('mach')}>Ma trận theo mạch (mẫu nhà trường)</button>
      <button type="button" role="tab" aria-selected={tab === 'library'} className={tab === 'library' ? 'is-on' : ''} onClick={() => setTab('library')}>Kho lưu trữ</button>
    </div>
    {tab === 'de' ? <ExamBuilder key={openExamId ?? 'new'} classId={classId} className={className} grade={grade} openSavedId={openExamId} /> : tab === 'mach' ? <StrandMatrixStudio key={openMatrixId ?? 'matrix'} classId={classId} grade={grade} openSavedId={openMatrixId} /> : <WorksheetLibrary classId={classId} />}
  </>;
}
