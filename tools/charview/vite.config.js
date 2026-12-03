import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

// Stand-alone build of the character viewer (tools/charview) into dist-charview/.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    target: 'es2020',
    outDir: fileURLToPath(new URL('../../dist-charview', import.meta.url)),
    emptyOutDir: true,
    minify: false,
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 8000,
  },
});
