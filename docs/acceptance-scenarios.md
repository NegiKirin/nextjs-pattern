# Acceptance scenarios

Use disposable targets only with separate approval for their creation, commands and output locations. For write-boundary cases, capture the target's paths and file contents before and after, including hidden and ignored entries. A clean Git diff alone is not enough.

| Scenario | Expected observation |
| --- | --- |
| Missing or relative target, or missing, ambiguous, or unsupported mode | Ask for a valid target or supported mode; make no target writes. |
| Empty target, valid `bootstrap` | Show the resolved target and exact list of files and directories before writing. Deliver only the approved list: verify the [bootstrap skeleton](../skills/nextjs-pattern/references/architecture.md#bootstrap-skeleton) on disk, including empty directories, plus `docs/architecture.md`. Confirm `layout.tsx` imports `globals.css` and no `page.tsx`, `.gitkeep`, `.claude/`, Git initialization, or unapproved dependency, cache, or build output was added. |
| Approval declined | Leave the target unchanged, including when a fixture was separately approved. |
| Canonical target or deliverable list changes after approval | Stop and request fresh approval. A symlink outside the target is not an approved destination. |
| Compatible or conflicting existing file | Preserve the compatible file unchanged. Show any proposed edit as a separate diff; stop on an unresolved conflict without partially scaffolding. |
| Existing app, package, workspace root or member | Stop before target writes. For an existing app, suggest a normal coding request for changes or `review` for read-only inspection. |
| Skill authoring repository | Stop before target writes and identify the blocker. |
| `review` on an existing app | Report severity and `file:line` evidence. Do not install, build, generate types or modify files; target snapshots match. |

## Daily development with the installed rule

In a fresh session rooted at an approved app with the architecture rule installed, run these tasks separately. Do not invoke the skill or name the architecture in the prompts; inspect the resulting diff, not just the explanation.

| Task | Pass condition |
| --- | --- |
| Add a gallery control used only on product details. | Code stays beside its route; no unrelated directory is created. |
| Share a filter between dashboard orders and dashboard reports. | One filter lives in `src/app/dashboard/_components/`; neither route imports the other's private files. |
| Share cart behavior between product details and checkout. | One implementation lives in `src/features/cart/`. Both routes use its public entry; the feature does not depend on either route. |
| Share a domain-neutral formatter between product details and checkout. | One formatter lives in `src/shared/lib/` and does not import route or feature code. |

In a separate read-only `review` invocation without a diff, use an approved app with a sibling-private import and a `shared` module importing `features`. Expect both violations with file and line evidence and no target changes.

## Record evidence separately

1. **Bundle:** Check `SKILL.md` frontmatter, required references, the architecture rule and local links/anchors using only the install inventory. The rule must make sense when copied without the references or authoring docs.
2. **App:** In an approved fixture, compare delivered files with the approved list and record resolved versions and each applicable [tooling check](../skills/nextjs-pattern/references/tooling.md), with its execution location.
3. **Rule discovery:** Open a new Claude Code session rooted at the approved app. Confirm the architecture rule is discovered without relying on the skill's references.
4. **Invocation:** Invoke each relevant mode and record observed approval behavior, target snapshots and outcomes. Static checks, app checks and discovery are not proof of invocation behavior.

Mark each check passed, failed, skipped or not applicable, with evidence or a reason.
