import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  // assets and dist are built, node_modules is installed, .wrangler is the local state of wrangler dev
  { ignores: ['assets/**', 'dist/**', 'node_modules/**', '**/.wrangler/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.ts'],
    extends: [ts.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } }
  },
  // Tests and tools run in Node, but pass functions that run in the page
  {
    files: ['tests/**/*.mjs', 'tools/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } }
  },
  // The online server runs on Cloudflare's workerd, with the engine of the game
  {
    files: ['server/**/*.ts'],
    extends: [ts.configs.recommended],
    languageOptions: { globals: { ...globals.serviceworker } }
  },
  { files: ['*.config.{js,ts}'], extends: [ts.configs.recommended], languageOptions: { globals: globals.node } },
  prettier
);
