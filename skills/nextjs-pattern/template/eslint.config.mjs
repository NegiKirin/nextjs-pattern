import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import { architectureConfig } from './tooling/architecture.mjs';

const architecture = architectureConfig(import.meta.dirname);

const config = [
  ...nextVitals,
  ...nextTypescript,
  architecture,
  {
    files: [...architecture.files, 'e2e/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
    ignores: [
      'src/**/*.{test,spec,generated}.*',
      'src/**/{__tests__,test,tests,__generated__,generated,vendor,vendored}/**',
    ],
    rules: { 'max-lines': ['warn', { max: 800 }] },
  },
  {
    files: architecture.files,
    rules: {
      '@next/next/no-html-link-for-pages': 'off',
      'no-restricted-imports': ['error', {
        paths: [
          { name: 'next/router', message: 'Use App Router navigation APIs from next/navigation.' },
          { name: 'next/headers', allowTypeImports: true, message: 'Static exports cannot read incoming request headers, cookies, or draft mode.' },
          {
            name: 'next/server',
            importNames: ['connection'],
            allowTypeImports: true,
            message: 'Static exports have no incoming request to wait for. Keep the route prerenderable or fetch visitor-specific data in the browser.',
          },
          {
            name: 'next/cache',
            importNames: ['revalidatePath', 'revalidateTag', 'updateTag'],
            allowTypeImports: true,
            message: 'Static exports have no Next.js runtime to invalidate cached data. Rebuild or refresh data in the browser.',
          },
        ],
      }],
    },
  },
  {
    files: ['**/*.{js,jsx,ts,tsx,mjs}'],
    rules: {
      'react/jsx-one-expression-per-line': 'off',
      'import/extensions': [
        'error',
        'ignorePackages',
        {
          js: 'never',
          jsx: 'never',
          ts: 'never',
          tsx: 'never',
        },
      ],
      'comma-dangle': 'off',
      'object-curly-newline': 'off',
    },
  },
  {
    files: ['**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
];

export default config;
