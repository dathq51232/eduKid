// Kiểu dữ liệu cho Studio Bộ đề & Phiếu bài tập A4 (kiểu Canva thu nhỏ)
// Kích thước chuẩn A4 dọc ở 96 DPI: 794 × 1123 px

export const PW = 794;
export const PH = 1123;

export type WsFrameTheme = 'blue' | 'green' | 'yellow' | 'coral' | 'purple' | 'mint';

export const WS_THEMES: Record<WsFrameTheme, { label: string; frame: string; accent: string; soft: string; badge: string }> = {
  blue:   { label: 'Xanh dương (Tiếng Việt)', frame: '#5B9BD5', accent: '#1E5FA8', soft: '#EAF4FF', badge: '#EC4899' },
  green:  { label: 'Xanh lá (Toán)',          frame: '#76B947', accent: '#2E7D32', soft: '#ECF8E5', badge: '#4CAF50' },
  yellow: { label: 'Vàng nắng (Toán)',        frame: '#F5DA6B', accent: '#B45309', soft: '#FFFBEB', badge: '#F59E0B' },
  coral:  { label: 'Cam san hô',              frame: '#F4847A', accent: '#C2410C', soft: '#FFF1F0', badge: '#EA580C' },
  purple: { label: 'Tím mộng mơ',             frame: '#9F8FEF', accent: '#6D28D9', soft: '#F5F3FF', badge: '#7C3AED' },
  mint:   { label: 'Bạc hà dịu mắt',          frame: '#56C2A6', accent: '#0F766E', soft: '#ECFEFF', badge: '#0D9488' },
};

export type MascotBadge = 'crab' | 'turtle' | 'octopus' | 'lobster' | 'cactus' | 'bee' | 'star' | 'owl';

export const MASCOT_EMOJI: Record<MascotBadge, string> = {
  crab: '🦀',
  turtle: '🐢',
  octopus: '🐙',
  lobster: '🦞',
  cactus: '🌵',
  bee: '🐝',
  star: '⭐',
  owl: '🦉',
};

export type WsElBase = {
  id: string;
  /** Nhóm các thành phần thuộc cùng một câu hỏi trong Studio. */
  questionGroupId?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lock?: boolean;
};

/** 1. Khung đầu trang: Họ tên + Lớp + Tiêu đề lớn */
export type WsHeaderEl = WsElBase & {
  kind: 'header';
  title: string;
  /** dòng nhỏ dưới tiêu đề (môn, lớp, chủ đề) */
  sub?: string;
  showStudentInfo: boolean;
  nameLabel: string;
  classLabel: string;
};

/** 2. Nhãn vần / chủ điểm có băng dính washi 2 góc */
export type WsRibbonEl = WsElBase & {
  kind: 'ribbon';
  text: string;
  bg: string;
  tapeColor: string;
  textColor: string;
};

/** 3. Tiêu đề bài tập có số thứ tự + linh vật */
/** Nguồn gốc ổn định của câu hỏi được đưa vào tài liệu Studio. */
export type WsQuestionSource = {
  provider: 'app' | 'teacher' | 'generated' | 'imported';
  questionId: string;
  lessonId?: string;
  version?: number;
};

/** Bản chụp nội dung tại thời điểm đưa câu hỏi vào Studio; không phụ thuộc ngân hàng thay đổi. */
export type WsQuestionSnapshot = {
  type: string;
  prompt: string;
  options: string[];
  left?: string[];
  blanks?: string[];
  statements?: string[];
  answer?: Record<string, unknown>;
  explanation?: string;
  lessonTitle?: string;
  outcome?: string;
  muc?: 1 | 2 | 3;
};

export type WsQuestionDesign = {
  displayType: 'original' | 'choice-cards' | 'picture-choice' | 'fill-blank' | 'matching' | 'true-false' | 'ordering';
  layout: 'stack' | 'image-top' | 'image-left' | 'compact';
  illustrationUrl?: string;
  backgroundImageUrl?: string;
  backgroundColor: string;
  borderColor: string;
  accentColor: string;
  imageSize: 'small' | 'medium' | 'large';
};

export const DEFAULT_QUESTION_DESIGN: WsQuestionDesign = {
  displayType: 'original',
  layout: 'stack',
  backgroundColor: '#ffffff',
  borderColor: '#e2e8f0',
  accentColor: '#2563eb',
  imageSize: 'medium',
};

export type WsPromptEl = WsElBase & {
  kind: 'prompt';
  design?: WsQuestionDesign;
  num: string;
  mascot: MascotBadge;
  text: string;
  highlight?: string;
  /** Liên kết về câu hỏi gốc và bản chụp bất biến tại thời điểm nhập. */
  questionSource?: WsQuestionSource;
  questionSnapshot?: WsQuestionSnapshot;
  /** Đáp án chỉnh riêng trong tài liệu Studio; không ghi ngược vào ngân hàng. */
  answerOverride?: Record<string, unknown>;
};

