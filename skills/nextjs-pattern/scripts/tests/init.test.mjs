import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const script = fileURLToPath(new URL('../init.mjs', import.meta.url));
const sample = fileURLToPath(new URL('../../template/public/assets/images/favicon.ico', import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'nextjs-pattern-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, '--project-root', root, ...args], {
      cwd: tmpdir(), encoding: 'utf8',
    });
    if (result.error) throw result.error;
    return result;
  };
  const plan = (...args) => {
    const result = run(...args);
    return { ...JSON.parse(result.stdout), status: result.status };
  };
  return { root, run, plan };
}

test('previews a missing relative target without writes and copies the exact bundle upon apply', (t) => {
  const { root, run, plan } = fixture(t);
  const dir = join(root, 'apps', 'my app');
  const preview = plan('apps/my app');
  assert.equal(preview.target, dir);
  assert.equal(preview.status, 0);
  assert.equal(existsSync(join(root, 'apps')), false);
  assert.equal(run(dir, '--apply', preview.token).status, 0);
  assert.deepEqual(readFileSync(join(dir, 'public/assets/images/favicon.ico')), readFileSync(sample));
  assert.equal(existsSync(join(dir, '.gitignore')), true);
  assert.equal(existsSync(join(dir, '.git')), false);
  assert.equal(existsSync(join(dir, '.husky')), false);
  for (const file of ['.githooks/pre-commit', '.githooks/commit-msg']) {
    assert.ok(preview.create.includes(file), file);
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(new URL(`../../template/${file}`, import.meta.url)), file);
    if (process.platform !== 'win32') assert.notEqual(statSync(join(dir, file)).mode & 0o100, 0, file);
  }
  for (const file of ['Dockerfile', '.dockerignore', 'nginx.conf', '.env.example', 'playwright.config.ts', 'e2e/static-export.spec.ts']) {
    assert.ok(preview.create.includes(file), file);
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(new URL(`../../template/${file}`, import.meta.url)), file);
  }
  assert.equal(existsSync(join(dir, '.claude')), false);
  assert.equal(existsSync(join(dir, 'node_modules')), false);
  assert.equal(existsSync(join(dir, '.next')), false);
  assert.equal(existsSync(join(dir, 'out')), false);
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.equal(manifest.scripts.start, undefined);
  assert.equal(manifest.scripts['test:authorization'], undefined);
  assert.equal(manifest.scripts['test:e2e'], 'playwright test');
  assert.equal(manifest.devDependencies['@playwright/test'], '^1.66.0');
  assert.equal(manifest.dependencies['next-auth'], undefined);
  assert.equal(manifest.dependencies.axios, undefined);
  assert.match(readFileSync(join(dir, 'next.config.mjs'), 'utf8'), /output: 'export'/);
  const lockfile = JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8'));
  assert.equal(lockfile.packages[''].devDependencies['@playwright/test'], '^1.66.0');
  assert.match(readFileSync(join(dir, 'playwright.config.ts'), 'utf8'), /browserName: 'chromium'/);
  assert.match(readFileSync(join(dir, 'playwright.config.ts'), 'utf8'), /trace: 'retain-on-failure'/);
  assert.match(readFileSync(join(dir, 'playwright.config.ts'), 'utf8'), /python3 -m http\.server 8000/);
  assert.match(readFileSync(join(dir, 'e2e/static-export.spec.ts'), 'utf8'), /response\?\.status\(\)\)\.toBe\(404\)/);
  for (const file of ['src/app/api', 'src/app/(auth)', 'src/app/(unauth)/sign-in', 'src/libs/auth.ts', 'src/libs/axios.ts']) {
    assert.equal(existsSync(join(dir, file)), false, file);
  }
  for (const file of ['components.json', 'src/components/ui/button.tsx', 'src/components/ui/badge.tsx', 'src/components/ui/dialog.tsx']) {
    const bundled = new URL(`../../template/${file}`, import.meta.url);
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(bundled), file);
  }
  assert.equal(existsSync(join(dir, 'src/components/ui/Tag.tsx')), false);
  assert.equal(readdirSync(join(dir, 'src/components/ui')).includes('Button.tsx'), false);
  const repeat = plan(dir);
  assert.equal(repeat.create.length, 0);
  assert.equal(repeat.skip.length, preview.create.length);
});

test('reports all conflicts, refuses unapproved writes and preserves unrelated files', (t) => {
  const { root, run, plan } = fixture(t);
  writeFileSync(join(root, 'package.json'), 'different');
  writeFileSync(join(root, 'README.md'), 'different');
  writeFileSync(join(root, '.env.local'), 'untouched');
  mkdirSync(join(root, '.git'));
  const blocked = plan();
  assert.equal(blocked.status, 1);
  assert.deepEqual(blocked.replace, ['README.md', 'package.json']);
  assert.equal(run('--apply', 'unauthorized').status, 1);
  assert.equal(existsSync(join(root, 'src')), false);
  const approved = plan('--overwrite');
  assert.equal(approved.status, 0);
  assert.equal(run('--apply', approved.token).status, 1);
  assert.equal(run('--overwrite', '--apply', approved.token).status, 0);
  assert.notEqual(readFileSync(join(root, 'package.json'), 'utf8'), 'different');
  assert.equal(readFileSync(join(root, '.env.local'), 'utf8'), 'untouched');
  assert.equal(existsSync(join(root, '.git')), true);
});

