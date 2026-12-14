import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const docs = resolve(import.meta.dirname, 'docs');

// Docs site. Imports the components from src/ directly, so it always shows
// the current source; Vercel serves the static output in dist/.
export default defineConfig({
  root: docs,
  plugins: [tailwindcss()],
  server: { port: 4700, strictPort: true },
  preview: { port: 4701, strictPort: true },
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: { index: resolve(docs, 'index.html') },
    },
  },
});