/** 4. Trắc nghiệm A B C D (có thể kèm hình minh họa) */
export type WsMcqItem = {
  q: string;
  opts: string[];
};
export type WsMcqEl = WsElBase & {
  kind: 'mcq';
  items: WsMcqItem[];
  cols: 2 | 4;
  bullet: MascotBadge | 'dot';
  sideImg?: 'none' | 'cubes' | 'triangle' | 'clock';
};

/** 5. Bài tập Nối (2 hàng ngang: hình ↔ đám mây từ, hoặc 2 cột) */
export type WsMatchEl = WsElBase & {
  kind: 'match';
  layout: 'rows' | 'cols';
  leftItems: { label: string; icon?: string }[];
  rightItems: { label: string }[];
};

/** 6. Thẻ hình ảnh + điền chỗ chấm (dùng cho vần ap/op/et/ut) */
export type WsFillCardsEl = WsElBase & {
  kind: 'fill_cards';
  shape: 'rect' | 'octagon';
  items: { icon: string; caption: string }[];
};

/** 7. Bảng Đúng ghi Đ, sai ghi S */
export type WsTfEl = WsElBase & {
  kind: 'tf_table';
  scene: 'house' | 'desk' | 'none';
  rows: string[];
};

/** 8. Đoàn tàu số (có thể điền sẵn hoặc để trống cho HS viết) */
export type WsTrainEl = WsElBase & {
  kind: 'train';
  carShape: 'square' | 'circle';
  bubbleText: string;
  cars: string[];
  colorTheme: 'pastel' | 'bright';
};

/** 9. Bảng tính con vật (Gấu / Khỉ cầm bảng lượn sóng) */
export type WsCalcCardEl = WsElBase & {
  kind: 'calc_card';
  animal: 'bear' | 'monkey' | 'rabbit' | 'owl';
  borderColor: string;
  lines: string[];
};

/** 10. Các thẻ pill màu pastel (So sánh > < = hoặc từ ngữ sắp xếp) */
export type WsPillsEl = WsElBase & {
  kind: 'pills';
  items: string[];
  cols: 2 | 3 | 4;
  showWriteLine?: boolean;
};

/** 11. Vòng tròn viết tiếng có dòng kẻ chấm + huy hiệu cá/vỏ sò */
export type WsWriteCirclesEl = WsElBase & {
  kind: 'write_circles';
  groups: { badgeIcon: string; badgeText: string; circles: number }[];
};

/** 12. Gạch bỏ tiếng khác loại (tôm hùm + hàng bong bóng từ) */
export type WsOddOneEl = WsElBase & {
  kind: 'odd_one';
  badgeText: string;
  words: string[];
};

/** 13. Chữ tự do */
export type WsTextEl = WsElBase & {
  kind: 'text';
  text: string;
  size: number;
  color: string;
  bold: boolean;
  italic?: boolean;
  align: 'left' | 'center' | 'right';
  bg?: string;
  /** màu viền khung (bỏ trống = không viền) */
  border?: string;
};

/** 14. Hình ảnh / Icon 3D / Hình học */
export type WsImgEl = WsElBase & {
  kind: 'img';
  src: string;
  svgKind?: 'cubes' | 'triangle' | 'desk' | 'house';
};

/** 15. Dòng kẻ để học sinh viết: ô li, kẻ ngang, chấm */
export type WsLinesEl = WsElBase & {
  kind: 'lines';
  style: 'oli' | 'ke' | 'cham';
  rows: number;
  color: string;
};

/** 16. Bảng (dòng đầu tô màu nếu header) */
export type WsTableEl = WsElBase & {
  kind: 'table';
  cells: string[][];
  header: boolean;
  color: string;
};

export type WsEl =
  | WsHeaderEl
  | WsRibbonEl
  | WsPromptEl
  | WsMcqEl
  | WsMatchEl
  | WsFillCardsEl
  | WsTfEl
  | WsTrainEl
  | WsCalcCardEl
  | WsPillsEl
  | WsWriteCirclesEl
  | WsOddOneEl
  | WsTextEl
  | WsImgEl
  | WsLinesEl
  | WsTableEl;

export type WsPage = {
  id: string;
  theme: WsFrameTheme;
  showStudentBar: boolean;
  elements: WsEl[];
};

export type WsPrintDocument = { html: string; screenCss?: string; filename?: string };

export type WsDeck = {
  id: string;
  /** Tài liệu in gốc: khi có, Studio hiển thị/chỉnh sửa trực tiếp HTML thay vì dựng lại các khối tự do. */
  document?: WsPrintDocument;
  /** Metadata và dữ liệu nguồn dùng để lưu/mở lại từ thư viện của giáo viên. */
  library?: {
    documentId?: string;
    documentType: 'worksheet' | 'exam';
    subject: 'toan' | 'tieng-viet' | 'tieng-anh';
    grade: number;
    topic?: string;
    sourceData?: Record<string, unknown>;
  };
  title: string;
  pages: WsPage[];
  updatedAt: string;
};

export const wsUid = () => 'w' + Math.random().toString(36).slice(2, 9);
