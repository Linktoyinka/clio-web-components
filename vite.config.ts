import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { docsPlugin } from './docs/plugin/docs-plugin.ts';

const docs = resolve(import.meta.dirname, 'docs');

/** Every .html page under docs/ is an entry (index, components/*, rails, react ...). */
function pages(): Record<string, string> {
  return Object.fromEntries(
    readdirSync(docs, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.html'))
      .map((f) => [f.replace(/\\/g, '/').replace(/\.html$/, ''), resolve(docs, f)]),
  );
}

// Docs site. Imports the components from src/ directly, so it always shows
// the current source; Vercel serves the static output in dist/.
export default defineConfig({
  root: docs,
  plugins: [docsPlugin(), tailwindcss(), react()],
  server: { port: 4700, strictPort: true },
  preview: { port: 4701, strictPort: true },
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: { input: pages() },
  },
});
