# EduChain Kids Studio — Product & UI Specification

> **Tài liệu chuẩn:** phạm vi sản phẩm, nhận diện thương hiệu, giao diện, dữ liệu, tương tác và tiêu chuẩn xuất bản/in của Worksheet Studio.
>
> **Phiên bản tài liệu:** P1.4  
> **Nhánh triển khai:** `feat/studio-p1-4-brand-ui`  
> **PR giao diện:** #117  
> **Trạng thái:** Đặc tả định hướng và tiêu chí nghiệm thu; không đồng nghĩa mọi tính năng đã được triển khai.
>
> Cập nhật tài liệu này khi có thay đổi đã thống nhất về UI, kiến trúc, dữ liệu hoặc tiêu chuẩn xuất bản. Ghi rõ trạng thái **Đã triển khai / Đang triển khai / Đề xuất** để tránh nhầm lẫn giữa thiết kế và tính năng thực tế.

---

## 1. Tầm nhìn sản phẩm

EduChain Kids Studio là công cụ biên soạn phiếu học tập dành cho giáo viên tiểu học. Trải nghiệm kết hợp ba mô hình:

1. **Canva-like editor:** không gian thiết kế trực quan, kéo thả và chỉnh sửa thành phần.
2. **Block Builder:** câu hỏi, văn bản, hình ảnh và thành phần bố cục là các khối độc lập.
3. **Question Bank:** lấy câu hỏi từ ngân hàng nội dung, sau đó chọn cách trình bày phù hợp.

Mục tiêu là giúp giáo viên tạo phiếu bài tập đẹp, dễ đọc, dễ tái sử dụng và in ra sắc nét; không biến Studio thành trình soạn thảo văn bản đơn giản.

### Nguyên tắc cốt lõi

- Dễ sử dụng với giáo viên không chuyên thiết kế.
- Canvas A4 là trọng tâm của trải nghiệm.
- Dữ liệu câu hỏi gốc bất biến.
- Một câu hỏi có thể có nhiều biến thể trình bày độc lập.
- Thiết kế trên màn hình phải tương ứng đáng tin cậy với bản PDF/in.
- Ưu tiên hiệu năng, khả năng phục hồi và tương thích dữ liệu cũ.

## 2. Phạm vi phiên bản

### P1.3 — Nền tảng Canvas

P1.3 là nền tảng kỹ thuật hiện có, gồm các khả năng đã được xây dựng trong nhánh trước: thao tác canvas, chọn/di chuyển/thay đổi kích thước khối, lịch sử Undo/Redo, trang A4, lưu bản nháp và các kiểm tra hồi quy canvas.

**Không xem các kiểm tra logic canvas là bằng chứng cho chất lượng in hoặc trải nghiệm biên tập hoàn chỉnh.**

### P1.4 — Thiết kế lại giao diện

Mục tiêu P1.4 là thống nhất hệ thống giao diện và ngôn ngữ thị giác trước khi mở rộng sâu các tính năng.

Phạm vi:
- Header nhận diện EduChain Kids.
- Thanh công cụ dọc.
- Thư viện thiết kế bên trái.
- Danh sách thumbnail/trang.
- Canvas A4 trung tâm.
- Bảng thuộc tính bên phải.
- Thanh công cụ canvas và thanh trạng thái.
- Responsive ở mức phù hợp; trải nghiệm biên tập đầy đủ ưu tiên desktop/tablet ngang.

Bản Demo P1.4 hiện là **bản duyệt UI**. Các nút hoặc khu vực minh họa không được mặc định hiểu là tính năng đã hoàn chỉnh. Cần kiểm tra tương tác và kết nối dữ liệu trước khi nghiệm thu.

### Các giai đoạn sau P1.4

- **P1.5 — Design tools:** văn bản, font, màu, hình ảnh, hình học, bảng, ô li, đường kẻ, căn chỉnh, nhóm, khóa và quản lý lớp.
- **P1.6 — Question presentation:** nhiều kiểu trình bày cho cùng câu hỏi, giữ nguyên nội dung và định danh nguồn.
- **P1.7 — Publishing:** Print Renderer, PDF chất lượng cao, kiểm tra trước in và tối ưu quy trình xuất bản.

