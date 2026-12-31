import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` genera rutas relativas, de modo que el mismo build funciona
// tanto en local como en cualquier subruta de GitHub Pages
// (https://usuario.github.io/nombre-repositorio/).
export default defineConfig({
  plugins: [react()],
  base: './',
});
