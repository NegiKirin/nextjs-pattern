# Cấu trúc Next.js đơn giản hơn FSD cho coding agent

> Ghi chú nghiên cứu, 2026-12-09. Phạm vi là frontend Next.js App Router cho người dùng Việt Nam và agent coding. Kết luận bên dưới là khuyến nghị thiết kế, không phải kết quả benchmark. Các nguồn chính thức mô tả quy tắc framework/phương pháp; các ví dụ là bằng chứng rằng một cách tổ chức có thể hoạt động, không phải lời endorsement; các quy tắc dành cho agent là heuristic cần kiểm chứng trong repository thực tế.

## Kết luận

Với app nhỏ đến vừa, nên dùng **route-colocated feature structure**: để route và code chỉ dùng cho route cạnh nhau trong `src/app`, rồi có một lớp dùng chung nhỏ (`src/shared/ui`, `src/shared/lib`, `src/shared/hooks`, khi cần). Đây là lựa chọn đơn giản hơn FSD vì agent chỉ cần trả lời hai câu hỏi: “file này phục vụ route nào?” và “có caller thứ hai chưa?”. Không tạo sẵn `entities/`, `features/`, `widgets/`, `views/` khi chưa có nhu cầu.

Cấu trúc này không phủ nhận FSD. Chính tài liệu FSD v2.1 khuyến nghị bắt đầu từ pages và có thể dừng ở đó; chỉ di chuyển logic xuống layer thấp hơn khi cần tái sử dụng giữa nhiều page. Vì vậy, route-colocation là một điểm bắt đầu pages-first, nhưng bỏ các layer FSD chưa cần thiết.

## Mức độ chắc chắn và loại bằng chứng

