import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';
import { architectureConfig } from './architecture.mjs';

const ruleId = 'architecture/global-stylesheet-owner';

function fixtureLinter(t, fixtures) {
  const root = mkdtempSync(join(tmpdir(), 'global-styles-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries(fixtures)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: architectureConfig(root) });
}

const stylesheet = '@/styles/global.css';
const sharedFixtures = {
  'components.json': JSON.stringify({ tailwind: { css: 'src/styles/global.css' } }),
  'tsconfig.json': JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } }),
  'src/styles/global.css': '',
};

async function checkImport(linter, filePath, specifier, blocked) {
  const [result] = await linter.lintText(`import '${specifier}';`, { filePath });
  assert.deepEqual(result.messages.map(({ ruleId: id, severity }) => [id, severity]), blocked ? [[ruleId, 2]] : [], filePath);
}

test('allows only the app-level layout to import the configured stylesheet when it exists', async (t) => {
  const linter = fixtureLinter(t, {
    ...sharedFixtures,
    'src/app/layout.tsx': '',
    'src/app/(section)/layout.tsx': '',
    'src/app/(section)/page.tsx': '',
    'src/components/card.module.css': '',
    'src/components/global.css': '',
  });

  await checkImport(linter, 'src/app/layout.tsx', stylesheet, false);
  await checkImport(linter, 'src/app/layout.tsx', '../styles/global.css', false);
  await checkImport(linter, 'src/app/(section)/layout.tsx', '../../styles/global.css', true);
  await checkImport(linter, 'src/app/(section)/page.tsx', stylesheet, true);
  await checkImport(linter, 'src/components/card.tsx', '../styles/global.css', true);
  await checkImport(linter, 'src/components/card.tsx', './card.module.css', false);
  await checkImport(linter, 'src/components/card.tsx', './global.css', false);
  await checkImport(linter, 'src/components/card.tsx', 'some-package/global.css', false);
});

test('allows independent route-group root layouts to import the same stylesheet', async (t) => {
  const linter = fixtureLinter(t, {
    ...sharedFixtures,
    'src/app/(first)/layout.tsx': '',
    'src/app/(first)/page.tsx': '',
    'src/app/(first)/template.tsx': '',
    'src/app/(first)/_lib/helper.ts': '',
    'src/app/(first)/section/detail/layout.tsx': '',
    'src/app/(second)/layout.tsx': '',
  });

  await checkImport(linter, 'src/app/(first)/layout.tsx', stylesheet, false);
  await checkImport(linter, 'src/app/(second)/layout.tsx', '../../styles/global.css', false);
  await checkImport(linter, 'src/app/(first)/section/detail/layout.tsx', stylesheet, true);
  await checkImport(linter, 'src/app/(first)/page.tsx', stylesheet, true);
  await checkImport(linter, 'src/app/(first)/template.tsx', stylesheet, true);
  await checkImport(linter, 'src/app/(first)/_lib/helper.ts', stylesheet, true);
});

test('allows a plain segment root but not private or non-route layout files', async (t) => {
  const linter = fixtureLinter(t, {
    ...sharedFixtures,
    'src/app/layout.mjs': '',
    'src/app/_private/layout.tsx': '',
    'src/app/section/layout.tsx': '',
  });

  await checkImport(linter, 'src/app/section/layout.tsx', stylesheet, false);
  await checkImport(linter, 'src/app/_private/layout.tsx', stylesheet, true);
  await checkImport(linter, 'src/app/layout.mjs', stylesheet, true);
});

test('follows the configured stylesheet and respects alias precedence', async (t) => {
  const linter = fixtureLinter(t, {
    'components.json': JSON.stringify({ tailwind: { css: 'src/theme/design.css' } }),
    'tsconfig.json': JSON.stringify({
      compilerOptions: {
        baseUrl: './src',
        paths: {
          '@/*': ['*'],
          '@/theme/*': ['local/*'],
          '@skin-*.css': ['missing/*.css', 'theme/*.css'],
          '@theme': ['theme/design.css'],
        },
      },
    }),
    'src/theme/design.css': '',
    'src/local/design.css': '',
    'src/styles/global.css': '',
    'src/app/page.js': '',
  });
  const [result] = await linter.lintText([
    "import '@theme';",
    "import '@skin-design.css';",
    "import '@/theme/design.css';",
    "import '@/styles/global.css';",
  ].join('\n'), { filePath: 'src/app/page.js' });

  assert.deepEqual(result.messages.map(({ ruleId: id, severity, line }) => [id, severity, line]), [
    [ruleId, 2, 1],
    [ruleId, 2, 2],
  ]);
});
