import { fileURLToPath, URL } from "node:url"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vitest/config"
import { gameApi } from "./server/vite-game-api.ts"

export default defineConfig({
  plugins: [
    react(),
    gameApi(),
    tailwindcss(),
  ],
  resolve: {
    // Every import of `src/` goes through `@/`: `@/game/core/game` is `src/game/core/game.ts`.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  optimizeDeps: {
    // Without the entry, Vite scans every `*.html` under the workspace, `.claude/worktrees` included.
    entries: ["index.html"],
  },
  server: {
    port: 5183,
    strictPort: true,
    watch: {
      ignored: ["**/.claude/**", "**/.data/**", "**/dist/**"],
    },
  },
  build: {
    // three.js and the map are over the default limit alone.
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        // The libraries and the map change less often than the game: they stay in cache.
        codeSplitting: {
          groups: [
            // The map: its data, its drawing and its sound change together, and less often than the game.
            { name: "royaume", test: /game[\\/](world[\\/]royaume|render[\\/]royaume|systems[\\/]audio[\\/]royaume)[\\/]/ },
            { name: "three", test: /node_modules[\\/]three/ },
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "server/**/*.test.ts", "scripts/**/*.test.ts", "tools/**/*.test.ts"],
    passWithNoTests: true,
    // A machine at work can starve a suite for seconds: the whole of the
    // defaults stretches, the hot spots carry their own bigger ones.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    teardownTimeout: 60_000,
    // Starts a throwaway PostgreSQL for the tests of the server when none is named.
    globalSetup: ["vitest.global-setup.ts"],
  },
})
