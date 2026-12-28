import { defineConfig } from 'vite'
import { resolve } from 'node:path'

// Separate HTML entry keeps the Three.js world out of the existing study graph.
export default defineConfig({
  build: { rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), world: resolve(import.meta.dirname, 'world.html') } } },
})
