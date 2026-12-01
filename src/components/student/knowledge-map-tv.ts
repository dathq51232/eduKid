// "Bản đồ kiến thức" — Tiếng Việt (Kết nối tri thức) lớp 1–5, dựng từ dữ liệu bài theo tuần (src/lib/content/tv*.ts).
// Lớp 2–5: đảo "Đọc hiểu theo chủ điểm" (mỗi chủ điểm một trạm) + 3 đảo kỹ năng (Từ ngữ · Câu · Dấu câu, viết hoa).
//   Mỗi bài tuần luyện các mảng kỹ năng (ctx.focus) → kết quả bài tính cho mọi trạm có mảng đó và trạm chủ điểm của tuần.
// Lớp 1: Âm và chữ · Vần · Chủ đề học kì 2 · Ôn tập (mỗi bài / cặp tuần một trạm).
// CHỈ DÙNG Ở MÁY CHỦ (nhập dữ liệu bài học) — trình duyệt chỉ nhận MapDef đã dựng.
import { TV1_HK1 } from '@/lib/content/tv1-hk1';
import { TV1_HK2 } from '@/lib/content/tv1-hk2';
import { TV2_TOPICS, TV2_WEEKS } from '@/lib/content/tv2';
import { TV3_TOPICS, TV3_WEEKS } from '@/lib/content/tv3';
import { TV4_TOPICS, TV4_WEEKS } from '@/lib/content/tv4';
import { TV5_TOPICS, TV5_WEEKS } from '@/lib/content/tv5';
import { F, placeNodes, regions, type MapBundle, type MapLink, type MapNode, type MapTip, type RegionId } from './knowledge-map-types';

type Skill = { id: string; name: string; icon: string; region: RegionId; keys: string[]; know: string; tip: MapTip };
const S = (id: string, name: string, icon: string, region: RegionId, keys: string[], know: string, tip: [string, string, string]): Skill =>
  ({ id, name, icon, region, keys, know, tip: { name: tip[0], how: tip[1], example: tip[2] } });

// ---------- trạm kỹ năng từng khối ----------
const CHINH_TA = (spells: string) => S('chinh-ta', 'Chính tả âm, vần dễ lẫn', 'writing-hand', 'tk', ['chinhta'],
  `Phân biệt khi viết: ${spells}.`,
  ['Nhớ quy tắc k, gh, ngh', 'Viết k, gh, ngh khi đứng trước e, ê, i; trước các âm khác viết c, g, ng.', 'kẻ, ghế, nghỉ · cá, gà, ngủ']);

const TU_SV = S('tu-su-vat', 'Từ chỉ sự vật', 'teddy-bear', 'so', ['suvat'],
  'Từ chỉ sự vật là từ chỉ người, con vật, đồ vật, cây cối…',
  ['Hỏi "Ai? Cái gì? Con gì?"', 'Từ trả lời được câu hỏi Ai?, Cái gì?, Con gì? là từ chỉ sự vật.', 'Cái gì? → quyển vở, cái bút']);
const TU_HD = S('tu-hoat-dong', 'Từ chỉ hoạt động', 'person-running', 'so', ['hoatdong'],
  'Từ chỉ hoạt động cho biết người, con vật đang làm gì.',
  ['Hỏi "Làm gì?"', 'Từ trả lời câu hỏi "làm gì?" là từ chỉ hoạt động.', 'Bạn Nam làm gì? → đá bóng']);
const TU_DD = S('tu-dac-diem', 'Từ chỉ đặc điểm', 'rainbow', 'so', ['dacdiem'],
  'Từ chỉ đặc điểm cho biết màu sắc, hình dáng, tính nết… của sự vật.',
  ['Hỏi "Thế nào?"', 'Từ trả lời câu hỏi "thế nào?" là từ chỉ đặc điểm.', 'Bông hoa thế nào? → đỏ thắm']);
const DAU_CAU = S('dau-cau', 'Dấu chấm, chấm hỏi, chấm than', 'red-question-mark', 'tk', ['daucau'],
  'Cuối câu kể dùng dấu chấm, câu hỏi dùng dấu chấm hỏi, câu bộc lộ cảm xúc hoặc yêu cầu dùng dấu chấm than.',
  ['Nghe giọng đọc', 'Hỏi thì cuối câu có dấu chấm hỏi, reo vui thì có dấu chấm than.', 'Bạn đi đâu đấy? · Ôi, đẹp quá!']);

