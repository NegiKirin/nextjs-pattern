# nextjs-pattern

Claude Code skill for scaffolding, extending, and reviewing frontend-only Next.js App Router apps. New apps use route-first architecture, with shadcn/ui only when the requested UI needs it. Existing apps keep their conventions unless migration is requested.

## What this repo is

This repository contains two skill bundles. Cloning it does not install either skill.

## Skill contents

### `nextjs-pattern`

- [Skill entry point](skills/nextjs-pattern/SKILL.md) — scaffold, extend, or review an app
- [Architecture](skills/nextjs-pattern/references/architecture.md) — route-first placement, import rules, and Server/Client boundaries
- [shadcn/ui integration](skills/nextjs-pattern/references/shadcn.md) — aliases, primitives, block ownership, and when to use the companion
- [Tooling](skills/nextjs-pattern/references/tooling.md) — independent quality checks and optional tools
- [Review checklist](skills/nextjs-pattern/references/review-checklist.md) — review against existing conventions
- [Architecture rule](skills/nextjs-pattern/rules/nextjs-pattern/architecture.md) — standalone development rule copied into new apps

### `shadcn` (optional companion)

[The upstream shadcn/ui skill](skills/shadcn/SKILL.md) helps find, preview, update, and compose UI components. When available in the session, it complements `nextjs-pattern`, which still controls file placement, target scope, and write approvals. Without the companion, `nextjs-pattern` uses its own setup guidance and links to official shadcn/ui documentation.

The [route-first research note](docs/research/nextjs-agent-friendly-structure-vi.md) is for skill authors, not required at runtime.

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

`bootstrap` installs the Next.js architecture rule in a new app. For an existing app that already follows this pattern, install that rule manually if it is missing. Install the shadcn rules separately when the app uses shadcn/ui. Preserve any existing project rules.

## Use

Invoke the skill manually with one absolute app path and one mode:

```text
/nextjs-pattern /absolute/path/to/new-app bootstrap
/nextjs-pattern /absolute/path/to/existing-app develop
/nextjs-pattern /absolute/path/to/existing-app review
```

- **Bootstrap** creates a minimal App Router app, manifest, lockfile, `docs/architecture.md`, and `.claude/rules/nextjs-pattern/architecture.md` in the app. Review the resolved target and exact file list before approving any writes. Edits to existing files and any disposable fixture require separate approval. Use another mode for an existing app or package.
- **Develop** makes a focused change in an existing app, using its stack and conventions. State the requested behavior with the invocation or in the surrounding conversation.
- **Review** reports evidence-backed findings without changing the app or running write-producing checks.

Before releasing a bundle, check the installed inventory and links, then use the [acceptance scenarios](docs/acceptance-scenarios.md) to record app checks, rule discovery, and observed invocation behavior separately.
