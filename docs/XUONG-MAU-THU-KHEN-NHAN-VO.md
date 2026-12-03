# Xưởng mẫu Thư khen & Nhãn vở — phân tích prompt "Creative Studio" + kế hoạch

> Trạng thái (03/12/2026): **GĐ0 + GĐ1 xong**; GĐ2–GĐ4 chưa làm. Đối chiếu prompt "EduChain Kids Creative Studio" với mã hiện có.

## 1. Hiện trạng (đã có trong app)

| Phần | Ở đâu | Ghi chú |
|---|---|---|
| Thư khen: 27 mẫu (23 trên `main` + 4 mẫu bản sắc đang sửa dở) | `src/lib/praise/templates.ts` | Mẫu là **mã TS**: SVG nền + toạ độ px cố định 1414×1000, lọc Hợp khối / Mới / Trang trọng / Vui nhộn / Tranh vẽ |
| Vẽ thư | `src/lib/praise/render.ts` (canvas) | Chữ vẽ trực tiếp, sửa được tới lúc xuất |
| Trình chỉnh kiểu Canva | `PraiseEditor.tsx` + `src/lib/praise/design.ts` | Dời/phóng khối, thêm chữ, hình, emoji 3D, ảnh; biến `{ten} {lop} {ngay} {truong} {gv}`. **Chỉ lưu localStorage** theo mẫu |
| Xuất hàng loạt PDF / PNG / in | `PraiseLetters.tsx`, `pdf.ts` | Không đụng tới |
| Ảnh học sinh theo ô | `src/lib/praise/photos.ts` | |
| Nhãn vở: 14 chủ đề (đang sửa dở, chưa commit) | `src/lib/vanban/class-print.ts` `labelsHtml`, `ClassPrint.tsx` | In HTML, chủ đề viết trong mã |
| Nhân vật | `public/brand/milo*.webp` (Milo, giáo sư, họa sĩ, phi hành gia, bác sĩ, robot), emoji 3D `public/emoji/f3d` | **Mỗi nhân vật 1 biểu cảm**; chưa có danh mục nhân vật |
| Quyền | `user_roles`, `is_system_admin_user()` (0064), mẫu kho file `teacher_assets` (0043) | Chưa có bảng mẫu / nhân vật |

## 2. Prompt so với app

**Giữ:** thư viện mẫu có tìm/lọc, thư viện nhân vật + biểu cảm, đặt nhân vật (vị trí/tỉ lệ), lưu "bộ phối" dùng lại, quản trị tải lên – duyệt – lưu trữ, toạ độ chuẩn hoá 0–1, tách lớp nền / khung / trang trí / ô chữ, không sửa SVG gốc.

**Điều chỉnh cho hợp app:**
- Không dùng Tailwind — app dùng CSS theo tiền tố; khu vực mới dùng tiền tố `xm-` (`src/styles/xm.css`).
- **Không làm trang Composer 3 cột riêng** — `PraiseEditor` đã là trình chỉnh kiểu Canva; nâng cấp nó (thêm ngăn Nhân vật bên trái, thuộc tính bên phải) để khỏi trùng chức năng.
- Tên nhân vật theo bản sắc (mục 2, `BAN-SAC`): gia đình **Milo** đổi trang phục, tên tiếng Việt. Ánh xạ: Scientist → *Milo nhà khoa học*, Astronaut → *Milo phi hành gia* (có), Little Artist → *Milo họa sĩ* (có), Little Doctor → *Milo bác sĩ* (có), Little Reader → *Milo giáo sư/đọc sách* (có), Fairy Princess / School Boy / School Girl → **chưa có hình**. Không dùng ảnh chụp trẻ em thật.
- Các khoá `student_name`, `school_name`… ánh xạ vào biến sẵn có (`{ten}`, `{truong}`…), không đổi bộ xuất.
- Mẫu có sẵn trong mã vẫn là "mẫu hệ thống" (luôn published, version 1); DB chỉ chứa mẫu/nhân vật quản trị tải lên + bộ phối của giáo viên.

**Bỏ / hoãn:** bảng `creative_templates` + `creative_characters` + `creative_assets` riêng (gộp thành 1 bảng `creative_assets` có `kind`), PNG khung nhãn vở dạng SVG upload (giai đoạn sau).

## 3. Hợp đồng tích hợp

