import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { ESLint } from 'eslint';
import { parser } from 'typescript-eslint';
import { architectureConfig } from './architecture.mjs';

const root = mkdtempSync(join(tmpdir(), 'route-ownership-'));
after(() => rmSync(root, { recursive: true, force: true }));

const fixtures = {
  'tsconfig.json': '{"compilerOptions":{"paths":{"@/*":["./src/*"]},"moduleResolution":"bundler"}}',
  'src/app/page.tsx': '',
  'src/app/(group)/a/page.js': '',
  'src/app/(group)/a/components/item.js': 'export const item = 1;',
  'src/app/(group)/a/components/nested/detail.js': 'export const detail = 1;',
  'src/app/(group)/a/components/layout.mjs': 'export const layout = 1;',
  'src/app/(group)/a/fallback/global-error.js': 'export const fallback = 1;',
  'src/app/(group)/b/page.js': '',
  'src/app/(other)/a/page.js': '',
  'src/app/(group)/helpers/common.js': 'export const common = 1;',
  'src/app/(group)/helpers/page.test.ts': '',
  'src/components/shared/index.js': 'export const shared = 1;',
  'src/app/(group)/(nested)/[id]/page.js': '',
  'src/app/(group)/(nested)/[id]/_parts/nested/page.js': 'export const detail = 1;',
  'src/app/(group)/(nested)/[id]/@panel/default.js': '',
  'src/app/(group)/(nested)/[id]/@panel/item.js': 'export const item = 1;',
  'src/app/(group)/(nested)/[id]/content/[...parts]/page.js': '',
  'src/app/(group)/(nested)/[id]/content/[...parts]/item.js': 'export const item = 1;',
  'src/app/(group)/(nested)/[id]/archive/[[...parts]]/page.js': '',
  'src/app/(group)/(nested)/catalog/item/page.tsx': '',
  'src/app/()/empty-group/page.tsx': '',
  'src/app/(group)/section/layout.tsx': '',
  'src/app/(group)/feed/route.ts': '',
  'src/app/(group)/_hidden/page.tsx': '',
  'src/app/(group)/slot-parent/@modal/modal-only/page.tsx': '',
  'src/app/(group)/intercept-parent/(.)intercepted/page.tsx': '',
  'src/app/(group)/non-entry/page.mjs': '',
};
for (const [path, content] of Object.entries(fixtures)) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const linter = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: [architectureConfig(root), { files: ['**/*.{ts,tsx}'], languageOptions: { parser } }],
});

const a = 'src/app/(group)/a/page.js';
const b = 'src/app/(group)/b/page.js';

test('warns about a component directly beside a page', async () => {
  const [result] = await linter.lintText('export default () => null;', { filePath: 'src/app/ProductCard.tsx' });
  assert.deepEqual(result.messages.map(({ ruleId, severity }) => [ruleId, severity]), [
    ['architecture/page-file-placement', 1],
  ]);
  assert.equal(result.errorCount, 0);
});

for (const [name, filePath, source, ruleId] of [
  ['allows a route to import its implementation', a, "import './components/item';"],
  ['does not create a route owner for a non-route extension', a, "import './components/layout.mjs';"],
  ['does not create a route owner for a nested global-error file', a, "import './fallback/global-error';"],
  ['allows imports between colocated implementation folders', 'src/app/(group)/a/components/nested/detail.js', "import '../item';"],
  ['allows imports from a common owner without a layout', b, "import '../helpers/common';"],
  ['allows a route to import a shared directory entry', a, "import '@/components/shared';"],
  ['rejects a sibling alias', b, "import '@/(unused)'; import '@/app/(group)/a/components/item';", 'route-ownership'],
  ['rejects the equivalent relative path', b, "import '../a/components/item';", 'route-ownership'],
  ['rejects imports across physical route groups', 'src/app/(other)/a/page.js', "import '../../(group)/a/components/item';", 'route-ownership'],
  ['rejects a parent importing its child implementation', 'src/app/(group)/helpers/common.js', "import '../a/components/item';", 'route-ownership'],
  ['rejects shared re-exports of route implementations', 'src/components/shared/index.js', "export { item } from '@/app/(group)/a/components/item';", 'shared-ownership'],
  ['rejects star re-exports between siblings', b, "export * from '../a/components/item';", 'route-ownership'],
  ['rejects literal dynamic imports', b, "void import(`../a/components/item`);", 'route-ownership'],
  ['rejects literal CommonJS imports', b, "require('../a/components/item');", 'route-ownership'],
  ['checks computed imports only when they have a literal path', b, "const path = '../a/components/item'; void import(path);"],
  ['checks type-only imports for ownership', b.replace('.js', '.ts'), "import type { item } from '../a/components/item';", 'route-ownership'],
  ['checks inline import types for ownership', b.replace('.js', '.ts'), "type Item = typeof import('../a/components/item').item;", 'route-ownership'],
  ['checks TypeScript import assignments', b.replace('.js', '.ts'), "import item = require('../a/components/item');", 'route-ownership'],
  ['keeps private helpers owned by the parameterized route', 'src/app/(group)/(nested)/[id]/page.js', "import './_parts/nested/page';"],
  ['allows a slot to import its implementation and ancestor helpers', 'src/app/(group)/(nested)/[id]/@panel/default.js', "import './item'; import '../_parts/nested/page';"],
  ['allows a catch-all to import its own implementation', 'src/app/(group)/(nested)/[id]/content/[...parts]/page.js', "import './item';"],
  ['rejects a route importing a slot implementation', 'src/app/(group)/(nested)/[id]/page.js', "import './@panel/item';", 'route-ownership'],
  ['rejects imports between catch-all branches', 'src/app/(group)/(nested)/[id]/archive/[[...parts]]/page.js', "import '../../content/[...parts]/item';", 'route-ownership'],
]) {
  test(name, async () => {
    const [result] = await linter.lintText(source, { filePath });
    assert.deepEqual(result.messages.map((message) => message.ruleId), ruleId ? [`architecture/${ruleId}`] : []);
    assert.equal(result.errorCount, ruleId ? 1 : 0);
  });
}

