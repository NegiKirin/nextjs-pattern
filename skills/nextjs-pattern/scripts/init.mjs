import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const bundle = fileURLToPath(new URL('..', import.meta.url));
const template = join(bundle, 'template');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const forbidden = /^(?:\.git|\.claude|\.next|node_modules|\.env(?:\..*)?|\.npmrc|.*\.(?:pem|key|p12|pfx))$/i;

function inspect(path, directory) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return null;
  if (stat.isSymbolicLink()) throw new Error('Symbolic link');
  if (directory ? !stat.isDirectory() : !stat.isFile()) {
    throw new Error(directory ? 'Expected a directory' : 'Expected a regular file');
  }
  if (!directory && stat.nlink > 1) throw new Error('Hard-linked file');
  return stat;
}

function checkDirectories(path) {
  const root = parse(path).root;
  let current = root;
  return path.slice(root.length).split(sep).filter(Boolean).map((part) => {
    current = resolve(current, part);
    if (forbidden.test(part)) throw new Error(`Protected path: ${current}`);
    try {
      const stat = inspect(current, true);
      return stat ? [current, stat.dev, stat.ino] : [current];
    } catch (error) {
      throw new Error(`${current}: ${error.message}`);
    }
  });
}

function files(dir, prefix = '') {
  return readdirSync(dir).sort().flatMap((name) => {
    const path = join(prefix, name);
    const source = join(dir, name);
    const stat = lstatSync(source);
    if (!prefix && name === '.next' && stat.isDirectory()) return [];
    const isEnvExample = !prefix && name === '.env.example' && stat.isFile();
    if ((forbidden.test(name) && !isEnvExample) || (!prefix && name.toLowerCase() === 'out')) {
      throw new Error(`Protected template path: ${path}`);
    }
    if (stat.isDirectory()) return files(source, path);
    inspect(source, false);
    return [{ path, bytes: readFileSync(source), mode: stat.mode & 0o777 }];
  });
}

function inspectFile(target, path) {
  const destination = join(target, path);
  const parents = checkDirectories(dirname(destination));
  const stat = inspect(destination, false);
  return stat ? { parents, hash: digest(readFileSync(destination)), identity: [stat.dev, stat.ino, stat.mode] }
    : { parents, hash: null };
}

function makePlan(target, overwrite) {
  const preview = { target,create: [], skip: [], replace: [], blocked: [] };
  inspect(template, true);
  const entries = files(template).flatMap((entry) => {
    try {
      const before = inspectFile(target, entry.path);
      const hash = digest(entry.bytes);
      const action = before.hash === null ? 'create' : before.hash === hash ? 'skip' : 'replace';
      preview[action].push(entry.path);
      return [{ ...entry, hash, action, before }];
    } catch (error) {
      preview.blocked.push({ path: entry.path, reason: error.message });
      return [];
    }
  });
  if (preview.blocked.length === 0 && (overwrite || preview.replace.length === 0)) {
    preview.token = digest(JSON.stringify([target,overwrite, entries.map(({ path, hash, mode, before }) => [path, hash, mode, before])]));
  }
  return { preview, entries };
}

function checkDestination(target, entry) {
  const current = inspectFile(target, entry.path);
  const changedParent = entry.before.parents.some((parent, index) =>
    parent.length > 1 && JSON.stringify(parent) !== JSON.stringify(current.parents[index]));
  if (changedParent || current.hash !== entry.before.hash ||
      JSON.stringify(current.identity) !== JSON.stringify(entry.before.identity)) {
    throw new Error(`Destination changed during copy: ${entry.path}`);
  }
}

function writeEntry(target, entry) {
  const destination = join(target, entry.path);
  checkDestination(target, entry);
  mkdirSync(dirname(destination), { recursive: true });
  if (entry.action === 'create') {
    writeFileSync(destination, entry.bytes, { flag: 'wx', mode: entry.mode });
    return;
  }
  const staging = mkdtempSync(join(dirname(destination), '.nextjs-pattern-'));
  const staged = join(staging, 'replacement');
  try {
    writeFileSync(staged, entry.bytes, { flag: 'wx', mode: entry.mode });
    checkDestination(target, entry);
    renameSync(staged, destination);
  } finally {
    if (lstatSync(staged, { throwIfNoEntry: false })) unlinkSync(staged);
    rmdirSync(staging);
  }
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    'project-root': { type: 'string' }, overwrite: { type: 'boolean' }, apply: { type: 'string' },
  } });
  const root = values['project-root'];
  if (!root || !isAbsolute(root) || positionals.length > 1 || positionals[0] === '') {
    throw new Error('Usage: node init.mjs --project-root <absolute-root> [target] [--overwrite] [--apply <preview-token>]');
  }
  const input = positionals[0] ?? root;
  checkDirectories(isAbsolute(input) ? input : `${root}${sep}${input}`);
  const target = resolve(root, input);
  const fromTarget = relative(target, bundle);
  const fromBundle = relative(bundle, target);
  const inside = (path) => !isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`);
  if (inside(fromTarget) || inside(fromBundle)) throw new Error('Target must not overlap the skill bundle');
  const { preview, entries } = makePlan(target, Boolean(values.overwrite));
  if (values.apply === undefined) {
    console.log(JSON.stringify(preview, null, 2));
    return preview.token ? 0 : 1;
  }
  if (!preview.token || values.apply !== preview.token) {
    throw new Error('Plan is blocked or has changed; get a fresh preview before applying');
  }
  for (const entry of entries) {
    if (entry.action !== 'skip') writeEntry(target, entry);
  }
  const { create, replace, skip } = preview;
  console.log(JSON.stringify({ target, created: create.length, replaced: replace.length, skipped: skip.length }));
  return 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
