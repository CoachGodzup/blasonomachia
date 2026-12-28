import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { imagetools } from 'vite-imagetools';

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
  // The PNGs the code imports are served as WebP, less than half the weight: in assets/ they stay PNG,
  // as the tools/ scripts draw them. The few named by the HTML stay PNG.
  plugins: [
    loader,
    imagetools({
      defaultDirectives: url =>
        new URLSearchParams(url.pathname.endsWith('.png') ? { format: 'webp', quality: '90' } : {})
    })
  ],
  build: {
    target: 'es2022',
    // Images stay files: inlined, they would weigh a third more and could not be cached
    assetsInlineLimit: 0,
    rolldownOptions: { input: { menu: 'index.html', editor: 'scudo.html', battle: 'battle.html' } }
  }
});
