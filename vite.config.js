import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// 소스는 src/에 있고, 빌드 결과는 dist/에 만들어진다(저장소에는 올리지 않는다).
export default defineConfig({
  root: 'src',
  base: './',
  publicDir: false,
  plugins: [react()],
  build: {outDir: '../dist', emptyOutDir: true},
});
