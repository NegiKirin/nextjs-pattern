# Kiến trúc shadcn/ui cho Next.js App Router

> Ghi chú nghiên cứu cho repository `nextjs-pattern`. Kiểm tra nguồn ngày 2026-12-08. Phạm vi là cách ghép shadcn/ui với Next.js App Router và so sánh cấu trúc shadcn thông thường với FSD tinh gọn. Các mục **Nguồn chính thức** ghi hành vi hoặc cấu hình do tài liệu/source sở hữu khái niệm đó; các mục **Khuyến nghị ứng dụng** là kết luận cho skill này. shadcn/ui không yêu cầu FSD.

## Kết luận ngắn

- **Bối cảnh lịch sử: lean FSD + shadcn/ui.** Các ví dụ FSD bên dưới ghi lại phương án trước đây, không phải mặc định hiện tại. Skill hiện dùng [kiến trúc route-first](../../skill/nextjs-pattern/references/architecture.md); xem [nghiên cứu route-first](nextjs-agent-friendly-structure-vi.md) về lý do thay đổi.
- Cấu hình shadcn là cơ chế phân phối source code, không phải kiến trúc nghiệp vụ. `components.json` khai báo CSS entry và aliases để CLI đặt file được sinh và rewrite import; aliases không thực thi luật dependency.
- Đặt primitive shadcn trong `src/shared/ui/`, `cn` trong `src/shared/lib/utils.ts`, hook dùng chung trong `src/shared/hooks/` và CSS global trong `src/app/globals.css`. Hybrid bên dưới chỉ để đối chiếu với cấu trúc mặc định của shadcn.
- Giữ tên file do shadcn sinh, ví dụ `src/shared/ui/button.tsx`; tên export vẫn là `Button`.
- Blocks có thể cài cả page, component, hook và lib; một block không chỉ là primitive UI. Coi block là scaffold cần review ownership, Server/Client boundary và đường import, không đặt nguyên khối vào `shared` hoặc xem nó là FSD layer.
- Monorepo chỉ nên thêm khi có nhiều app/package hoặc cần chia sẻ package thật. Tài liệu shadcn hỗ trợ `packages/ui` cho primitive và app-specific files trong app; đây là lựa chọn workspace, không phải lý do tự động áp dụng FSD cho một app đơn.

## 1. Hai loại sự thật cần tách riêng

### Nguồn chính thức: Next.js sở hữu router và runtime

Next.js nhận diện `app` hoặc `src/app` cho App Router; `src/pages` là vị trí của Pages Router. Nếu có `app` hoặc `pages` ở root, bản tương ứng trong `src` bị bỏ qua. `public`, config và `.env.*` vẫn ở root. [Next.js — `src` folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)

