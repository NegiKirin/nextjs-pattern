# Initialize from the template

## Bundle and requirements

Keep `SKILL.md`, `references/`, `rules/`, `scripts/`, and `template/` together, including the template's dotfiles. Copying requires Node.js 22 and no installed packages. The bundled static starter includes Tailwind CSS 4 and the [official shadcn/ui](https://ui.shadcn.com/docs/components) Radix Nova preset with neutral tokens. The shadcn `4.24.1` registry preview resolved 63 UI files and three support files, excluding Blocks. Documentation recipes such as Data Table, Date Picker, and Typography are not standalone entries in this selection. The bundle includes `components.json` and the npm lockfile; it excludes Git metadata, installed dependencies, build output, and real environment files. Init does not fetch or execute template code.

## Preview and apply

Use absolute values for `SKILL_DIR` and `PROJECT_ROOT`. Omit the target to use the project root. Relative targets start there, not in the skill directory or a shell subdirectory. Keep options before `--` and pass the target as one literal argument.

```sh
node "$SKILL_DIR/scripts/init.mjs" --project-root "$PROJECT_ROOT" -- 'apps/my app'
node "$SKILL_DIR/scripts/init.mjs" --project-root "$PROJECT_ROOT" --overwrite -- 'apps/my app'
# After approval of the overwrite preview, use its actual token.
node "$SKILL_DIR/scripts/init.mjs" --project-root "$PROJECT_ROOT" --overwrite --apply "$TOKEN" -- 'apps/my app'
```

- **`create` / `skip`:** Create missing files on apply; leave byte-identical files untouched.
- **`replace`:** Differing regular files block the whole plan without `--overwrite`. That flag still only previews unless `--apply` is supplied. Apply with the approved token and the same target and overwrite mode. The token checks plan freshness; it is not an authorization secret.
- **`blocked`:** Symlinks, hard-linked files, file/directory collisions, and protected paths stop the copy even with `--overwrite`. Do not bypass a blocker by deleting or moving destination files.

## Verify the copy

Repeat the preview against the same target after apply: every file in the copy inventory should be in `skip`. Init ignores a real `.next/` directory at the template root without reading or copying its contents; a `.next` symlink, file, or nested directory still blocks init, as does a root `out/`. Keep the destination and copy inventory unchanged during apply. If an I/O failure interrupts the copy, compare the destination with the approved plan before retrying; earlier writes are not rolled back automatically.

## Set up the new app manually

1. In the copied app, inspect `package.json`, the lockfile, and `.githooks/` before executing copied or installed code. Init copies the hooks without activating them or changing Git configuration. For app setup, use Node.js 22.13.0 or later in the Node.js 22 release line, npm, and Python 3 for static preview and E2E tests.
2. Install from the lockfile with `npm ci`, or use `npm ci --ignore-scripts` for an initial install without lifecycle scripts.
3. No credentials are required. For a production build, set `NEXT_PUBLIC_APP_URL` to the public site origin so metadata uses the deployed domain.
4. Run `npm run lint`, `npm run check-types`, and `npm run build`. Serve `out/` from a plain static server and open `/` and `/products/` directly. Deploy `out/` itself; no Next.js runtime is needed. See the [starter README](../template/README.md) for commands. Report blocked checks separately: copying does not verify the build.
5. For browser E2E, run `npx playwright install chromium` and then `npm run test:e2e`. This builds and serves the static export on localhost before checking navigation, direct route access, and missing-route HTTP status. Init remains copy-only; it does not install browser binaries or run Playwright.

## Check architecture locally

- **A1/A2 — `npm run lint`:** Routes may depend on their own scope or an ancestor; app-wide code under `src/` cannot depend on `src/app/`. Scopes follow the physical route tree; implementation folders without route entries inherit the nearest scope. The checks include resolvable type-only dependencies.
- **A1 file placement — `npm run lint`:** `architecture/page-file-placement` warns about implementation files directly beside a page. See [Directory structure](architecture.md#directory-structure) for examples and exceptions.
- **A3 — `npm run lint` and `npm run build`:** Route-entry checks use the starter's default Next.js extensions (`.js`, `.jsx`, `.ts`, `.tsx`) and exclude private folders. Lint flags direct literal exports of `dynamic = 'force-dynamic'` and, under a parameterized segment, `dynamicParams = true`, rejects `'use server'` directives, and traces resolvable runtime imports from client entries to modules marked build-only with `server-only`. The build verifies static export; check public props and dependencies that lint cannot resolve separately.
- **A3 metadata — `npm run lint` and `npm run build`:** See [Metadata and SEO](architecture.md#metadata-and-seo) for the metadata file conventions checked by lint and the exported HTML and SEO files to verify separately.
- **A3 data fetching — `npm run lint`:** See [Data fetching](architecture.md#data-fetching) for request-time API restrictions, revalidation diagnostics, and what to verify beyond lint.
- **A3 navigation — `npm run lint`:** In app source, lint rejects static imports and re-exports from `next/router`. It also flags ordinary native anchors whose literal root-relative `href` matches a known non-parameterized page. Route groups do not enter the URL; slot and interception subtrees are not indexed. Dynamic destinations, link wrappers, and the behavior of navigation itself are not checked by this rule. See [Navigation](architecture.md#navigation) for what to verify separately.

When changing the checker, run `node --test tooling/*.test.mjs` from the app root. Existing apps should integrate the checker and ESLint config deliberately, not by overwriting the app with init. The bundle does not set up CI.

## Refresh shadcn/ui manually

After installing dependencies, run these commands from the app root. To maintain the bundle, work in a temporary copy and sync back only the reviewed source, configuration, and lockfile changes. Keep installed dependencies and build output out of `template/`.

```sh
npm exec -- shadcn add button --dry-run
npm exec -- shadcn add button --diff
npm exec -- shadcn add button
```

Replace `button` with another component name or use `--all` in its place to refresh the entire preset. Review the preview and diff before applying. Merge local customizations by hand; pass `--overwrite` only when you intend to replace the listed files. The CLI version is pinned in `package.json`, but the hosted registry can change. Review dependency and lockfile changes along with source changes, then repeat the app checks above. Init never runs this command.

## Install daily rules separately (optional)

Copy `rules/nextjs-pattern/` from the bundle into the app's `.claude/rules/`, preserving existing rules and resolving collisions by hand. Open a fresh session at the app root. Installing the skill or running init does not install the [architecture rules](../rules/nextjs-pattern/architecture.md); review uses the bundled copy regardless.
