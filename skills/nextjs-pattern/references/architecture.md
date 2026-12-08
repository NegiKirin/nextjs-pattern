# Route-first architecture in App Router

## Place code by ownership

Start beside the route. Move code only as far as its actual consumers require. Create directories when they have code to own, not as a scaffold checklist.

1. **Routes and special files.** Keep URL routes and their special files in `src/app`, not in `components/`. Compose each route in `page.tsx`; add `layout.tsx`, `loading.tsx`, `error.tsx`, and `not-found.tsx` as needed.
2. **One route or segment.** Colocate its code beside the route. Prefer `_components/`, `_lib/`, or `_hooks/` when they clarify ownership; private folders are optional.
3. **Same route subtree.** Keep code used by multiple routes at their nearest common route folder or group below `src/app`, such as `src/app/dashboard/_components/`. If their only common parent is `src/app`, use rule 4 or 5 instead.
4. **Domain-neutral code across boundaries.** Put it in `src/shared/` when used across route branches or by both a route and a feature. Use `ui/`, `lib/`, `hooks/`, or `api/` as needed. Shared code must not import route-local or business code.
5. **Business code across boundaries.** Put it in `src/features/<domain>/` when used across route branches or by both a route and the feature that owns it. Keep one business folder, not both `features/` and `domains/`. Expose an explicit public entry with the first outside consumer.
6. **UI primitives.** Put domain-neutral primitives in `src/shared/ui/`, including generated shadcn/ui primitives from their first use. Keep them independent of business APIs, domain entities, and route-specific state.

### Example folder tree

This example shows a configured app with several routes. For bootstrap, start with the root project files and `src/app/`; add optional routes, assets, features, and shared directories only when needed. `next.config.*` stands for the single config filename used by the project.

```text
repo/
├── public/                              # Assets served by direct URL
├── src/
│   ├── app/                             # Routing and special files
│   │   ├── (marketing)/                 # Route group, not part of the URL
│   │   │   ├── _components/Hero.tsx      # Private to the marketing group
│   │   │   └── page.tsx
│   │   ├── dashboard/
│   │   │   ├── _components/DashboardFilter.tsx
│   │   │   ├── _lib/
│   │   │   ├── orders/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── page.tsx
│   │   ├── products/
│   │   │   └── [id]/
│   │   │       ├── _components/ProductGallery.tsx
│   │   │       ├── _lib/
│   │   │       └── page.tsx
│   │   ├── checkout/page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── features/                        # Business code used across boundaries
│   │   └── cart/
│   │       ├── index.ts                 # Public entry for route consumers
│   │       └── useCart.ts
│   └── shared/                          # Domain-neutral code
│       ├── ui/button.tsx
│       ├── hooks/useMediaQuery.ts
│       └── lib/utils.ts
├── package.json
├── next.config.*
└── tsconfig.json
```

The gallery belongs to product details only. The filter belongs to `dashboard/`, the nearest common parent of orders and reports. Product details and checkout use cart behavior through `features/cart/index.ts`. The generic button stays in `shared/ui/`; reuse does not make `useCart` domain-neutral. Generated shadcn/ui primitives are an exception to the one-route rule: domain-neutral primitives go in `shared/ui/` from the first use.

For a new app, use `src/app` as the only router root and keep `public/`, configs, and environment files at the project root. Keep route entry files, layouts, providers, and global CSS in `src/app`. Use `(group)` to organize routes without changing URLs. Use [shadcn/ui](shadcn.md) for generated UI paths and aliases.

## Check imports

| Importer | Allowed application dependencies |
| --- | --- |
| `app/` | Code in its own route or private code owned by its ancestors, feature public entries, and `shared/` |
| `features/<domain>/` | Its own internals and `shared/` |
| `shared/` | Other domain-neutral code in `shared/` |

- Check changed imports and re-exports, including aliases and `import type`. A route-private file belongs to its owning route or group and its descendants. For a consumer outside that subtree, move the code to the owner selected above rather than importing across branches.
- Compose peer features in the route. From outside a feature, use its explicit public entry, such as `@/features/cart`, not its internals. Add that entry with the first outside consumer. Within the feature, import local modules directly instead of importing its own entry. Import shared primitives individually, such as `@/shared/ui/button`.

## Check the Server/Client boundary separately

Keep page and layout rendering on the server by default. Put `'use client'` at the smallest useful interactive boundary and pass serializable props across it. A feature with both client-safe and server-only exports needs separate public entry points, such as `index.ts` and `server.ts`. Mark server-only modules with `server-only`; do not re-export them through client-safe entry points.

For server-rendered reads, call the existing backend directly from a Server Component or a server-only module instead of routing the request through an internal Route Handler. Put domain-neutral transport in `shared/api` when reused across branches; keep business requests with their owning route or feature. Private backend credentials stay on the server, never in `NEXT_PUBLIC_` variables. Leave backend endpoints, proxies/BFFs, persistence, and app-owned auth out of scope.