## 3. Nhận diện thương hiệu

### Logo chính thức

Sử dụng hình logo do người dùng cung cấp làm nguồn tham chiếu:

- Biểu tượng lục giác dạng mảnh ghép.
- Bốn ký tự **E – D – K – C** nằm trong các mảnh ghép.
- Các mảng màu: xanh dương, xanh lá, tím, cam và hồng.
- Wordmark viết liền: **EduChainKids**.
- Chữ nhiều màu theo đúng thứ tự nhận diện:
  - **Edu:** xanh dương.
  - **Chain:** xanh lá.
  - **K:** vàng.
  - **ids:** hồng.

Không thay bằng logo chữ EK tự chế, biểu tượng puzzle chung hoặc wordmark một màu.

### Tài sản thương hiệu

**Ưu tiên:** lấy file logo vector/SVG chính thức từ tài sản dự án nếu có. Ảnh tham chiếu trong hội thoại chỉ là căn cứ thị giác; SVG dựng lại chỉ là phương án tạm thời, chưa được coi là master logo chính thức.

Yêu cầu:
- Logo không méo tỷ lệ.
- Có phiên bản ngang (biểu tượng + wordmark) cho header.
- Có phiên bản biểu tượng riêng khi không đủ chiều ngang.
- Giữ khoảng thở quanh logo.
- Không áp hiệu ứng, viền hoặc màu làm sai nhận diện.

### Bảng màu giao diện đề xuất

Bảng màu dưới đây là token định hướng cho Studio, không thay thế màu chính xác lấy từ file brand gốc:

| Token | Màu tham chiếu | Công dụng |
|---|---|---|
| Brand navy | `#1D3477` | Nền/nhấn thương hiệu đậm |
| Brand blue | `#147CC3` | Hành động chính, liên kết, trạng thái chọn |
| Brand green | `#43AD50` | Thành công, lưu, nhóm công cụ phụ |
| Brand yellow | `#F4BD21` | Điểm nhấn, cảnh báo nhẹ |
| Brand pink | `#E63D91` | Điểm nhấn nội dung, tiêu đề |
| Workspace | `#EAF3FF` | Nền vùng làm việc |
| Surface | `#FFFFFF` | Panel, thanh công cụ |
| Text primary | `#142B55` | Nội dung chính |
| Text secondary | `#657896` | Nội dung phụ |
| Border | `#DCE7F5` | Viền và phân cách |

Duy trì độ tương phản và trạng thái focus/hover/disabled rõ ràng. Không dùng màu thương hiệu thay cho mọi trạng thái; giao diện phải có phân cấp thị giác.

## 4. Đặc tả bố cục giao diện

### 4.1 Header trên cùng

Thành phần:
- Nút menu/điều hướng.
- Logo ngang EduChainKids.
- Tên Studio và tên phiếu.
- Trạng thái lưu/đồng bộ.
- Undo và Redo.
- Zoom.
- Toàn màn hình.
- Xem trước.
- Xuất PDF.
- Lưu.

Quy tắc:
- Header cố định trong vùng ứng dụng.
- Trạng thái lưu phải phân biệt: đang lưu, đã lưu, có thay đổi, lỗi lưu và chỉ lưu cục bộ.
- Không báo “Đã lưu” nếu thao tác lưu chưa được xác nhận.
- Các hành động quan trọng phải có tooltip/nhãn dễ hiểu.

### 4.2 Thanh công cụ dọc

Nhóm công cụ dự kiến:
1. Thiết kế.
2. Câu hỏi.
3. Thành phần.
4. Hình ảnh.
5. Văn bản.
6. Mẫu phiếu.
7. Thư viện.
8. Cài đặt.

Hiển thị icon và nhãn tiếng Việt. Công cụ đang chọn có nền/viền nhận diện rõ. Có thể thu gọn trên màn hình hẹp.

### 4.3 Thư viện bên trái

Các nội dung:
- Tìm kiếm.
- Danh mục/chủ đề/lớp học.
- Mẫu phiếu.
- Ngân hàng câu hỏi.
- Thành phần.
- Hình ảnh/tài nguyên.
- Văn bản mẫu.

