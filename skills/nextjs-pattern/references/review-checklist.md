# Review checklist

Inspect the active app and its conventions before applying this checklist. Use [Architecture](architecture.md) for apps adopting the route-first pattern and [shadcn/ui](shadcn.md) for apps using generated UI. Do not infer defects from missing defaults intended for new apps.

- **Routing:** Confirm the effective router root, URL ownership, and route entry files. Flag competing router roots or colliding URLs, not a working root-level `app` by itself.
- **Ownership and imports:** For route-first apps, identify consumers of the modules in scope and check the [owner](architecture.md#place-code-by-ownership): the route, the nearest common parent in the branch, a cross-branch feature, or domain-neutral shared code. Trace the imports and re-exports in scope, including type imports, against the [dependency rules](architecture.md#check-imports). For apps with other conventions, check their established boundaries instead.
- **Runtime:** Trace imports into client entry points; check for server-only dependencies, nonserializable props, and leaked credentials. Confirm API calls fit the existing frontend/backend boundary and new code does not introduce backend endpoints.
- **UI:** If generated files changed, check destinations, theme and dependencies, preserved customizations, and whether domain code landed in shared primitives.
- **Verification:** For changes to business logic or critical flows, check that the relevant [behavior checks](tooling.md#add-checks-when-they-cover-a-real-gap) ran. Record the results and explain any gaps. Static checks do not establish flow behavior.

**Example:** A hybrid app with root-level `app`, Biome, and another UI library is not a migration candidate solely because its defaults differ. Keep those choices and report concrete issues, such as a client component importing a server-only API client. Recommend an architecture change only if it addresses an observed problem.
