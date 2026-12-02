// Xem thử phong cách bài giảng trên bài mẫu (chỉ khi phát triển):
// /dev-slide-preview/thanh-lich?kieu=kham-pha|thanh-lich|cu&mon=toan|tnxh&bai=<mã bài>
import { notFound } from 'next/navigation';
import { CONTENT } from '@/lib/content';
import { knowledgeFor } from '@/lib/content/knowledge';
import { MASCOTS, PHASES, buildPlan, buildPlanFromGiaoAn, planSlides, type LessonPlan } from '@/lib/deck/fromLesson';
import { pickScene } from '@/lib/deck/scenes';
import { generatePlan } from '@/lib/plans/generate';
import { KITS } from '@/lib/deck/kit';
import Grid from './Grid';

/** giáo án mẫu TNXH 2 (thầy cô nạp từ file Word) */
function tnxh() {
  const ga = generatePlan({ subject: 'toan', grade: 2, className: '2A', lesson: null });
  const act = (key: string, t: string, teacher: string, student: string) => ({ ...(ga.activities.find((a) => a.key === key) ?? ga.activities[0]), key, title: t, teacher, student });
  return {
    ...ga, subject: 'tnxh', subjectLabel: 'Tự nhiên và Xã hội', title: 'Bài 20: Thực vật sống ở đâu?',
    goals: { ...ga.goals, knowledge: '- Nêu được tên và nơi sống của một số cây xung quanh em: trên cạn, dưới nước.\n- Phân loại được cây sống trên cạn và cây sống dưới nước.\n- Có ý thức chăm sóc, bảo vệ cây xanh.' },
    activities: [
      act('khoi-dong', 'Khởi động: Hát “Em yêu cây xanh”', 'GV cho HS hát và hỏi: Bài hát nói về điều gì?', 'HS hát, trả lời.'),
      act('kham-pha', 'Khám phá: Nơi sống của thực vật', 'GV chiếu tranh cây bàng, cây lúa, cây sen, rau muống. Hỏi: Cây nào sống trên cạn? Cây nào sống dưới nước?', 'HS quan sát tranh, thảo luận nhóm đôi, trình bày.'),
      act('luyen-tap', 'Luyện tập: Xếp cây vào đúng nhóm', 'GV tổ chức trò chơi xếp thẻ: trên cạn / dưới nước.', 'HS chơi theo nhóm 4.'),
      act('van-dung', 'Vận dụng: Cây ở nhà em', 'GV hỏi: Nhà em trồng cây gì? Cây sống ở đâu? Em chăm sóc cây thế nào?', 'HS chia sẻ.'),
    ],
  } as typeof ga;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ bai?: string; kieu?: string; mon?: string; nls?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const sp = await searchParams;
  const kieu = sp.kieu ?? 'kham-pha';
  let p: LessonPlan, name: string, subject: string;
  if (sp.mon === 'tnxh') {
    const ga = tnxh(); name = ga.title; subject = 'tnxh';
    p = buildPlanFromGiaoAn(ga, { mascot: 'professor', warmup: 'quiz', scene: 'garden', seed: 1, tiet: 1 });
  } else {
    const l = CONTENT.find((x) => x.id === sp.bai) ?? CONTENT.find((x) => x.subject === 'toan' && x.grade === 3 && x.questions.length >= 8)!;
    name = l.title; subject = l.subject;
    p = buildPlan(l, knowledgeFor(l.id), { mascot: 'professor', warmup: 'quiz', scene: pickScene(`${l.title} ${l.questions.map((q) => q.prompt).join(' ')}`, 'garden'), seed: 1, tiet: 1 });
  }
  const on = new Set(PHASES.flatMap((ph) => p.cands.filter((x) => x.phase === ph.id).slice(0, p.defaults[ph.id]).map((x) => x.key)));
  const slides = planSlides(p, on, {}, { mascot: MASCOTS[0].src, math: subject === 'toan', clean: kieu === 'thanh-lich' ? subject : undefined, kit: KITS.find((k) => k.id === kieu)?.id, nls: sp.nls ? Number(sp.nls) : undefined });
  return <Grid title={`${name} · ${kieu} · ${slides.length} trang`} slides={slides} />;
}
