import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': '"production"'
  },
  build: {
    outDir: 'assets/bundle',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: 'src/main.tsx',
      name: 'MDGIApp',
      formats: ['iife'],
      fileName: () => 'mdgi-ui.js'
    },
    rollupOptions: {
      output: {
        assetFileNames: 'mdgi-ui.[ext]',
        inlineDynamicImports: true
      }
    }
  }
});
