import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // html2pdf.js is large but only loaded on demand when exporting a PDF
    chunkSizeWarningLimit: 1200,
  },
});
