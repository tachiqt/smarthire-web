import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    include: ['__tests__/**/*.test.ts'],
    reporters: ['default', 'json'],
    outputFile: {
      json: './docs/vitest-results.json'
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'lib/auth-routing.ts',
        'lib/ranking-utils.ts',
        'lib/document-utils.ts',
        'lib/success-prediction-utils.ts',
        'lib/resume-skills.ts',
        'lib/media-url.ts',
        'lib/image-upload.ts',
        'lib/analytics-insights.ts',
        'lib/validations/**/*.ts',
        'types/scoring.types.ts'
      ]
    }
  },
  resolve: {
    alias: {
      '@': rootDir
    }
  }
});
