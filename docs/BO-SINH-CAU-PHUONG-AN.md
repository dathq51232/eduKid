# Bộ sinh câu — công thức hiện có, số đo thật, lộ trình nâng cấp (12/2026)

Số liệu đo bằng `npx tsx scripts/do-phu-bo-sinh.ts 200` (sinh 200 lần mỗi cấp mỗi bài, đếm số câu KHÁC NHAU). Đo lại sau mỗi đợt nâng cấp.

## 1. Bốn cỗ máy đang chạy

| Cỗ máy | Ở đâu | Công thức | Bảo đảm đúng |
|---|---|---|---|
| **A. Bộ sinh theo bài** (Toán, TV, TA lớp 1–5) | `src/lib/practice/toan*.ts`, `tv*.ts`, `ta*.ts`, lõi `core.ts`, `kit.ts` | `Bài sách + phạm vi (scope) + kho mẫu theo cấp {L1..L5: [mẫu…]}` → `seed` → `rng` chọn mẫu đúng cấp → mẫu chọn số / từ trong phạm vi → câu + đáp án + lời giải. Đề 10 câu = 2 câu × 5 cấp, chống trùng bằng chữ ký câu. ~½ câu nối 3–5 cặp đổi sang lưới mảnh ghép. Chấm bằng cách **sinh lại đúng câu từ seed**. | `check:practice` (đủ câu mỗi cấp, không trùng, đáp án đúng được chấm đúng, đáp án sai bị chấm sai, phạm vi số), `check:knowledge` (tính lại mọi phép tính trong lời giải) |
| **B. Chuyên đề nâng cao** (29: 13 Toán, 13 TV, 3 TA) | `src/lib/practice/advanced/*` | **Sinh ngược từ đáp án**: khoá dạng → chọn đáp án/tham số trong miền "số đẹp" → thêm nhiễu nhận thức ở L4–L5 (dữ kiện thừa, hỏi ngược, nhiều bước) → ráp lời giải từng bước → phương án nhiễu lấy từ **lỗi sai thường gặp (traps)**. | Mỗi dạng Toán có hàm `brute` giải lại bằng vét cạn — `check:advanced` đối chiếu đáp án |
| **C. Bộ "Đổi bộ câu hỏi"** | `src/lib/sets.ts` | Toán theo sách: chỉ dùng câu sinh mới (A). Môn khác: trộn câu soạn sẵn của bài + câu các bài HỌC TRƯỚC cùng môn + câu ngân hàng đề ôn **trong phạm vi** (`scopeProblems` — không vượt trước). | `check:sets` |
| **D. Câu soạn thêm** (quản trị / Trợ lý Claude) | `app_questions` (0088), trang Soạn câu, `/api/claude-bot` | Câu tĩnh theo ma trận dạng × cấp, nạp vào bài khi học sinh mở khối. | Máy kiểm `parseSoan` / `draftIssues` / `verify-math` lúc nạp **và** lúc máy chủ nhận; quản trị duyệt trước khi xuất bản |

## 2. Số đo thật (710 bài, 200 lần sinh mỗi cấp)

- **Độ phủ: 710/710 bài có bộ sinh** — không bài nào chỉ trông vào câu soạn tay.
- Số câu khác nhau **ở cấp nghèo nhất** của mỗi bài:

| < 10 | 10–29 | 30–59 | 60–119 | ≥ 120 |
|---|---|---|---|---|
| **15 bài** | **44 bài** | 68 | 242 | 341 |

