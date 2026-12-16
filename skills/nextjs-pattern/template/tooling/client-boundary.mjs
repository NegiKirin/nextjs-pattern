import { dirname, join, relative, sep } from 'node:path';
import ts from 'typescript';

function runtimeTarget(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    const clause = ts.isImportDeclaration(node) ? node.importClause : node;
    const bindings = ts.isImportDeclaration(node) ? clause?.namedBindings : node.exportClause;
    if (clause?.isTypeOnly) return null;
    if (!clause?.name && bindings?.elements?.length && bindings.elements.every((item) => item.isTypeOnly)) return null;
    return node.moduleSpecifier;
  }
  if (ts.isImportEqualsDeclaration(node) && !node.isTypeOnly && ts.isExternalModuleReference(node.moduleReference)) {
    return node.moduleReference.expression;
  }
  if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
    return node.arguments[0];
  }
  return null;
}

function parseModule(file, text) {
  const ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const edges = [];
  function visit(node) {
    const target = runtimeTarget(node);
    if (target && ts.isStringLiteralLike(target)) edges.push(target.text);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return edges;
}

function findServerOnly(file, module, load, resolveSource, visited) {
  if (visited.has(file)) return null;
  visited.add(file);
  for (const specifier of module) {
    if (specifier === 'server-only') return [file, specifier];
    const target = resolveSource(file, specifier);
    if (!target) continue;
    const dependency = load(target);
    if (!dependency) continue;
    const chain = findServerOnly(target, dependency, load, resolveSource, visited);
    if (chain) return [file, ...chain];
  }
  return null;
}

function staticPropertyValue(object, name) {
  if (object?.type !== 'ObjectExpression') return null;
  const { properties } = object;
  if (properties.some((property) => property.type !== 'Property' || property.computed)) return null;
  const matches = properties.filter(({ key }) => key.type === 'Identifier' ? key.name === name : key.value === name);
  return matches.length === 1 && matches[0].kind === 'init' ? matches[0].value : null;
}

function isUnshadowedFetch(sourceCode, callee) {
  if (callee.type !== 'Identifier' || callee.name !== 'fetch') return false;
  for (let scope = sourceCode.getScope(callee); scope; scope = scope.upper) {
    const binding = scope.set.get('fetch');
    if (binding) return binding.defs.length === 0;
  }
  return true;
}

export function serverBoundaryRules(root, staticConfigEntryKind, resolveSource) {
  const modules = new Map();
  function load(file) {
    if (!modules.has(file)) {
      const text = ts.sys.readFile(file);
      modules.set(file, text === undefined ? null : parseModule(file, text));
    }
    return modules.get(file);
  }

  return {
    'static-route-config': {
      meta: {
        schema: [],
        messages: {
          boundary: '{{setting}} is incompatible with static export for this route.',
          dynamicRevalidate: 'revalidate = 0 opts into request-time rendering. Keep this route prerenderable for static export.',
          metadataRevalidate: 'A static host cannot regenerate metadata per request. Remove revalidate = 0 and rebuild to update the export.',
          timedRevalidate: 'A static host will not regenerate this route on a timer. Rebuild and redeploy, or fetch fresh data in the browser.',
          timedMetadataRevalidate: 'A static host will not regenerate metadata on a timer. Remove timed revalidation and rebuild to update the export.',
        },
      },
      create(context) {
        const file = context.physicalFilename;
        const entryKind = staticConfigEntryKind(file);
        if (!entryKind) return {};
        const hasParams = entryKind === 'route' && relative(join(root, 'src', 'app'), dirname(file)).split(sep)
          .some((segment) => /^\[(?:[^\x5b\x5d]+|\[\.\.\.[^\x5b\x5d]+\])\]$/.test(segment));
        return {
          ExportNamedDeclaration({ declaration }) {
            if (declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'const') return;
            for (const { id, init } of declaration.declarations) {
              if (id.type !== 'Identifier' || init?.type !== 'Literal') continue;
              if ((id.name === 'dynamic' && init.value === 'force-dynamic') ||
                  (id.name === 'dynamicParams' && init.value === true && hasParams)) {
                context.report({ node: init, messageId: 'boundary', data: { setting: id.name } });
              }
              if (id.name === 'revalidate' && typeof init.value === 'number' && init.value >= 0) {
                const messageId = entryKind === 'metadata'
                  ? (init.value === 0 ? 'metadataRevalidate' : 'timedMetadataRevalidate')
                  : (init.value === 0 ? 'dynamicRevalidate' : 'timedRevalidate');
                context.report({ node: init, messageId });
              }
            }
          },
        };
      },
    },
    'no-fetch-revalidate': {
      meta: {
        schema: [],
        messages: {
          timedRevalidate: 'fetch next.revalidate does not update an exported page after deployment. Rebuild and redeploy, or fetch fresh data in the browser.',
        },
      },
      create(context) {
        return {
          CallExpression({ callee, arguments: args }) {
            if (args[0]?.type === 'SpreadElement' || !isUnshadowedFetch(context.sourceCode, callee)) return;
            const next = staticPropertyValue(args[1], 'next');
            const revalidate = staticPropertyValue(next, 'revalidate');
            if (revalidate?.type === 'Literal' && typeof revalidate.value === 'number' && revalidate.value > 0) {
              context.report({ node: revalidate, messageId: 'timedRevalidate' });
            }
          },
        };
      },
    },
    'no-server-functions': {
      meta: { schema: [], messages: { boundary: 'Server Functions require a runtime and are not supported by this static starter.' } },
      create(context) {
        return {
          ExpressionStatement(node) {
            if (node.directive === 'use server') context.report({ node, messageId: 'boundary' });
          },
        };
      },
    },
    'client-boundary': {
      meta: { schema: [], messages: { boundary: 'Client runtime depends on server-only code: {{chain}}.' } },
      create(context) {
        return {
          Program(node) {
            const directive = node.body.find((statement) => statement.directive === 'use client');
            if (!directive) return;
            const file = context.physicalFilename;
            const entry = parseModule(file, context.sourceCode.text);
            const chain = findServerOnly(file, entry, load, resolveSource, new Set());
            if (chain) context.report({ node: directive, messageId: 'boundary', data: {
              chain: [...chain.slice(0, -1).map((path) => relative(root, path)), 'server-only'].join(' → '),
            } });
          },
        };
      },
    },
  };
}
