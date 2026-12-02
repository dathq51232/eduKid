# Trợ lý Claude trong Quản trị

Quản trị giao việc ở **Quản trị › Trợ lý Claude** → hai lịch Claude Code chạy trên PC quản trị (dùng gói Claude đang có, không cần API key)
nhận việc qua `/api/claude-bot` → nộp **bản nháp** → quản trị duyệt trên web. Claude không tự xuất bản, không tự đăng bài.

| Lịch (app Claude › Scheduled) | Giờ | Làm gì |
|---|---|---|
| EduChain — Soạn câu hỏi mới tự động | 20:00 Thứ Ba, Thứ Sáu | Nhận việc "Soạn câu" (hoặc tự chọn bài mỏng câu), soạn theo đề bài của trang Soạn câu, máy kiểm, nộp câu NHÁP |
| EduChain — Kế hoạch marketing tuần | 7:30 Thứ Hai | Đọc số liệu tổng hợp, nộp báo cáo tuần, kế hoạch, 3 bài viết, 1 kịch bản video |

Lịch chỉ chạy khi app Claude đang mở trên PC; lỡ giờ thì chạy bù lần mở app kế tiếp.

## Cài đặt (một lần)
1. Chạy `supabase/migrations/0089_claude_assistant.sql` trên Supabase.
2. Vercel › Settings › Environment Variables: thêm `CLAUDE_BOT_TOKEN` (chép đúng giá trị trong `.env.local` của PC) rồi Redeploy.
   Cần sẵn `SUPABASE_SERVICE_ROLE_KEY` trên Vercel.
3. PC: `.env.local` có `CLAUDE_BOT_URL=https://educhainkids.com` và `CLAUDE_BOT_TOKEN=…` (không commit).
4. Thử: `npx tsx scripts/claude-bot.ts viec` → in `{ "tasks": [] }` là thông.

## An toàn
- Token chỉ làm được: đọc việc, đổi trạng thái việc, đọc số liệu **tổng hợp** (`claude_bot_stats`, không có dữ liệu từng người),
  nộp bản nháp / câu ở trạng thái `draft` (máy chủ tự chạy lại máy kiểm của trang Soạn câu), giới hạn trong DB (trigger 0089): ≤ 30 bản nháp và ≤ 200 câu nháp / 24 giờ, mỗi bài ≤ 3 lô chờ duyệt.
- Câu `draft` không hiện cho học sinh (RLS 0088 chỉ cho đọc `published`). Chỉ quản trị đăng nhập mới xuất bản / ẩn / xoá.
- Lộ token: tạo token mới (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`), thay ở Vercel và `.env.local`.

## Công cụ dòng lệnh
`npx tsx scripts/claude-bot.ts <viec | bat-dau | xong | so-lieu | chon-bai | de-bai | kiem | nop-cau | nop-ban>` — xem đầu file `scripts/claude-bot.ts`.