- Trung bình câu khác nhau L1/L2/L3/L4/L5: Toán 144/156/166/152/154 · TV 147/136/135/**115/120** · TA 194/196/149/162/**131**.
- **Lệch dạng câu** (tỉ lệ câu sinh ra):
  - Toán: điền 65% · chọn 1 28% · Đúng/Sai 4% · sắp xếp 2% · chọn nhiều 2% · nối / xếp nhóm ≈ 0%.
  - TV: chọn 1 57% · chọn nhiều 20% · sắp xếp 7% · nối / mảnh ghép / xếp nhóm 4% mỗi loại.
  - TA: chọn 1 59% · sắp xếp 21% · mảnh ghép 8% · nối 7%.

### Bài nghèo nhất (cấp yếu nhất chỉ ra < 12 câu khác nhau)
| Nhóm | Bài | Cấp yếu |
|---|---|---|
| Toán 2 đo lường | B15 Ki-lô-gam, B16 Lít, B17, B55 Đề-xi-mét…, B57, B56 Tiền Việt Nam | L1 chỉ 5–9 câu |
| Toán 2–3 hình học | T2 B25, B27, B46; T3 B18 Góc, B19, B21; T1 B14 Khối | L1 (9–11), có bài L4–L5 16–36 |
| Toán 2 bảng nhân / chia | B39 Bảng nhân 2, B43 Bảng chia 2, B66 Chắc chắn – có thể | L1 10–12 |
| TV nâng cao | Từ ghép – từ láy (**dùng chung 1 kho cho lớp 3, 4, 5**), Thành ngữ tục ngữ lớp 3, Câu đố lớp 1 | L4 chỉ 7; Câu đố L1–L2 19 |
| TA | GS2 Unit 1 (L4 6, L5 3), GS1 Unit 1 (L1 6, L3 5, L5 6), Spelling lớp 1 L5 10 | L3–L5 |

Danh sách đủ: chạy script, xem `uniq` của từng bài.

## 3. Lỗ hổng so với yêu cầu "độ phủ & chính xác tuyệt đối, phong phú"

1. **Đa dạng không đều**: 59 bài có ít nhất 1 cấp dưới 30 câu khác nhau → học sinh luyện 3–4 lượt là gặp lại câu cũ.
2. **Lệch dạng**: Toán gần như chỉ "điền"; TV/TA gần như chỉ "chọn 1". Thiếu nối, xếp nhóm, Đúng/Sai nhiều ý — chính là dạng tạo cảm giác "phong phú".
3. **Chuyên đề nâng cao Toán chỉ 13** — thiếu các dạng sân chơi trí tuệ phổ biến lớp 3–5: tổng – hiệu, tổng – tỉ, hiệu – tỉ, trung bình cộng, chuyển động, cấu tạo số, dãy cách đều, đếm hình, suy luận logic, tính diện tích hình ghép.
4. **TV/TA chưa máy kiểm được ngữ nghĩa** (từ trái nghĩa, thành ngữ, ngữ pháp TA): đúng sai phụ thuộc kho từ soạn tay → phải có người duyệt kho từ.
5. TV chuyên đề dùng chung một kho cho 3 lớp → chưa phân hoá độ khó theo lớp.

## 4. Nguyên tắc nâng cấp (bắt buộc, để "chính xác tuyệt đối")

- **Mẫu Toán**: mỗi mẫu mới phải tự tính đáp án bằng mã (không gõ tay), có lời giải từng bước, có traps; dạng nâng cao phải có `brute`. Đạt `npm run check:noi-dung` mới merge.
- **Kho từ TV/TA**: mỗi cặp từ / thành ngữ / câu mẫu có nguồn (SGK Kết nối tri thức, Global Success, từ điển), 1 giáo viên duyệt kho trước khi bật; câu sinh ra chỉ ghép từ kho đã duyệt.
- **Chỉ số chặn hồi quy**: thêm `do-phu-bo-sinh` vào CI với ngưỡng: mỗi bài sách ≥ 30 câu khác nhau mỗi cấp; không bài nào được tụt dưới số đo hiện tại.

## 5. Lộ trình — xếp theo hiệu quả trên mỗi token / mỗi giờ công

Nhận xét then chốt: **1 mẫu bộ sinh = hàng trăm câu đúng**; 1 câu soạn tĩnh = 1 câu. Đầu tư token vào **mẫu** (Toán) và **kho từ** (TV/TA) hiệu quả hơn soạn câu tĩnh hàng trăm lần. Câu tĩnh (Trợ lý Claude) chỉ dùng cho câu cần ngữ cảnh / bài đọc / L5 suy luận.

| Bước | Việc | Tác động | Công |
|---|---|---|---|
| **P0** | Đưa `do-phu-bo-sinh` vào CI (ngưỡng ở mục 4) | Không bao giờ tụt chất lượng | 1 buổi |
| **P1** | **Bộ "đổi vỏ" chung trong `kit.ts`**: từ một bài toán đã có đáp án, tự tạo thêm các vỏ Đúng/Sai nhiều ý (đáp án đúng + 2 traps), Nối (3–4 phép tính ↔ kết quả), Xếp nhóm (đúng / sai, chẵn / lẻ, > / <), Sắp xếp (bé → lớn) | Cả 410 bài Toán hết lệch "điền 65%" ngay; nhân 3–4 lần độ đa dạng **không cần viết mẫu từng bài** | 2–3 buổi |
| **P2** | Vá 15 bài < 10 và 44 bài 10–29 (bảng mục 2): thêm 2–3 mẫu cho cấp yếu, ưu tiên Toán 2 đo lường, hình học, TA Unit 1 | Không còn bài "nghèo" | Giao Claude theo lịch: mỗi lượt 1 bộ sinh → PR có check |
| **P3** | 10 chuyên đề nâng cao Toán 3–5 (mục 3.3), sinh ngược + brute + traps | Đúng thứ phụ huynh / giáo viên tìm mùa sân chơi trí tuệ — **mồi bán gói** | 1 chuyên đề / lượt, ~10 lượt |
| **P4** | Tách kho TV chuyên đề theo lớp 3 / 4 / 5; kho từ có nguồn + giáo viên duyệt | Chính xác ngữ nghĩa, phân hoá | Kho từ: Claude soạn nháp, cô duyệt |
| **P5** | Đề "thi thật" chấm ở máy chủ (core.ts đã ghi hướng làm) + chứng nhận | Điều kiện để thu phí cho đề luyện thi / kì thi định kì | 1–2 buổi |

## 6. Gắn với doanh thu

- P1 + P2 làm **miễn phí cho giáo viên** mạnh hơn (đề / phiếu đa dạng) → kéo giáo viên → kéo lớp → kéo phụ huynh.
- P3 + P5 là **sản phẩm thu phí cho phụ huynh**: "Luyện chuyên đề nâng cao" + "Đề thi thử có chứng nhận" theo gói học phí đã có.
- Quảng bá được bằng số thật: "710 bài, mỗi bài hàng trăm câu khác nhau, máy kiểm tra lại mọi phép tính".

## 7. Tiết kiệm token khi làm
- Một lượt = một bộ sinh / một chuyên đề, kết thúc bằng PR có `check:noi-dung` xanh; không đọc cả file nội dung lớn (dùng grep / graphify).
- Soạn mẫu bằng mô hình rẻ hơn (Sonnet); Opus chỉ rà các mẫu L4–L5 và chuyên đề.
- Ưu tiên P1 trước: một lần viết mã, có hiệu lực cho mọi bài Toán.
