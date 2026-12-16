# Next.js Static Frontend Starter

A frontend-only App Router starter with TypeScript, Tailwind CSS, and shadcn/ui. It includes a home page and a products demo. No backend or credentials are required.

## Develop

Use Node.js 22.13.0 or later in the Node.js 22 release line, npm, and Python 3 for static preview and E2E tests. From the copied app:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Run `npm run lint` for ESLint and architecture checks A1–A3, and `npm run check-types` for TypeScript.

## Build and deploy

```sh
NEXT_PUBLIC_APP_URL=https://example.com npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory out
```

Replace `https://example.com` with the deployed site origin so generated metadata uses the correct domain. The build downloads Geist from Google Fonts and bundles the font assets locally. Preview `/` and `/products/` at `http://127.0.0.1:8000`.

Publish the contents of `out/` on a static host that serves directory index files such as `products/index.html`. Configure the host to use `404.html` for missing pages if supported. No `next start` or Node.js runtime is needed in production. App Router Server Components render at build time; do not add features that require a server at request time if you want to keep static export.

### Test the static export with Playwright

After `npm ci`, install the Chromium browser used by the E2E smoke tests:

```sh
npx playwright install chromium
npm run test:e2e
```

The test command builds the static export and serves `out/` on `127.0.0.1:8000` with Python's static server. It checks home-to-products navigation, direct access to `/products/`, and HTTP 404 for a missing route. It does not run `next start` or require a Next.js server at request time. Docker/Nginx remains the path for checking the deployed-style `404.html` response.

### Run the static export in Docker

From the app root, copy `.env.example` to `.env` if you don't already have one. Set `WEB_PORT` to a single host port (`1`–`65535`) and `NEXT_PUBLIC_APP_URL` to the deployed site origin. Keep the file in shell assignment syntax.

**Only source a `.env` file you created or reviewed.** The `. ./.env` command executes the file as shell code; it does not just read variable assignments.

```sh
. ./.env
docker build --build-arg "NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL:?Set NEXT_PUBLIC_APP_URL in .env}" -t static-starter .
docker run --rm -p "127.0.0.1:${WEB_PORT:?Set WEB_PORT in .env}:80" static-starter
```

`WEB_PORT` only changes the host port; Nginx still listens on port `80` inside the container. To change the host port, reload `.env` and recreate the container; no image rebuild is needed. `NEXT_PUBLIC_APP_URL` is public and baked into the export at build time; rebuild the image to change it. Do not pass secrets as build arguments.

With the example port, open `http://127.0.0.1:8080/` and `http://127.0.0.1:8080/products/`. Nginx serves directory indexes and returns the exported `404.html` with HTTP 404 for missing pages. The final image does not include Node.js. The build needs network access to install npm dependencies and download Geist.

## Project structure

```text
public/                     Static assets
src/
  app/
    (unauth)/               Public route group; not part of the URL
      page.tsx              Home
      products/             Products route and its private components
    layout.tsx              Root layout
    robots.ts               Generates robots.txt at build time
    sitemap.ts              Generates sitemap.xml at build time
  components/ui/            Shared shadcn/ui components
  styles/global.css         shadcn/ui global stylesheet
tooling/                    Architecture lint rules and their tests
```

Keep route-specific code with its owner and promote shared code to the nearest common owner. To refresh shadcn/ui components, preview the changes with `npm exec -- shadcn add button --dry-run`, inspect them with `npm exec -- shadcn add button --diff`, then apply with `npm exec -- shadcn add button`. Replace `button` with the component you want to refresh.

## Commit convention

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/). The bundled `.githooks/` files are copied with the app and are not activated by `init` or `npm ci`. In repositories already configured to use these hooks, `pre-commit` runs lint and type checks across the app, and `commit-msg` checks the message using the local Commitlint dependency. Run the production build separately.
