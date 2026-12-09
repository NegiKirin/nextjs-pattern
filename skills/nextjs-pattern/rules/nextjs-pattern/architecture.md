# Next.js route-first architecture

Apply this rule during everyday work in frontend-only Next.js App Router apps that have adopted route-first architecture. Follow the app's established ownership and boundaries if it uses another architecture; migrate only on request.

## Choose the owner before editing

Start beside the route. Create directories only when they have code to own.

1. **Routes and special files.** Keep URL routes and their special files in `src/app`, not in `components/`. Compose each route in `page.tsx`; add `layout.tsx`, `loading.tsx`, `error.tsx`, and `not-found.tsx` as needed.
2. **One route or segment.** Colocate its code beside the route. Prefer `_components/`, `_lib/`, or `_hooks/` when they clarify ownership; private folders are optional.
3. **Same route subtree.** Keep code used by multiple routes at their nearest common route folder or group below `src/app`, such as `src/app/dashboard/_components/`. If their only common parent is `src/app`, use rule 4 or 5 instead.
4. **Domain-neutral code across boundaries.** Put it in `src/shared/` when used across route branches or by both a route and a feature. Use `ui/`, `lib/`, `hooks/`, or `api/` as needed. Shared code must not import route-local or business code.
5. **Business code across boundaries.** Put it in `src/features/<domain>/` when used across route branches or by both a route and the feature that owns it. For example, if checkout and the cart feature both need `formatCartTotal`, keep it in `features/cart/`. Keep one business folder, not both `features/` and `domains/`. Expose an explicit public entry with the first outside consumer.
6. **UI primitives.** Put domain-neutral primitives in `src/shared/ui/`, including generated shadcn/ui primitives from their first use. Keep them independent of business APIs, domain entities, and route-specific state.

- **Keep types and schemas with the contract owner.** Apply the same route, feature, and shared ownership rules. Use the feature's public entry from outside it, including for `import type`.
- **Check for reuse before creating a component or helper.** Search by behavior and read the existing implementation or public entry. Reuse it only if the behavior fits and ownership, import, and Server/Client boundaries allow it.

The tree shows ownership in a developed app, not directories to create up front.

```text
app-root/
├── src/
│   ├── app/
│   │   ├── products/[id]/
│   │   │   ├── page.tsx
│   │   │   └── _components/
│   │   │       ├── ProductGallery.tsx       # Product details only
│   │   │       └── ProductGallery.test.tsx
│   │   ├── dashboard/
│   │   │   ├── _components/
│   │   │   │   ├── DashboardFilter.tsx      # Used by orders and reports
│   │   │   │   └── DashboardFilter.test.tsx
│   │   │   ├── orders/page.tsx
│   │   │   └── reports/page.tsx
│   │   └── checkout/page.tsx
│   ├── features/cart/
│   │   ├── index.ts                         # Entry for products and checkout
│   │   ├── useCart.ts
│   │   └── cart.integration.test.ts
│   └── shared/
│       ├── ui/button.tsx                    # Domain-neutral primitive
│       ├── lib/utils.ts
│       └── lib/utils.test.ts
├── e2e/
│   └── checkout.spec.ts
└── tests/integration/                       # Only when separate app-level setup is needed
```

## Place tests by ownership

- Colocate unit, component, and owner-level integration tests with the route, feature, or shared code they test. Follow that owner's import boundaries; tests may import their own owner's internals.
- Put browser E2E tests in `e2e/` at the app root, grouped by user journey. Exercise existing routes through their URLs and UI.
- Use `tests/integration/` for non-E2E tests that need separate app-level setup. Use public entries when importing features from these tests.

Create test directories only when needed. Tests do not count as consumers when deciding whether to move production code or add a public entry.

## Check dependencies before finishing

Check every changed import and re-export, including relative paths, aliases, and `import type`.

- A route can use its own code, private code owned by its ancestors, feature public entries, and `shared`. If a consumer is outside the owning subtree, move the code according to the ownership rules above instead of importing another branch's private files.
- A feature can use its own internals and `shared`. Compose peer features in a route. Add explicit public exports with the first outside consumer and import through the entry, such as `@/features/cart`. Use direct local imports inside the feature rather than its own entry.
- Shared code depends only on other domain-neutral code among these owners. Import primitives individually, such as `@/shared/ui/button`.

## Check the Server/Client boundary

Keep pages and layouts on the server by default. Put `'use client'` at the smallest useful interactive boundary and pass serializable props. Mark server-only modules with `server-only`. If a feature exposes both client-safe and server-only code, use separate entries, such as `index.ts` and `server.ts`, without re-exporting server-only code through the client-safe entry.

For server-rendered reads, call the existing backend directly from a Server Component or a server-only module instead of routing the request through an internal Route Handler. Put domain-neutral transport in `shared/api` when reused across branches; keep business requests with their owning route or feature. Keep private backend credentials on the server and out of `NEXT_PUBLIC_` variables. Backend endpoints, BFFs, persistence, and app-owned auth are out of scope.

## Check shadcn output

- Before generating UI, inspect the app's `components.json` and effective aliases. If the configured destinations conflict with the ownership rules, stop and report the mismatch rather than changing aliases without a migration request.
- After generation, verify actual file paths and imports. For a block, apply the ownership rules to each file rather than treating the whole block as shared code.
