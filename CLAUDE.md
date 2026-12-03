# EduChain Kids — ghi chú cho trợ lý AI (đọc trước, đỡ phải mở nhiều file)

- Next.js 15 App Router + React 19 + TypeScript, Supabase (RLS, migrations trong `supabase/migrations`), CSS theo tiền tố khu vực (`dk-`/`cv-` trình soạn bài giảng, `qz-` làm bài, `cb-` chọn bài, `td-` thi đua…): phần dùng chung ở `src/app/globals.css`, kiểu riêng mỗi khu vực ở `src/styles/<tiền tố>.css` và được `import '@/styles/<tiền tố>.css'` ngay trong component dùng lớp đó (trang nào cần mới tải). Thêm lớp mới của khu vực nào thì viết vào file khu vực đó, nhớ import ở component mới. Icon: lucide-react; hình 3D: `public/emoji/f3d` (`src/lib/deck/f3d-catalog.ts`, `src/lib/emoji-3d.ts`).
- Trả lời người dùng bằng tiếng Việt, ngắn gọn; giao diện, chú thích code cũng bằng tiếng Việt.
- Bản sắc & quy tắc sản phẩm: `docs/BAN-SAC-EDUCHAINKIDS.md` (giọng Milo, tên “Đồ nghề của Milo” cho dạng câu hỏi, mức L1–L5, Mùa Mắt Xích, huy hiệu Cú). Làm nội dung / giao diện / đề thi mới phải theo tài liệu này; không dùng tên khoa cử (thi Hương, Hội, Đình…) hay tên dạng bài theo con giáp.
- Bản đồ nhanh:
  - Học sinh: `src/app/chon-bai`, `src/app/lam-bai` (câu hỏi `src/components/questions/*`), nội dung `src/lib/content/*` (rất lớn — đừng đọc cả file, dùng graphify / grep tên bài), bộ sinh câu `src/lib/practice/*`.
  - Giáo viên: `src/app/giao-vien/lop/[id]/*`; kế hoạch bài dạy `src/components/classroom/LessonPlanner.tsx`, `PlanWorkspace.tsx`, `src/lib/plans/*` (giáo án, lịch báo giảng, xuất Word `src/lib/docx-write.ts`).
  - Bài giảng / thao giảng: `src/components/deck/DeckStudio.tsx` (trình soạn kiểu Canva), `SlideView.tsx` (vẽ trang, kéo/xoay/sửa chữ), `DeckPlayer.tsx` (trình chiếu), dữ liệu `src/lib/deck/types.ts`, bộ mẫu `theme-sets.ts`.
  - Đề / phiếu: `src/components/exams/*`, `src/lib/exams/*`.
- Giao diện theo mùa lễ (Noel, Tết, 20/10, 20/11…): thêm / sửa mùa chỉ ở `src/lib/seasons.ts` (+ màu ở `src/styles/ssn.css`), xem `docs/GIAO-DIEN-THEO-MUA.md`; xem trước bằng `?mua=<id>`.
- **Trước khi tư vấn / đề xuất / ước lượng tính năng**: đọc `docs/TINH-NANG-DA-CO.md` và chạy `git fetch -q origin main && git log origin/main --oneline -15` (người dùng làm song song trên PC và điện thoại — đừng giả định app chưa có gì). Merge tính năng mới → thêm một dòng vào file đó trong cùng PR.
- Kiểm tra trước khi giao: `npx tsc --noEmit -p .` và `npx eslint <thư mục đã sửa>`.
- PR vào `main` có CI (`.github/workflows/kiem-tra.yml`: tsc · eslint · bố cục slide; `noi-dung.yml`: check:noi-dung khi sửa nội dung). **Chỉ merge khi các kiểm tra xanh** (build do Vercel chạy). Chốt chặn `.githooks/pre-commit` (bật bằng `npm install`).
- Sửa câu hỏi / kiến thức / bộ sinh câu / đề (`src/lib/content|practice|exams|curriculum`, `grading.ts`): BẮT BUỘC `npm run check:noi-dung` đạt hết (git pre-commit tự chạy bản nhanh). Viết phép tính bằng số trong kiến thức, nhận xét, lời giải phải tính đúng — `check:knowledge` tính lại tất cả. Quy trình: `docs/KIEM-TRA-NOI-DUNG.md`.
- Phòng CNTT / Marketing (`docs/PHONG-CNTT.md`, `docs/PHONG-MARKETING.md`, vai ở `.claude/agents/`): giữ 2 điểm duyệt của Trưởng phòng, nhưng **tiết kiệm token** — việc nhỏ và vừa do trợ lý chính tự làm / tự đóng vai theo danh sách kiểm của vai, rà soát gộp một lượt; chỉ gọi trợ lý riêng cho việc lớn hoặc khi Trưởng phòng nói “gọi <tên vai>”. Báo cáo ≤ 15 dòng; chỉ `npm run build` khi sửa next.config.ts / route đọc file.
- Hiệu năng: không setState theo từng khung hình / mỗi 100–200 ms cho cả trang (gom lại, chỉ cập nhật khi giá trị hiển thị đổi); hoạt ảnh nền chỉ dùng `transform`/`opacity` trên phần tử HTML riêng (không animate phần tử bên trong SVG toàn màn hình). Quy tắc đầy đủ + ngân sách JS từng trang: `docs/QUY-TAC-HIEU-NANG.md`, kiểm bằng `npm run build && npm run check:bundle`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- Nếu lệnh `graphify` không có (máy đám mây thường không cài) thì bỏ qua các luật graphify bên dưới, dùng `grep -n` / đọc đúng dòng; không cài graphify.
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