for (const [filePath, warns = false] of [
  ['src/app/(group)/a/helpers.ts', true],
  ['src/app/(group)/a/layout.mjs', true],
  ['src/app/(group)/a/robots.ts', true],
  ['src/app/(group)/a/manifest.ts', true],
  ['src/app/(group)/a/global-error.tsx', true],
  ['src/app/(group)/a/global-not-found.tsx', true],
  ['src/app/(group)/a/opengraph-image.data.ts', true],
  ['src/app/(group)/(nested)/[id]/helpers.ts', true],
  ['src/app/(group)/(nested)/[id]/content/[...parts]/item.js', true],
  ['src/app/(group)/slot-parent/@modal/modal-only/helpers.ts', true],
  ['src/app/(group)/intercept-parent/(.)intercepted/helpers.ts', true],
  ...['page', 'layout', 'loading', 'error', 'not-found', 'template', 'default', 'forbidden', 'unauthorized']
    .map((name) => [`src/app/(group)/a/${name}.tsx`]),
  ...['global-error', 'global-not-found', 'robots', 'manifest'].map((name) => [`src/app/${name}.ts`]),
  ...['sitemap', 'icon', 'apple-icon', 'opengraph-image2', 'twitter-image'].map((name) => [`src/app/(group)/a/${name}.tsx`]),
  ['src/app/(group)/(nested)/[id]/page.js'],
  ['src/app/(group)/a/_components/Card.tsx'],
  ['src/app/(group)/a/_lib/helpers.ts'],
  ['src/app/(group)/a/components/item.js'],
  ['src/app/(group)/section/helpers.ts'],
  ['src/app/(group)/feed/helpers.ts'],
  ['src/app/(group)/non-entry/helpers.ts'],
  ['src/app/(group)/_hidden/helpers.ts'],
  ['src/components/Card.tsx'],
  ['src/lib/helpers.ts'],
]) {
  test(`${filePath} ${warns ? 'triggers' : 'does not trigger'} the page placement warning`, async () => {
    const [result] = await linter.lintText('export const value = 1;', { filePath });
    assert.deepEqual(result.messages.map(({ ruleId, severity }) => [ruleId, severity]),
      warns ? [['architecture/page-file-placement', 1]] : []);
  });
}

for (const [path, isStaticPage] of [
  ['/catalog/item', true],
  ['/empty-group', true],
  ['/section', false],
  ['/feed', false],
  ['/_hidden', false],
  ['/slot-parent/modal-only', false],
  ['/intercept-parent/intercepted', false],
  ['/non-entry', false],
  ['/42', false],
  ['/42/content/guide', false],
  ['/42/archive', false],
]) {
  test(`treats ${path} as ${isStaticPage ? 'a' : 'not a'} confirmed static page`, async () => {
    const [result] = await linter.lintText(`export default () => <a href="${path}">Page</a>;`, {
      filePath: 'src/components/NavFixture.tsx',
    });
    assert.deepEqual(result.messages.map(({ ruleId }) => ruleId), isStaticPage ? ['architecture/internal-page-anchor'] : []);
  });
}