| Nhận định | Loại | Nguồn hoặc giới hạn |
| --- | --- | --- |
| `src/app` là App Router; folder lồng nhau tạo route segment; `page`/`route` mới làm segment public | Quy tắc framework | [Next.js: Project Structure](https://nextjs.org/docs/app/getting-started/project-structure), [Next.js: `src` folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder) |
| File không phải `page`/`route` có thể colocate trong `app`; `_folder` là private folder rõ ràng | Quy tắc framework | [Next.js: Project Structure — colocation/private folders](https://nextjs.org/docs/app/getting-started/project-structure#organizing-your-project) |
| Route groups `(group)` tổ chức code mà không đổi URL | Quy tắc framework | [Next.js: Route Groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) |
| FSD có layer, slice, segment, import rule và public API rule | Quy tắc của FSD | [FSD: Layers](https://feature-sliced.design/docs/reference/layers), [FSD: Slices and segments](https://feature-sliced.design/docs/reference/slices-segments), [FSD: Public API](https://feature-sliced.design/docs/reference/public-api) |
| FSD v2.1 khuyên pages-first, có thể giữ logic ở page và chỉ tách khi cần reuse | Khuyến nghị của tác giả phương pháp, không phải quy tắc Next.js | [FSD: migration v2.0 → v2.1](https://feature-sliced.design/docs/guides/migration/from-v2-0) |
| Ví dụ Next.js chính thức cho phép fetch trong Server Component và colocate helper | Ví dụ/guidance firsthand, không phải bắt buộc kiến trúc | [Next.js: Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data), [Next.js: App Router migration](https://nextjs.org/docs/app/guides/migrating/app-router-migration) |
| Alan Alickovic khuyến nghị tổ chức phần lớn code trong `features`, giữ shared code ở các thư mục dùng chung, và tránh import chéo giữa feature | Khuyến nghị firsthand của tác giả dự án; **không phải** cấu trúc riêng cho Next.js App Router | [Bulletproof React — Project Structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) |
| Repository chính thức `vercel/next.js` có example `with-supabase` làm ví dụ app thực tế trong thư mục `examples` | Ví dụ source chính thức của hệ sinh thái Next.js; không phải endorsement cho một business architecture | [Next.js repository — `examples/with-supabase`](https://github.com/vercel/next.js/tree/canary/examples/with-supabase) |
| Cây đề xuất giúp agent tìm file nhanh hơn | Heuristic của skill | Chưa có đo lường độc lập trong repository này |

Không có bằng chứng thực nghiệm đủ để tuyên bố cấu trúc này luôn làm agent tốt hơn FSD. Nên gọi đây là **giả thuyết vận hành**: ít tên layer hơn có thể giảm quyết định ban đầu và số lần di chuyển file; cần benchmark riêng để xác nhận.

## So sánh

| Tiêu chí | Route-colocated feature (đề xuất) | Lean page-first FSD trước đây của skill | FSD đầy đủ |
| --- | --- | --- | --- |
| Điểm bắt đầu | Route/page cụ thể | `app` route + `views` khi cần composition | Layer → slice → segment |
| Số khái niệm bắt buộc | Route, private folder, shared, một business folder | App, views, widgets/features/entities/shared theo nhu cầu | App, Pages, Widgets, Features, Entities, Shared, slice, segment, public API |
| Nơi đặt code chỉ dùng một route | `src/app/<route>/_components`, `_lib`, hoặc file cạnh `page.tsx` | Giữ cạnh route hoặc trong view; pages-first cho phép dừng sớm | Thường giữ ở page theo pages-first; dễ bị tách sớm nếu áp dụng máy móc |
| Reuse giữa nhiều route | Domain-neutral vào `shared`; business cross-route vào **một** `features/` (hoặc `domains/`) duy nhất | Theo lean FSD: tách xuống layer phù hợp, với `shared` cho neutral và feature/domain ownership rõ | Di chuyển xuống layer phù hợp, tôn trọng import rule |
| Kiểm soát dependency | Quy ước import đơn giản + review; business folder có public entry point khi cần | Import rule tinh gọn, gần FSD nhưng ít layer bắt buộc | Import rule và public API chặt hơn |
| Phù hợp app đơn/team nhỏ | Cao | Cao | Có thể dư ceremony |
| Phù hợp nhiều domain/team | Cần bổ sung boundary | Tốt khi layer hữu ích thực sự | Cao nếu team thực thi đúng |
| Chi phí agent | Thấp lúc đầu; cần review khi shared phình to | Trung bình; tên layer rõ nhưng nhiều lựa chọn hơn | Cao lúc đầu; boundary rõ hơn sau khi thiết lập |

“Đơn giản hơn” ở đây nghĩa là ít quyết định và ít thư mục bắt buộc, không có nghĩa là luôn tốt hơn khi hệ thống lớn. Đề xuất này **không** cho phép đồng thời dùng `src/features/` và `src/domains/` cho cùng loại business code: chọn một business folder duy nhất. Code domain-neutral mới vào `src/shared/` (hoặc các thư mục shared tương ứng), còn business code dùng chéo route vào business folder đó.

## Cây đề xuất

```text
repo/
├── public/                         # asset có URL trực tiếp
├── src/
│   ├── app/                        # Next.js routing và special files
│   │   ├── (marketing)/            # route group, không vào URL
│   │   │   ├── _components/        # chỉ dùng trong nhóm route này
│   │   │   └── page.tsx
│   │   ├── dashboard/
│   │   │   ├── _components/
│   │   │   ├── _lib/
│   │   │   ├── loading.tsx
│   │   │   └── page.tsx
│   │   ├── products/
│   │   │   └── [id]/
│   │   │       ├── _components/
│   │   │       ├── _lib/
│   │   │       └── page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── features/                   # nghiệp vụ dùng ngoài một nhánh route
│   │   └── cart/
│   └── shared/                     # dùng chung, không thuộc nghiệp vụ
│       ├── ui/
│       ├── hooks/
│       └── lib/
├── package.json
├── next.config.*
└── tsconfig.json
```

Đây là cây ownership, không phải yêu cầu tạo mọi thư mục ngay từ đầu. Bắt đầu với `src/app`, sau đó thêm `shared` khi có caller thứ hai cho code domain-neutral. Nếu business code được dùng từ nhiều route, chọn **một** thư mục duy nhất, ví dụ `src/features/<domain>/`; không tạo đồng thời `src/features/` và `src/domains/` cho cùng loại code, và không trộn ngẫu nhiên với FSD đầy đủ. Quy tắc này tương thích với khuyến nghị của Alan Alickovic về feature modules và tránh import chéo giữa features, nhưng thư mục Bulletproof React không phải quy tắc Next.js App Router.

## Quy tắc đặt file

1. **Route và framework special files**: đặt trong `src/app`. `page.tsx` composition route; `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` theo nhu cầu. Không đặt route URL trong `components`.
2. **Chỉ dùng một route/segment**: đặt cạnh route, ưu tiên `_components/`, `_lib/`, `_hooks/`. Private folder không phải yêu cầu vì Next.js cho phép colocation, nhưng làm ownership dễ nhìn với agent.
3. **Common parent colocation**: nếu nhiều route cùng một subtree dùng component/helper, đặt nó ở ancestor chung gần nhất, ví dụ `src/app/dashboard/_components/`, thay vì đẩy ngay lên global shared. Chỉ nâng ra ngoài subtree khi consumer thật sự nằm ngoài subtree.
4. **Dùng từ hai route trở lên nhưng domain-neutral**: nâng vào `src/shared/` (có thể gồm `ui`, `lib`, `hooks`) hoặc tên shared tương đương đã chọn. Không để shared import ngược route-local.
5. **Business code dùng chéo route**: đặt vào **một business folder duy nhất**, ví dụ `src/features/<domain>/`; không chia cùng loại logic giữa `src/features/` và `src/domains/`. Dùng public entry point khi có nhiều consumer.
6. **UI primitive**: đặt trong shared UI; không import business API, entity hoặc route-specific state.
7. **Server/Client boundary**: page/layout là Server Component mặc định. Đặt `'use client'` ở leaf tương tác nhỏ nhất; không đưa server-only dependency vào client module. Props qua boundary phải serializable. [Next.js: Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components), [React: `use client`](https://react.dev/reference/rsc/use-client).
8. **Data fetching**: ưu tiên đọc dữ liệu trực tiếp trong Server Component hoặc module server-only gần route; không gọi API Route nội bộ chỉ để vòng qua server. [Next.js: Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend).

## Quy tắc import cho agent

- `src/app/**` có thể import `shared` và business modules; page composition không bị buộc phải đi qua nhiều layer trung gian.
- Shared chỉ chứa code domain-neutral; nó có thể được mọi route/business module dùng, nhưng không import ngược route-local hoặc business module.
- Business folder duy nhất có thể import shared và được app/routes import; các feature cùng cấp không import chéo trực tiếp. Compose chúng ở app/page hoặc một boundary cao hơn.
- Đặt module dùng chung cho cùng subtree ở common parent trước khi đưa vào shared toàn app.
- Không import private file của route khác. Nếu business module có nhiều consumer, export từ entry point ổn định thay vì phụ thuộc đường dẫn nội bộ.
- Dùng alias nhất quán như `@/* -> ./src/*`; alias chỉ giúp định vị, không tự thực thi dependency rule.

Các rule về business folder và không import chéo được lấy cảm hứng từ khuyến nghị firsthand của [Alan Alickovic trong Bulletproof React](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md); đây là adaptation cho App Router, không phải tuyên bố Bulletproof React hỗ trợ cấu trúc này.

## Vì sao phù hợp coding agent, và cách kiểm chứng

Đây là heuristic, chưa phải kết quả đo. Giả thuyết là agent sẽ ít mắc lỗi hơn nếu task có một nơi đặt mặc định (`src/app/<route>`) và quy tắc nâng cấp rõ ràng (`caller thứ hai`). Không nên biến giả thuyết thành claim hiệu năng.

Có thể đánh giá các pattern bằng cùng một tập task và chấm các chỉ số sau:

1. **First-file placement**: file đầu tiên agent tạo có đúng route-local/shared ownership không.
2. **Boundary violations**: số import ngược (shared → route-local), import xuyên private file, hoặc client module kéo server-only code.
3. **Unrelated files changed**: số file không liên quan bị sửa trong cùng task.
4. **Task completion**: test/typecheck/lint và yêu cầu chức năng đều đạt.
5. **Navigation cost**: số lần agent phải sửa placement sau review; đây là chỉ số phụ thuộc protocol và chất lượng prompt.

So sánh route-colocated với FSD trên cùng task, cùng model, cùng budget và fixture tương đương; chạy nhiều lần, ghi cả lỗi và thời gian. Nếu chưa làm phép thử này, chỉ báo cáo “đề xuất theo heuristic”, không báo cáo “đã chứng minh tốt hơn”.

## Khi không nên dùng cấu trúc này

- Nhiều team sở hữu domain độc lập và cần enforce boundary bằng tooling.
- Nhiều feature/domain được dùng chéo page, khiến `src/app` hoặc `components` thành nơi tập trung khó kiểm soát.
- Public API và import rule của FSD đã là convention mạnh trong tổ chức.
- Monorepo cần package boundary thực sự; khi đó package/app boundary là quyết định riêng với business-layer boundary.

Trong các trường hợp này, FSD đầy đủ hoặc một architecture có boundary rõ hơn có thể đáng chi phí. FSD cũng có thể bắt đầu pages-first; không cần tạo đủ layer vào ngày đầu.

## Nguồn chính

- [Next.js — Project Structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [Next.js — `src` folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)
- [Next.js — Route Groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups)
- [Next.js — Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Next.js — Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data)
- [Next.js — Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)
- [Next.js repository — official `examples/with-supabase` source](https://github.com/vercel/next.js/tree/canary/examples/with-supabase)
- [Bulletproof React — Alan Alickovic, Project Structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md)
- [FSD — Overview](https://feature-sliced.design/docs/get-started/overview)
- [FSD — Layers](https://feature-sliced.design/docs/reference/layers)
- [FSD — Slices and segments](https://feature-sliced.design/docs/reference/slices-segments)
- [FSD — Public API](https://feature-sliced.design/docs/reference/public-api)
- [FSD — Migration v2.0 → v2.1](https://feature-sliced.design/docs/guides/migration/from-v2-0)
- [FSD — Steiger](https://github.com/feature-sliced/steiger)

## Giới hạn nghiên cứu

- Context7 đã được dùng để tra tài liệu Next.js và FSD hiện tại.
- GitHub code search được thử cho các ví dụ Next.js feature-based nhưng không trả kết quả trong môi trường này. Sau đó đã kiểm tra trực tiếp source public của [Bulletproof React](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) và source example chính thức trong repository [vercel/next.js](https://github.com/vercel/next.js/tree/canary/examples/with-supabase).
- Bulletproof React là khuyến nghị của Alan Alickovic cho React nói chung, không phải tài liệu Next.js App Router; chỉ dùng như firsthand engineering guidance cho feature ownership, không dùng làm quy tắc framework.
- Example `with-supabase` là source example chính thức của repository Next.js, chứng minh một app example tồn tại và hoạt động trong hệ sinh thái, không phải endorsement cho route-colocation hay cho business architecture cụ thể.
- Không có app mẫu trong repository để benchmark placement hoặc boundary violations.
- Không gọi external service với tên repo, đường dẫn private, thông tin người dùng hoặc dữ liệu nội bộ.
