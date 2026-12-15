import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';

const linter = new ESLint({ cwd: resolve(import.meta.dirname, '..') });
const dataRules = ['no-restricted-imports', 'architecture/no-fetch-revalidate'];

async function checkDataLint(source, expected, filePath = 'src/components/data-fixture.ts') {
  const [result] = await linter.lintText(source, { filePath });
  assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
  assert.deepEqual(result.messages.filter(({ ruleId }) => dataRules.includes(ruleId))
    .map(({ ruleId, severity }) => [ruleId, severity]), expected ? [expected] : []);
}

for (const source of [
  "import { headers as requestHeaders } from 'next/headers';",
  "export * from 'next/headers';",
  "import { revalidatePath } from 'next/cache';",
  "export { revalidateTag as invalidate } from 'next/cache';",
  "import { updateTag } from 'next/cache';",
  "import * as cache from 'next/cache';",
  "import { connection as waitForRequest } from 'next/server';",
  "export { connection as waitForRequest } from 'next/server';",
  "import * as server from 'next/server';",
  "export * from 'next/server';",
]) {
  test(`rejects the static runtime dependency ${source}`, async () => {
    await checkDataLint(source, ['no-restricted-imports', 2]);
  });
}

for (const source of [
  "import type { headers } from 'next/headers';",
  "import { type revalidatePath, unstable_cache } from 'next/cache';",
  "export type { updateTag } from 'next/cache';",
  "import type { connection } from 'next/server';",
  "export type { connection } from 'next/server';",
  "import { NextResponse } from 'next/server';",
]) {
  test(`does not flag ${source}`, async () => {
    await checkDataLint(source);
  });
}

test('does not analyze dynamic imports for request-time dependencies', async () => {
  await checkDataLint("void import('next/headers');");
  await checkDataLint("void import('next/server');");
});

test('leaves root tooling outside the static runtime import restriction', async () => {
  await checkDataLint("import { headers } from 'next/headers';", undefined, 'data-fixture.ts');
});

for (const [filePath, source] of [
  ['src/app/page.tsx', "fetch(url, { next: { revalidate: 3600 } });"],
  ['src/components/data-fixture.ts', "'use client'; fetch(url, { 'next': { 'revalidate': 1 } });"],
  ['src/data-fixture.cjs', 'fetch(url, { next: { revalidate: 1 } });'],
]) {
  test(`warns about timed fetch revalidation in ${filePath}`, async () => {
    await checkDataLint(source, ['architecture/no-fetch-revalidate', 1], filePath);
  });
}

for (const source of [
  'fetch(url);',
  "fetch(url, { cache: 'no-store' });",
  'fetch(url, { next: { revalidate: 0 } });',
  'fetch(url, { next: { revalidate: false } });',
  'fetch(url, { next: { revalidate: -1 } });',
  'fetch(url, { next: { revalidate: interval } });',
  'fetch(url, options);',
  'fetch(url, { cache: "force-cache" });',
  'fetch(url, { next: options });',
  'fetch(...args, { next: { revalidate: 1 } });',
  'fetch(url, { ...options, next: { revalidate: 1 } });',
  'fetch(url, { next: { revalidate: 1, ...options } });',
  "fetch(url, { ['next']: { revalidate: 1 } });",
  "fetch(url, { next: { ['revalidate']: 1 } });",
  'fetch(url, { next: { revalidate: 1, revalidate: false } });',
  'fetch(url, { next: { revalidate: 1 }, next: options });',
  'client.fetch(url, { next: { revalidate: 1 } });',
  'function load(fetch) { return fetch(url, { next: { revalidate: 1 } }); }',
  "import fetch from './transport'; fetch(url, { next: { revalidate: 1 } });",
]) {
  test(`does not warn for ${source}`, async () => {
    await checkDataLint(source);
  });
}

test('does not check fetch options in root tooling', async () => {
  await checkDataLint('fetch(url, { next: { revalidate: 1 } });', undefined, 'data-fixture.ts');
});
