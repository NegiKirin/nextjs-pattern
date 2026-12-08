# So sánh boilerplate Next.js 16 trên Viblo với Next.js Pattern

## Phạm vi nguồn

[Bài Viblo](https://viblo.asia/p/minh-da-build-mot-boilerplate-nextjs-16-tich-hop-ai-agent-the-nao-lZL9Xq5MJQK) dẫn tới repository hiện chuyển hướng sang [`dinhuty/acm-ace`](https://github.com/dinhuty/acm-ace). Đối chiếu mã nguồn tại commit [`4f0bd765`](https://github.com/dinhuty/acm-ace/tree/4f0bd765e08885c048c33c1d0a6e584761739907). Bài viết mô tả boilerplate; commit hiện có không nhất thiết phản ánh đúng snapshot lúc đăng bài. Đây là phân tích tĩnh, không chạy script, build hay deploy.

## Khác biệt chính

| Khía cạnh | Bài viết và repository đối chiếu | Next.js Pattern hiện tại |
| --- | --- | --- |
| Sản phẩm | Boilerplate có mã ứng dụng, dependencies và script vận hành. | [Skill](../../skill/nextjs-pattern/SKILL.md) mô tả cách `bootstrap`, `develop` và `review` app đích. Repository skill không phải app chạy được. |
| AI agent | [`CLAUDE.md`](https://github.com/dinhuty/acm-ace/blob/4f0bd765e08885c048c33c1d0a6e584761739907/CLAUDE.md) trỏ đến [`AGENTS.md`](https://github.com/dinhuty/acm-ace/blob/4f0bd765e08885c048c33c1d0a6e584761739907/AGENTS.md). Hướng dẫn agent đọc docs dự án và module tương tự, tuân thủ stack và chạy check. Phần đã xác minh là **AI hỗ trợ phát triển**, không phải bằng chứng app có agent phục vụ người dùng. | Skill gọi thủ công với app đích rõ ràng. Rule kiến trúc được chép vào app mới để hướng dẫn cả ngoài phiên gọi skill. Bootstrap cần duyệt danh sách file; review chỉ đọc. |
| Kiến trúc UI | Bài nói về Atomic Design và phong cách Apple; chưa xác minh đầy đủ cấu trúc thực tế và i18n tại commit đối chiếu. Chúng không chứng minh repository áp dụng FSD. | [Kiến trúc route-first](../../skill/nextjs-pattern/references/architecture.md) chia theo ownership và chiều import. `src/app` giữ routing và code riêng của route; nghiệp vụ dùng chéo nhánh thuộc `features/`. Primitive shadcn ở `shared/ui` khi dùng. |
| Phạm vi backend | Bài nói về Supabase Auth/Postgres/RLS/migrations. Commit đối chiếu có [`package.json`](https://github.com/dinhuty/acm-ace/blob/4f0bd765e08885c048c33c1d0a6e584761739907/package.json) dùng Drizzle và `pg`; [`run.sh`](https://github.com/dinhuty/acm-ace/blob/4f0bd765e08885c048c33c1d0a6e584761739907/run.sh) có vận hành Docker PostgreSQL/Drizzle. Không thấy thư mục `supabase/` trong cây nguồn đã kiểm tra, nên không coi mô tả Supabase là hiện trạng đã xác minh. | Frontend-only: gọi API backend hiện có; không dựng persistence, BFF, Route Handlers hay hệ thống auth do app sở hữu. |
| Tooling | App cụ thể dùng Yarn, lockfile và script cho dev/build/lint/typecheck/verify và vận hành. Docs nêu port `3002`, nhưng script dev/start trong manifest dùng `3021`. | [Tooling](../../skill/nextjs-pattern/references/tooling.md) giữ format/lint/typecheck/build riêng, thêm test theo thay đổi và giữ package manager hiện hữu. `review` không chạy check sinh file. |

## Nên học gì

1. **Chỉ đường cho agent đến bằng chứng:** đọc manifest và script để biết app thực sự chạy thế nào, rồi đối chiếu hướng dẫn dự án và một module tương tự trước khi sửa. Khi docs và script mâu thuẫn, báo rõ thay vì sao chép giá trị cũ. Mode `develop` đã yêu cầu đọc phần lớn các nguồn này; chưa cần thêm một bộ `AGENTS.md` mặc định chỉ để lặp lại chúng.
2. **Dùng một đầu mối quy ước khi app có nhiều agent:** cách `CLAUDE.md` trỏ về `AGENTS.md` đáng tham khảo như lựa chọn theo dự án. Không biến thành đầu ra bootstrap bắt buộc; trước hết tôn trọng file hướng dẫn app đã có.
3. **Không đổi FSD lấy taxonomy UI:** Atomic Design trả lời UI gồm những cấp thành phần nào; FSD trả lời code thuộc route hoặc slice nào và được import từ đâu. Nếu đội cần phân nhóm primitive, giữ trong phạm vi nơi sở hữu, không tạo cây atoms/molecules/organisms toàn app theo mặc định.
4. **Không thêm stack vận hành vào skill:** Docker, DB, auth, deploy, thiết kế Apple và i18n không phải mặc định cần thiết cho frontend-only. Chỉ đánh giá từng thứ khi app đích yêu cầu.

**Kết luận:** Bài viết hữu ích nhất ở cách đưa quy ước dự án tới agent và kiểm tra sau thay đổi. Nó không tạo lý do thay lean FSD hoặc biến Next.js Pattern thành boilerplate full-stack. Không đề xuất đổi ADR 0001.
