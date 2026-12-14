import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const root = import.meta.dirname;

/**
 * One entry for the whole kit (`clio.js`) plus one per component folder that
 * has an index.ts (`button.js`, `dialog.js`, ...). Shared code, Lit included,
 * lands in chunks so loading two entries never ships Lit twice.
 */
function componentEntries(): Record<string, string> {
  const dir = resolve(root, 'src/components');
  if (!existsSync(dir)) return {};
  return Object.fromEntries(
    readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(resolve(dir, d.name, 'index.ts')))
      .map((d) => [d.name, resolve(dir, d.name, 'index.ts')]),
  );
}

/** Ships the token stylesheets and the element manifest next to the JS. */
function emitTokenCss(): Plugin {
  return {
    name: 'clio-emit-token-css',
    generateBundle() {
      for (const file of ['tokens.css', 'tailwind.css']) {
        this.emitFile({
          type: 'asset',
          fileName: file,
          source: readFileSync(resolve(root, 'src/tokens', file), 'utf8'),
        });
      }
      const manifest = resolve(root, 'custom-elements.json');
      if (existsSync(manifest)) {
        this.emitFile({
          type: 'asset',
          fileName: 'custom-elements.json',
          source: readFileSync(manifest, 'utf8'),
        });
      }
    },
  };
}

export default defineConfig({
  publicDir: false,
  plugins: [emitTokenCss()],
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: true,
    minify: true,
    lib: {
      entry: { clio: resolve(root, 'src/index.ts'), ...componentEntries() },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    rollupOptions: {
      output: {
        chunkFileNames: 'chunks/[name]-[hash].js',
        advancedChunks: {
          groups: [{ name: 'lit', test: /node_modules[\\/](lit|lit-html|lit-element|@lit)[\\/]/ }],
        },
      },
    },
  },
});
