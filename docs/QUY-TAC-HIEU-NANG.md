# Quy tắc hiệu năng — EduChain Kids

> Đọc trước khi thêm trang, thêm thư viện, thêm nội dung lớn hoặc sửa thanh điều hướng dùng chung.
> Mục tiêu: học sinh mở bài trên điện thoại cũ, mạng 4G yếu vẫn vào được trong ~2 giây; giáo viên chuyển trang không phải chờ.

## 1. Con số phải giữ

| Chỉ số | Mục tiêu | Đo bằng |
|---|---|---|
| JS tải lần đầu (gzip) — trang học sinh (`/lam-bai`, `/chon-bai`, `/ket-qua`) | ≤ 290 kB, càng ít càng tốt | `npm run build && npm run check:bundle` |
| JS tải lần đầu — trang công khai (`/`, `/gioi-thieu`) | ≤ 130 kB | như trên |
| JS tải lần đầu — trang giáo viên / phụ huynh / quản trị | ≤ 260–320 kB (xem `scripts/bundle-budget.json`) | như trên |
| Thời gian máy chủ phản hồi (TTFB) | ≤ 300 ms (trang công khai ≤ 150 ms) | DevTools › Network, hoặc `performance.getEntriesByType('navigation')` |
| LCP trên điện thoại | ≤ 2,5 s | Lighthouse (chế độ Mobile) / Vercel Speed Insights |
| CSS của một trang (gzip) | ≤ 45 kB | DevTools › Coverage |

Ngân sách từng trang nằm ở `scripts/bundle-budget.json`. **Muốn nâng ngân sách phải ghi lý do trong PR.**

## 2. Mười quy tắc khi viết mã

1. **Thư viện nặng chỉ tải khi cần** — `await import(...)` trong hàm/effect, không `import` ở đầu file:
   Supabase (~65 kB), three.js (~150 kB), pdfjs, xuất Word / Excel, chess.js, bộ sinh slide.
   Trang học sinh và thanh điều hướng dùng chung bị **eslint chặn** import tĩnh các thư viện này (`eslint.config.mjs`).
2. **Có cookie phiên mới tải Supabase** ở trang ai cũng vào được: `hasSessionCookie()` (`src/lib/supabase/session-hint.ts`).
3. **Nội dung học nạp theo khối**: trang học sinh dùng `loadGrade()` (`src/lib/grade-loader.ts`); `@/lib/content` (đủ 5 khối) chỉ dùng ở máy chủ hoặc tải chậm.
4. **Hàm / bảng tra nhỏ để ở file nhỏ riêng**, đừng để chung với bộ câu hỏi lớn — import một hàm cũng kéo cả file vào gói JS
   (ví dụ `ta1-vocab.ts` tách khỏi `ta1-hk1.ts`, `taN-vocab.ts`).
5. **Ưu tiên Server Component**: chỉ đặt `'use client'` cho phần cần tương tác; dữ liệu đọc sẵn ở máy chủ, truyền xuống dạng props gọn.
6. **Gộp truy vấn, không gọi thừa**: một trang ≤ 3 lượt gọi Supabase khi mở; dùng `Promise.all`, chọn đúng cột (`select('id, name')`), có `limit`.
   Không gọi `auth.getUser()` nhiều lần trong một lần dựng trang (dùng `getViewer()`).
7. **CSS theo khu vực**: lớp mới viết vào `src/styles/<tiền tố>.css` và import ở component dùng nó; không thêm vào `globals.css` trừ phần thật sự dùng chung.
8. **Ảnh**: `.webp`, đúng kích thước hiển thị, có `width`/`height`; ảnh dưới màn đầu thêm `loading="lazy"`. Không đặt file > 300 kB trong `public/` nếu trang tải nó.
9. **Phông chữ**: chỉ qua `next/font`, chỉ các độ đậm thật sự dùng, gắn biến phông vào đúng khu vực (như Lora/Be Vietnam Pro ở Tiện ích gia đình).
10. **Hoạt ảnh và cập nhật**: không `setState` mỗi khung hình hay mỗi 100–200 ms cho cả trang; đo kích thước bằng `ResizeObserver` rồi ghi biến CSS (xem `useFitZoom`);
    hoạt ảnh chỉ dùng `transform` / `opacity`.

## 3. Quy trình khi nâng cấp

1. **Trước khi làm tính năng lớn**: `npm run build && npm run check:bundle`, ghi lại số của các trang sẽ đụng tới.
2. **Làm xong**: chạy lại, so sánh. Trang nào tăng > 10 kB thì ghi vào mô tả PR: tăng bao nhiêu, vì sao, đã thử tải chậm chưa.
3. **Thêm thư viện npm mới**: ghi kích thước gzip (bundlephobia) vào PR; > 20 kB thì bắt buộc tải chậm.
4. **Sau khi merge**: mở bản Vercel, xem TTFB của trang vừa sửa (DevTools › Network › Doc) — không tệ hơn trước.
5. **Mỗi tháng một lần**: chạy `check:bundle`, xem 15 trang nặng nhất, chọn 1–2 trang để làm nhẹ.

## 4. Đã làm (để khỏi làm lại)

- Tách CSS theo khu vực, bỏ Supabase khỏi trang công khai (AccountLink tải chậm), nạp nội dung theo khối, gộp truy vấn trang lớp.
- 12/2026: trang Làm bài không còn gói sẵn Supabase (ô tên học sinh tải chậm); tách `ta1-vocab.ts` để không kéo bộ câu Tiếng Anh 1 vào mọi trang học;
  thêm `check:bundle` + ngân sách từng trang + chặn eslint cho trang học sinh.
  Đo (bảng First Load JS của `next build`): `/lam-bai` 344 → 270 kB, `/chon-bai` 194 → 189, `/quan-tri/to-chuyen-mon` 306 → 301,
  `/quan-tri/noi-dung` 243 → 238. Bản thật (educhainkids.com, đã có cache): TTFB 66–184 ms, tải xong 137–369 ms.
  Còn nặng nhất: Bài giảng 3D (378–391 kB, do three.js + trình soạn) — việc tiếp theo nếu cần.
