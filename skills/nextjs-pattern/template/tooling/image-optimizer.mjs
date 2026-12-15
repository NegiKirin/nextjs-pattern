import { join } from 'node:path';
import ts from 'typescript';

function exportedObject(file, source) {
  const { statements, parseDiagnostics } = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  if (parseDiagnostics.length) return null;
  const exported = statements.at(-1);
  if (!exported || !ts.isExportAssignment(exported) || exported.isExportEquals) return null;
  if (statements.length === 1) return exported.expression;

  const declaration = statements[0];
  if (statements.length !== 2 || !ts.isVariableStatement(declaration)) return null;
  const { declarations, flags } = declaration.declarationList;
  const binding = declarations[0];
  if (!(flags & ts.NodeFlags.Const) || declarations.length !== 1 || !ts.isIdentifier(binding.name)) return null;
  return ts.isIdentifier(exported.expression) && exported.expression.text === binding.name.text
    ? binding.initializer
    : null;
}

function staticProperties(node) {
  if (!node || !ts.isObjectLiteralExpression(node)) return null;
  const entries = new Map();
  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property)) return null;
    const { name, initializer } = property;
    if (!ts.isIdentifier(name) && !ts.isStringLiteral(name)) return null;
    if (name.text === '__proto__' || entries.has(name.text)) return null;
    entries.set(name.text, initializer);
  }
  return entries;
}

function isString(node, value) {
  return node && ts.isStringLiteral(node) && node.text === value;
}

function usesDefaultStaticOptimizer(root) {
  const files = ['js', 'mjs', 'ts', 'mts']
    .map((extension) => join(root, `next.config.${extension}`))
    .filter(ts.sys.fileExists);
  if (files.length !== 1) return false;
  const [file] = files;
  const source = ts.sys.readFile(file);
  if (source === undefined) return false;
  const config = staticProperties(exportedObject(file, source));
  if (!isString(config?.get('output'), 'export')) return false;
  if (['webpack', 'turbopack', 'env', 'adapterPath', 'experimental'].some((key) => config.has(key))) return false;
  if (!config.has('images')) return true;

  const images = staticProperties(config.get('images'));
  if (!images || images.has('loaderFile')) return false;
  return (!images.has('path') || isString(images.get('path'), '/_next/image'))
    && (!images.has('loader') || isString(images.get('loader'), 'default'))
    && (!images.has('unoptimized') || images.get('unoptimized').kind === ts.SyntaxKind.FalseKeyword);
}

function isNextImage(sourceCode, node) {
  if (node.name.type !== 'JSXIdentifier' || !/^[A-Z]/.test(node.name.name)) return false;
  for (let scope = sourceCode.getScope(node); scope; scope = scope.upper) {
    const binding = scope.set.get(node.name.name);
    if (!binding) continue;
    const [definition] = binding.defs;
    return binding.defs.length === 1 && definition.type === 'ImportBinding'
      && definition.node.type === 'ImportDefaultSpecifier'
      && definition.parent.importKind !== 'type'
      && definition.parent.source.value === 'next/image';
  }
  return false;
}

function usesOptimizer(node) {
  if (node.attributes.some((attribute) => attribute.type === 'JSXSpreadAttribute')) return false;
  const props = Object.fromEntries(node.attributes.map((attribute) => [attribute.name.name, attribute.value]));
  if (Object.hasOwn(props, 'loader')) return false;
  if (Object.hasOwn(props, 'unoptimized')
    && !(props.unoptimized?.type === 'JSXExpressionContainer'
      && props.unoptimized.expression.type === 'Literal' && props.unoptimized.expression.value === false)) return false;
  const src = props.src?.type === 'JSXExpressionContainer' ? props.src.expression : props.src;
  if (src?.type !== 'Literal' || typeof src.value !== 'string') return false;
  // Next's SVG shortcut strips the query, but does not strip the fragment.
  return !src.value.split('?', 1)[0].endsWith('.svg')
    && /^(?:\/(?!\/)|https?:\/\/)[^?#]*\.(?:avif|gif|jpe?g|png|webp)(?:[?#]|$)/i.test(src.value);
}

export function staticImageOptimizerRule(root) {
  const enabled = usesDefaultStaticOptimizer(root);
  return {
    meta: {
      schema: [],
      messages: {
        staticDelivery: 'Static export cannot serve the default Next.js image optimizer. Serve the image directly with unoptimized or native markup, or use a compatible custom loader.',
      },
    },
    create(context) {
      if (!enabled) return {};
      return {
        JSXOpeningElement(node) {
          if (usesOptimizer(node) && isNextImage(context.sourceCode, node)) {
            context.report({ node: node.name, messageId: 'staticDelivery' });
          }
        },
      };
    },
  };
}
