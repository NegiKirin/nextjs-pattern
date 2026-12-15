# nextjs-pattern

Claude Code skill for copying a pinned Next.js App Router starter and reviewing app architecture without changing it.

## What this repo is

This repository contains two skill bundles. Cloning it does not install either skill.

## Skill contents

### `nextjs-pattern`

- [Skill entry point](skills/nextjs-pattern/SKILL.md) — `init` or `review`
- [Init](skills/nextjs-pattern/references/init.md) — snapshot provenance, copy behavior and manual app setup
- [Review](skills/nextjs-pattern/references/review.md) — read-only architecture review and evidence format
- [Architecture rules](skills/nextjs-pattern/rules/nextjs-pattern/architecture.md) — standalone development rules installed separately

### `shadcn` (optional companion)

[The upstream shadcn/ui skill](skills/shadcn/SKILL.md) helps find, preview, update, and compose UI components. When available in the session, it complements `nextjs-pattern`, which still controls file placement, target scope, and write approvals. Without the companion, `nextjs-pattern` uses its own setup guidance and links to official shadcn/ui documentation.

## Install

Copy or symlink each bundle as a separate directory:

| Bundle in this repository | Install location |
| --- | --- |
| `skills/nextjs-pattern/` | `~/.claude/skills/nextjs-pattern/` |
| `skills/shadcn/` (optional) | `~/.claude/skills/shadcn/` |

Each installed directory must contain its `SKILL.md` directly. Preserve the rest of the bundle's layout. If an existing symlink points to the repository root or the old `skill/nextjs-pattern/` directory, point it to `skills/nextjs-pattern/` instead. Keep the bundle outside the app you intend to bootstrap.

### Install project rules

Install rules separately under `.claude/rules/` at the root of the target app. Copy or symlink the named subdirectory from each bundle's `rules/` folder, not the `rules/` folder itself:

| Rule directory in this repository | Location in the target app |
| --- | --- |
| `skills/nextjs-pattern/rules/nextjs-pattern/` | `.claude/rules/nextjs-pattern/` |
| `skills/shadcn/rules/shadcn/` (when using shadcn/ui) | `.claude/rules/shadcn/` |

Install architecture rules manually in apps that follow this pattern; `init` does not install rules. Install the optional shadcn rules when appropriate. Preserve any existing project rules.

## Use

```text
/nextjs-pattern init
/nextjs-pattern init apps/web
/nextjs-pattern init /absolute/path/to/app --overwrite
/nextjs-pattern review
/nextjs-pattern review src/app
```

Both modes default to the session project root. Relative paths start at that root.

- **Init** previews the files to copy from the bundled snapshot and asks before writing. Different files block the operation unless you explicitly request overwrite and confirm the listed replacements. It does not install dependencies or run the app.
- **Review** reports evidence-backed findings against the bundled rules without changing or running the app.

### Daily development

After installing the project rule in a route-first app, open a session at the app root and describe the change normally, for example: “Add a status filter to the orders page.” No skill invocation is needed. The rule covers Next.js ownership, imports, and Server/Client boundaries; the app's existing development workflow still governs testing and verification.

Before releasing a bundle, check the installed inventory and links. Follow the [manual app checks](skills/nextjs-pattern/references/init.md#set-up-the-new-app-manually), and verify rule discovery and skill invocation separately in a fresh session.
