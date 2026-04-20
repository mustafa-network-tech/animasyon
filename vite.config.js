import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  /** dist’i dosyadan açınca / önizlemede mutlak /assets/ kırılmasın */
  base: './',
  /** galaxy-app.js kökte; public boş kaldı */
  publicDir: false,
  server: { open: true },
});
