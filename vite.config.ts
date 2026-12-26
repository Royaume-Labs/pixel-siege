import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { gameApi } from './server/vite-game-api.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    gameApi(),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts', 'scripts/**/*.test.ts'],
    passWithNoTests: true,
  },
})