Yêu cầu:
- Nội dung thư viện cuộn độc lập, không làm canvas nhảy vị trí.
- Có trạng thái rỗng, đang tải và lỗi.
- Thẻ tài nguyên có tên, mô tả ngắn và hành động thêm.
- Khi thêm câu hỏi, tạo bản thể hiện trong Studio; không ghi đè câu hỏi nguồn.

### 4.4 Danh sách trang

- Thumbnail trực quan của từng trang.
- Chọn trang hiện hành.
- Thêm trang.
- Nhân bản trang.
- Xóa trang có xác nhận khi cần.
- Đổi thứ tự trang bằng kéo thả (giai đoạn triển khai).
- Hiển thị số trang và trạng thái trang.
- Thao tác trang không được làm mất dữ liệu các trang khác.

### 4.5 Canvas trung tâm

- Khổ mặc định A4 dọc: **794 × 1123 CSS px** theo hệ tọa độ thiết kế hiện tại.
- Tỷ lệ khổ giấy phải được giữ khi zoom.
- Có nền workspace phân biệt rõ với trang giấy.
- Hỗ trợ zoom, lưới tùy chọn, chọn thành phần và vùng chọn.
- Thành phần không bị biến dạng khi đổi zoom.
- Canvas không được là ảnh chụp raster của toàn bộ thiết kế.
- Có thể hiển thị vùng an toàn/lề in và cảnh báo nội dung vượt vùng in.

### 4.6 Bảng thuộc tính bên phải

Các nhóm:
- Nội dung.
- Kiểu chữ.
- Màu chữ và màu nền.
- Viền, độ dày, kiểu nét, bo góc.
- Kích thước và vị trí X/Y/W/H.
- Căn lề, khoảng cách và phân phối.
- Sắp xếp lớp: đưa lên trước/sau.
- Khóa/mở khóa.
- Nhóm/tách nhóm.
- Bố cục và hiệu ứng (nếu loại thành phần hỗ trợ).

Bảng thuộc tính phải phản ánh đúng thành phần đang chọn. Không hiển thị các điều khiển giả không có hành vi.

### 4.7 Thanh trạng thái dưới

Hiển thị:
- Tên phiếu.
- Khổ giấy.
- Trang hiện tại/tổng số trang.
- Bật/tắt lưới.
- Công cụ căn chỉnh.
- Zoom và điều khiển zoom.

## 5. Hệ thống thành phần thiết kế

Các loại thành phần mục tiêu:
- Tiêu đề, đoạn văn, chú thích.
- Khối câu hỏi.
- Khối đáp án/lựa chọn.
- Đường kẻ và vùng viết câu trả lời.
- Bảng, ô vuông, ô li.
- Hình học cơ bản.
- Khung, nhãn, huy hiệu, sticker.
- Hình ảnh minh họa.
- Header/footer trang.
- Thành phần trang trí.

Mỗi thành phần cần có:
- Định danh ổn định.
- Loại thành phần rõ ràng.
- Tọa độ và kích thước.
- Thuộc tính trình bày.
- Khả năng chọn, di chuyển, thay đổi kích thước và sắp xếp lớp phù hợp.
- Hành vi khi in được xác định rõ.

## 6. Bảo toàn dữ liệu câu hỏi

Đây là nguyên tắc kiến trúc bắt buộc.

### 6.1 Nguồn dữ liệu bất biến

- Câu hỏi gốc trong ngân hàng không bị sửa bởi thao tác Studio.
- Mỗi khối câu hỏi trong thiết kế lưu tham chiếu nguồn và snapshot cần thiết.
- Nội dung hiển thị có thể được trình bày theo nhiều kiểu, nhưng thay đổi bố cục không được làm thay đổi câu hỏi nguồn.
- Chỉnh sửa bản thể hiện chỉ cập nhật dữ liệu thiết kế của Studio.

### 6.2 Tách nội dung và cách trình bày

Mô hình khái niệm:
- **Question Source:** định danh và nguồn câu hỏi.
- **Question Snapshot:** bản chụp nội dung được sử dụng trong thiết kế.
- **Presentation Variant:** kiểu hiển thị cụ thể.
- **Canvas Element:** vị trí, kích thước và thuộc tính trên trang.

