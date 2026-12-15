import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { ESLint } from 'eslint';
import { parser } from 'typescript-eslint';
import { architectureConfig } from './architecture.mjs';

const root = mkdtempSync(join(tmpdir(), 'client-boundary-'));
after(() => rmSync(root, { recursive: true, force: true }));
const files = {
  'tsconfig.json': '{"compilerOptions":{"paths":{"@/*":["./src/*"]},"moduleResolution":"bundler"}}',
  'src/libs/private.ts': "import 'server-only'; export const secret = 1; export type Data = string;",
  'src/libs/barrel.ts': "export * from './loop'; export { secret } from './private';",
  'src/libs/loop.ts': "export * from './barrel';",
  'src/libs/public.ts': "import type { Data } from './private'; export const value: Data = 'public';",
  'src/libs/action.ts': "'use server'; import { secret } from './private'; export async function action() { return secret; }",
  'src/app/a/page.tsx': '',
};
for (const [path, content] of Object.entries(files)) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}
const linter = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: [
  architectureConfig(root), { files: ['**/*.{ts,tsx}'], languageOptions: { parser } },
] });
const client = 'src/components/Client.tsx';
for (const [name, path, source, rule, chain] of [
  ['allows a client page', 'src/app/a/page.tsx', "'use client';"],
  ['allows a client layout', 'src/app/a/layout.tsx', "'use client';"],
  ['allows a client page in a parameterized route group', 'src/app/(section)/items/[slug]/page.tsx', "'use client';"],
  ['allows a client layout in a parallel slot', 'src/app/items/@panel/layout.tsx', "'use client';"],
  ['checks runtime imports from a client layout', 'src/app/a/layout.tsx', "'use client'; import '@/libs/barrel';", 'client-boundary', /barrel\.ts.*private\.ts/],
  ['allows a client helper named page under a private subtree', 'src/app/a/_parts/nested/page.tsx', "'use client';"],
  ['allows a client helper named layout under a private subtree', 'src/app/a/_parts/layout.tsx', "'use client';"],
  ['allows a client helper with a non-route extension', 'src/app/a/components/layout.mjs', "'use client';"],
  ['ignores route config in a helper with a non-route extension', 'src/app/a/components/route.mjs', "export const dynamic = 'force-dynamic';"],
  ['still checks runtime imports from non-route extensions', 'src/app/a/components/layout.mjs', "'use client'; import 'server-only';", 'client-boundary'],
  ['rejects a force-dynamic page', 'src/app/a/page.tsx', "export const dynamic = 'force-dynamic';", 'static-route-config'],
  ['rejects runtime fallback for parameterized routes', 'src/app/(section)/[slug]/layout.tsx', 'export const dynamicParams = true;', 'static-route-config'],
  ['rejects a force-dynamic route handler', 'src/app/data/route.ts', "export const dynamic = 'force-dynamic';", 'static-route-config'],
  ['ignores runtime fallback config on a non-parameterized page', 'src/app/a/page.tsx', 'export const dynamicParams = true;'],
  ['rejects runtime fallback below a catch-all segment', 'src/app/(section)/[...parts]/nested/page.tsx', 'export const dynamicParams = true;', 'static-route-config'],
  ['allows static route options', 'src/app/a/route.ts', "export const dynamic = 'force-static', dynamicParams = false;"],
  ['rejects request-time rendering via revalidate zero', 'src/app/a/page.tsx', 'export const revalidate = 0;', 'static-route-config', /request-time rendering/],
  ['rejects timed revalidation on a static layout', 'src/app/a/layout.tsx', 'export const revalidate = 3600;', 'static-route-config', /will not regenerate/],
  ['allows a static route without timed revalidation', 'src/app/data/route.ts', "export const dynamic = 'force-static', revalidate = false;"],
  ['ignores revalidate in private helpers', 'src/app/a/_parts/page.tsx', 'export const revalidate = 3600;'],
  ['leaves computed revalidation to the build', 'src/app/a/page.tsx', 'export const revalidate = 60 * 60;'],
  ['allows static metadata options', 'src/app/sitemap.ts', "export const dynamic = 'force-static';"],
  ['ignores route-like values in private helpers', 'src/app/a/_parts/nested/page.tsx', "export const dynamic = 'force-dynamic', dynamicParams = true;"],
  ['ignores local variables and exported types', 'src/app/a/page.tsx', "const dynamic = 'force-dynamic'; export type dynamicParams = true;"],
  ['leaves computed exports to the build', 'src/app/a/page.tsx', "export const dynamic = 'force-' + 'dynamic', dynamicParams = Boolean(1);"],
  ['allows a server page to import private code', 'src/app/a/page.tsx', "import '@/libs/private';"],
  ['allows small interactive entries', client, "'use client'; import '@/libs/public';"],
  ['blocks direct server-only imports', client, "'use client'; import '../libs/private';", 'client-boundary'],
  ['traces a barrel even when it contains a cycle', client, "'use client'; import '@/libs/barrel';", 'client-boundary', /barrel\.ts.*private\.ts/],
  ['allows type-only imports', client, "'use client'; import type { Data } from '@/libs/private';"],
  ['checks the value edge in a mixed import', client, "'use client'; import { type Data, secret } from '@/libs/private';", 'client-boundary'],
  ['traces imports through a Server Function module', client, "'use client'; import { action } from '@/libs/action';", 'client-boundary', /action\.ts.*private\.ts/],
  ['rejects file-level Server Functions even without imports', 'src/libs/action.ts', "'use server'; export async function action() {}", 'no-server-functions'],
  ['rejects inline Server Functions in a page', 'src/app/a/page.tsx', "export default function Page() { async function action() { 'use server'; } return null; }", 'no-server-functions'],
  ['ignores a non-directive string in a function', 'src/libs/action.ts', "function label() { return 'use server'; }"],
  ['checks literal dynamic imports', client, "'use client'; void import(`@/libs/private`);", 'client-boundary'],
  ['checks literal requires', client, "'use client'; require('@/libs/private');", 'client-boundary'],
  ['ignores a string outside the directive prologue', client, "import '@/libs/private'; 'use client';"],
  ['blocks a marker imported directly in a client entry', client, "'use client'; import 'server-only';", 'client-boundary'],
]) {
  test(name, async () => {
    const [result] = await linter.lintText(source, { filePath: path });
    assert.deepEqual(result.messages.map(({ ruleId }) => ruleId), rule ? [`architecture/${rule}`] : []);
    if (chain) assert.match(result.messages[0].message, chain);
  });
}
