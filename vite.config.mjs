import { resolve } from 'node:path';
import browserslist from 'browserslist';
import browserslistToEsbuild from 'browserslist-to-esbuild';
import { defineConfig } from 'vite';
import shopify from 'vite-plugin-shopify';
import importMaps from 'vite-plugin-shopify-import-maps';

// Production builds only; emptying assets/ during watch makes `theme dev` serve a bare folder.
const isWatch = process.argv.includes('--watch');

export default defineConfig({
  // assets/ is build output; hand-written static files live in public/ and are copied as-is.
  publicDir: 'public',
  resolve: {
    alias: {
      // Shared runtime (event bus, cart, dialogs); every section script imports it.
      '@theme': resolve('frontend/entrypoints/theme.js'),
      '@utilities': resolve('frontend/utilities'),
      '@components': resolve('frontend/components'),
      '@styles': resolve('frontend/styles'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Lets any file `@use 'abstracts' as *;` without a relative path.
        loadPaths: [resolve('frontend/styles')],
      },
    },
  },
  build: {
    target: browserslistToEsbuild(browserslist()),
    // Theme Store Req 10: our own code ships unminified.
    minify: false,
    cssMinify: false,
    outDir: 'assets',
    // The import map already resolves each chunk to its versioned URL.
    modulePreload: false,
    manifest: 'manifest.json',
    emptyOutDir: !isWatch,
    rolldownOptions: {
      output: {
        // SCSS-only entries still emit a JS stub; give it a distinct name so it never collides.
        entryFileNames: (chunk) =>
          /\.s?css$/.test(chunk.facadeModuleId ?? '') ? '[name].style-entry.js' : '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name][extname]',
      },
    },
  },
  plugins: [
    shopify({
      themeRoot: './',
      sourceCodeDir: 'frontend',
      entrypointsDir: 'frontend/entrypoints',
      // One CSS file per section/component, loaded only where it is rendered.
      additionalEntrypoints: ['frontend/styles/sections/[^_]*.scss', 'frontend/styles/components/[^_]*.scss'],
      snippetFile: 'vite-tag.liquid',
      versionNumbers: true,
    }),
    importMaps({ bareModules: { defaultGroup: 'theme' } }),
  ],
});