const SKILLS: Record<number, Skill[]> = {
  2: [
    TU_SV, TU_HD, TU_DD,
    S('cau-gioi-thieu', 'Câu giới thiệu', 'waving-hand', 'ps', ['gioithieu'],
      'Câu giới thiệu dùng để giới thiệu người, vật theo mẫu Ai (cái gì, con gì) là gì?',
      ['Mẫu "Ai là gì?"', 'Có từ "là" nối hai bộ phận của câu.', 'Em là học sinh lớp 2.']),
    S('cau-hoat-dong', 'Câu nêu hoạt động', 'person-biking', 'ps', ['neuhd'],
      'Câu nêu hoạt động cho biết ai (con gì) làm gì, theo mẫu Ai làm gì?',
      ['Mẫu "Ai làm gì?"', 'Tìm bộ phận trả lời câu hỏi "làm gì?".', 'Chú mèo đang bắt chuột.']),
    S('cau-dac-diem', 'Câu nêu đặc điểm', 'sunflower', 'ps', ['neudd'],
      'Câu nêu đặc điểm cho biết người, vật như thế nào, theo mẫu Ai thế nào?',
      ['Mẫu "Ai thế nào?"', 'Bộ phận đứng sau trả lời câu hỏi "thế nào?".', 'Bầu trời trong xanh.']),
    S('chu-cai', 'Bảng chữ cái', 'abacus', 'tk', ['chucai'],
      'Thuộc thứ tự các chữ cái tiếng Việt; xếp tên theo thứ tự bảng chữ cái.',
      ['Đọc thuộc theo thứ tự', 'Đọc đúng thứ tự: a, ă, â, b, c, d, đ, e, ê…', 'An, Bình, Cúc → xếp theo a, b, c']),
    S('viet-hoa', 'Viết hoa tên riêng', 'triangular-flag', 'tk', ['viethoa', 'diali'],
      'Viết hoa chữ cái đầu câu, tên người và tên địa lí Việt Nam.',
      ['Viết hoa mỗi tiếng của tên', 'Tên người, tên địa lí Việt Nam: viết hoa chữ cái đầu của mỗi tiếng.', 'Hà Nội · Nguyễn Văn An']),
    DAU_CAU,
    S('dau-phay', 'Dấu phẩy', 'pencil', 'tk', ['dauphay'],
      'Dấu phẩy ngăn cách các từ cùng chỉ sự vật, hoạt động hoặc đặc điểm đứng liền nhau trong câu.',
      ['Tách các từ cùng loại', 'Giữa các từ cùng loại đứng liền nhau thì đặt dấu phẩy.', 'Vườn nhà em có cam, bưởi, nhãn.']),
  ],
  3: [
    S('tu-loai', 'Từ chỉ sự vật, hoạt động, đặc điểm', 'teddy-bear', 'so', ['suvat', 'hoatdong', 'dacdiem'],
      'Nhận biết từ chỉ sự vật (người, vật…), từ chỉ hoạt động (làm gì) và từ chỉ đặc điểm (thế nào).',
      ['Ba câu hỏi', 'Cái gì? → sự vật; làm gì? → hoạt động; thế nào? → đặc điểm.', 'chim (sự vật) · hót (hoạt động) · líu lo (đặc điểm)']),
    S('trai-nghia', 'Từ có nghĩa trái ngược', 'balance-scale', 'so', ['trainghia'],
      'Từ có nghĩa trái ngược nhau là những từ nói về hai điều ngược nhau.',
      ['Ghép cặp ngược nhau', 'Tìm từ nói điều ngược lại với từ đã cho.', 'cao – thấp · nhanh – chậm']),
    S('giong-nghia', 'Từ có nghĩa giống nhau', 'puzzle-piece', 'so', ['giongnghia'],
      'Từ có nghĩa giống nhau có thể thay cho nhau trong câu mà nghĩa không đổi.',
      ['Thử thay vào câu', 'Thay từ này bằng từ kia, nếu câu vẫn đúng nghĩa thì hai từ có nghĩa giống nhau.', 'chăm chỉ – siêng năng']),
    S('so-sanh', 'So sánh', 'crescent-moon', 'so', ['sosanh'],
      'So sánh là đối chiếu sự vật này với sự vật khác có nét giống nhau, thường dùng các từ như, như là, giống như, tựa.',
      ['Tìm từ so sánh', 'Tìm hai sự vật được nối với nhau bằng như, như là, giống như.', 'Trăng tròn như quả bóng.']),
    S('cau-3-mau', 'Câu Ai là gì, làm gì, thế nào?', 'speaking-head', 'ps', ['gioithieu', 'neuhd', 'neudd'],
      'Câu giới thiệu (Ai là gì?), câu nêu hoạt động (Ai làm gì?), câu nêu đặc điểm (Ai thế nào?).',
      ['Nhìn bộ phận thứ hai', 'Trả lời "là gì?" → câu giới thiệu; "làm gì?" → nêu hoạt động; "thế nào?" → nêu đặc điểm.', 'Bé Na rất ngoan. → câu nêu đặc điểm']),
    S('kieu-cau', 'Câu kể, hỏi, cảm, khiến', 'speech-balloon', 'ps', ['kieucau4'],
      'Câu kể dùng để kể, tả; câu hỏi dùng để hỏi; câu cảm bộc lộ cảm xúc; câu khiến dùng để đề nghị, yêu cầu.',
      ['Nhìn mục đích và dấu câu', 'Câu hỏi có dấu chấm hỏi; câu khiến thường có hãy, đừng, chớ; câu cảm thường có ôi, quá, thật.', 'Hãy giữ trật tự! → câu khiến']),
    S('khi-nao-o-dau', 'Trả lời Khi nào? Ở đâu?', 'spiral-calendar', 'ps', ['khinao', 'odau'],
      'Tìm bộ phận chỉ thời gian (trả lời câu hỏi Khi nào?) và chỉ nơi chốn (trả lời câu hỏi Ở đâu?).',
      ['Đặt câu hỏi thử', 'Hỏi Khi nào? hoặc Ở đâu? cho câu, phần trả lời là bộ phận cần tìm.', 'Sáng nay, em đến thư viện. → Khi nào? Sáng nay']),
    S('bang-gi-de-lam-gi', 'Trả lời Bằng gì? Để làm gì?', 'bicycle', 'ps', ['banggi', 'delamgi'],
      'Tìm bộ phận chỉ phương tiện (trả lời Bằng gì?) và chỉ mục đích (trả lời Để làm gì?).',
      ['Tìm từ "bằng", "để"', 'Bộ phận trả lời Bằng gì? thường bắt đầu bằng "bằng"; Để làm gì? thường bắt đầu bằng "để".', 'Em đến trường bằng xe đạp.']),
    S('hai-cham', 'Dấu hai chấm', 'pencil', 'tk', ['haicham'],
      'Dấu hai chấm báo hiệu phần liệt kê hoặc lời nói của nhân vật ở phía sau.',
      ['Trước khi kể ra', 'Trước một loạt sự vật được kể ra thì đặt dấu hai chấm.', 'Vườn có nhiều cây: cam, bưởi, xoài.']),
    S('dau-cau', 'Dấu kết thúc câu, dấu phẩy', 'red-question-mark', 'tk', ['daucau', 'dauphay'],
      'Chọn đúng dấu kết thúc câu; dùng dấu phẩy ngăn cách các từ cùng loại hoặc bộ phận chỉ thời gian, nơi chốn ở đầu câu.',
      ['Dấu phẩy sau bộ phận chỉ thời gian', 'Bộ phận chỉ thời gian đứng đầu câu được ngăn với phần còn lại bằng dấu phẩy.', 'Mùa thu, lá vàng rơi.']),
    S('gach-ngang-ngoac-kep', 'Dấu gạch ngang, dấu ngoặc kép', 'speech-balloon', 'tk', ['gachngang', 'ngoackep'],
      'Dấu gạch ngang đặt ở đầu lời nói của nhân vật; dấu ngoặc kép đánh dấu lời nói trực tiếp hoặc từ ngữ được nhắc lại.',
      ['Lời nhân vật', 'Lời đối thoại xuống dòng thì có gạch ngang ở đầu; lời nói nằm trong câu thì đặt trong ngoặc kép.', 'Mẹ bảo: "Con học bài đi."']),
    S('viet-hoa', 'Viết hoa tên riêng', 'triangular-flag', 'tk', ['diali', 'nuocngoai'],
      'Viết hoa tên người, tên địa lí Việt Nam; viết đúng tên riêng nước ngoài.',
      ['Viết hoa chữ cái đầu mỗi tiếng', 'Tên riêng Việt Nam: viết hoa chữ cái đầu của mỗi tiếng.', 'Thành phố Hồ Chí Minh · sông Hồng']),
  ],
  4: [
    S('danh-tu', 'Danh từ', 'books', 'so', ['danhtu'],
      'Danh từ là từ chỉ sự vật: người, vật, hiện tượng tự nhiên, thời gian, đơn vị…',
      ['Thêm "những, các"', 'Từ đứng được sau "những", "các" thường là danh từ.', 'những quyển sách · các bạn']),
    S('dong-tu', 'Động từ', 'person-running', 'so', ['dongtu'],
      'Động từ là từ chỉ hoạt động, trạng thái của sự vật.',
      ['Thêm "đang, đã, sẽ"', 'Từ đứng được sau "đang", "đã", "sẽ" thường là động từ.', 'đang chạy · đã ngủ · sẽ đến']),
    S('tinh-tu', 'Tính từ', 'rainbow', 'so', ['tinhtu'],
      'Tính từ là từ chỉ đặc điểm của sự vật, hoạt động, trạng thái.',
      ['Thêm "rất, quá"', 'Từ đứng được sau "rất" hoặc trước "quá" thường là tính từ.', 'rất đẹp · cao quá']),
    S('tu-loai', 'Nhận biết từ loại', 'puzzle-piece', 'so', ['tuloai'],
      'Phân biệt danh từ, động từ, tính từ trong câu.',
      ['Thử ba cách thêm từ', '"những …" → danh từ; "đang …" → động từ; "rất …" → tính từ.', 'Chú chim (danh từ) hót (động từ) rất hay (tính từ).']),
    S('nhan-hoa', 'Nhân hoá', 'sun', 'so', ['nhanhoa'],
      'Nhân hoá là gọi hoặc tả sự vật bằng những từ ngữ vốn dùng cho người, làm sự vật trở nên sinh động, gần gũi.',
      ['Tìm từ dành cho người', 'Sự vật được gọi bằng ông, chị, bác… hoặc biết nói, cười, buồn như người.', 'Ông mặt trời thức dậy.']),
    S('tu-dien', 'Dùng từ điển, chọn từ', 'open-book', 'so', ['tudien', 'luachon'],
      'Tra từ điển để hiểu nghĩa của từ; chọn từ ngữ phù hợp nhất với câu văn.',
      ['Tra theo chữ cái đầu', 'Từ trong từ điển xếp theo thứ tự bảng chữ cái; đọc kĩ nghĩa rồi mới chọn từ.', '"chăm chỉ" tìm ở phần chữ C']),
    S('cau', 'Câu', 'speech-balloon', 'ps', ['cau'],
      'Câu diễn đạt một ý trọn vẹn, thường có đủ chủ ngữ và vị ngữ.',
      ['Đủ ý mới là câu', 'Đọc lên phải hiểu được ai (cái gì) làm gì hoặc thế nào.', 'Đàn chim bay về tổ.']),
    S('chu-vi-ngu', 'Chủ ngữ và vị ngữ', 'speaking-head', 'ps', ['chungu', 'vingu'],
      'Chủ ngữ chỉ người, vật được nói đến (trả lời Ai? Cái gì?); vị ngữ nêu hoạt động, đặc điểm của chủ ngữ (trả lời Làm gì? Thế nào?).',
      ['Hỏi Ai? rồi hỏi Làm gì?', 'Phần trả lời Ai? là chủ ngữ; phần trả lời Làm gì? (Thế nào?) là vị ngữ.', 'Bạn Lan / đang đọc sách.']),
    S('trang-ngu', 'Trạng ngữ thời gian, nơi chốn', 'spiral-calendar', 'ps', ['trangngu', 'tn_tg', 'tn_nc'],
      'Trạng ngữ bổ sung thông tin cho câu: chỉ thời gian (trả lời Khi nào?), chỉ nơi chốn (trả lời Ở đâu?).',
      ['Bỏ đi câu vẫn đủ ý', 'Trạng ngữ thường đứng đầu câu, ngăn với phần còn lại bằng dấu phẩy.', 'Trên cành cây, chim hót líu lo.']),
    S('trang-ngu-2', 'Trạng ngữ nguyên nhân, mục đích…', 'light-bulb', 'ps', ['tn_nn', 'tn_md', 'tn_pt'],
      'Trạng ngữ chỉ nguyên nhân trả lời Vì sao?, chỉ mục đích trả lời Để làm gì?, chỉ phương tiện trả lời Bằng gì?.',
      ['Nhìn từ mở đầu', 'vì, nhờ, tại → nguyên nhân; để, nhằm → mục đích; bằng, với → phương tiện.', 'Nhờ chăm chỉ, Nam học rất tiến bộ.']),
    S('gach-ngang', 'Dấu gạch ngang', 'pencil', 'tk', ['gachngang'],
      'Dấu gạch ngang đánh dấu lời nói của nhân vật, phần chú thích hoặc các ý được liệt kê.',
      ['Ba cách dùng', 'Đặt ở đầu lời đối thoại, trước phần chú thích, ở đầu mỗi ý liệt kê.', '– Chào cậu! – Nam nói.']),
    S('ngoac', 'Dấu ngoặc kép, dấu ngoặc đơn', 'speech-balloon', 'tk', ['ngoackep', 'ngoacdon'],
      'Dấu ngoặc kép đánh dấu lời nói trực tiếp hoặc từ ngữ dùng với ý nghĩa đặc biệt; dấu ngoặc đơn đánh dấu phần chú thích.',
      ['Chú thích dùng ngoặc đơn', 'Phần giải thích thêm đặt trong ngoặc đơn.', 'Vịnh Hạ Long (Quảng Ninh) rất đẹp.']),
    S('dau-cau', 'Dấu câu', 'red-question-mark', 'tk', ['daucau'],
      'Dùng đúng dấu chấm, dấu chấm hỏi, dấu chấm than, dấu phẩy trong câu và đoạn văn.',
      ['Đọc lại cả câu', 'Đọc to câu văn: chỗ ngắt hơi thường là dấu phẩy, hết ý là dấu kết thúc câu.', 'Hôm nay, lớp em đi tham quan.']),
    S('viet-hoa', 'Viết hoa tên riêng, tên cơ quan', 'triangular-flag', 'tk', ['dtrieng', 'coquan'],
      'Danh từ riêng là tên riêng của người, sự vật và phải viết hoa; tên cơ quan, tổ chức viết hoa chữ cái đầu của mỗi bộ phận tạo thành tên.',
      ['Viết hoa chữ đầu mỗi bộ phận', 'Tách tên thành từng bộ phận, viết hoa chữ cái đầu của mỗi bộ phận.', 'Trường Tiểu học Kim Đồng']),
  ],
  5: [
    S('dong-nghia', 'Từ đồng nghĩa', 'puzzle-piece', 'so', ['dongnghia'],
      'Từ đồng nghĩa là những từ có nghĩa giống nhau hoặc gần giống nhau.',
      ['Thay thử trong câu', 'Từ đồng nghĩa hoàn toàn thay được cho nhau; từ gần nghĩa thì chọn từ hợp với câu.', 'siêng năng – chăm chỉ – cần cù']),
    S('da-nghia', 'Từ đa nghĩa', 'foot', 'so', ['danghia'],
      'Từ đa nghĩa có một nghĩa gốc và một hay nhiều nghĩa chuyển; các nghĩa có liên quan với nhau.',
      ['Tìm nghĩa gốc trước', 'Nghĩa gốc thường chỉ bộ phận cơ thể hay sự vật cụ thể; nghĩa chuyển được suy ra từ nghĩa gốc.', 'chân (của người) – chân bàn – chân núi']),
    S('dai-tu', 'Đại từ', 'speaking-head', 'so', ['daitu'],
      'Đại từ dùng để xưng hô hoặc để thay thế danh từ, động từ, tính từ, giúp câu văn không lặp từ.',
      ['Thay cho từ đã nói', 'tôi, bạn, nó, họ… để xưng hô; vậy, thế… để thay thế.', 'Lan học giỏi, bạn ấy còn hát hay.']),
    S('ket-tu', 'Kết từ', 'right-arrow', 'so', ['kettu'],
      'Kết từ nối các từ ngữ hoặc các câu, cho biết quan hệ giữa chúng: và, với, của, nhưng, vì, nên…',
      ['Nối và chỉ quan hệ', '"nhưng" chỉ sự trái ngược; "vì … nên" chỉ nguyên nhân – kết quả.', 'Trời mưa nhưng em vẫn đi học.']),
    S('diep-ngu', 'Điệp từ, điệp ngữ', 'musical-notes', 'so', ['diepngu'],
      'Điệp từ, điệp ngữ là lặp lại một từ ngữ để nhấn mạnh ý hoặc gây ấn tượng.',
      ['Tìm từ được nhắc lại', 'Một từ ngữ được lặp lại có chủ ý trong câu, đoạn thơ.', 'Học, học nữa, học mãi.']),
    S('tu-dien', 'Từ loại, dùng từ điển', 'open-book', 'so', ['tuloai', 'tudien'],
      'Ôn danh từ, động từ, tính từ; tra từ điển để hiểu đúng nghĩa của từ.',
      ['Tra theo bảng chữ cái', 'Tìm theo chữ cái đầu, rồi đến các chữ tiếp theo.', '"đa nghĩa" tìm ở phần chữ Đ']),
    S('cau-ghep', 'Câu ghép', 'bridge-at-night', 'ps', ['caughep'],
      'Câu ghép do nhiều vế câu ghép lại; mỗi vế thường có đủ chủ ngữ và vị ngữ.',
      ['Đếm cụm chủ ngữ – vị ngữ', 'Có từ hai cụm chủ ngữ – vị ngữ đứng ngang nhau trở lên là câu ghép.', 'Mưa rơi, gió thổi.']),
    S('noi-cau-ghep', 'Nối các vế câu ghép', 'puzzle-piece', 'ps', ['noicaughep'],
      'Nối các vế câu ghép bằng kết từ (và, nhưng, vì … nên, nếu … thì…) hoặc bằng dấu câu (dấu phẩy, dấu chấm phẩy).',
      ['Cặp kết từ', 'vì … nên: nguyên nhân – kết quả; nếu … thì: điều kiện – kết quả.', 'Vì trời mưa nên đường trơn.']),
    S('lk-lap', 'Liên kết câu bằng lặp từ ngữ', 'spiral-shell', 'ps', ['lk_lap', 'lienket'],
      'Câu sau lặp lại từ ngữ đã có ở câu trước để nối hai câu với nhau.',
      ['Nhắc lại từ', 'Tìm từ ngữ ở câu sau giống hệt từ ngữ ở câu trước.', 'Nhà em có con mèo. Con mèo rất lười.']),
    S('lk-noi', 'Liên kết câu bằng từ ngữ nối', 'right-arrow', 'ps', ['lk_noi', 'lienket'],
      'Dùng từ ngữ nối (vì vậy, tuy nhiên, ngoài ra, sau đó…) để liên kết các câu.',
      ['Từ nối đứng đầu câu sau', 'Từ ngữ nối thường đứng đầu câu sau và cho biết quan hệ với câu trước.', 'Trời mưa to. Vì vậy, trận đấu bị hoãn.']),
    S('lk-thay', 'Liên kết câu bằng thay thế từ ngữ', 'speech-balloon', 'ps', ['lk_thay', 'lienket'],
      'Câu sau dùng đại từ hoặc từ ngữ cùng nghĩa để thay cho từ ngữ ở câu trước.',
      ['Tránh lặp từ', 'Thay tên đã nói bằng bạn ấy, nó, cậu bé…', 'Hà là học sinh giỏi. Bạn ấy rất chăm chỉ.']),
    S('gach-ngang', 'Dấu gạch ngang', 'pencil', 'tk', ['gachngang'],
      'Dấu gạch ngang đánh dấu lời nói của nhân vật, phần chú thích, các ý liệt kê hoặc nối các từ trong một liên danh.',
      ['Nối các từ trong liên danh', 'Giữa hai địa danh chỉ một tuyến đường thì đặt dấu gạch ngang.', 'chuyến tàu Hà Nội – Hải Phòng']),
    S('viet-hoa', 'Viết hoa', 'triangular-flag', 'tk', ['viethoa'],
      'Viết hoa tên người, tên địa lí, tên cơ quan, tổ chức, danh hiệu, giải thưởng.',
      ['Viết hoa chữ đầu mỗi bộ phận', 'Tên gồm nhiều bộ phận thì viết hoa chữ cái đầu của mỗi bộ phận.', 'Huân chương Lao động']),
    S('ten-nuoc-ngoai', 'Tên người, tên địa lí nước ngoài', 'airplane', 'tk', ['tennn'],
      'Viết hoa chữ cái đầu của mỗi bộ phận tạo thành tên; các tiếng trong một bộ phận nối bằng dấu gạch nối. Tên phiên âm Hán Việt viết như tên riêng Việt Nam.',
      ['Gạch nối giữa các tiếng', 'Phiên âm không theo Hán Việt thì giữa các tiếng của một bộ phận có gạch nối.', 'Lu-i Pa-xtơ · Bắc Kinh']),
  ],
};

