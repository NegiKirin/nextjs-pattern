# Static App Router architecture

Use this reference to decide where a change belongs in a route-first frontend deployed as static files. The [architecture rules](../rules/nextjs-pattern/architecture.md) define the review criteria; [init](init.md) covers starter setup.

## Directory structure

```text
.
├── public/                     # Static assets
└── src/
    ├── app/
    │   ├── layout.tsx          # Root layout
    │   └── (<group>)/          # Optional shared layout scope
    │       ├── layout.tsx
    │       └── <segment>/
    │           ├── page.tsx
    │           ├── _components/ # Route-private UI
    │           └── _lib/        # Other route-private modules
    ├── components/
    │   └── ui/                 # Reusable UI primitives
    ├── hooks/                  # Shared React hooks
    ├── lib/                    # App-wide shared modules
    ├── styles/                 # App-wide styles and theme
    ├── types/                  # App-wide types, when needed
    └── utils/                  # Existing general-purpose helpers, if present
```

Angle-bracketed names are placeholders. Add only the directories and entry points the application needs. Route groups `(group)` do not add URL segments. Groups, parallel slots (`@slot`), and parameter segments (`[param]`, `[...params]`, `[[...params]]`) count as physical scopes when they contain route entries. An underscore-prefixed folder (`_folder`) opts the subtree out of routing, even if it contains a `page.tsx` or `layout.tsx`. It does not create a new import boundary: its files inherit the nearest route owner. The starter convention is to use `_components/` and `_lib/` for new route-private code, not to rename existing folders. Keep applicable Next.js convention files and child routes where the framework expects them.

`architecture/page-file-placement` warns about ordinary JS/TS source files in the same physical directory as a recognized `page` entry. For example, `catalog/Card.tsx` next to `catalog/page.tsx` warns; `catalog/_components/Card.tsx`, `catalog/loading.tsx`, and `catalog/[id]/page.tsx` do not. The check does not enforce subdirectory names or inspect imports. It does not change what Next.js can route or what static export supports.

## Module responsibilities

| Owner | Responsibility |
| --- | --- |
| `src/app/` | Compose pages and layouts. Keep route-specific UI, logic, and contracts near the route that owns them. |
| `src/components/` | Hold UI shared across route branches. Keep composable primitives in `ui/` and route-specific composition with its route. |
| `src/hooks/`, `src/lib/` | Hold shared React hooks and other app-wide modules, respectively. |
| `src/styles/`, `src/types/`, `src/utils/` | Hold app-wide styling, genuinely app-wide types, and existing general-purpose helpers, respectively. Leave existing helpers in place unless migrating them deliberately. |

## Dependency direction

| Source | Collaborates with | Keep out |
| --- | --- | --- |
| Route modules | Their own implementation, shared modules owned by an ancestor, and app-wide shared modules. | Private implementations of sibling routes. |
| Shared UI and hooks | Other shared UI, hooks, and helpers suitable for their runtime. | Route-private code. |
| General-purpose helpers | Other helpers and dependencies that fit their runtime. | Route entry points and route-private code. |

Use the nearest common owner when sharing code within a route subtree. Move shared code across branches only when its responsibility and dependencies fit the new owner. A route-owned contract stays with its route unless it has a genuinely shared owner.

## Styling and typography

- **Global stylesheet:** Each root layout that needs the shared theme can import the same app-wide stylesheet. In the starter, `components.json` names the app-wide stylesheet via `tailwind.css`. Preserve the base styles and theme wiring that shadcn generates in that file. Use semantic utilities such as `bg-background` and `text-foreground`; `@theme inline` connects them to variables whose values can change under `.dark` without changing component classes.
- **Local styling:** Keep route and component styles with their owners. The starter uses Tailwind v4 with a CSS-first theme and automatic source detection, not a v3 `content` list or `@tailwind` directives. When a class depends on a prop, map it to complete class strings such as `bg-red-600` and `bg-green-600` rather than constructing `bg-${color}-600`. Use a colocated CSS Module for custom selectors that should stay local.
- **Fonts:** Scope `next/font` to the layout or component that uses the font. Apply `className` directly, or apply `variable` and consume that CSS variable. `next/font/google` downloads assets during build and serves them from the export; if the build must work offline, use `next/font/local` with a bundled font instead.

`architecture/global-stylesheet-owner` flags static imports of the configured stylesheet in `src/` outside root layout files. It checks the physical route tree under `src/app` using the default route file extensions, so a branch layout qualifies only when no ancestor directory contains a route layout. It matches relative paths and `tsconfig.json` path aliases. It leaves CSS Modules and dependency stylesheets alone and does not inspect CSS `@import` statements, dynamic imports, or utility strings. In a production static preview, check that the expected styles are applied and that the browser loads the font from an emitted asset; a clean lint run does not prove either.

## Route wrappers

