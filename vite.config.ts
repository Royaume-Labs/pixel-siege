import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { pruneBuild } from './server/vite-prune-build.ts'
import { gameApi } from './server/vite-game-api.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), gameApi(), pruneBuild()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
    passWithNoTests: true,
  },
})
