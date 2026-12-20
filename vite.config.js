import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths: the same build works at the domain root (container)
  // and under a sub-path such as https://<user>.github.io/markdown-tool/ (GitHub Pages).
  base: './',
  build: {
    // html2pdf.js is large but only loaded on demand when exporting a PDF
    chunkSizeWarningLimit: 1200,
  },
});
