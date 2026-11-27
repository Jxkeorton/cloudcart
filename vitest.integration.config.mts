import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Tests that use a real SQL Server. Run with `npm run test:integration` and a local database.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: { environment: 'node', include: ['tests/integration/**/*.test.ts'], testTimeout: 30_000, fileParallelism: false },
})