- **Layout:** Put `<html>` and `<body>` in each root layout and use the Metadata API for document metadata. Put branch-specific UI in a nested layout. A shared layout stays mounted during navigation within its scope; navigating between distinct root layouts reloads the document.
- **Template:** Use `template` only when the subtree should remount as the active segment at that level changes. Deeper navigation that leaves that segment unchanged, and query-only changes, do not reset it.
- **Loading and errors:** The same-segment nesting is `layout → template → error → loading → not-found boundary → page` when those wrappers are present. `loading` adds a Suspense fallback for the page and descendants, not for its own layout or template. Use local pending UI for ordinary browser requests; a static host cannot stream request-time rendering. `error` must be a Client Component and catches unexpected render errors below it; errors in its own layout or template need a boundary above it. A root `global-error` is a Client Component with its own `<html>` and `<body>`. Model expected failures in the UI that owns the operation and verify that the static host serves `404.html` with a 404 status for unmatched URLs.

## Build and browser

Static export prerenders routes during the build, including routes with Client Components. The host delivers the exported files without executing application code per request. Keep the initial render independent of browser state and read browser APIs from event handlers or effects. A Client Component can hold persistent layout state and receive server-rendered UI through `children` or slots; those props do not pull Server Components into its client module graph. Any data included in the export is public.

For a parameterized route, use `generateStaticParams()` at the appropriate page or layout on its branch. A page can generate its own params and its ancestors' params together. A layout can generate params up to its own segment; deeper segments can generate the remaining params. Every URL you intend to host must be generated before deployment.

The checker flags explicit runtime-only route settings and checks resolvable source dependencies. `npm run build` verifies static export, including parameter generation and inherited configuration. Check that the expected URLs are present in the output; a successful build does not prove that every intended URL was generated.

## Metadata and SEO

- **Document metadata:** Use `metadata` for values already known and `generateMetadata` for values derived from build-time data or generated route parameters. Keep site-wide defaults in a layout and route-specific values with their route. Next.js merges nested fields such as `openGraph` and `robots` shallowly: setting one in a child replaces the parent's object. Omit an unchanged field or explicitly preserve the defaults you still need. A browser-side filter can use the query string, but it cannot change the HTML or metadata emitted at build time for that URL.
- **Public URLs and social images:** Set the public origin for the deployment at build time; `metadataBase` resolves relative metadata URLs but does not declare a canonical. Declare canonicals at the appropriate route scope and match the deployed URL, including its trailing-slash policy. For routes meant to be shared, use a publicly reachable social image, either a prepared asset or one generated during the build. Neither a social image nor a separate Twitter card is required for every route.
- **Sitemap and robots:** Publish absolute canonical URLs that are intended for indexing, not every exported file. Set `lastModified` only if it reflects a real content update, not the current build time. Keep the sitemap reference in `robots.txt` consistent with the deployment. If a page uses `noindex`, let the crawler reach it to read the directive. Keep private content out of the export.

`architecture/static-route-config` also checks direct `export const` literals for `dynamic = 'force-dynamic'` and nonnegative numeric `revalidate` in executable metadata files under `src/app/`. It recognizes root `robots` and `manifest`, and `sitemap`, `icon`, `apple-icon`, `opengraph-image`, and `twitter-image` in route segments. It uses the default `.js`, `.jsx`, `.ts`, and `.tsx` extensions, excludes private subtrees, and recognizes optional single-digit image suffixes. This does not add route owners or navigation targets, require any SEO fields, or inspect metadata function bodies or computed values.

After a production build, serve `out/` and inspect the initial HTML response for representative routes. If used, verify the canonical URL, social tags and image responses, `robots.txt`, and `sitemap.xml`. Check that sitemap entries are the intended published URLs and return the expected successful responses. A lint pass cannot verify the generated metadata or the deployed public origin.

## Images and static assets

| Need | Choose |
| --- | --- |
| Serve a prepared image at its original URL | Use native `<img>` or `next/image` with `unoptimized`. The latter does not generate a `srcSet`, even when `sizes` is set. A supported static import can supply dimensions and blur metadata, not optimized variants. |
| Serve several prepared widths or art-direct by viewport | Use `<img srcSet>` or `<picture>` with the emitted asset URLs. Set `sizes` to match the rendered layout when using width descriptors. |
| Generate variants through a service | Use `next/image` with a compatible custom loader that honors the requested widths and quality. Enforce any source restrictions at the loader or service; do not assume Next's optimizer allowlist applies there. |

Reserve layout space with intrinsic dimensions or a sized, positioned container for `fill`. Use meaningful `alt` for informative images and `alt=""` for decorative ones. Defer offscreen images; use `loading="eager"` to skip lazy loading when needed, and reserve `preload` for a known critical image rather than using the deprecated `priority` prop.

Colocate imported assets with their owner. For files in `public/`, omit `public/` from the URL. If deploying under a subpath, verify the actual `basePath`; prefix string `next/image` sources as needed. Treat published files as public, not as runtime upload storage. Set caching at the static host or CDN and version URLs when cached content must change. Default optimizer options do not transform files served by a static host.

