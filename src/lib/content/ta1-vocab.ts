// TIẾNG ANH 1 (Global Success) — từ vựng, mẫu câu từng Unit và hàm gs1Learned (kiểm tra "không vượt trước").
// Tách khỏi ta1-hk1.ts để scope.ts, bộ sinh câu và các khối khác dùng mà KHÔNG kéo theo cả bộ câu hỏi lớp 1 vào gói JS của trang.

// Từ vựng từng unit (dùng cho kiểm tra "không vượt trước")
export const GS1_VOCAB: Record<number, { letter: string; words: string[]; theme: string }> = {
  1: { letter: 'b', words: ['bill', 'ball', 'bike', 'book'], theme: 'In the school playground' },
  2: { letter: 'c', words: ['cake', 'car', 'cat', 'cup'], theme: 'In the dining room' },
  3: { letter: 'a', words: ['apple', 'bag', 'can', 'hat'], theme: 'At the street market' },
  4: { letter: 'd', words: ['desk', 'dog', 'door', 'duck'], theme: 'In the bedroom' },
  5: { letter: 'i', words: ['chicken', 'chips', 'fish', 'milk'], theme: 'At the fish and chip shop' },
  6: { letter: 'e', words: ['bell', 'pen', 'pencil', 'red'], theme: 'In the classroom' },
  7: { letter: 'g', words: ['garden', 'gate', 'girl', 'goat'], theme: 'In the garden' },
  8: { letter: 'h', words: ['hair', 'hand', 'head', 'horse'], theme: 'In the park' },
  // Học kì 2 (Unit 9–16)
  9: { letter: 'o', words: ['clock', 'lock', 'mop', 'pot'], theme: 'In the shop' },
  10: { letter: 'm', words: ['mango', 'monkey', 'mother', 'mouse'], theme: 'At the zoo' },
  11: { letter: 'u', words: ['bus', 'run', 'sun', 'truck'], theme: 'At the bus stop' },
  12: { letter: 'l', words: ['lake', 'leaf', 'lemon'], theme: 'At the lake' },
  13: { letter: 'n', words: ['banana', 'noodles', 'nut'], theme: 'In the school canteen' },
  14: { letter: 't', words: ['teddy bear', 'tiger', 'top', 'turtle'], theme: 'In the toy shop' },
  15: { letter: 'f', words: ['face', 'father', 'foot', 'football'], theme: 'At the football match' },
  16: { letter: 'w', words: ['wash', 'water', 'window'], theme: 'At home' },
};

// Từ trong mẫu câu của từng unit (đã học từ unit đó trở đi) — dùng cho kiểm tra "không vượt trước".
export const GS1_PHRASES: Record<number, string[]> = {
  9: ['how', 'many', 'one', 'two', 'three', 'four', 'five'],
  10: ["that's", 'that'],
  11: ["she's", "he's", 'she', 'he', 'running'],
  12: ['look', 'at', 'the'],
  13: ['having'],
  14: ['teddy', 'bear'],
  15: ['point', 'to', 'your'],
  16: ['six', 'seven', 'eight', 'nine', 'ten', 'washing'],
};

const IRREGULAR_PLURAL: Record<string, string> = { mouse: 'mice', leaf: 'leaves', fish: 'fish', mango: 'mangoes', bus: 'buses', 'teddy bear': 'teddy bears' };
/** Số nhiều của danh từ đã học (clock → clocks, mouse → mice…). */
export const enPlural = (w: string) => IRREGULAR_PLURAL[w] ?? (/(s|sh|ch|x)$/.test(w) ? `${w}es` : `${w}s`);

/** Toàn bộ từ được dùng khi đã học đến hết `unit` (từ vựng + số nhiều + từ trong mẫu câu). */
export function gs1Learned(unit: number): Set<string> {
  const out = new Set<string>();
  for (const [u, v] of Object.entries(GS1_VOCAB)) {
    if (Number(u) > unit) continue;
    for (const w of v.words) {
      out.add(w);
      for (const part of enPlural(w).split(' ')) out.add(part);
    }
  }
  for (const [u, ws] of Object.entries(GS1_PHRASES)) if (Number(u) <= unit) ws.forEach((w) => out.add(w));
  return out;
}
