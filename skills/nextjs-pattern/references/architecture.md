# Route-first architecture in App Router

## Place code by ownership

Start beside the route. Move code only as far as its actual consumers require. Beyond the bootstrap skeleton, create directories only when they have code to own.

1. **Routes and special files.** Keep URL routes and their special files in `src/app`, not in `components/`. Compose each route in `page.tsx`; add `layout.tsx`, `loading.tsx`, `error.tsx`, and `not-found.tsx` as needed.
2. **One route or segment.** Colocate its code beside the route. Prefer `_components/`, `_lib/`, or `_hooks/` when they clarify ownership; private folders are optional.
3. **Same route subtree.** Keep code used by multiple routes at their nearest common route folder or group below `src/app`, such as `src/app/dashboard/_components/`. If their only common parent is `src/app`, use rule 4 or 5 instead.
4. **Domain-neutral code across boundaries.** Put it in `src/shared/` when used across route branches or by both a route and a feature. Use `ui/`, `lib/`, `hooks/`, or `api/` as needed. Shared code must not import route-local or business code.
5. **Business code across boundaries.** Put it in `src/features/<domain>/` when used across route branches or by both a route and the feature that owns it. Keep one business folder, not both `features/` and `domains/`. Expose an explicit public entry with the first outside consumer.
6. **UI primitives.** Put domain-neutral primitives in `src/shared/ui/`, including generated shadcn/ui primitives from their first use. Keep them independent of business APIs, domain entities, and route-specific state.

### Types, schemas, and reuse

- **Types and schemas follow the contract owner.** Keep a checkout-only form schema with the checkout route. Keep cart types and schemas used across routes in `features/cart/`. Put domain-neutral contracts in `shared/` only when used across boundaries. Consumers outside a feature use its public entry, including for `import type`.
- **Check for reuse before creating a component or helper.** Search by behavior and read the existing implementation or public entry. Reuse it when the behavior fits and the import respects ownership and the Server/Client boundary. Similar UI alone does not justify importing another route's private component.

### Bootstrap skeleton

#### Required deliverables

```text
new-app/
├── docs/
│   └── architecture.md
├── public/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── features/
│   └── shared/
│       ├── ui/
│       ├── hooks/
│       └── lib/
├── package.json
├── next.config.*
├── tsconfig.json
└── <lockfile>
```

The root layout imports `globals.css`. Create the ownership and asset directories on disk even if empty. Write `docs/architecture.md` as a standalone guide to ownership, imports, and runtime boundaries. Replace `next.config.*` and `<lockfile>` with the actual filenames in the approval list; include the files needed for the [baseline tooling](tooling.md#baseline-for-a-new-app).

#### Conditional deliverables

- Add assets and [shadcn/ui setup](shadcn.md) only when the requested UI needs them. List each affected path for approval; generator defaults alone do not justify extra files.
- Check effective ignore rules for the selected tooling's generated output. List `.gitignore` if a new one is needed; if an existing one needs edits, show a separate diff. Preserve sufficient existing ignore rules.
- Leave routes and `page.tsx` for development. Do not add `.gitkeep`, placeholder content, or `.claude/` setup.

#### Handoff checks

- Check the required files and directories on disk, including empty directories. Confirm `layout.tsx` imports `globals.css` and the manifest and lockfile correspond to the selected package manager setup.
- Compare the target with its pre-write state. Confirm that only approved paths changed and that no route, placeholder, rule installation, Git initialization, or unapproved generated output was added.
- Record applicable tooling results separately from the inventory check. If a check needs a route, report it as skipped until the first route is developed; do not create one for verification.

### Place tests by ownership

- **Unit, component, and owner-level integration tests:** Colocate them with the route, feature, or shared module they test. Tests for code shared within one route subtree stay with that code at the nearest common owner.
- **Browser E2E:** Put tests in `e2e/` at the app root and organize them by user journey. Exercise existing routes through their URLs and UI, not test-only routes.
- **App-level integration:** Use `tests/integration/` for non-E2E tests that need separate app-level setup, such as a server or shared fixtures. A server dependency alone does not make a test E2E.

Create test directories only when needed. Tests do not count as consumers when deciding whether to move production code or add a public entry. See [Tooling](tooling.md#add-checks-when-they-cover-a-real-gap) for choosing checks.

### Example folder tree

This example shows a configured app with routes and tests added after bootstrap. It does not add to the scaffold outputs.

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
│   │   │   ├── _components/DashboardFilter.test.tsx
│   │   │   ├── _lib/
│   │   │   ├── orders/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── page.tsx
│   │   ├── products/
│   │   │   └── [id]/
│   │   │       ├── _components/ProductGallery.tsx
│   │   │       ├── _components/ProductGallery.test.tsx
│   │   │       ├── _lib/
│   │   │       └── page.tsx
│   │   ├── checkout/page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── features/                        # Business code used across boundaries
│   │   └── cart/
│   │       ├── index.ts                 # Public entry for route consumers
│   │       ├── useCart.ts
│   │       └── cart.integration.test.ts
│   └── shared/                          # Domain-neutral code
│       ├── ui/button.tsx
│       ├── hooks/useMediaQuery.ts
│       ├── lib/utils.ts
│       └── lib/utils.test.ts
├── e2e/
│   └── checkout.spec.ts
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

- Colocated tests follow their owner's import boundaries and can import that owner's internals. App-level tests that import application code use public boundaries, such as a feature's public entry. Browser E2E exercises the app through URLs and UI rather than importing its implementation.

## Check the Server/Client boundary separately

Keep page and layout rendering on the server by default. Put `'use client'` at the smallest useful interactive boundary and pass serializable props across it. A feature with both client-safe and server-only exports needs separate public entry points, such as `index.ts` and `server.ts`. Mark server-only modules with `server-only`; do not re-export them through client-safe entry points.

For server-rendered reads, call the existing backend directly from a Server Component or a server-only module instead of routing the request through an internal Route Handler. Put domain-neutral transport in `shared/api` when reused across branches; keep business requests with their owning route or feature. Private backend credentials stay on the server, never in `NEXT_PUBLIC_` variables. Leave backend endpoints, proxies/BFFs, persistence, and app-owned auth out of scope.
