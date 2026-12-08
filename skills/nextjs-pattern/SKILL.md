---
name: nextjs-pattern
description: Bootstrap, develop, or review a frontend-only Next.js App Router app in an explicitly named directory.
disable-model-invocation: true
argument-hint: "<absolute-app-path> <bootstrap|develop|review>"
---

# Next.js Pattern

Invoke `/nextjs-pattern <absolute-app-path> <bootstrap|develop|review>`. Require one explicit absolute target and exactly one mode. If either is missing or ambiguous, ask. Resolve the canonical target, including symlinks and existing parents, and display it before any write. Never infer the target from the skill location. Read target guidance, relevant ADRs, manifests and workspace configuration before selecting changes.

## Guardrails

- Work on one frontend App Router app. Consume existing backend APIs; leave Route Handlers, BFFs, persistence and app-owned authentication outside scope.
- Target decisions take precedence over defaults. Preserve existing stack and conventions unless migration is requested. Stop the affected change and report unresolved conflicts.
- Keep writes within the authorized scope. Bootstrap approval binds to the resolved target and the displayed file list; changed paths or deliverables require renewed approval. A disposable fixture and edits to existing files require separate approval.
- Report checks as passed, failed, skipped or not applicable. Distinguish local results, CI results and manual inspection.

## Bootstrap

1. Confirm `rules/nextjs-pattern/architecture.md` is readable. Inspect the target and its ancestors. Stop without target writes for the skill authoring repository, an existing app or package, or a workspace root or member; offer `develop` or `review` where appropriate.
2. Determine the exact deliverables, including hidden files, config, manifest, lockfile and required assets. If generator output is unknown, inspect it in a separately approved fixture outside the target. Disable generator Git initialization and keep installs, caches and generated output within approved locations.
3. Show the canonical target, exact creation list and separate diffs for existing files. Preserve compatible files. After approval, recheck paths and existing contents; stop on unresolved conflicts or paths outside the target. Ask again if the target, list or proposed edits change. If generator writes cannot be bounded in the target, copy only approved deliverables from the fixture.
4. Deliver the minimal route-first app: start with `src/app`, add owners only as needed using [Architecture](references/architecture.md), and use [shadcn/ui](references/shadcn.md) only when requested UI needs it. Copy the architecture rule to `.claude/rules/nextjs-pattern/architecture.md` and write a standalone `docs/architecture.md` using the same architecture reference.
5. Run applicable [tooling checks](references/tooling.md) against the delivered inputs. Run write-producing checks in the approved fixture unless their output paths are explicitly approved in the target. Report the check location, Node.js version, resolved Next.js, React and TypeScript versions, and any skipped checks. A static starter needs no test suite. Remove only the disposable fixture created for this run.

Completion: only approved files changed in the target; the manifest, lockfile, layout and architecture rule match the approved list. Report whether the scaffold was verified or delivered with outstanding checks.

## Develop

1. Inspect the existing router, package manager, versions, aliases, scripts and neighboring code. Define the requested behavior and choose its owner using [Architecture](references/architecture.md) for apps adopting this pattern. Otherwise, follow the app's existing boundaries.
2. For changed behavior, add or update a focused test first where supported by the target, observe the failure, then make the smallest implementation and rerun the test. If test-first is blocked, explain why and identify the verification gap. Check public entries and Server/Client boundaries independently.
3. Run relevant [tooling checks](references/tooling.md) and verify configured CI separately from local results. Do not introduce tooling, dependencies or a migration outside the requested scope.

Completion: report the behavior, focused diff, relevant test results and any remaining verification gaps.

## Review

1. Inspect read-only using the [Review checklist](references/review-checklist.md) and applicable references. Use a diff when one is specified; otherwise review the current app. Report the routes, modules, and boundaries inspected. Do not install dependencies or run checks that write to the target, including builds, type generation and format fixes. Use existing check results as evidence and state their limits.
2. Report findings by severity with file and line evidence, impact and the smallest correction. Missing skill defaults are not defects in an existing app by themselves.

Completion: the target is unchanged; each finding is supported by evidence and each unverified boundary is labeled.

## Reference routing

- Placement, imports, routing or runtime: [Architecture](references/architecture.md).
- Generated UI, aliases and blocks: [shadcn/ui](references/shadcn.md).
- Verification, CI or import enforcement: [Tooling](references/tooling.md).
- Review: [Review checklist](references/review-checklist.md).

Use references and templates bundled alongside this `SKILL.md`, not paths in the authoring repository.
