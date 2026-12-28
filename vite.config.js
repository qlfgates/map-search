import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// 소스는 src/, 빌드 결과는 저장소 루트(index.html, assets/)에 둔다.
// GitHub Pages가 main 브랜치의 루트를 그대로 보여 주기 때문이다.
export default defineConfig({
  root: 'src',
  base: './',
  publicDir: false,
  plugins: [react()],
  build: {outDir: '..', emptyOutDir: false},
});
