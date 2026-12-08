# Tooling

## Baseline for a new app

- Use TypeScript with `strict: true`, ESLint with Next.js and TypeScript rules, and Prettier as the only formatter. Exclude generated output from formatting.
- Keep `format:check`, `lint`, `typecheck`, and `build` independently runnable. Include route type generation in typecheck on a clean checkout.
- For an existing app, use its package manager and scripts. Preserve its tooling unless a change is requested.

## Add checks when they cover a real gap

- Use unit or integration tests for changed logic and module interactions. Use browser E2E for critical flows or async Server Components against a production-like build.

## Verify route-first import boundaries

- Apply the [import rules](architecture.md#check-imports) manually unless the app has a checker. For apps with other architectures, follow their established boundaries and tooling.
- When adding or changing a checker, use approved fixtures with the app's actual aliases. Accept a descendant importing a parent's private code and a route importing a feature through its public entry. Reject sibling-private imports, feature-entry bypasses, peer-feature imports, and imports from `shared` into `app` or `features`.
- Include `import type` when the checker claims to cover type dependencies. Invalid imports must resolve so a failure proves the intended boundary check. Report uncovered boundaries as manual checks, not CI coverage.

## Report results

Report local and CI results separately, with reasons for skipped or unverified checks. Where CI exists, verify that it runs the baseline and applicable tests on a clean checkout. Do not add a CI provider without a request.