const REGION_NAMES: Record<number, [string, string, string, string]> = {
  2: ['Từ ngữ', 'Câu', 'Đọc hiểu theo chủ điểm', 'Chính tả và dấu câu'],
  3: ['Từ ngữ', 'Câu', 'Đọc hiểu theo chủ điểm', 'Dấu câu và viết hoa'],
  4: ['Từ và cách dùng từ', 'Câu', 'Đọc hiểu theo chủ điểm', 'Dấu câu và viết hoa'],
  5: ['Từ và nghĩa của từ', 'Câu ghép và liên kết câu', 'Đọc hiểu theo chủ điểm', 'Dấu câu và viết hoa'],
};

type Week = { week: number; topic: string; readings: string; ctx: { focus: string[]; spell?: string[] } };
const WEEKS: Record<number, { weeks: Week[]; topics: Record<string, string> }> = {
  2: { weeks: TV2_WEEKS as Week[], topics: TV2_TOPICS },
  3: { weeks: TV3_WEEKS as Week[], topics: TV3_TOPICS },
  4: { weeks: TV4_WEEKS as Week[], topics: TV4_TOPICS },
  5: { weeks: TV5_WEEKS as Week[], topics: TV5_TOPICS },
};
const TOPIC_ICONS = ['seedling', 'school', 'house-with-garden', 'houses', 'rainbow', 'light-bulb', 'triangular-flag', 'desert-island', 'sunrise'];
const pad = (n: number) => String(n).padStart(2, '0');

