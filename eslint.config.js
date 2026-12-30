import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import ts from 'typescript-eslint';

/* The layers of src/, from the rules outwards: core ← shared ← the pages (battle, editor, menu).
   A layer imports the ones before it, never the ones after it, and the pages do not import each other. */
const PAGES = ['battle', 'editor', 'menu'];
const layer = (name, forbidden) => ({
  files: [`src/${name}/**/*.ts`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: forbidden,
            message: `src/${name} does not import from ${forbidden.join(', ')}: shared code goes to src/shared, rules to src/core.`
          }
        ]
      }
    ]
  }
});

export default ts.config(
  { ignores: ['assets/**', 'dist/**', 'node_modules/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.ts'],
    extends: [ts.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      // The longest file today (src/battle/main.ts). Lower it when a file is split, never raise it.
      'max-lines': ['error', { max: 1209 }]
    }
  },
  // Tests and tools run in Node, but pass functions that run in the page
  {
    files: ['tests/**/*.mjs', 'tools/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } }
  },
  { files: ['*.config.{js,ts}'], extends: [ts.configs.recommended], languageOptions: { globals: globals.node } },
  layer('core', ['../shared/**', ...PAGES.map(p => `../${p}/**`)]),
  layer(
    'shared',
    PAGES.map(p => `../${p}/**`)
  ),
  ...PAGES.map(p =>
    layer(
      p,
      PAGES.filter(other => other !== p).map(other => `../${other}/**`)
    )
  ),
  prettier
);