Trong `app`, folder lồng nhau tạo route segment nhưng segment chỉ public khi có `page` hoặc `route`. File khác có thể colocate an toàn; private folder bắt đầu bằng `_` là cách opt-out rõ ràng khỏi routing. Route group `(name)` tổ chức segment mà không đưa tên group vào URL. [Next.js — Project Structure](https://nextjs.org/docs/app/getting-started/project-structure)

Page và layout là Server Components mặc định. `'use client'` tạo boundary trong module graph: code được import từ client entry vào client bundle, còn dữ liệu đi qua props phải serializable. [Next.js — Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components), [React — `use client`](https://react.dev/reference/rsc/use-client)

Server Component nên đọc nguồn dữ liệu trực tiếp khi có thể, thay vì gọi Route Handler nội bộ; gọi handler tạo HTTP round trip và có thể thất bại ở build time. [Next.js — Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend), [Next.js — Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data)

### Nguồn chính thức: shadcn/ui sở hữu CLI và registry

shadcn/ui phân phối source code để ứng dụng sở hữu và chỉnh sửa, không áp đặt một runtime component package hay một business architecture. Schema `components.json` hiện có `style`, `rsc`, `tsx`, `tailwind.css`, `tailwind.baseColor`, `tailwind.cssVariables`, `iconLibrary`, aliases cho `components`, `utils`, `ui`, `lib`, `hooks`, và tùy chọn `registries`. [shadcn/ui — registry schema](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/registry/schema.ts)

CLI dùng aliases trong `components.json` để đặt generated files và rewrite imports. Aliases có thể được nối với TypeScript `compilerOptions.paths` hoặc `package.json#imports`; với package imports, tài liệu yêu cầu `moduleResolution: "bundler"` và `resolvePackageJsonImports: true`. [shadcn/ui — components.json](https://ui.shadcn.com/docs/components-json)

Ví dụ alias thông thường do tài liệu shadcn minh họa:

```json
{
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

Các alias này nói cho CLI nơi ghi file; chúng không tự tạo luật rằng `components` được import từ `lib`, hay ngược lại. Luật import và ownership vẫn là quyết định của ứng dụng.

## 2. Cấu trúc mặc định của shadcn để đối chiếu

### Nguồn chính thức

Manual installation của shadcn cho thấy cấu hình CSS có thể trỏ tới `src/styles/globals.css` và aliases mặc định trỏ tới `@/components`, `@/components/ui`, `@/lib`, `@/hooks`. [shadcn/ui — Manual Installation](https://ui.shadcn.com/docs/installation/manual)

Next.js yêu cầu global stylesheet của App Router được import từ root layout; vị trí file là lựa chọn của app. [Next.js — CSS](https://nextjs.org/docs/app/getting-started/css)

### Ví dụ đối chiếu, không phải cấu hình của dự án

Ví dụ dưới đây giữ aliases mặc định của shadcn, với CSS global cạnh root layout. Cấu hình dùng cho dự án nằm ở mục 3:

```json
{
  "tailwind": {
    "css": "src/app/globals.css"
  },
  "aliases": {
    "components": "@/components",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks",
    "utils": "@/lib/utils"
  }
}
```

Cây hybrid phù hợp với app nhỏ và vừa:

```text
src/
├── app/
│   ├── (marketing)/page.tsx
│   ├── dashboard/_components/
│   ├── layout.tsx
│   └── globals.css
├── components/
│   └── ui/                 # shadcn primitives
├── hooks/
└── lib/
    └── utils.ts
```

`src/app/**/page.tsx` nên làm composition và params; UI chỉ dùng một route giữ trong segment hoặc `_components`; primitive dùng nhiều route ở `components/ui`; utility và hook có caller thật mới đưa lên `lib` hoặc `hooks`. Đây là khuyến nghị tổ chức, không phải file convention của shadcn.

### Lowercase generated files và PascalCase symbols

CLI/registry của shadcn mô tả file paths dạng lowercase, ví dụ `components/ui/button.tsx`; registry item cũng có thể ghi `components/hello-world.tsx`, `hooks/use-hello-world.ts` và `lib/format-date.ts`. [shadcn/ui — Registry item definitions](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/registry.md), [shadcn/ui — Blocks definition](https://ui.shadcn.com/docs/blocks)

Vì vậy, skill có thể giữ quy tắc component symbol PascalCase mà không bắt buộc đổi tên file generated:

```ts
import { Button } from '@/shared/ui/button'
```

Ví dụ dùng alias của dự án ở mục 3. Giữ đường dẫn lowercase cho primitive do CLI tạo; component nghiệp vụ mới vẫn có thể dùng `ProductCard.tsx` theo quy ước của dự án. Không rename thủ công sau mỗi lần `add`; nếu team muốn PascalCase filenames, phải coi đó là convention riêng và cập nhật toàn bộ imports/automation sau khi kiểm chứng CLI upgrade.

## 3. Đặt shadcn vào lean FSD

### Nguồn chính thức: FSD và Next.js

FSD mô tả layers theo hướng `App → Pages → Widgets → Features → Entities → Shared`; layer cao được import layer thấp hơn, và slice không import slice khác cùng layer. FSD v2.1 nhấn mạnh pages-first: bắt đầu từ page, chỉ tách khi có nhu cầu reuse hoặc coupling. [FSD — Layers](https://github.com/feature-sliced/documentation/blob/main/src/content/docs/docs/reference/layers.mdx), [FSD — migration v2.0 → v2.1](https://github.com/feature-sliced/documentation/blob/main/src/content/docs/docs/guides/migration/from-v2-0.mdx)

Không nên đặt FSD Pages layer tại `src/pages/` trong App Router, vì Next.js dùng tên đó cho Pages Router. Dùng `views/` hoặc `screens/` là lựa chọn của ứng dụng, còn `src/app/` giữ router vật lý. [Next.js — App Router migration](https://nextjs.org/docs/app/guides/migrating/app-router-migration), [FSD — Overview](https://feature-sliced.design/docs/get-started/overview)

### Khuyến nghị ứng dụng

Dự án dùng cây lean FSD dưới đây. Đây là sơ đồ ownership, không phải danh sách thư mục rỗng phải tạo khi khởi tạo app:

```text
src/
├── app/                    # Next.js routes, layouts, providers, globals.css
├── views/                  # page composition, tên tránh va chạm src/pages
├── widgets/
├── features/
├── entities/
└── shared/
    ├── ui/                 # shadcn primitives dùng chung
    ├── lib/                # cn và utility framework-independent
    └── hooks/
```

Trong `tsconfig.json`, dùng `"@/*": ["./src/*"]` trong `compilerOptions.paths`. Trong `components.json`, giữ các thiết lập đã có và cập nhật CSS path cùng aliases:

```json
{
  "tailwind": {
    "css": "src/app/globals.css"
  },
  "aliases": {
    "components": "@/shared",
    "ui": "@/shared/ui",
    "lib": "@/shared/lib",
    "hooks": "@/shared/hooks",
    "utils": "@/shared/lib/utils"
  }
}
```

`components` ở đây chỉ là đích CLI cần biết; tên alias có thể trỏ tới `shared`. Không đưa mọi block hoặc component generated vào `shared`: block chứa page composition hoặc logic nghiệp vụ nên vào `views`, `widgets` hay `features` sau khi review. Primitive thuần, không biết domain, mới thuộc `shared/ui`.

Ví dụ dependency:

```text
src/app/shop/products/page.tsx
  -> src/views/product-list/ProductListView.tsx
    -> src/widgets/product-grid/ProductGrid.tsx
      -> src/features/add-to-cart/ui/AddToCartButton.tsx
        -> src/entities/product/...
        -> src/shared/ui/button.tsx
```

`shared/ui` không import entity; entity không import feature; feature không import widget/view. Public API của slice nên là entry point ổn định thay vì import private file. [FSD — Public API](https://github.com/feature-sliced/documentation/blob/main/src/content/docs/docs/reference/public-api.mdx)

FSD không quyết định Server/Client boundary. Một primitive shadcn có thể là Client Component vì dùng event/state, trong khi page/view vẫn là Server Component. Giữ `'use client'` ở leaf tương tác và không export server-only dependency qua client entry. [Next.js — Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)

## 4. Blocks: scaffold, không phải layer

### Nguồn chính thức

Registry item của shadcn có thể gồm `registry:ui`, `registry:block`, `registry:lib`, `registry:hook`, `registry:page` và các loại khác; item khai báo files, dependencies và registryDependencies. `registry:page` cần `target`. [shadcn/ui — Registry item definitions](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/registry.md)

Block chính thức có thể cài page vào `app/dashboard/page.tsx`, component vào `components`, hook vào `hooks` và lib vào `lib`. Ví dụ `dashboard-01` có `registryDependencies` cho `input`, `button`, `card` và dependency runtime `zod`. [shadcn/ui — Blocks](https://ui.shadcn.com/docs/blocks)

### Khuyến nghị ứng dụng

Trước khi thêm block:

1. Giữ primitive không phụ thuộc nghiệp vụ trong `src/shared/ui/`. Sau khi chạy CLI, kiểm tra cả file sinh ra lẫn import; `aliases.ui` không chi phối mọi file trong block.
2. Xác định file nào là page/widget/feature; không để block quyết định business ownership thay cho app.
3. Kiểm tra `'use client'`, props serializable và server-only imports.
4. Đổi target hoặc di chuyển có chủ đích nếu block mặc định đặt page ở `app` nhưng dự án dùng `src/app`.
5. Xem lại dependencies, CSS variables và naming sau khi CLI sinh file.

Block nên được xem là điểm khởi đầu copy-and-edit. Không coi cấu trúc source trong block là bằng chứng rằng mọi app cần `components`, `hooks`, `lib` ở cùng một layer.

## 5. Monorepo: khi nào hữu ích

### Nguồn chính thức

Tài liệu shadcn monorepo mô tả việc chạy `add` trong path của app; CLI có thể đặt primitive tại `packages/ui` và phần app-specific như `login-form` trong `apps/web/components`. [shadcn/ui — Monorepo](https://ui.shadcn.com/docs/monorepo)

### Khuyến nghị ứng dụng

Dùng monorepo khi có ít nhất hai app/package cần chia sẻ UI hoặc khi ownership/deploy boundary đã tồn tại. Một hình mẫu là:

```text
apps/
└── web/
    ├── src/app/
    └── components/          # app-specific block composition
packages/
└── ui/
    └── src/                 # primitives, tokens, shared UI
```

Package UI nên giữ primitive và design tokens; app giữ route, page composition và domain features. Không đưa database client, secret hoặc app-specific authorization vào package UI. Nếu chỉ có một app, `src/components/ui` ít ceremony hơn và vẫn tận dụng đầy đủ CLI.

Monorepo không đồng nghĩa FSD. Có thể dùng shadcn conventional structure trong monorepo; cũng có thể tổ chức `packages/ui` và `apps/web/src` theo FSD nếu thật sự cần. Quyết định package boundary và quyết định business-layer boundary là hai quyết định riêng.

## 6. Ma trận chọn cấu trúc

| Tình huống | Cấu trúc nên chọn | Cách đặt shadcn |
| --- | --- | --- |
| Vài route, một team | Hybrid + route colocation | `src/components/ui`, `src/lib`, `src/hooks` |
| Nhiều page nhưng ít domain | Hybrid mở rộng | Chỉ tách shared primitive/utility khi có caller thứ hai |
| Nhiều domain, nhiều caller chéo page | Lean FSD/pages-first | `shared/ui` cho primitive, block review theo owner |
| Nhiều team và boundary rõ | FSD hoặc feature/domain có rule import | Public API theo slice; alias phản ánh ownership |
| Nhiều app dùng cùng design system | Monorepo | `packages/ui` cho primitive, app-specific code ở từng app |

Ma trận trên chỉ dùng để đối chiếu. Xem [quy tắc route-first hiện tại](../../skill/nextjs-pattern/references/architecture.md) để đặt code route-local, nghiệp vụ dùng chéo nhánh và UI nền tảng.

## 7. Giới hạn và điều cần kiểm chứng khi triển khai

- Repository này không chứa một app Next.js thực tế, nên chưa thể kiểm tra `components.json`, `tsconfig.json`, Tailwind config hoặc kết quả `shadcn add` trên một version cụ thể.
- Schema và docs shadcn có thể thay đổi theo CLI/version. Pin version trong app, chạy CLI trong đúng workspace và review diff generated files.
- Tài liệu shadcn là primary source cho CLI/registry; tài liệu FSD là primary source cho phương pháp FSD, nhưng FSD không phải yêu cầu của Next.js hay shadcn.
- TypeScript alias phải khớp filesystem thật. Sau khi chọn `src/`, kiểm tra `paths` có `"@/*": ["./src/*"]`; với package imports, kiểm tra `moduleResolution` và `resolvePackageJsonImports` theo docs shadcn.
- Build/typecheck vẫn cần thiết sau khi đổi alias, CSS path, block target hoặc Server/Client boundary. Linter kiến trúc không thay thế kiểm tra route compilation và runtime.

## Nguồn chính thức đã dùng

- [Next.js — Project Structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [Next.js — `src` folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)
- [Next.js — CSS](https://nextjs.org/docs/app/getting-started/css)
- [Next.js — Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Next.js — Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data)
- [Next.js — Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)
- [Next.js — App Router migration](https://nextjs.org/docs/app/guides/migrating/app-router-migration)
- [React — `use client`](https://react.dev/reference/rsc/use-client)
- [shadcn/ui — components.json](https://ui.shadcn.com/docs/components-json)
- [shadcn/ui — Manual Installation](https://ui.shadcn.com/docs/installation/manual)
- [shadcn/ui — Blocks](https://ui.shadcn.com/docs/blocks)
- [shadcn/ui — Monorepo](https://ui.shadcn.com/docs/monorepo)
- [shadcn/ui — Registry item definitions](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/registry.md)
- [shadcn/ui — Registry schema source](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/registry/schema.ts)
- [FSD — Overview](https://feature-sliced.design/docs/get-started/overview)
- [FSD — Layers](https://github.com/feature-sliced/documentation/blob/main/src/content/docs/docs/reference/layers.mdx)
- [FSD — Public API](https://github.com/feature-sliced/documentation/blob/main/src/content/docs/docs/reference/public-api.mdx)
- [FSD — migration v2.0 → v2.1](https://github.com/feature-sliced/documentation/blob/main/src/content/docs/docs/guides/migration/from-v2-0.mdx)
