---
name: nextjs-pattern
description: Review a static Next.js frontend or initialize one from the bundled App Router starter.
disable-model-invocation: true
argument-hint: 'init [path] [--overwrite] | review [path]'
---

# Next.js pattern

Parse `$ARGUMENTS` as `init [path] [--overwrite]` or `review [path]`. Ask if the mode or target is unclear. Resolve relative paths against `${CLAUDE_PROJECT_DIR}` and use that root if the path is omitted. Use absolute paths as given. Pass paths as literal arguments, never as shell source.

## `review`

Read the [review procedure](references/review.md) and [architecture rules](rules/nextjs-pattern/architecture.md). Follow the procedure until the report names the app, inspected scope, findings ranked by impact, and unverified checks. Stop without changing or running the target.

## `init`

1. **Preview.** Read the [init procedure](references/init.md). Run `node "${CLAUDE_SKILL_DIR}/scripts/init.mjs" --project-root "${CLAUDE_PROJECT_DIR}"` with the optional target as one quoted argument. Add `--overwrite` only when explicitly requested. Use `--` before a target that starts with `-`; keep options before `--`. Omit `--apply`. Finish with the absolute destination, all file actions, and the preview token or blockers.
2. **Confirm.** Show the destination and files to create, skip, or replace. List every replacement. Stop if blocked or if no files will change. Otherwise wait for explicit approval of this exact preview; the init request alone is not approval.
3. **Apply.** Run the same command with `--apply <token>` before any `--`. Keep the target and overwrite mode unchanged. If the plan changed, preview again and request fresh approval. Report completion or failure; after an I/O error, inspect the destination before retrying because some approved writes may have completed.
4. **Hand off.** Point to [manual setup and verification](references/init.md#set-up-the-new-app-manually), [optional rule installation](references/init.md#install-daily-rules-separately-optional), and the [template architecture](references/architecture.md). Init only copies files; it does not install rules or dependencies, configure the environment, build, or run the app.