```ts
// src/lib/creative/types.ts
type Composition = {
  templateId: string;          // 'vinh-danh' (mẫu mã) hoặc uuid (mẫu tải lên)
  templateVersion: number;
  templateType: 'certificate' | 'notebook_label';
  character?: { id: string; expression: string; position: { x: number; y: number; scale: number }; flip?: boolean };
  colors?: Record<string, string>;
  design?: PraiseDesign;       // phần chỉnh kiểu Canva sẵn có
};
```
`PraiseLetters` / `labelsHtml` nhận `Composition` → vẽ như cũ + vẽ nhân vật ở lớp trên nền, dưới chữ. Bộ xuất PDF/PNG/in không đổi.

## 4. Giai đoạn

**GĐ0 — chốt phần đang dở** (nhánh mới từ `main`): 14 chủ đề nhãn vở + 4 thư khen bản sắc đang chưa commit trên `feat/gop-phieu-chinh-ta` (PR #102 đã merge).

**GĐ1 — Nhân vật, không cần DB** (vừa)
- `src/lib/creative/characters.ts`: danh mục nhân vật `{ id, name, category, expressions: { [key]: src }, defaultSlot, compat: ['certificate','notebook_label'] }` từ ảnh Milo có sẵn.
- Mẫu thư khen thêm `charSlot?: { x, y, scale }` (0–1); mẫu nào đang gắn cứng Milo thì chuyển sang slot.
- `PraiseEditor`: ngăn **Nhân vật** (chọn, biểu cảm, kéo đặt, thanh tỉ lệ, lật, "về vị trí gợi ý"); lưu vào `design.character`.
- Nhãn vở: chọn nhân vật (hoặc "Milo theo môn" như hiện nay) thay cho Milo gắn cứng.

**GĐ2 — Lưu bộ phối trên máy chủ** (vừa) — migration `0095_creative_studio.sql`
- `creative_compositions` (owner = giáo viên, `template_type`, `template_id`, `name`, `config jsonb ≤ 20 KB`), RLS: chỉ chủ sở hữu đọc/ghi.
- Thay localStorage bằng bảng này (giữ localStorage làm dự phòng + tự chuyển một lần). Giáo viên dùng lại trên PC và điện thoại.

**GĐ3 — Quản trị tải mẫu / nhân vật** (lớn)
- Bảng `creative_assets` (`kind` template|character|decoration, `category`, `status` draft|published|archived, `version`, `format`, `orientation`, `source_path`, `preview_path`, `width`, `height`, `compat`, `meta jsonb` chứa slots/biểu cảm). RLS: giáo viên đọc `published`; chỉ `is_system_admin_user()` ghi; không xoá cứng (archive).
- Bucket `creative-studio` (riêng tư; đọc qua URL ký, chỉ file của asset published) theo cây thư mục `templates/certificates|notebook-labels`, `characters`, `decorations`, `previews`, `manifests`.
- Trang `/quan-tri/xuong-mau`: tải lên SVG/PNG/WebP (kiểm nền trong suốt, nén WebP trên trình duyệt), sửa thông tin, **kéo ô chữ / ô nhân vật trên bản xem trước**, xem thử với tên mẫu, Xuất bản / Lưu trữ. SVG tải lên phải lọc (bỏ `<script>`, `on*`, `href` ngoài) trước khi lưu.
- Bộ vẽ thư khen đọc thêm mẫu từ DB (vẽ SVG nền + ô chữ theo slots).

**GĐ4 — Thư viện mẫu** (nhỏ): lưới thẻ dùng chung cho thư khen + nhãn vở: tìm tên, lọc loại / khổ / chiều, nhãn Mới, xem lớn.

## 5. Rủi ro / cần quyết
- **Hình nhân vật**: Fairy Princess, School Boy, School Girl và **các biểu cảm** (vui, ngạc nhiên, cổ vũ…) chưa có — cần người dùng cung cấp PNG/WebP nền trong suốt cùng phong cách Milo 3D. Không có hình thì GĐ1 chỉ có 6 Milo × 1 biểu cảm.
- Migration chạy tay trên Supabase sau khi `csdl-bao-mat` duyệt; thử RLS bằng tài khoản giáo viên / quản trị / phụ huynh.
- Hiệu năng: ảnh nhân vật tải lười, bản `-sm` cho lưới; không setState mỗi khung khi kéo (gom bằng rAF, chỉ cập nhật khi thả).
- Kiểm tra: `npx tsc --noEmit -p .`, `npx eslint src/lib/creative src/lib/praise src/components/classroom`, xem thử in / xuất PDF với 30 em.