`architecture/static-image-optimizer` flags direct JSX use of a default import from `next/image` (including renamed imports) with a root-relative or HTTP(S) literal raster URL and no opt-out or custom loader. It reads a simple static-export config object without executing it, and skips config it cannot establish, including wrapped exports and configs with bundler, adapter, `env`, or `experimental` settings. It leaves native markup, computed sources, and JSX spreads alone. Keep the existing accessibility lint and treat the native-image advisory as a warning, not a prohibition on `<img>`. Build and preview on the intended static host: check asset URLs, selected responsive variants, and that no requests depend on an unavailable `/_next/image` endpoint.

## Data fetching

| Need | Choose |
| --- | --- |
| Public data needed in the initial HTML | Use local data or fetch in a Server Component during the build. If required data is unavailable or invalid, fail the build rather than publishing a misleading empty page. |
| Filter or sort data already available to the component | Derive the result during render; do not copy it into state through an effect. |
| Request triggered only by an interaction | Call it from the event handler, not an effect that watches intermediate state. |
| Data that follows the visitor's URL or must stay fresh after deployment | Use a focused Client Component and an API the browser is allowed to call. Prefer a query keyed by the relevant inputs when caching, deduplication, or retries are needed. A simple `useEffect` is fine when it must synchronize with the API: declare dependencies and abort or ignore stale responses on cleanup. |

For example, with `/items?category=books`, filter a loaded list directly or fetch for the current category. Do not tie a URL-driven request only to the filter's click handler: direct visits and Back/Forward must also work. Follow [URL state](#navigation) for `useSearchParams()` and its `Suspense` boundary. For a path parameter such as `/items/[id]`, enumerate the exported paths with `generateStaticParams()` and read `const { id } = await params` in the server page.

At the HTTP boundary, check `response.ok` and validate the decoded data before using it; a TypeScript annotation alone does not validate JSON. Distinguish loading, empty results, and failure in browser UI. Keep loaders and their contracts with the nearest appropriate owner. `server-only` can protect build-only imports but does not make rendered HTML, route payloads, or serialized props private; send only public build data to the export. Keep credentials out of browser code and published files.

A static host cannot regenerate exported routes. Use rebuild/redeploy for the exported snapshot or browser fetching for fresh data; do not rely on ISR or on-demand invalidation. The starter lint rejects direct route exports of `revalidate = 0` or a positive number and statically recognizable runtime imports/re-exports from `next/headers`, of `connection` from `next/server`, and of selected invalidation APIs from `next/cache`. It warns on an unshadowed `fetch` call with positive literal `next.revalidate` in direct options; it does not follow wrapped or computed options, forbid browser `cache: 'no-store'`, or judge whether an effect is needed. Review response handling and stale requests separately, and verify the intended pages in a production export.

## Navigation

- **Links:** Use `Link` from `next/link` when navigation to an app page is the action, including links to another page with a fragment. Use native anchors for external URLs, downloadable files, static assets, or a fragment on the current page (`#details`). Choose prefetch and scroll options for the interaction, not as defaults to enforce through lint.
- **Imperative navigation:** In client event handlers, use `useRouter()` from `next/navigation` when the destination follows an action, such as after the action succeeds. Use `push` to add a history entry or `replace` to replace the current one. Construct or validate destinations before passing them to the router. `router.refresh()` does not rebuild data baked into the export.
- **URL state:** Put filters, sort order, or pagination in the URL when users should be able to share or revisit that state. Read `usePathname()` or `useSearchParams()` in a focused Client Component. Wrap a static query reader in a nearby `<Suspense>` boundary so the rest of the route can prerender; verify with a production build, not just the dev server. Validate query values before use. Copy the read-only params with `new URLSearchParams(searchParams.toString())`, change only the keys you own, and choose `push` or `replace` based on what Back should do. Native History API updates are an option for client-only URL state and stay in sync with these hooks. `shallow` is a Pages Router option, and a statically exported page's `searchParams` prop cannot read a visitor's query at request time.
- **Active links:** Normalize the trailing slash while preserving `/`. Match the root exactly; for other sections, match either the exact path or a descendant at a `/` boundary. For example, `/catalog/42/` belongs to `/catalog` but `/catalog-old` does not. Use `aria-current="page"` for the exact current page, not merely the highlighted section.
- **Guards and redirects:** A browser guard can protect an interaction, such as prompting before leaving unsaved edits; it cannot protect exported data or authorize access. `Link.onNavigate` can cancel a client navigation from that link, not programmatic calls, Back/Forward, external links, downloads, or modifier-clicks that open another tab. Use the router rather than `redirect()` in an event handler. Configure actual HTTP redirects at the hosting layer; a static export does not run Next.js redirect logic per request.

The starter's lint catches static imports and re-exports from `next/router` and ordinary native anchors with a root-relative literal URL matching a known static page. For anchors it ignores query/fragment suffixes and a trailing slash when matching; it leaves downloads, other browsing contexts, spreads, and computed destinations alone. This is not a broken-link check and does not enumerate parameterized pages. In a static preview, verify direct visits and reloads, Back/Forward behavior, current-link semantics, and the interactions a guard is meant to cover.
