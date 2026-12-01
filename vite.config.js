import { defineConfig } from 'vite';

// base relativa: funciona em qualquer subcaminho do GitHub Pages sem cravar o nome do repositório.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2000, // o Phaser sozinho passa do limite padrão
  },
});