Một câu hỏi có thể có nhiều Presentation Variant. Các biến thể phải độc lập với nhau và cùng truy về nguồn/snapshot thích hợp.

### 6.3 Tương thích và lưu trữ

- Giữ tương thích dữ liệu `WsDeck` hiện có.
- Giữ `slide_decks.data` JSONB và bucket `teacher-assets` hiện có.
- Không Base64 ảnh vào JSON thiết kế.
- Không thay schema Supabase trong P1.4 nếu chưa có quyết định riêng và migration được duyệt.
- Không xóa hoặc ghi đè dữ liệu cũ.

## 7. Tiêu chuẩn xuất bản và in — Print Quality

> **Mục tiêu bắt buộc:** PDF và bản in phải sắc nét ở kích thước thật, không mờ chữ, vỡ hình, lỗi font tiếng Việt, lệch bố cục hoặc cắt nội dung.

### 7.1 Không chụp Canvas làm PDF

Không dùng screenshot/canvas bitmap của toàn trang làm nguồn PDF cuối cùng.

Cần một **Print Renderer** độc lập, đọc cùng dữ liệu thiết kế có cấu trúc và render lại nội dung theo kích thước vật lý của trang.

### 7.2 Vector-first

Giữ ở dạng vector khi có thể:
- Văn bản.
- Đường kẻ.
- Khung và đường viền.
- Hình học.
- Icon/vector artwork.
- Logo.

Ưu tiên SVG/PDF vector cho logo và hình minh họa dạng vector. Không raster hóa chữ và đường nét chỉ để thuận tiện xuất file.

### 7.3 Ảnh raster và DPI

- Mục tiêu ảnh raster: **300 DPI tại kích thước in thực tế**.
- Kiểm tra độ phân giải hữu dụng dựa trên kích thước ảnh sau khi đặt lên trang, không chỉ dựa vào kích thước pixel ban đầu.
- Cảnh báo khi ảnh có DPI hiệu dụng thấp hơn mục tiêu.
- Không phóng ảnh nhỏ lên kích thước lớn mà không cảnh báo.
- Giữ đúng tỷ lệ ảnh; crop phải là thao tác có chủ đích.

300 DPI là mục tiêu cho ảnh raster; nội dung vector không bị giới hạn bởi DPI theo cách tương tự.

### 7.4 Khổ giấy và kích thước vật lý

- A4 dọc: 210 × 297 mm.
- A4 ngang: 297 × 210 mm nếu được hỗ trợ.
- PDF phải khai báo đúng MediaBox/CropBox tương ứng kích thước trang.
- Không co giãn trang để “fit” nếu làm thay đổi kích thước thiết kế.
- Tính vùng an toàn và vùng không in được của máy in; cung cấp tùy chọn bleed chỉ khi có nhu cầu in chuyên nghiệp.

### 7.5 Font và tiếng Việt

- Nhúng font vào PDF khi giấy phép font cho phép.
- Kiểm tra font có glyph tiếng Việt đầy đủ.
- Không tự ý thay font khi export nếu font gốc thiếu glyph; phải cảnh báo hoặc dùng fallback đã xác định.
- Giữ weight, style, cỡ chữ, kerning và xuống dòng nhất quán.
- Tránh lỗi dấu tiếng Việt bị tách, mất hoặc chồng lên ký tự.

### 7.6 Hình ảnh và tài nguyên

- Ưu tiên ảnh nguồn chất lượng cao.
- Không dùng thumbnail độ phân giải thấp làm ảnh in nếu có file gốc.
- Giữ alpha/transparency đúng.
- Kiểm tra ảnh lỗi hoặc URL tài nguyên không truy cập được trước khi xuất.
- Không nhúng ảnh Base64 trực tiếp trong JSONB thiết kế.

### 7.7 Màu sắc

- Giữ màu ổn định giữa canvas, PDF và bản in trong giới hạn thiết bị.
- Cung cấp chế độ màu đầy đủ và chế độ tiết kiệm mực.
- Không cam kết màu màn hình khớp tuyệt đối mọi máy in; khác biệt thiết bị/mực/giấy cần được ghi nhận.
- Kiểm tra độ tương phản khi in trắng đen.

