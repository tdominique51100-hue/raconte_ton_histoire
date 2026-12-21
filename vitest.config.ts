import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: { include: ['tests/**/*.test.{ts,tsx}'], environment: 'node', environmentMatchGlobs: [['tests/**/*.test.tsx', 'jsdom']], setupFiles: ['tests/setup.ts'] }
})
