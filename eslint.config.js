import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
  {
    ignores: ['.*.tmp.mjs', 'build/**', '.react-router/**', 'node_modules/**', 'public/**', 'wordpress/**', '.wrangler/**', 'test-results/**', 'playwright-report/**'],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.worker, ...globals.node },
    },
    settings: { react: { version: 'detect' } },
    plugins: { react, 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...jsxA11y.flatConfigs.recommended.rules,
      'react/prop-types': 'off',
      'react/no-unknown-property': ['error', { ignore: ['fetchPriority', 'args', 'position', 'intensity', 'rotation', 'object', 'dispose', 'attach'] }],
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'jsx-a11y/no-autofocus': 'off',
      // forwardRef components are named by their export; React DevTools shows them fine.
      'react/display-name': 'off',
      // Outbound links to client stores keep the referrer so those stores can see where visits came from.
      'react/jsx-no-target-blank': ['error', { allowReferrer: true }],
    },
  },
  {
    // k6 scripts run in k6's runtime, which provides __ENV.
    files: ['tests/load/**/*.js'],
    languageOptions: { globals: { __ENV: 'readonly' } },
  },
  {
    files: ['scripts/**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
];
