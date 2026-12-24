import path from 'node:path';
import { defineConfig } from 'vitest/config';

// .env.local의 DB와 저장소 값을 시험에서도 쓴다. 파일이 없으면 DB를 쓰는 시험은 건너뛴다.
try {
  process.loadEnvFile('.env.local');
} catch {
  // 값이 없는 환경(CI 등)에서는 그대로 둔다
}

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      // server-only는 서버 컴포넌트 밖에서 불러오면 일부러 오류를 낸다. 시험에서는 빈 모듈로 바꾼다
      'server-only': path.resolve(import.meta.dirname, 'src/test/empty.ts'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    testTimeout: 30000,
  },
});
