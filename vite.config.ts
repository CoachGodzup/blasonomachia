import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/* The loading screen is written once, in src/loader.html: here it goes at the top of every page */
const loader: Plugin = {
  name: 'loader',
  transformIndexHtml: html => {
    const screen = readFileSync(new URL('./src/loader.html', import.meta.url), 'utf8');
    return html.replace('<body>', () => `<body>\n${screen}`);
  }
};

export default defineConfig({
  // Relative addresses: the site lives in a subfolder on GitHub Pages
  base: './',
  plugins: [loader],
  build: {
    target: 'es2022',
    // Images stay files: inlined, they would weigh a third more and could not be cached
    assetsInlineLimit: 0,
    rolldownOptions: { input: { menu: 'index.html', editor: 'scudo.html', battle: 'battle.html' } }
  }
});