### 7.8 Phân trang và vùng in

- Mỗi trang thiết kế tương ứng đúng một trang PDF.
- Không cắt khối qua trang ngoài ý muốn.
- Có cảnh báo khi nội dung vượt vùng in.
- Kiểm tra header/footer, số trang, lề và khoảng cách.
- Hỗ trợ in nhiều trang đúng thứ tự.

### 7.9 Xem trước và cảnh báo trước in

Trước khi xuất PDF, cần bước kiểm tra:
- Trang đúng kích thước.
- Nội dung nằm trong vùng in.
- Không có thành phần bị ẩn ngoài ý muốn.
- Không thiếu font/glyph tiếng Việt.
- Không có ảnh lỗi hoặc ảnh độ phân giải thấp.
- Không có thành phần tràn/cắt.
- Số trang và thứ tự trang chính xác.

### 7.10 Chế độ xuất

Mục tiêu sản phẩm:
1. **PDF chất lượng cao:** ưu tiên độ sắc nét và chất lượng ảnh.
2. **PDF tiết kiệm mực:** nền/đồ trang trí được tối ưu để giảm mực nhưng không làm mất nội dung học tập.
3. **Print preview:** xem trước trước khi tải/in.

## 8. Quy trình lưu và phục hồi

- Phân biệt trạng thái chưa lưu, đang lưu, đã lưu và lỗi lưu.
- Có autosave với debounce hợp lý.
- Có local draft recovery khi mất kết nối.
- Không xóa bản nháp local khi đồng bộ thất bại.
- Cảnh báo khi rời trang nếu còn thay đổi chưa lưu.
- Không tuyên bố đã lưu vào cloud khi chỉ lưu local.
- Demo mode phải được đánh dấu rõ và không ghi vào Supabase thật.

## 9. Khả năng truy cập và responsive

- Desktop là môi trường biên tập chính.
- Tablet ngang cần hỗ trợ các panel và canvas có thể thu gọn.
- Điện thoại ưu tiên xem, duyệt, thao tác cơ bản; không giả định toàn bộ công cụ biên tập phức tạp phù hợp màn hình nhỏ.
- Nút có vùng chạm đủ lớn.
- Có nhãn cho icon-only buttons.
- Có focus state bàn phím.
- Không dùng màu sắc làm tín hiệu duy nhất.
- Ngôn ngữ giao diện tiếng Việt rõ ràng, nhất quán.

## 10. Ràng buộc kỹ thuật

- Giữ stack hiện tại: Next.js, React, TypeScript, Tailwind CSS.
- Không viết lại toàn bộ Studio nếu có thể mở rộng kiến trúc P1.3 an toàn.
- Không thay schema Supabase hoặc cấu trúc lưu dữ liệu nếu chưa được duyệt.
- Giữ khả năng đọc dữ liệu cũ.
- Không để route demo ảnh hưởng route Studio đang hoạt động.
- Không merge vào `main` hoặc deploy production khi chưa có phê duyệt rõ ràng.
- Tách UI, model dữ liệu, canvas interaction và print renderer thành các lớp có trách nhiệm rõ ràng.
- Các hành động UI phải có chức năng thật; tránh nút giả trong bản nghiệm thu.

## 11. Kiểm thử và tiêu chí nghiệm thu

### 11.1 UI

- [ ] Logo và wordmark đúng nhận diện EduChainKids.
- [ ] Header, toolbar, thư viện, page strip, canvas, properties panel đúng bố cục đã duyệt.
- [ ] Các panel cuộn độc lập và không che canvas ngoài ý muốn.
- [ ] Responsive desktop/tablet; hành vi mobile có chủ đích.
- [ ] Không có nút giả hoặc trạng thái lưu gây hiểu nhầm.

### 11.2 Canvas

- [ ] Zoom không làm sai tọa độ tương tác.
- [ ] Move/resize đúng ở nhiều mức zoom.
- [ ] Undo/Redo khôi phục chính xác.
- [ ] Duplicate/delete/lock hoạt động đúng.
- [ ] Nhiều trang không làm mất dữ liệu.
- [ ] Local draft khôi phục đúng sau reload.

