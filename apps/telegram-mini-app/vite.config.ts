import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode, isPreview }) => {
  const isTrainingLocal =
    command === 'serve' &&
    mode === 'training-local' &&
    !isPreview;

  return {
    plugins: [react()],

    // Локальное подключение тренировочного сервиса
    server: isTrainingLocal
      ? {
          host: '127.0.0.1',
          proxy: {
            '^/training-api(?:/|$)': {
              target: 'http://127.0.0.1:8080',
              changeOrigin: true,

              rewrite: (path) =>
                path.replace(/^\/training-api/, '/api'),

              headers: {
                'X-User-Id': '33333333-3333-4333-8333-333333333333',
              },
            },
          },
        }
      : undefined,

    test: {
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}'],
        reporter: ['text', 'html'],
      },
    },
  };
});