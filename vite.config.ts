import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // حقن ملفات الإدخال الأساسية من dist/index.html فقط دون تحميل كل الصفحات مسبقاً (Lazy per-page caching)
          const distSwPath = path.resolve(distDir, 'sw.js');
          const distIndexPath = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distSwPath) && fs.existsSync(distIndexPath)) {
            const indexHtml = fs.readFileSync(distIndexPath, 'utf8');
            const matches = Array.from(
              indexHtml.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/gi),
              (m) => m[1]
            );
            const bundlePaths = Array.from(new Set(matches));
            const swSource = fs.readFileSync(distSwPath, 'utf8');
            const updatedSw = swSource.replace(
              'const BUILD_ASSETS = [];',
              `const BUILD_ASSETS = ${JSON.stringify(bundlePaths)};`
            );
            fs.writeFileSync(distSwPath, updatedSw, 'utf8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          entryFileNames: 'assets/[hash].js',
          chunkFileNames: 'assets/[hash].js',
          assetFileNames: 'assets/[hash][extname]',
        },
      },
    },
    esbuild: {
      drop: ['debugger'],
      legalComments: 'none',
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
