import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;

// 两次构建：
//   默认模式 -> ESM（index + auto），供 npm 包 import 使用
//   iife 模式 -> 单文件 IIFE，供 <script src> 直接引入，加载即挂载
export default defineConfig(({ mode }) => ({
  build: {
    emptyOutDir: false,
    target: 'es2020',
    lib:
      mode === 'iife'
        ? {
            entry: resolve(root, 'src/iife.ts'),
            name: 'WebDesignBall',
            formats: ['iife'],
            fileName: () => 'web-design-ball.iife.js',
          }
        : {
            entry: {
              index: resolve(root, 'src/index.ts'),
              auto: resolve(root, 'src/auto.ts'),
            },
            formats: ['es'],
            fileName: (_format, entryName) => `${entryName}.js`,
          },
    rolldownOptions: {
      output: { chunkFileNames: 'chunks/[name]-[hash].js' },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
}));
