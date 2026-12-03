// "Bản đồ kiến thức" — Tiếng Anh (Global Success) lớp 1–5, dựng tự động từ khung Unit đã có (src/lib/content/ta*.ts).
// Mỗi Unit là một trạm; 4 đảo = 4 nhóm Unit liên tiếp. Bài Review / Fun time tính cho mọi Unit trong khoảng ôn.
// CHỈ DÙNG Ở MÁY CHỦ (nhập dữ liệu bài học) — trình duyệt chỉ nhận MapDef đã dựng.
import { GS1_VOCAB } from '@/lib/content/ta1-vocab';
import { TA1_HK1 } from '@/lib/content/ta1-hk1';
import { TA1_HK2 } from '@/lib/content/ta1-hk2';
import { TA2_HK1, TA2_HK2 } from '@/lib/content/ta2';
import { GS2_UNITS } from '@/lib/content/ta2-vocab';
import { TA3_HK1, TA3_HK2 } from '@/lib/content/ta3';
import { GS3_UNITS, type GS3Unit } from '@/lib/content/ta3-vocab';
import { TA4_HK1, TA4_HK2 } from '@/lib/content/ta4';
import { GS4_UNITS } from '@/lib/content/ta4-vocab';
import { TA5_HK1, TA5_HK2 } from '@/lib/content/ta5';
import { GS5_UNITS } from '@/lib/content/ta5-vocab';
import type { ContentLesson } from '@/lib/content/types';
import { F3D_VI } from '@/lib/deck/f3d-catalog';
import { EMOJI_3D } from '@/lib/emoji-3d';
import { F, placeNodes, regions, type MapBundle, type MapLink, type MapNode, type MapTip, type RegionId } from './knowledge-map-types';

type Unit = { title: string; vi?: string; words: { w: string; emoji?: string }[]; tips: MapTip[]; know: string };

const FALLBACK = ['blue-book', 'speech-balloon', 'star', 'musical-notes'];

function iconOf(u: Unit, i: number): string {
  for (const w of u.words) {
    const e = w.emoji?.replace(/️/g, '');
    if (e && EMOJI_3D[e]) return F(EMOJI_3D[e]);
    const name = w.w.toLowerCase().replace(/\s+/g, '-');
    if (F3D_VI[name]) return F(name);
  }
  return F(FALLBACK[i % FALLBACK.length]);
}

function units1(): Record<number, Unit> {
  return Object.fromEntries(Object.entries(GS1_VOCAB).map(([n, v]) => [Number(n), {
    title: v.theme,
    words: v.words.map((w) => ({ w })),
    know: `Unit ${n} · ${v.theme}. Chữ cái ${v.letter.toUpperCase()} ${v.letter}. Từ mới: ${v.words.join(', ')}.`,
    tips: [{ name: `Chữ ${v.letter.toUpperCase()} ${v.letter}`, how: `Đọc to âm của chữ ${v.letter}, rồi đọc các từ bắt đầu hoặc có chữ ${v.letter}.`, example: v.words.join(' · ') }],
  }]));
}

function units2(): Record<number, Unit> {
  return Object.fromEntries(Object.entries(GS2_UNITS).map(([n, v]) => {
    const tips: MapTip[] = [{ name: `Âm của chữ ${v.sound}`, how: `Nghe và đọc to âm của chữ ${v.sound} trong các từ của bài.`, example: v.words.map((w) => w.w).join(' · ') }];
    if (v.pattern.a.length) tips.push({ name: 'Mẫu câu', how: 'Nói theo mẫu, thay từ mới vào chỗ của từ in trong câu.', example: [v.pattern.q, v.pattern.a[0]].filter(Boolean).join(' – ') });
    return [Number(n), {
      title: v.title, vi: v.vi, words: v.words,
      know: `Unit ${n} · ${v.title} (${v.vi}). Từ mới: ${v.words.map((w) => `${w.w} (${w.vi})`).join(', ')}.`,
      tips,
    }];
  }));
}

function units35(src: Record<number, GS3Unit>): Record<number, Unit> {
  return Object.fromEntries(Object.entries(src).map(([n, v]) => {
    const tips: MapTip[] = v.frames.slice(0, 2).map((f) => ({ name: f[0] ? 'Hỏi – đáp' : 'Mẫu câu', how: f[2], example: f[0] ? `${f[0]} – ${f[1]}` : f[1] }));
    return [Number(n), {
      title: v.title, vi: v.vi, words: v.words,
      know: `Unit ${n} · ${v.title} (${v.vi}). Từ mới: ${v.words.map((w) => `${w.w} (${w.vi})`).join(', ')}.`,
      tips,
    }];
  }));
}

const SRC: Record<number, { units: () => Record<number, Unit>; lessons: ContentLesson[] }> = {
  1: { units: units1, lessons: [...TA1_HK1, ...TA1_HK2] },
  2: { units: units2, lessons: [...TA2_HK1, ...TA2_HK2] },
  3: { units: () => units35(GS3_UNITS), lessons: [...TA3_HK1, ...TA3_HK2] },
  4: { units: () => units35(GS4_UNITS), lessons: [...TA4_HK1, ...TA4_HK2] },
  5: { units: () => units35(GS5_UNITS), lessons: [...TA5_HK1, ...TA5_HK2] },
};

/** Unit mà một bài luyện tập: bài Unit → Unit đó; Review / Fun time → các Unit trong khoảng "Unit a–b" của tên bài */
function unitsOfLesson(l: ContentLesson): number[] {
  const own = /-u(\d+)$/.exec(l.id);
  if (own) return [Number(own[1])];
  const m = /Unit (\d+)\s*[–-]\s*(\d+)/.exec(`${l.title} ${l.description ?? ''}`);
  if (m) { const a = Number(m[1]), b = Number(m[2]); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }
  const u = (l.scope as { unit?: number } | undefined)?.unit;
  return u ? [u] : [];
}

const REG: RegionId[] = ['so', 'ps', 'hinh', 'tk'];

export function taMapBundle(grade: number): MapBundle | null {
  const src = SRC[grade];
  if (!src) return null;
  const units = src.units();
  const nos = Object.keys(units).map(Number).sort((a, b) => a - b);
  const per = Math.ceil(nos.length / 4);
  const group = (i: number) => REG[Math.min(3, Math.floor(i / per))];
  const range = (r: number) => { const g = nos.slice(r * per, r * per + per); return g.length ? `Unit ${g[0]}–${g[g.length - 1]}` : ''; };
  const regs = regions(range(0), range(1), range(2), range(3));
  const raw: Omit<MapNode, 'x' | 'y'>[] = nos.map((n, i) => {
    const u = units[n];
    return { id: `u${n}`, name: u.title, icon: iconOf(u, i), region: group(i), topics: [`u${n}`], know: u.know, tips: u.tips };
  });
  const nodes = placeNodes(regs, raw);
  // Unit sau cần Unit trước (trong cùng đảo)
  const links: MapLink[] = [];
  for (let i = 1; i < nos.length; i++) if (group(i) === group(i - 1)) links.push({ from: `u${nos[i - 1]}`, to: `u${nos[i]}` });
  const lessons = src.lessons.map((l) => ({ id: l.id, topics: unitsOfLesson(l).map((n) => `u${n}`) }));
  return {
    subject: 'tieng-anh',
    def: { grade, title: `Tiếng Anh ${grade}`, subject: 'tieng-anh', regions: regs, nodes, links, regionIcons: { so: 'waving-hand', ps: 'speech-balloon', hinh: 'books', tk: 'star' } },
    lessons,
  };
}
