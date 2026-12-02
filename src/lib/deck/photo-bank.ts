// Kho ảnh minh hoạ theo chủ đề cho khung ảnh lớn của bộ nhận diện bài giảng (kit.ts).
// Ảnh tạo bằng Canva AI (phong cách minh hoạ 3D mềm, màu pastel, không chữ), lưu ở public/deck/anh/<id>.webp (1200×900).
// Chọn ảnh theo từ khoá xuất hiện trong chữ của trang / tên bài; không khớp chủ đề nào thì khung dùng hình 3D (topicIcon).
export type PhotoTopic = { id: string; label: string; words: string[]; mon?: string }; // mon: chỉ dùng cho môn này

export const PHOTO_TOPICS: PhotoTopic[] = [
  { id: 'thuc-vat', label: 'Thực vật', words: ['thực vật', 'cây', 'lá cây', 'hoa', 'rễ', 'hạt', 'mầm', 'trồng cây', 'vườn'] },
  { id: 'dong-vat', label: 'Động vật', words: ['động vật', 'con vật', 'chim', 'con cá', 'thú rừng', 'côn trùng', 'loài vật'] },
  { id: 'vat-nuoi', label: 'Vật nuôi', words: ['vật nuôi', 'gà', 'vịt', 'chó', 'mèo', 'trâu', 'lợn', 'chăn nuôi'] },
  { id: 'gia-dinh', label: 'Gia đình', words: ['gia đình', 'bố mẹ', 'ông bà', 'anh chị', 'người thân', 'mẹ', 'bố', 'ngôi nhà', 'nhà em'] },
  { id: 'truong-hoc', label: 'Trường học', words: ['trường', 'lớp học', 'thầy cô', 'thầy giáo', 'cô giáo', 'bạn bè', 'sân trường', 'học sinh'] },
  { id: 'co-the', label: 'Cơ thể người', words: ['cơ thể', 'cơ quan', 'giác quan', 'xương', 'hô hấp', 'tiêu hoá', 'tiêu hóa', 'tuần hoàn', 'sức khoẻ', 'sức khỏe', 'răng'] },
  { id: 'an-uong', label: 'Ăn uống', words: ['ăn uống', 'thức ăn', 'bữa ăn', 'dinh dưỡng', 'rau', 'hoa quả', 'trái cây', 'món ăn'] },
  { id: 'thoi-tiet', label: 'Thời tiết', words: ['thời tiết', 'mưa', 'nắng', 'gió', 'mùa', 'bão', 'mây'] },
  { id: 'bau-troi', label: 'Bầu trời', words: ['mặt trời', 'mặt trăng', 'ngôi sao', 'bầu trời', 'trái đất', 'ngày và đêm'] },
  { id: 'nuoc', label: 'Nước, sông hồ', words: ['dưới nước', 'nguồn nước', 'nước sạch', 'giọt nước', 'tưới nước', 'sông', 'suối', 'ao', 'ao hồ', 'hồ nước', 'dòng sông'] },
  { id: 'bien-dao', label: 'Biển đảo', words: ['biển', 'đảo', 'tàu thuyền', 'bờ biển', 'hải đăng', 'ngư dân'] },
  { id: 'que-huong', label: 'Quê hương', words: ['quê hương', 'làng quê', 'quê em', 'cánh đồng', 'lúa', 'đồng ruộng', 'luỹ tre', 'lũy tre'] },
  { id: 'thanh-pho', label: 'Thành phố', words: ['thành phố', 'phố', 'đô thị', 'nhà cao tầng', 'thủ đô', 'hà nội'] },
  { id: 'giao-thong', label: 'Giao thông', words: ['giao thông', 'xe', 'đèn tín hiệu', 'đường phố', 'qua đường', 'phương tiện'] },
  { id: 'tet', label: 'Tết, lễ hội', words: ['tết', 'mùa xuân', 'lễ hội', 'bánh chưng', 'trung thu', 'năm mới'] },
  { id: 'an-toan', label: 'An toàn', words: ['an toàn', 'phòng tránh', 'tai nạn', 'đuối nước', 'nguy hiểm', 'phòng cháy'] },
  { id: 'the-thao', label: 'Thể thao', words: ['thể thao', 'vận động', 'bóng đá', 'bơi', 'thể dục', 'trò chơi vận động'] },
  { id: 'sach', label: 'Sách, đọc', words: ['sách', 'đọc', 'thư viện', 'câu chuyện', 'truyện', 'bài thơ', 'kể chuyện'] },
  { id: 'do-choi', label: 'Đồ chơi', words: ['đồ chơi', 'búp bê', 'diều', 'trò chơi', 'gấu bông'] },
  { id: 'tien', label: 'Tiền Việt Nam', words: ['tiền', 'nghìn đồng', 'mua bán', 'cửa hàng', 'giá tiền'] },
  { id: 'dong-ho', label: 'Đồng hồ, thời gian', words: ['đồng hồ', 'giờ phút', 'thời gian', 'xem giờ', 'mấy giờ'] },
  { id: 'lich', label: 'Lịch, ngày tháng', words: ['lịch', 'ngày tháng', 'tháng', 'tuần lễ', 'xem lịch'] },
  { id: 'hinh-hoc', label: 'Hình học', words: ['hình học', 'hình phẳng', 'hình khối', 'tam giác', 'hình vuông', 'hình tròn', 'chữ nhật', 'khối', 'góc', 'đường thẳng', 'đoạn thẳng', 'chu vi', 'diện tích'], mon: 'toan' },
  { id: 'do-dai', label: 'Đo độ dài', words: ['độ dài', 'xăng-ti-mét', 'xăng ti mét', 'mét', 'ki-lô-mét', 'thước', 'đo'] },
  { id: 'khoi-luong', label: 'Cân, khối lượng', words: ['cân', 'ki-lô-gam', 'kilôgam', 'gam', 'khối lượng', 'nặng', 'nhẹ'] },
  { id: 'dung-tich', label: 'Lít, dung tích', words: ['lít', 'mi-li-lít', 'dung tích', 'chai', 'ca nước'] },
  { id: 'so-dem', label: 'Số và phép tính', words: ['số', 'đếm', 'so sánh', 'phép cộng', 'phép trừ', 'phép nhân', 'phép chia', 'bảng nhân', 'bảng chia', 'phân số', 'số thập phân'], mon: 'toan' },
  { id: 'rung-nui', label: 'Rừng núi', words: ['rừng', 'núi', 'đồi', 'cao nguyên', 'thác'] },
  { id: 'nghe-nghiep', label: 'Nghề nghiệp', words: ['nghề', 'nghề nghiệp', 'công việc', 'bác sĩ', 'nông dân', 'công nhân', 'chú bộ đội'] },
  { id: 'moi-truong', label: 'Môi trường', words: ['môi trường', 'rác', 'vệ sinh', 'bảo vệ môi trường', 'ô nhiễm', 'tái chế'] },
];

export const photoSrc = (id: string) => `/deck/anh/${id}.webp`;
const norm = (s: string) => ` ${s.toLocaleLowerCase('vi').replace(/[^\p{L}\d-]+/gu, ' ')} `;

/** Các chủ đề khớp chữ, xếp theo điểm (từ dài khớp được điểm cao hơn; trùng nguyên từ) */
export function rankTopics(text: string, subject?: string): string[] {
  const t = norm(text);
  return PHOTO_TOPICS.filter((p) => !p.mon || p.mon === subject).map((p) => ({ id: p.id, s: p.words.reduce((n, w) => {
    const k = ` ${w} `; let c = 0, i = t.indexOf(k);
    while (i >= 0 && c < 5) { c++; i = t.indexOf(k, i + 1); }
    return n + c * (w.includes(' ') ? 3 : 1);
  }, 0) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.id);
}