### 11.3 Dữ liệu câu hỏi

- [ ] Câu hỏi nguồn không thay đổi sau chỉnh sửa Studio.
- [ ] Snapshot được giữ khi duplicate, save, reload và export.
- [ ] Nhiều kiểu trình bày không ghi đè lẫn nhau.
- [ ] Dữ liệu cũ vẫn mở được.

### 11.4 PDF và bản in

- [ ] PDF A4 có kích thước vật lý đúng.
- [ ] Chữ và đường nét là vector khi phù hợp.
- [ ] Font tiếng Việt được nhúng hoặc có cảnh báo rõ.
- [ ] Ảnh raster đạt mục tiêu 300 DPI tại kích thước in hoặc có cảnh báo.
- [ ] Logo không mờ/vỡ.
- [ ] Không có nội dung bị cắt hoặc tràn trang.
- [ ] Nhiều trang đúng thứ tự.
- [ ] In thử ở 100% / Actual Size cho kết quả đúng kích thước.
- [ ] Kiểm tra cả màu và trắng đen.
- [ ] Chế độ tiết kiệm mực vẫn giữ độ dễ đọc.

### 11.5 Kỹ thuật

- [ ] `npm run check:worksheet-canvas`
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Kiểm tra trình duyệt thực tế.
- [ ] Kiểm tra PDF xuất ra bằng PDF viewer và bản in thử.

Không đánh dấu PASS nếu chưa có log/kết quả thực tế.

## 12. Lộ trình phát triển và quản lý thay đổi

| Giai đoạn | Phạm vi | Trạng thái |
|---|---|---|
| P1.3 | Canvas foundation và regression hardening | Nền tảng hiện có |
| P1.4 | Brand UI và bố cục Studio | Demo UI/đang duyệt |
| P1.5 | Công cụ thiết kế hoàn chỉnh | Chưa triển khai đầy đủ |
| P1.6 | Biến thể trình bày câu hỏi | Định hướng |
| P1.7 | Print Renderer và PDF chuyên nghiệp | Đặc tả, chưa nghiệm thu |

Mỗi PR cần:
- Ghi rõ phạm vi và ngoài phạm vi.
- Nêu file/route bị ảnh hưởng.
- Nêu thay đổi dữ liệu (nếu có).
- Chạy các kiểm tra phù hợp.
- Có ảnh chụp giao diện trước/sau khi thay đổi UI.
- Có PDF mẫu và checklist khi thay đổi print renderer.
- Không gộp thay đổi không liên quan vào cùng PR.
- Không merge/deploy nếu chưa được người dùng phê duyệt.

## 13. Nhật ký quyết định

| Phiên bản | Quyết định |
|---|---|
| P1.3 | Giữ nền tảng Canvas hiện có và khả năng tương thích dữ liệu |
| P1.4 | Thiết kế lại giao diện theo nhận diện logo EduChainKids gốc |
| P1.4 | Bố cục gồm header, toolbar dọc, thư viện, danh sách trang, canvas, properties |
| P1.4 | Bản in phải sắc nét; không dùng screenshot canvas làm PDF cuối |
| P1.4 | Vector-first cho chữ/đường nét/logo; raster image mục tiêu 300 DPI |
| P1.4 | Câu hỏi gốc bất biến; presentation variant độc lập |

---

## 14. Quy tắc cập nhật tài liệu

Khi bổ sung tính năng:
1. Cập nhật đúng mục đặc tả liên quan.
2. Ghi trạng thái **Đã triển khai / Đang triển khai / Đề xuất**.
3. Ghi quyết định kiến trúc và ảnh hưởng dữ liệu.
4. Bổ sung tiêu chí kiểm thử/ nghiệm thu.
5. Không xóa quyết định cũ nếu chưa ghi lại lý do thay đổi.

**Tài liệu này là nguồn tham chiếu sản phẩm cho các PR Studio tiếp theo. Nếu code khác đặc tả, ghi rõ sai khác và cập nhật sau khi được thống nhất; không âm thầm coi code demo là chuẩn cuối cùng.**
