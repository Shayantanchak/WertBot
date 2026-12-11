// Root ESLint flat config for the whole monorepo (replaces eslint.config.js and apps/web/eslint.config.js).
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

// ── Architecture boundaries (enforced, not just documented) ─────────────────────
const noBackendInWeb = {
  group: ['**/apps/api/**', '**/apps/signals/**', '@wertbot/api', '@wertbot/signals'],
  message:
    'The web app talks to backends over HTTP/WebSocket using @wertbot/contracts. Never import backend code.',
};
const noSignalsInApi = {
  group: ['**/apps/signals/**', '**/apps/web/**', '@wertbot/signals', '@wertbot/web'],
  message: 'apps/api is a separate deployable. Share code through libs/*, not by importing another app.',
};
const noApiInSignals = {
  group: ['**/apps/api/**', '**/apps/web/**', '@wertbot/api', '@wertbot/web'],
  message: 'apps/signals is a separate deployable. Share code through libs/*, not by importing another app.',
};
const API_MODULES = ['auth', 'ledger', 'cards', 'advisor', 'valuation', 'banking'];
const noDeepModuleImports = {
  group: API_MODULES.map((m) => `../${m}/*`),
  message: "Import another API module only through its public index (e.g. '../ledger'), never its internals.",
};
const libsStayPure = {
  group: ['**/apps/**', '@nestjs/*', 'react', 'react-dom', 'typeorm'],
  message: 'libs/* must stay framework-free and must never import apps.',
};

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/*.d.ts',
      'legacy/**',
      'apps/mobile/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      // NOTE: do not enable consistent-type-imports for Nest code: type-only imports
      // break dependency injection when emitDecoratorMetadata is on.
    },
  },
  {
    files: ['apps/api/**/*.ts', 'apps/signals/**/*.ts', 'libs/**/*.ts', 'scripts/**'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['apps/api/src/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noSignalsInApi] }] },
  },
  {
    files: ['apps/api/src/modules/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noSignalsInApi, noDeepModuleImports] }] },
  },
  {
    files: ['apps/signals/src/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noApiInSignals] }] },
  },
  {
    files: ['libs/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [libsStayPure] }] },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'no-restricted-imports': ['error', { patterns: [noBackendInWeb] }],
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.test.ts', '**/*.test.tsx'],
    languageOptions: { globals: { ...globals.jest } },
  },
);
