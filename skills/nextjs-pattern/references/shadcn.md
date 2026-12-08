# shadcn/ui in route-first apps

Add shadcn/ui to a new app only when the requested UI needs it. Initialize it for the app's Next.js and Tailwind versions. In a new route-first app, set the CSS path to `src/app/globals.css`, imported by the root layout. Generated domain-neutral primitives go in `src/shared/ui` even when they have only one route consumer; route-specific UI stays beside its route. In an existing app, preserve the configured CSS path, aliases, component locations, theme, and customizations unless migration is requested; skip the alias changes below.

## Companion skill

When the `shadcn` skill is available in the current session, use it for component discovery, registry selection, CLI previews, updates, and UI composition. Otherwise, use the official documentation linked below. The companion is optional; the setup and ownership rules in this reference still apply.

Follow `nextjs-pattern` for target scope, file placement, and write approvals. The companion does not authorize writes: do not run commands that write during `review`, or write beyond the approved target and deliverables during `bootstrap`. Do not expand the task to a preset change or design-system scaffold unless requested.

## Align aliases before adding primitives

Keep the TypeScript `@/*` mapping to `./src/*`. Merge this alias fragment into the generated `components.json`, not in place of the whole file:

```json
{
  "aliases": {
    "components": "@/shared",
    "ui": "@/shared/ui",
    "lib": "@/shared/lib",
    "hooks": "@/shared/hooks",
    "utils": "@/shared/lib/utils"
  }
}
```

If initialization writes `src/lib/utils.ts`, move the generated `cn` helper to `src/shared/lib/utils.ts` and update any consumers before adding primitives. Preserve generated filenames such as `button.tsx` and named exports such as `Button`. Check that the CLI actually writes the files and imports to the intended paths; the `components` alias is a CLI destination, not an ownership rule.

## Review block files before accepting them

With a CLI version that supports it, use `add --dry-run` to preview paths, dependencies, and files. Review registry source and avoid overwriting local customization. Keep domain-agnostic primitives in `shared/ui`. Place page composition, interactions, and helpers next to their actual owners. For example, a dashboard block may contribute a generic input to `shared/ui` and an orders-only filter to the dashboard route. Verify any generated page target stays under the actual router root, check client boundaries and theme changes, and confirm imports still resolve. Do not add the whole block to `shared` or accept generated backend endpoints.

Reference: [components.json](https://ui.shadcn.com/docs/components-json), [CLI](https://ui.shadcn.com/docs/cli).
