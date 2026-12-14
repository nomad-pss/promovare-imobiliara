import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        → site static în dist/ (pentru GitHub Pages / Vercel / Cloudflare Pages)
// `npm run build:single` → un singur fișier HTML în dist-single/ (pentru artifact-ul de pe claude.ai)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    target: 'es2022',
  },
}));
