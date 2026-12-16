import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';

const cwd = resolve(import.meta.dirname, '..');
const linter = new ESLint({ cwd, overrideConfigFile: resolve(cwd, 'eslint.config.mjs') });
const atLimit = '// Documentation.\n\n'.repeat(399) + '// More documentation.\nexport const value = 1;\n';
const overLimit = `\n${atLimit}`;

for (const [filePath, source, expectedSeverity] of [
  ['src/components/ui/example.tsx', atLimit],
  ['src/components/ui/example.tsx', overLimit, 1],
  ['src/utils/example.mjs', overLimit, 1],
  ['src/utils/example.test.ts', overLimit],
  ['src/utils/example.spec.ts', overLimit],
  ['src/utils/__tests__/fixture.ts', overLimit],
  ['src/utils/generated/example.ts', overLimit],
  ['src/utils/example.generated.ts', overLimit],
  ['src/utils/vendor/example.ts', overLimit],
  ['e2e/example.spec.ts', atLimit],
  ['e2e/smoke/example.spec.ts', overLimit, 1],
  ['e2e/helpers/example.ts', overLimit, 1],
  ['tooling/example.mjs', overLimit],
]) {
  test(`${filePath} ${expectedSeverity ? 'warns above the line limit' : 'has no line-limit warning'}`, async () => {
    const [result] = await linter.lintText(source, { filePath });
    const messages = result.messages.filter(({ ruleId }) => ruleId === 'max-lines');
    assert.equal(result.errorCount, 0);
    assert.deepEqual(messages.map(({ severity }) => severity), expectedSeverity ? [expectedSeverity] : []);
  });
}

test('other lint rules still apply to excluded files under src', async () => {
  const [result] = await linter.lintText("import 'next/headers';", { filePath: 'src/utils/example.test.ts' });
  assert.ok(result.messages.some(({ ruleId }) => ruleId === 'no-restricted-imports'));
});
