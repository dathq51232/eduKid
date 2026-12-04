import { wsUid, type WsDeck, type WsEl, type WsPage } from './types';

export type WsTemplateMeta = {
  id: string;
  name: string;
  subject: 'Tiếng Việt' | 'Toán' | 'Trống';
  desc: string;
  badge: string;
  color: string;
  build: () => WsPage[];
};

/** 1. Mẫu Tiếng Việt: Vần ap ăp âp & op ôp ơp (giống ảnh 1) */
function tvApOpPages(): WsPage[] {
  const p1: WsPage = {
    id: wsUid(),
    theme: 'blue',
    showStudentBar: true,
    elements: [
      { id: wsUid(), kind: 'ribbon', x: 277, y: 24, w: 240, h: 42, text: 'ap ăp âp', bg: '#fde8ef', tapeColor: '#f48fb1', textColor: '#880e4f' },
      { id: wsUid(), kind: 'prompt', x: 42, y: 78, w: 690, h: 36, num: '1', mascot: 'crab', text: 'Nối.' },
      {
        id: wsUid(), kind: 'match', x: 48, y: 118, w: 698, h: 175, layout: 'rows',
        leftItems: [
          { label: '', icon: '🎒' },
          { label: '', icon: '🩰' },
          { label: '', icon: '🤕' },
          { label: '', icon: '🎋' },
          { label: '', icon: '🧹' },
        ],
        rightItems: [
          { label: 'tập múa' },
          { label: 'cái cặp' },
          { label: 'vấp ngã' },
          { label: 'gắp đồ' },
          { label: 'múa sạp' },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 304, w: 700, h: 38, num: '2', mascot: 'crab', text: 'Điền tiếng “Tháp, bắp, mập, gấp” thích hợp vào chỗ chấm.', highlight: 'Tháp, bắp, mập, gấp' },
      {
        id: wsUid(), kind: 'fill_cards', x: 54, y: 348, w: 686, h: 130, shape: 'rect',
        items: [
          { icon: '🥬', caption: '......... cải' },
          { icon: '🏯', caption: '......... Rùa' },
          { icon: '🛏️', caption: '......... chăn' },
          { icon: '🦈', caption: 'cá .........' },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 492, w: 700, h: 36, num: '3', mascot: 'crab', text: 'Viết các tiếng có chứa vần' },
      {
        id: wsUid(), kind: 'write_circles', x: 52, y: 534, w: 690, h: 148,
        groups: [
          { badgeIcon: '🐠', badgeText: 'ap', circles: 3 },
          { badgeIcon: '🐡', badgeText: 'ăp', circles: 3 },
          { badgeIcon: '🐟', badgeText: 'âp', circles: 3 },
        ],
      },
      { id: wsUid(), kind: 'ribbon', x: 277, y: 696, w: 240, h: 42, text: 'op ôp ơp', bg: '#fde8ef', tapeColor: '#f48fb1', textColor: '#880e4f' },
      { id: wsUid(), kind: 'prompt', x: 42, y: 750, w: 700, h: 36, num: '1', mascot: 'star', text: 'Điền op, ôp hoặc ơp.', highlight: 'op, ôp hoặc ơp' },
      {
        id: wsUid(), kind: 'fill_cards', x: 46, y: 794, w: 702, h: 145, shape: 'octagon',
        items: [
          { icon: '🏫', caption: 'l...... học' },
          { icon: '🛞', caption: 'l...... xe' },
          { icon: '👒', caption: 'ch...... nón' },
          { icon: '🥡', caption: 'h...... nhựa' },
          { icon: '🏠', caption: 'l...... nhà' },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 954, w: 320, h: 34, num: '2', mascot: 'star', text: 'Nối.' },
      { id: wsUid(), kind: 'prompt', x: 400, y: 954, w: 340, h: 34, num: '3', mascot: 'lobster', text: 'Gạch bỏ tiếng khác loại.' },
      {
        id: wsUid(), kind: 'match', x: 44, y: 992, w: 330, h: 86, layout: 'cols',
        leftItems: [{ label: 'Cá cờ thi' }, { label: 'Các bạn hát' }],
        rightItems: [{ label: 'lợp nhà cho bà.' }, { label: 'đớp mưa.' }],
      },
      { id: wsUid(), kind: 'odd_one', x: 398, y: 992, w: 345, h: 86, badgeText: 'op', words: ['cọp', 'hóp', 'tóp', 'tôm'] },
    ],
  };
  return [p1];
}

/** 2. Mẫu Tiếng Việt Tuần 11: et êt it & ut ưt (giống ảnh 2) */
function tvTuan11Pages(): WsPage[] {
  const p1: WsPage = {
    id: wsUid(),
    theme: 'blue',
    showStudentBar: true,
    elements: [
      { id: wsUid(), kind: 'header', x: 42, y: 20, w: 710, h: 52, title: 'TIẾNG VIỆT - TUẦN 11', showStudentInfo: false, nameLabel: 'Họ và tên:', classLabel: 'Lớp:' },
      { id: wsUid(), kind: 'ribbon', x: 277, y: 74, w: 240, h: 40, text: 'et êt it', bg: '#fde8ef', tapeColor: '#f48fb1', textColor: '#880e4f' },
      { id: wsUid(), kind: 'prompt', x: 42, y: 124, w: 700, h: 36, num: '1', mascot: 'turtle', text: 'Điền et, êt hoặc it.', highlight: 'et, êt hoặc it' },
      {
        id: wsUid(), kind: 'fill_cards', x: 54, y: 166, w: 686, h: 120, shape: 'rect',
        items: [
          { icon: '📣', caption: 'hò h.........' },
          { icon: '🍈', caption: 'quả m.........' },
          { icon: '⚡', caption: 'sấm s.........' },
          { icon: '🐚', caption: 'cái m.........' },
          { icon: '🐍', caption: 'con r.........' },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 302, w: 340, h: 36, num: '2', mascot: 'turtle', text: 'Viết tiếng chứa vần et, êt, it.', highlight: 'et, êt, it' },
      { id: wsUid(), kind: 'prompt', x: 402, y: 302, w: 340, h: 36, num: '3', mascot: 'turtle', text: 'Nối.' },
      {
        id: wsUid(), kind: 'write_circles', x: 44, y: 344, w: 336, h: 145,
        groups: [
          { badgeIcon: '⭐', badgeText: 'et', circles: 1 },
          { badgeIcon: '🐚', badgeText: 'êt', circles: 1 },
          { badgeIcon: '🦪', badgeText: 'it', circles: 1 },
        ],
      },
      {
        id: wsUid(), kind: 'match', x: 400, y: 344, w: 344, h: 145, layout: 'cols',
        leftItems: [{ label: 'Cả nhà Bi' }, { label: 'Quả mít chín' }, { label: 'Mẹ An ngồi' }],
        rightItems: [{ label: 'dệt vải.' }, { label: 'về quê ăn Tết.' }, { label: 'rất thơm.' }],
      },
      { id: wsUid(), kind: 'ribbon', x: 277, y: 504, w: 240, h: 40, text: 'ut ưt', bg: '#fde8ef', tapeColor: '#f48fb1', textColor: '#880e4f' },
      { id: wsUid(), kind: 'prompt', x: 42, y: 556, w: 340, h: 58, num: '1', mascot: 'octopus', text: 'Điền ut hoặc ưt thích hợp vào chỗ chấm đưa thuyền đến kho báu.', highlight: 'ut hoặc ưt' },
      { id: wsUid(), kind: 'prompt', x: 402, y: 556, w: 340, h: 38, num: '2', mascot: 'octopus', text: 'Điền tiếng chứa vần ut hoặc ưt.', highlight: 'ut hoặc ưt' },
      {
        id: wsUid(), kind: 'pills', x: 44, y: 622, w: 336, h: 290, cols: 2,
        items: ['⛵ chim c......', '🍓 m...... dâu', '🖊️ b...... mực', '💥 k...... pháo', '💔 n...... nẻ', '🏝️ b...... phá'],
      },
      {
        id: wsUid(), kind: 'fill_cards', x: 402, y: 604, w: 342, h: 215, shape: 'rect',
        items: [
          { icon: '🥥', caption: '......... dừa' },
          { icon: '🖍️', caption: '......... màu' },
          { icon: '🪢', caption: '......... thắt' },
          { icon: '🌊', caption: 'lũ .........' },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 402, y: 834, w: 340, h: 52, num: '3', mascot: 'octopus', text: 'Sắp xếp các từ ngữ thành câu và viết lại câu.' },
      { id: wsUid(), kind: 'pills', x: 402, y: 892, w: 342, h: 120, cols: 4, showWriteLine: true, items: ['Bé', 'bút màu', 'mới.', 'có'] },
    ],
  };
  return [p1];
}

/** 3. Mẫu Toán Tuần 16 (giống ảnh 3) */
function toanTuan16Pages(): WsPage[] {
  const p1: WsPage = {
    id: wsUid(),
    theme: 'green',
    showStudentBar: true,
    elements: [
      { id: wsUid(), kind: 'header', x: 42, y: 18, w: 710, h: 48, title: 'TOÁN - TUẦN 16', showStudentInfo: false, nameLabel: 'Họ và tên:', classLabel: 'Lớp:' },
      { id: wsUid(), kind: 'prompt', x: 42, y: 74, w: 700, h: 34, num: '1', mascot: 'cactus', text: 'Khoanh vào chữ cái đứng trước câu trả lời đúng.' },
      {
        id: wsUid(), kind: 'mcq', x: 48, y: 112, w: 698, h: 310, cols: 4, bullet: 'cactus', sideImg: 'cubes',
        items: [
          { q: 'Dấu thích hợp điền vào chỗ chấm trong phép tính 5 ...... 4 = 9 là:', opts: ['A. +', 'B. -', 'C. >', 'D. <'] },
          { q: 'Dãy số được viết theo thứ tự lớn dần là:', opts: ['A. 3, 2, 1, 0', 'B. 1, 4, 2, 5', 'C. 2, 3, 5, 7', 'D. 7, 6, 4, 5'] },
          { q: 'Cho dãy số: 3, ......, 7, 9. Số thích hợp điền vào chỗ chấm là:', opts: ['A. 2', 'B. 4', 'C. 5', 'D. 6'] },
          { q: 'An có 3 chiếc bút chì. Mẹ mua cho An thêm 3 chiếc bút chì nữa. Vậy An có tất cả số chiếc bút chì là:', opts: ['A. 0', 'B. 4', 'C. 5', 'D. 6'] },
          { q: 'Hình bên có số khối lập phương là:', opts: ['A. 3', 'B. 4', 'C. 5', 'D. 6'] },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 432, w: 700, h: 34, num: '2', mascot: 'cactus', text: 'Viết “trước, sau, giữa” vào chỗ chấm cho thích hợp.', highlight: 'trước, sau, giữa' },
      {
        id: wsUid(), kind: 'match', x: 48, y: 472, w: 698, h: 140, layout: 'cols',
        leftItems: [
          { label: 'Thỏ · Rùa · Ốc sên · Kiến', icon: '🐰🐢🐌🐜' },
        ],
        rightItems: [
          { label: 'Thỏ đứng ............... rùa.' },
          { label: 'Ốc sên đứng ............... rùa và kiến.' },
          { label: 'Kiến đứng ............... ốc sên.' },
          { label: 'Rùa đứng ............... thỏ.' },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 626, w: 310, h: 46, num: '3', mascot: 'cactus', text: 'Khoanh vào những vật có trên mặt bàn.' },
      { id: wsUid(), kind: 'prompt', x: 392, y: 626, w: 350, h: 34, num: '4', mascot: 'cactus', text: 'Đúng ghi Đ, sai ghi S.' },
      { id: wsUid(), kind: 'img', x: 56, y: 680, w: 280, h: 190, src: '', svgKind: 'desk' },
      {
        id: wsUid(), kind: 'tf_table', x: 392, y: 668, w: 352, h: 205, scene: 'house',
        rows: ['Có 1 bạn trên mái nhà.', 'Có 2 bạn leo thang.', 'Có 2 bạn đứng dưới đất.', 'Có 3 bạn đứng dưới đất.'],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 886, w: 700, h: 34, num: '5', mascot: 'cactus', text: 'Viết số thích hợp vào chỗ chấm.' },
      {
        id: wsUid(), kind: 'train', x: 56, y: 924, w: 682, h: 145, carShape: 'square', colorTheme: 'bright',
        bubbleText: 'Ở trước toa tàu số 3 là các toa tàu số .......... · Ở sau toa tàu số 5 là toa tàu số ..........',
        cars: ['1', '2', '3', '4', '5', '6'],
      },
    ],
  };
  return [p1];
}

/** 4. Mẫu Toán Tuần 17 (giống ảnh 4) */
function toanTuan17Pages(): WsPage[] {
  const p1: WsPage = {
    id: wsUid(),
    theme: 'yellow',
    showStudentBar: true,
    elements: [
      { id: wsUid(), kind: 'header', x: 42, y: 18, w: 710, h: 48, title: 'TOÁN - TUẦN 17', showStudentInfo: false, nameLabel: 'Họ và tên:', classLabel: 'Lớp:' },
      { id: wsUid(), kind: 'prompt', x: 42, y: 74, w: 700, h: 34, num: '1', mascot: 'star', text: 'Khoanh vào chữ cái đứng trước câu trả lời đúng.' },
      {
        id: wsUid(), kind: 'mcq', x: 48, y: 112, w: 698, h: 300, cols: 4, bullet: 'bee', sideImg: 'triangle',
        items: [
          { q: 'Số nhỏ nhất có một chữ số là:', opts: ['A. 9', 'B. 10', 'C. 0', 'D. 1'] },
          { q: 'Dãy số được sắp xếp theo thứ tự tăng dần là:', opts: ['A. 1, 4, 3, 8', 'B. 1, 3, 4, 8', 'C. 8, 4, 3, 1', 'D. 8, 3, 4, 1'] },
          { q: 'Dấu thích hợp vào chỗ chấm là: 10 - 5 ...... 5 + 0', opts: ['A. >', 'B. <', 'C. =', 'D. +'] },
          { q: 'Số cần điền vào chỗ chấm là: 9 - ...... > 4', opts: ['A. 4', 'B. 5', 'C. 6', 'D. 7'] },
          { q: 'Hình vẽ bên có số hình tam giác là:', opts: ['A. 3', 'B. 4', 'C. 5', 'D. 6'] },
        ],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 420, w: 700, h: 34, num: '2', mascot: 'star', text: 'Số?' },
      {
        id: wsUid(), kind: 'calc_card', x: 48, y: 460, w: 335, h: 165, animal: 'bear', borderColor: '#f48fb1',
        lines: ['7 - 4 + 6 = ........', '9 - 5 + 6 = ........', '9 - 1 + 0 = ........', '6 - 3 + 6 = ........'],
      },
      {
        id: wsUid(), kind: 'calc_card', x: 410, y: 460, w: 335, h: 165, animal: 'monkey', borderColor: '#f48fb1',
        lines: ['9 - 4 + 3 = ........', '2 + 3 + 5 = ........', '6 + 0 + 3 = ........', '10 - 3 - 4 = ........'],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 638, w: 700, h: 34, num: '3', mascot: 'star', text: 'Sắp xếp các số sau:' },
      {
        id: wsUid(), kind: 'train', x: 44, y: 676, w: 345, h: 128, carShape: 'circle', colorTheme: 'pastel',
        bubbleText: 'a. Bé đến lớn: 9, 3, 5, 1, 4',
        cars: ['', '', '', '', ''],
      },
      {
        id: wsUid(), kind: 'train', x: 404, y: 676, w: 345, h: 128, carShape: 'square', colorTheme: 'bright',
        bubbleText: 'b. Lớn đến bé: 4, 7, 2, 6, 8',
        cars: ['', '', '', '', ''],
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 816, w: 700, h: 34, num: '4', mascot: 'star', text: 'Số?' },
      {
        id: wsUid(), kind: 'text', x: 52, y: 854, w: 690, h: 48,
        text: 'Lúc đầu, trong thư viện có 8 bạn. Sau đó, có 2 bạn đi về. Vậy trong thư viện còn lại ........... bạn.',
        size: 14, color: '#1e293b', bold: false, align: 'left',
      },
      { id: wsUid(), kind: 'prompt', x: 42, y: 912, w: 700, h: 34, num: '5', mascot: 'star', text: 'Điền dấu >; <; = thích hợp vào chỗ chấm.' },
      {
        id: wsUid(), kind: 'pills', x: 48, y: 952, w: 698, h: 126, cols: 3,
        items: ['3 + 4 ...... 8 - 3', '9 - 5 ...... 2 + 2', '3 + 6 ...... 5 + 5', '10 ...... 5 + 2 + 3', '8 - 1 ...... 5 + 3', '9 + 1 ...... 9 - 1'],
      },
    ],
  };
  return [p1];
}

export const WS_TEMPLATES: WsTemplateMeta[] = [
  {
    id: 'tv-ap-op',
    name: 'Tiếng Việt · Vần ap ăp âp & op ôp ơp',
    subject: 'Tiếng Việt',
    desc: 'Nối hình – từ, điền tiếng có tranh, vòng tròn viết tiếng, trắc nghiệm gạch bỏ',
    badge: 'Mẫu 1',
    color: '#5B9BD5',
    build: tvApOpPages,
  },
  {
    id: 'tv-tuan-11',
    name: 'Tiếng Việt · Tuần 11 (et êt it · ut ưt)',
    subject: 'Tiếng Việt',
    desc: 'Chủ đề biển cả, điền vần kho báu, nối câu, sắp xếp từ thành câu',
    badge: 'Mẫu 2',
    color: '#3B82F6',
    build: tvTuan11Pages,
  },
  {
    id: 'toan-tuan-16',
    name: 'Toán · Tuần 16 (Trắc nghiệm · Đ/S · Đoàn tàu)',
    subject: 'Toán',
    desc: 'Khung xanh lá, 5 câu trắc nghiệm có hình khối, trước/sau/giữa, Đúng/Sai, toa tàu',
    badge: 'Mẫu 3',
    color: '#76B947',
    build: toanTuan16Pages,
  },
  {
    id: 'toan-tuan-17',
    name: 'Toán · Tuần 17 (Gấu & Khỉ · Đoàn tàu · So sánh)',
    subject: 'Toán',
    desc: 'Khung vàng nắng, hình tam giác, thẻ gấu & khỉ tính nhẩm, đoàn tàu xếp số, > < =',
    badge: 'Mẫu 4',
    color: '#EAB308',
    build: toanTuan17Pages,
  },
  {
    id: 'blank',
    name: 'Phiếu trắng tự thiết kế',
    subject: 'Trống',
    desc: 'Trang A4 trắng có khung viền & Họ tên/Lớp để thầy cô tự kéo thả khối bài tập',
    badge: 'Trống',
    color: '#64748B',
    build: () => [{
      id: wsUid(),
      theme: 'blue',
      showStudentBar: true,
      elements: [
        { id: wsUid(), kind: 'header', x: 42, y: 20, w: 710, h: 52, title: 'PHIẾU BÀI TẬP TUẦN ...', showStudentInfo: false, nameLabel: 'Họ và tên:', classLabel: 'Lớp:' },
        { id: wsUid(), kind: 'prompt', x: 42, y: 92, w: 700, h: 36, num: '1', mascot: 'owl', text: 'Khoanh vào chữ cái đứng trước câu trả lời đúng.' },
      ],
    }],
  },
];

export function defaultWsDeck(title = 'Bộ đề minh hoạ · Tuần 16'): WsDeck {
  return {
    id: wsUid(),
    title,
    pages: toanTuan16Pages(),
    updatedAt: new Date().toISOString(),
  };
}

/** Tạo nhanh 1 khối bài tập mới để chèn vào trang hiện tại */
export function makeBlock(kind: WsEl['kind']): WsEl {
  const id = wsUid();
  switch (kind) {
    case 'header':
      return { id, kind: 'header', x: 42, y: 20, w: 710, h: 50, title: 'PHIẾU ÔN TẬP CUỐI TUẦN', showStudentInfo: false, nameLabel: 'Họ và tên:', classLabel: 'Lớp:' };
    case 'ribbon':
      return { id, kind: 'ribbon', x: 277, y: 90, w: 240, h: 42, text: 'chủ đề mới', bg: '#fde8ef', tapeColor: '#f48fb1', textColor: '#880e4f' };
    case 'prompt':
      return { id, kind: 'prompt', x: 42, y: 150, w: 700, h: 36, num: '1', mascot: 'owl', text: 'Viết yêu cầu bài tập tại đây...' };
    case 'mcq':
      return {
        id, kind: 'mcq', x: 48, y: 200, w: 698, h: 140, cols: 4, bullet: 'star', sideImg: 'none',
        items: [
          { q: 'Câu hỏi trắc nghiệm 1: Kết quả của phép tính 4 + 5 là:', opts: ['A. 7', 'B. 8', 'C. 9', 'D. 10'] },
          { q: 'Câu hỏi trắc nghiệm 2: Số lớn nhất có một chữ số là:', opts: ['A. 8', 'B. 9', 'C. 10', 'D. 1'] },
        ],
      };
    case 'match':
      return {
        id, kind: 'match', x: 48, y: 240, w: 698, h: 145, layout: 'rows',
        leftItems: [{ label: '', icon: '🍎' }, { label: '', icon: '🍌' }, { label: '', icon: '🍓' }, { label: '', icon: '🍇' }],
        rightItems: [{ label: 'quả chuối' }, { label: 'quả táo' }, { label: 'chùm nho' }, { label: 'quả dâu' }],
      };
    case 'fill_cards':
      return {
        id, kind: 'fill_cards', x: 48, y: 260, w: 698, h: 130, shape: 'rect',
        items: [{ icon: '🍎', caption: 'quả ......' }, { icon: '📚', caption: 'quyển ......' }, { icon: '✏️', caption: 'bút ......' }, { icon: '🎒', caption: 'cái ......' }],
      };
    case 'tf_table':
      return {
        id, kind: 'tf_table', x: 48, y: 300, w: 420, h: 170, scene: 'house',
        rows: ['Phát biểu thứ nhất đúng hay sai?', 'Phát biểu thứ hai đúng hay sai?', 'Phát biểu thứ ba đúng hay sai?'],
      };
    case 'train':
      return {
        id, kind: 'train', x: 48, y: 340, w: 360, h: 130, carShape: 'square', colorTheme: 'bright',
        bubbleText: 'Sắp xếp: 2, 5, 1, 8, 4', cars: ['', '', '', '', ''],
      };
    case 'calc_card':
      return {
        id, kind: 'calc_card', x: 48, y: 340, w: 335, h: 165, animal: 'bear', borderColor: '#f48fb1',
        lines: ['5 + 3 = ........', '9 - 4 = ........', '2 + 6 - 1 = ........', '10 - 5 + 2 = ........'],
      };
    case 'pills':
      return {
        id, kind: 'pills', x: 48, y: 400, w: 698, h: 115, cols: 3,
        items: ['3 + 4 ...... 8', '9 - 2 ...... 7', '5 + 1 ...... 4'],
      };
    case 'write_circles':
      return {
        id, kind: 'write_circles', x: 48, y: 400, w: 698, h: 140,
        groups: [{ badgeIcon: '🐠', badgeText: 'ap', circles: 3 }, { badgeIcon: '🐡', badgeText: 'ăp', circles: 3 }],
      };
    case 'odd_one':
      return { id, kind: 'odd_one', x: 48, y: 450, w: 360, h: 86, badgeText: 'op', words: ['cọp', 'hóp', 'tóp', 'tôm'] };
    case 'img':
      return { id, kind: 'img', x: 300, y: 300, w: 160, h: 160, src: '', svgKind: 'cubes' };
    case 'lines':
      return { id, kind: 'lines', x: 48, y: 420, w: 698, h: 120, style: 'oli', rows: 3, color: '#93c5fd' };
    case 'table':
      return {
        id, kind: 'table', x: 48, y: 420, w: 698, h: 132, header: true, color: '#dbeafe',
        cells: [['Số', 'Chục', 'Đơn vị'], ['45', '', ''], ['72', '', ''], ['', '', '']],
      };
    default:
      return { id, kind: 'text', x: 60, y: 200, w: 460, h: 48, text: 'Nhấp để sửa nội dung văn bản...', size: 15, color: '#1e293b', bold: false, align: 'left' };
  }
}
