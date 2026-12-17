import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

const stub = fileURLToPath(new URL('./tests/stubs/i18n.ts', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: {
    // The i18n module is owned by another agent; tests use a deterministic stub.
    alias: [{ find: /^\.\.\/i18n$/, replacement: stub }],
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/results/**/*.spec.ts'],
    restoreMocks: true,
  },
})