test('a change after preview invalidates approval before copying any files', (t) => {
  const { root, run, plan } = fixture(t);
  const file = join(root, 'package.json');
  writeFileSync(file, 'first');
  const { token } = plan('--overwrite');
  writeFileSync(file, 'second');
  assert.equal(run('--overwrite', '--apply', token).status, 1);
  assert.equal(readFileSync(file, 'utf8'), 'second');
  assert.equal(existsSync(join(root, 'src')), false);
});

test('rejects symlinks in target ancestors and at destination file paths', (t) => {
  const { root, plan, run } = fixture(t);
  mkdirSync(join(root, 'real'));
  symlinkSync(join(root, 'real'), join(root, 'linked'), 'dir');
  assert.match(run('linked/nested').stderr, /linked: Symbolic link/);
  assert.match(run('linked/../new').stderr, /linked: Symbolic link/);
  assert.equal(existsSync(join(root, 'real/nested')), false);
  symlinkSync(join(root, 'missing'), join(root, 'package.json'));
  assert.ok(plan('--overwrite').blocked.some((item) => item.path === 'package.json'));
  assert.equal(existsSync(join(root, 'missing')), false);
});

test('rejects file/directory collisions, hard links, and protected targets', (t) => {
  const { root, plan } = fixture(t);
  mkdirSync(join(root, 'package.json'));
  writeFileSync(join(root, 'src'), 'file instead of directory');
  writeFileSync(join(root, 'unrelated'), 'shared inode');
  linkSync(join(root, 'unrelated'), join(root, 'README.md'));
  const blocked = plan('--overwrite');
  assert.equal(blocked.status, 1);
  for (const path of ['package.json', 'README.md']) {
    assert.ok(blocked.blocked.some((item) => item.path === path), path);
  }
  assert.ok(blocked.blocked.some((item) => item.reason.includes(`${join(root, 'src')}: Expected a directory`)));
  const protectedTarget = fixture(t);
  assert.match(protectedTarget.run('.git/nested').stderr, /Protected path/);
  assert.equal(existsSync(join(root, 'LICENSE')), false);
});

test('blocks a template containing static export output before copying', (t) => {
  const { root } = fixture(t);
  const scriptDir = join(root, 'bundle', 'scripts');
  const outputDir = join(root, 'bundle', 'template', 'out');
  mkdirSync(scriptDir, { recursive: true });
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(script, join(scriptDir, 'init.mjs'));
  writeFileSync(join(outputDir, 'index.html'), 'generated');
  const target = join(root, 'app');
  const result = spawnSync(process.execPath, [join(scriptDir, 'init.mjs'), '--project-root', target], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Protected template path: out/);
  assert.equal(existsSync(target), false);
});

function templateFixture(t) {
  const { root } = fixture(t);
  const init = join(root, 'bundle', 'scripts', 'init.mjs');
  const template = join(root, 'bundle', 'template');
  mkdirSync(join(root, 'bundle', 'scripts'), { recursive: true });
  mkdirSync(template);
  copyFileSync(script, init);
  const target = join(root, 'app');
  const run = (...args) => spawnSync(process.execPath, [init, '--project-root', target, ...args], { encoding: 'utf8' });
  return { root, template, target, run };
}

test('omits a generated root .next directory from preview and apply', (t) => {
  const { template, target, run } = templateFixture(t);
  const cache = join(template, '.next', 'cache');
  mkdirSync(cache, { recursive: true });
  const buildInfo = join(cache, 'tsconfig.tsbuildinfo');
  writeFileSync(buildInfo, 'generated');
  writeFileSync(join(template, 'README.md'), 'starter');

  const preview = run();
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(existsSync(target), false);
  const { token, create } = JSON.parse(preview.stdout);
  assert.deepEqual(create, ['README.md']);
  writeFileSync(buildInfo, 'regenerated after preview');

  const applied = run('--apply', token);
  assert.equal(applied.status, 0, applied.stderr);
  assert.deepEqual(readdirSync(target), ['README.md']);
  assert.equal(readFileSync(buildInfo, 'utf8'), 'regenerated after preview');
});

for (const [name, path, setup] of [
  ['a symlink at the root', '.next', (path, root) => symlinkSync(root, path, 'dir')],
  ['a file at the root', '.next', (path) => writeFileSync(path, 'not a cache directory')],
  ['a nested directory', join('src', '.next'), (path) => mkdirSync(path, { recursive: true })],
]) {
  test(`keeps .next protected when it is ${name}`, (t) => {
    const { root, template, target, run } = templateFixture(t);
    setup(join(template, path), root);
    const preview = run();
    assert.equal(preview.status, 1);
    assert.ok(preview.stderr.includes(`Protected template path: ${path}`), preview.stderr);
    assert.equal(existsSync(target), false);
  });
}

test('blocks template env paths other than the root regular sample', (t) => {
  const writeSample = (path) => writeFileSync(path, 'placeholder');
  for (const [path, setup] of [
    ['.env', writeSample],
    ['.env.local', writeSample],
    [join('src', '.env.example'), writeSample],
    ['.env.example', (path) => mkdirSync(path)],
  ]) {
    const { template, target, run } = templateFixture(t);
    mkdirSync(join(template, 'src'));
    setup(join(template, path));

    const preview = run();
    assert.equal(preview.status, 1);
    assert.ok(preview.stderr.includes(`Protected template path: ${path}`), preview.stderr);
    assert.equal(existsSync(target), false);
  }
});

test('rejects ambiguous arguments without writes', (t) => {
  const { root, run } = fixture(t);
  assert.equal(run('one', 'two').status, 1);
  assert.equal(run('--invalid').status, 1);
  assert.equal(existsSync(join(root, 'one')), false);
});
