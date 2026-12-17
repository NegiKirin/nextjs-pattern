import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { serverBoundaryRules } from './client-boundary.mjs';
import { staticImageOptimizerRule } from './image-optimizer.mjs';

const routeExtensions = ['.js', '.jsx', '.ts', '.tsx'];
const sourceExtensions = [...routeExtensions, '.mjs', '.cjs', '.mts', '.cts'];
const routeEntries = /^(?:page|layout|route|default|loading|error|not-found|global-error|template)$/;

function includesPath(directory, file) {
  const path = relative(directory, file);
  return !isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`);
}

function appEntryStem(app, file) {
  const extension = extname(file);
  if (!routeExtensions.includes(extension) || !includesPath(app, file)) return null;
  const directory = relative(app, dirname(file));
  return directory.split(sep).some((segment) => segment.startsWith('_')) ? null : basename(file, extension);
}

function routeEntryName(app, file) {
  const name = appEntryStem(app, file);
  if (!name || !routeEntries.test(name)) return null;
  return name === 'global-error' && relative(app, dirname(file)) ? null : name;
}

function staticConfigEntryKind(app, file) {
  const name = appEntryStem(app, file);
  if (['page', 'layout', 'route'].includes(name)) return 'route';
  if ((name === 'robots' || name === 'manifest') && !relative(app, dirname(file))) return 'metadata';
  return name === 'sitemap' || (name && /^(?:icon|apple-icon|opengraph-image|twitter-image)\d?$/.test(name))
    ? 'metadata'
    : null;
}

function staticPagePath(segments) {
  if (segments.some((segment) => /^\(\.{1,3}\)/.test(segment))) return null;
  const publicSegments = segments.filter((segment) => !(segment.startsWith('(') && segment.endsWith(')')));
  return publicSegments.every((segment) => /^[\w.~-]+$/.test(segment))
    ? `/${publicSegments.join('/')}`
    : null;
}

function scanRoutes(app) {
  const scopes = new Set([app]);
  const pageDirectories = new Set();
  const staticPages = new Set();
  const layouts = [];
  for (const file of ts.sys.readDirectory(app, routeExtensions)) {
    const entry = routeEntryName(app, file);
    if (!entry) continue;
    const segments = relative(app, dirname(file)).split(sep).filter(Boolean);
    let directory = app;
    for (const segment of segments) {
      directory = join(directory, segment);
      scopes.add(directory);
    }
    if (entry === 'page') {
      pageDirectories.add(directory);
      const path = staticPagePath(segments);
      if (path) staticPages.add(path);
    }
    if (entry === 'layout') layouts.push(resolve(file));
  }

  const appDirectory = resolve(app);
  const layoutDirectories = new Set(layouts.map(dirname));
  const rootLayouts = new Set(layouts.filter((file) => {
    for (let directory = dirname(file); directory !== appDirectory;) {
      directory = dirname(directory);
      if (layoutDirectories.has(directory)) return false;
    }
    return true;
  }));
  return { scopes, pageDirectories, staticPages, rootLayouts };
}

function pageFilePlacementRule(app, pageDirectories) {
  return {
    meta: {
      schema: [],
      messages: {
        placement: 'Put route-private UI in _components/ and other route-private implementation in _lib/ instead of beside the page.',
      },
    },
    create(context) {
      const file = context.physicalFilename;
      if (!pageDirectories.has(dirname(file))) return {};
      if (routeEntryName(app, file) || staticConfigEntryKind(app, file)) return {};
      const name = appEntryStem(app, file);
      if (name === 'forbidden' || name === 'unauthorized') return {};
      if (name === 'global-not-found' && dirname(file) === app) return {};
      return { Program: (node) => context.report({ node, messageId: 'placement' }) };
    },
  };
}

function ownerOf(file, app, scopes) {
  if (!includesPath(app, file)) return null;
  let directory = dirname(file);
  while (!scopes.has(directory)) directory = dirname(directory);
  return directory;
}

function literalValue(node) {
  if (node?.type === 'Literal') return node.value;
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0].value.cooked;
  }
  return null;
}

function jsxAttributeValue(attribute) {
  const value = attribute?.value;
  return literalValue(value?.type === 'JSXExpressionContainer' ? value.expression : value);
}

function internalPageAnchorRule(staticPages) {
  return {
    meta: {
      schema: [],
      messages: { useLink: 'Use next/link to navigate to the App Router page {{path}}.' },
    },
    create(context) {
      return {
        JSXOpeningElement(node) {
          if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'a') return;
          if (node.attributes.some((attribute) => attribute.type === 'JSXSpreadAttribute')) return;
          const names = node.attributes.map((attribute) => attribute.name.name);
          const download = node.attributes[names.lastIndexOf('download')];
          if (download && jsxAttributeValue(download) !== false) return;
          const target = node.attributes[names.lastIndexOf('target')];
          const targetValue = jsxAttributeValue(target);
          if (target && targetValue !== '' && String(targetValue).toLowerCase() !== '_self') return;
          const href = node.attributes[names.lastIndexOf('href')];
          const value = jsxAttributeValue(href);
          if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return;
          const [pathname] = value.split(/[?#]/, 1);
          const path = pathname.replace(/\/$/, '') || '/';
          if (staticPages.has(path)) context.report({ node: href, messageId: 'useLink', data: { path } });
        },
      };
    },
  };
}

function ownershipRule(message, inspect) {
  return {
    meta: { schema: [], messages: { boundary: message } },
    create(context) {
      function check(node) {
        const specifier = literalValue(node);
        if (typeof specifier !== 'string') return;
        const data = inspect(context.physicalFilename, specifier);
        if (data) context.report({ node, messageId: 'boundary', data });
      }

      return {
        ImportDeclaration: (node) => check(node.source),
        ExportNamedDeclaration: (node) => check(node.source),
        ExportAllDeclaration: (node) => check(node.source),
        ImportExpression: (node) => check(node.source),
        TSExternalModuleReference: (node) => check(node.expression),
        TSImportType: (node) => check(node.source),
        CallExpression: (node) => {
          if (node.callee.type === 'Identifier' && node.callee.name === 'require') {
            check(node.arguments[0]);
          }
        },
      };
    },
  };
}

function configuredStylesheet(root) {
  const config = ts.sys.readFile(join(root, 'components.json'));
  if (config === undefined) return null;
  const css = JSON.parse(config)?.tailwind?.css;
  if (typeof css !== 'string' || isAbsolute(css) || extname(css) !== '.css' || !includesPath(root, resolve(root, css))) {
    throw new Error('components.json: tailwind.css must be a project-relative CSS file path.');
  }
  return resolve(root, css);
}

function aliasTargets(specifier, paths = {}) {
  if (Object.hasOwn(paths, specifier)) return paths[specifier];
  const match = Object.keys(paths)
    .filter((key) => key.includes('*'))
    .map((key) => ({ key, parts: key.split('*') }))
    .filter(({ parts: [prefix, suffix] }) => specifier.length >= prefix.length + suffix.length
      && specifier.startsWith(prefix) && specifier.endsWith(suffix))
    .sort((a, b) => b.parts[0].length - a.parts[0].length)[0];
  if (!match) return [];
  const [prefix, suffix] = match.parts;
  const capture = specifier.slice(prefix.length, specifier.length - suffix.length);
  return paths[match.key].map((target) => target.replace('*', () => capture));
}

function globalStylesheetOwnerRule(root, rootLayouts, stylesheet, options) {
  const aliasBase = options.baseUrl ?? options.pathsBasePath ?? root;
  return {
    meta: {
      schema: [],
      messages: { rootLayout: 'Import the app-wide stylesheet {{path}} only from a root layout.' },
    },
    create(context) {
      const file = context.physicalFilename;
      if (!stylesheet || rootLayouts.has(file)) return {};
      return {
        ImportDeclaration(node) {
          const specifier = node.source.value;
          const target = /^\.\.?[\\/]/.test(specifier)
            ? resolve(dirname(file), specifier)
            : aliasTargets(specifier, options.paths)
              .map((path) => resolve(aliasBase, path))
              .find(ts.sys.fileExists);
          if (target === stylesheet) {
            context.report({ node: node.source, messageId: 'rootLayout', data: { path: relative(root, stylesheet) } });
          }
        },
      };
    },
  };
}

export function architectureConfig(root) {
  const app = join(root, 'src', 'app');
  const configPath = join(root, 'tsconfig.json');
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
  const cache = ts.createModuleResolutionCache(root, (path) => path, options);
  const { scopes, pageDirectories, staticPages, rootLayouts } = scanRoutes(app);

  function resolveModule(file, specifier) {
    return ts.resolveModuleName(specifier, file, options, ts.sys, cache).resolvedModule;
  }

  function targetOwner(file, specifier) {
    const target = resolveModule(file, specifier)?.resolvedFileName;
    return target ? ownerOf(target, app, scopes) : null;
  }

  const runtimeRules = serverBoundaryRules(root, (file) => staticConfigEntryKind(app, file), (file, specifier) => {
    const target = resolveModule(file, specifier);
    if (!target || target.isExternalLibraryImport) return null;
    const path = target.resolvedFileName;
    return includesPath(join(root, 'src'), path) && sourceExtensions.includes(extname(path)) ? path : null;
  });

  return {
    files: [`src/**/*.{${sourceExtensions.map((extension) => extension.slice(1)).join(',')}}`],
    plugins: {
      architecture: {
        rules: {
          ...runtimeRules,
          'page-file-placement': pageFilePlacementRule(app, pageDirectories),
          'internal-page-anchor': internalPageAnchorRule(staticPages),
          'global-stylesheet-owner': globalStylesheetOwnerRule(root, rootLayouts, configuredStylesheet(root), options),
          'static-image-optimizer': staticImageOptimizerRule(root),
          'route-ownership': ownershipRule(
            '{{source}} cannot depend on private route owner {{target}}. Share reusable code at a common owner.',
            (file, specifier) => {
              const source = ownerOf(file, app, scopes);
              if (!source) return null;
              const target = targetOwner(file, specifier);
              return target && !includesPath(target, source)
                ? { source: relative(root, source), target: relative(root, target) }
                : null;
            },
          ),
          'shared-ownership': ownershipRule(
            'App-wide modules cannot depend on route owner {{target}}. Keep shared code independent of routes.',
            (file, specifier) => {
              if (includesPath(app, file)) return null;
              const target = targetOwner(file, specifier);
              return target ? { target: relative(root, target) } : null;
            },
          ),
        },
      },
    },
    rules: {
      'architecture/route-ownership': 'error',
      'architecture/shared-ownership': 'error',
      'architecture/page-file-placement': 'warn',
      'architecture/static-route-config': 'error',
      'architecture/no-fetch-revalidate': 'warn',
      'architecture/client-boundary': 'error',
      'architecture/no-server-functions': 'error',
      'architecture/internal-page-anchor': 'error',
      'architecture/global-stylesheet-owner': 'error',
      'architecture/static-image-optimizer': 'error',
    },
  };
}
