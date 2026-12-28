import { defineConfig } from 'vite';
import { imagetools } from 'vite-imagetools';

export default defineConfig({
  // Relative addresses: the site lives in a subfolder on GitHub Pages
  base: './',
  // The PNGs the code imports are served as WebP, less than half the weight: in assets/ they stay PNG,
  // as the tools/ scripts draw them. The few named by the HTML stay PNG.
  plugins: [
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
