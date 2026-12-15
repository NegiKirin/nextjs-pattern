import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';
import { architectureConfig } from './architecture.mjs';

const linter = new ESLint({ cwd: resolve(import.meta.dirname, '..') });
const ruleId = 'architecture/static-image-optimizer';
const filePath = 'src/components/image-fixture.tsx';

async function imageDiagnostics(eslint, source, path = filePath) {
  const [result] = await eslint.lintText(source, { filePath: path });
  assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
  return result.messages.filter((message) => message.ruleId === ruleId).map(({ severity }) => severity);
}

test('rejects the default optimizer for a literal raster source in static export', async () => {
  const source = `import Photo from 'next/image';
export default () => <Photo src="/photo.jpg" width={640} height={480} alt="" />;`;
  assert.deepEqual(await imageDiagnostics(linter, source), [2]);
});

for (const [description, jsx, expected] of [
  ['literal expression and explicitly enabled optimization', '<Photo src={"/photo.WEBP?v=2"} unoptimized={false} alt="" />', [2]],
  ['literal remote raster URL', '<Photo src="https://example.com/photo.png" fill alt="" />', [2]],
  ['shorthand direct delivery', '<Photo src="/photo.jpg" unoptimized alt="" />', []],
  ['explicit direct delivery', '<Photo src="/photo.jpg" unoptimized={true} alt="" />', []],
  ['computed optimization flag', '<Photo src="/photo.jpg" unoptimized={direct} alt="" />', []],
  ['per-image loader', '<Photo src="/photo.jpg" loader={loader} alt="" />', []],
  ['spread props', '<Photo src="/photo.jpg" {...props} alt="" />', []],
  ['computed source', '<Photo src={photo} alt="" />', []],
  ['SVG source', '<Photo src="/icon.svg?v=1" alt="" />', []],
  ['raster URL ending in an SVG fragment served directly by Next', '<Photo src="/photo.png#icon.svg" alt="" />', []],
  ['data URL', '<Photo src="data:image/png;base64,AAAA" alt="" />', []],
  ['blob URL', '<Photo src="blob:https://example.com/photo.png" alt="" />', []],
  ['native image', '<img src="/photo.jpg" alt="" />', []],
  ['native picture', '<picture><img src="/photo.jpg" alt="" /></picture>', []],
]) {
  test(`image lint handles ${description}`, async () => {
    const source = `import Photo from 'next/image'; export default () => ${jsx};`;
    assert.deepEqual(await imageDiagnostics(linter, source), expected);
  });
}

for (const [description, source] of [
  ['unrelated import', 'import Photo from "./photo"; export default () => <Photo src="/photo.jpg" alt="" />;'],
  ['shadowed binding', 'import Photo from "next/image"; export default (Photo) => <Photo src="/photo.jpg" alt="" />;'],
  ['type-only import', 'import type Photo from "next/image"; export default () => <Photo src="/photo.jpg" alt="" />;'],
  ['unbound JSX name', 'export default () => <Photo src="/photo.jpg" alt="" />;'],
]) {
  test(`does not flag an image with ${description}`, async () => {
    assert.deepEqual(await imageDiagnostics(linter, source), []);
  });
}

for (const [description, config, expected, extension = 'mjs'] of [
  ['literal default export', "export default { 'output': 'export' };", [2]],
  ['explicit default loader and optimizer path', "export default { output: 'export', images: { loader: 'default', path: '/_next/image', unoptimized: false } };", [2]],
  ['static TypeScript export', "export default { output: 'export' };", [2], 'ts'],
  ['no config', null, []],
  ['empty config', '', []],
  ['invalid config', "export default { output: 'export'", []],
  ['non-export output', "export default { output: 'standalone' };", []],
  ['dynamic output', 'export default { output: process.env.OUTPUT };', []],
  ['global direct delivery', "export default { output: 'export', images: { unoptimized: true } };", []],
  ['custom loader', "export default { output: 'export', images: { loader: 'custom', loaderFile: './loader.js' } };", []],
  ['non-default loader', "export default { output: 'export', images: { loader: 'imgix' } };", []],
  ['alternate optimizer path', "export default { output: 'export', images: { path: 'https://example.com/image' } };", []],
  ['computed image settings', "export default { output: 'export', images: makeImages() };", []],
  ['spread image settings', "export default { output: 'export', images: { ...settings } };", []],
  ['computed image option key', "export default { output: 'export', images: { ['unoptimized']: true } };", []],
  ['duplicate config key', "export default { output: 'export', output: 'standalone' };", []],
  ['wrapped config with a side effect', "throw new Error('Never execute config in lint'); export default wrapper({ output: 'export' });", []],
  ['bundler alias configuration', "export default { output: 'export', turbopack: { resolveAlias: {} } };", []],
]) {
  test(`image lint handles ${description}`, async (t) => {
    const root = mkdtempSync(join(tmpdir(), 'image-lint-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    writeFileSync(join(root, 'tsconfig.json'), '{}');
    if (config !== null) writeFileSync(join(root, `next.config.${extension}`), config);
    const architecture = architectureConfig(root);
    const fixtureLinter = new ESLint({
      cwd: root,
      overrideConfigFile: true,
      overrideConfig: [{ ...architecture, languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } } }],
    });
    const source = 'import Photo from "next/image"; export default () => <Photo src="/photo.jpg" alt="" />;';
    assert.deepEqual(await imageDiagnostics(fixtureLinter, source, 'src/components/photo.jsx'), expected);
  });
}