function tvWeeklyBundle(grade: number): MapBundle | null {
  const src = WEEKS[grade];
  if (!src) return null;
  const [nSo, nPs, nHinh, nTk] = REGION_NAMES[grade];
  const regs = regions(nSo, nPs, nHinh, nTk);
  const spells = [...new Set(src.weeks.flatMap((w) => w.ctx.spell ?? []))];
  const skills = [...SKILLS[grade]];
  if (spells.length) skills.push(CHINH_TA(spells.join(', ')));
  const topicIds = Object.keys(src.topics).filter((t) => t !== 'on');
  const raw: Omit<MapNode, 'x' | 'y'>[] = [
    ...skills.map((s) => ({ id: s.id, name: s.name, icon: F(s.icon), region: s.region, topics: s.keys, know: s.know, tips: [s.tip] })),
    ...topicIds.map((t, i) => {
      const reads = src.weeks.filter((w) => w.topic === t).flatMap((w) => w.readings.split(/;\s*/)).filter(Boolean);
      return {
        id: `cd-${t}`, name: src.topics[t], icon: F(TOPIC_ICONS[i % TOPIC_ICONS.length]), region: 'hinh' as const, topics: [`cd:${t}`],
        know: `Chủ điểm "${src.topics[t]}". Bài đọc: ${reads.join(', ')}.`,
        tips: [{ name: 'Đọc kĩ rồi trả lời', how: 'Đọc câu hỏi trước, rồi tìm câu văn trong bài có ý trả lời; trả lời đủ câu.', example: reads[0] ? `Bài đọc: ${reads[0]}` : 'Đọc to, rõ từng câu.' }],
      };
    }),
  ];
  const nodes = placeNodes(regs, raw);
  const lessons = src.weeks.map((w) => ({
    id: `tv${grade}-kntt-t${pad(w.week)}`,
    topics: [...w.ctx.focus, ...(w.topic !== 'on' ? [`cd:${w.topic}`] : []), ...((w.ctx.spell ?? []).length ? ['chinhta'] : [])],
  }));
  return {
    subject: 'tieng-viet',
    def: { grade, title: `Tiếng Việt ${grade}`, subject: 'tieng-viet', regions: regs, nodes, links: [], regionIcons: { so: 'open-book', ps: 'speech-balloon', hinh: 'books', tk: 'pencil' } },
    lessons,
  };
}

