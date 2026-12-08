---
name: nextjs-pattern
description: Bootstrap or review a frontend-only Next.js App Router app in an explicitly named directory.
disable-model-invocation: true
argument-hint: "<absolute-app-path> <bootstrap|review>"
---

# Next.js Pattern

Invoke `/nextjs-pattern <absolute-app-path> <bootstrap|review>`. Require one explicit absolute target and exactly one supported mode. If either is missing, ambiguous, or invalid, ask before proceeding. Resolve the canonical target, including symlinks and existing parents, and display it before any write. Never infer the target from the skill location. Read target guidance, relevant ADRs, manifests and workspace configuration before selecting changes.

## Guardrails

- Work on one frontend App Router app. Consume existing backend APIs; leave Route Handlers, BFFs, persistence and app-owned authentication outside scope.
- Target decisions take precedence over defaults. Preserve existing stack and conventions unless migration is requested. Stop the affected change and report unresolved conflicts.
- For `bootstrap`, approval binds to the resolved target and the displayed creation list. Changed paths or deliverables require renewed approval. A disposable fixture and edits to existing files require separate approval.
- Report checks as passed, failed, skipped or not applicable. Distinguish local results, CI results and manual inspection.

## Bootstrap

1. Inspect the target and its ancestors. Stop without target writes for the skill authoring repository, an existing app or package, or a workspace root or member. For an existing app, suggest a normal coding request for changes or `review` for read-only inspection.
2. Read the [bootstrap skeleton](references/architecture.md#bootstrap-skeleton). Determine the exact files and directories, including empty directories, hidden files, config, manifest and lockfile. If generator output is unknown, inspect it in a separately approved fixture outside the target. Disable generator Git initialization and keep installs, caches and generated output within approved locations.
3. Show the canonical target, exact creation list and separate diffs for existing files. Preserve compatible files. After approval, recheck paths and existing contents; stop on unresolved conflicts or paths outside the target. Ask again if the target, list or proposed edits change. If generator writes cannot be bounded in the target, copy only approved deliverables from the fixture.
4. Create the required deliverables and only the approved conditional deliverables from the bootstrap skeleton.
5. Apply the [handoff checks](references/architecture.md#handoff-checks) and run applicable [tooling checks](references/tooling.md) against the delivered inputs. Run write-producing checks in the approved fixture unless their output paths are explicitly approved in the target. Report the check location, Node.js version, resolved Next.js, React and TypeScript versions, and why any check was skipped. No test suite is required for the skeleton. Remove only the disposable fixture created for this run.

Completion: report whether the delivered inventory matches the approved list, whether only approved paths changed, and which tooling checks remain outstanding.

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
