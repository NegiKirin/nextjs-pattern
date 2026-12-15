import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ESLint } from 'eslint';
import config from '../eslint.config.mjs';
import { architectureConfig } from './architecture.mjs';

const root = mkdtempSync(join(tmpdir(), 'navigation-test-'));
after(() => rmSync(root, { recursive: true, force: true }));
mkdirSync(join(root, 'src/app/(section)/catalog'), { recursive: true });
writeFileSync(join(root, 'src/app/page.tsx'), '');
writeFileSync(join(root, 'src/app/(section)/catalog/page.tsx'), '');
writeFileSync(join(root, 'tsconfig.json'), JSON.stringify({
  compilerOptions: { module: 'esnext', moduleResolution: 'bundler' },
}));

const fixtureArchitecture = architectureConfig(root);
const linter = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: config.map((entry) => entry.plugins?.architecture ? fixtureArchitecture : entry),
});
const navigationRules = [
  '@next/next/no-html-link-for-pages',
  'architecture/internal-page-anchor',
  'no-restricted-imports',
];

async function checkNavigation(source, expected, filePath = 'src/components/NavFixture.tsx') {
  const [result] = await linter.lintText(source, { filePath });
  assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
  const diagnostics = result.messages.filter(({ ruleId }) => navigationRules.includes(ruleId));
  assert.deepEqual(diagnostics.map(({ ruleId, severity }) => [ruleId, severity]), expected ? [[expected, 2]] : []);
  return diagnostics[0];
}

for (const href of ['"/"', '"/catalog"', '"/catalog/"', '"/catalog?sort=asc"', '"/catalog/#details"', '{"/catalog"}', '{`/catalog`}']) {
  test(`reports exactly one error for a native page anchor with href=${href}`, async () => {
    await checkNavigation(`export default () => <a href=${href}>Page</a>;`, 'architecture/internal-page-anchor');
  });
}

for (const attributes of [
  'href="#details"',
  'href="?sort=asc"',
  'href="https://example.com/catalog"',
  'href="//example.com/catalog"',
  'href="mailto:hello@example.com"',
  'href="/robots.txt"',
  'href="/catalog/logo.svg"',
  'href="/missing"',
  'href="/catalog" download',
  'href="/catalog" download=""',
  'href="/catalog" download="catalog.html"',
  'href="/catalog" download={true}',
  'href="/catalog" download={shouldDownload}',
  'href="/catalog" target="_blank"',
  'href="/catalog" target={target}',
  'href="/catalog" {...props}',
  'href={`/catalog/${id}`}',
  'href={destination}',
]) {
  test(`leaves native anchors with ${attributes} alone`, async () => {
    await checkNavigation(`export default () => <a ${attributes}>Page</a>;`);
  });
}

test('reports a page anchor with download disabled', async () => {
  await checkNavigation('export default () => <a href="/catalog" download={false}>Page</a>;', 'architecture/internal-page-anchor');
});

for (const target of ['"_SELF"', '""', '{""}']) {
  test(`reports a page anchor with target=${target} in the current browsing context`, async () => {
    await checkNavigation(`export default () => <a href="/catalog" target=${target}>Page</a>;`, 'architecture/internal-page-anchor');
  });
}

test('allows declarative links and App Router imports', async () => {
  await checkNavigation(`
    import Link from 'next/link';
    export { useRouter } from 'next/navigation';
    export default () => <Link href="/catalog">Catalog</Link>;
  `);
});

for (const source of [
  "import router from 'next/router';",
  "export { useRouter } from 'next/router';",
  "export * from 'next/router';",
]) {
  test(`rejects the Pages Router statement ${source}`, async () => {
    const diagnostic = await checkNavigation(source, 'no-restricted-imports');
    assert.match(diagnostic.message, /next\/navigation/);
  });
}

test('does not extend the import restriction to dynamic imports or root tooling', async () => {
  await checkNavigation("void import('next/router');");
  await checkNavigation("import router from 'next/router';", undefined, 'navigation-fixture.tsx');
});

test('lints CommonJS files without disabling app source ownership checks', async () => {
  const [tooling] = await linter.lintText("module.exports = require('node:path');", { filePath: 'fixture.cjs' });
  assert.deepEqual(tooling.messages, []);

  const [appSource] = await linter.lintText("module.exports = require('../app/(section)/catalog/page');", {
    filePath: 'src/components/fixture.cjs',
  });
  assert.deepEqual(appSource.messages.map(({ ruleId, severity }) => [ruleId, severity]), [
    ['architecture/shared-ownership', 2],
  ]);
});