// ---------- Lớp 1 ----------
function tv1Bundle(): MapBundle {
  const regs = regions('Âm và chữ', 'Vần', 'Chủ đề học kì 2', 'Ôn tập');
  const all = [...TV1_HK1, ...TV1_HK2];
  const byId = new Map(all.map((l) => [l.id, l]));
  const after = (s: string) => s.replace(/^[^:.]*[:.]\s*/, '');
  const AM_TIP: MapTip = { name: 'Đánh vần rồi đọc trơn', how: 'Ghép âm đầu với âm sau, thêm dấu thanh, rồi đọc liền cả tiếng.', example: 'bờ – a – ba – huyền – bà' };
  const VAN_TIP: MapTip = { name: 'Ghép âm đầu với vần', how: 'Đánh vần âm đầu với vần, thêm dấu thanh, rồi đọc trơn cả tiếng.', example: 'bờ – an – ban – sắc – bán' };
  const DOC_TIP: MapTip = { name: 'Đọc to, rõ từng câu', how: 'Gặp tiếng khó thì đánh vần rồi đọc lại cả câu; đọc câu hỏi trước rồi tìm ý trả lời trong bài.', example: 'Đọc xong, kể lại một ý em thích.' };
  const raw: Omit<MapNode, 'x' | 'y'>[] = [];
  const AM_ICONS = ['abacus', 'pencil', 'notebook', 'writing-hand', 'open-book', 'closed-book'];
  for (let w = 1; w <= 6; w++) {
    const l = byId.get(`tv1-kntt-t${pad(w)}`); if (!l) continue;
    raw.push({ id: l.id, name: after(l.title), icon: F(AM_ICONS[w - 1]), region: 'so', topics: [l.id], know: `${l.title}. ${l.description ?? ''}`.trim(), tips: [AM_TIP] });
  }
  for (let w = 7; w <= 16; w += 2) {
    const a = byId.get(`tv1-kntt-t${pad(w)}`), b = byId.get(`tv1-kntt-t${pad(w + 1)}`);
    const ls = [a, b].filter((x): x is NonNullable<typeof x> => !!x); if (!ls.length) continue;
    const first = after(ls[0].title).split(/,\s*/).slice(0, 3).join(', ');
    raw.push({
      id: `van-${w}`, name: `Vần ${first}…`, icon: F(['blossom', 'sunflower', 'tulip', 'rose', 'cherry-blossom'][(w - 7) / 2]), region: 'ps', topics: ls.map((l) => l.id),
      know: ls.map((l) => `${l.title}. ${l.description ?? ''}`.trim()).join(' '), tips: [VAN_TIP],
    });
  }
  const CD_ICONS = ['grinning-face-with-smiling-eyes', 'house-with-garden', 'school', 'soap', 'ant', 'rainbow', 'sun', 'triangular-flag'];
  for (let c = 1; c <= 8; c++) {
    const l = byId.get(`tv1-kntt-c${pad(c)}`); if (!l) continue;
    raw.push({ id: l.id, name: after(l.title), icon: F(CD_ICONS[c - 1]), region: 'hinh', topics: [l.id], know: `${l.title}. ${l.description ?? ''}`.trim(), tips: [DOC_TIP] });
  }
  for (const id of ['tv1-kntt-t17', 'tv1-kntt-t18', 'tv1-kntt-c09']) {
    const l = byId.get(id); if (!l) continue;
    raw.push({ id: l.id, name: l.title.includes('cuối năm') ? 'Ôn tập cuối năm' : 'Ôn tập học kì 1', icon: F('star'), region: 'tk', topics: [l.id], know: `${l.title}. ${l.description ?? ''}`.trim(), tips: [DOC_TIP] });
  }
  const nodes = placeNodes(regs, raw);
  const links: MapLink[] = [];
  for (const reg of ['so', 'ps'] as const) {
    const list = raw.filter((n) => n.region === reg);
    for (let i = 1; i < list.length; i++) links.push({ from: list[i - 1].id, to: list[i].id });
  }
  return {
    subject: 'tieng-viet',
    def: { grade: 1, title: 'Tiếng Việt 1', subject: 'tieng-viet', regions: regs, nodes, links, regionIcons: { so: 'pencil', ps: 'writing-hand', hinh: 'books', tk: 'star' } },
    lessons: all.map((l) => ({ id: l.id, topics: [l.id] })),
  };
}

export function tvMapBundle(grade: number): MapBundle | null {
  return grade === 1 ? tv1Bundle() : tvWeeklyBundle(grade);
}
