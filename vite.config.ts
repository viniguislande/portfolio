import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { vitePrerenderPlugin } from 'vite-prerender-plugin'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

// https://vitejs.dev/config/
const require = createRequire(import.meta.url)
const hasMotionPlus =
  (() => {
    try {
      require.resolve('motion-plus')
      require.resolve('motion-plus-dom')
      return true
    } catch {
      return false
    }
  })()

export default defineConfig({
  plugins: [
    react(),
    vitePrerenderPlugin({
      renderTarget: '#root',
      prerenderScript: path.resolve(fileURLToPath(new URL('.', import.meta.url)), 'src/prerender.tsx'),
    }),
  ],
  resolve: {
    alias: hasMotionPlus
      ? {}
      : {
          'motion-plus': path.resolve(
            fileURLToPath(new URL('.', import.meta.url)),
            'src/shims/motion-plus.ts'
          ),
          'motion-plus-dom': path.resolve(
            fileURLToPath(new URL('.', import.meta.url)),
            'src/shims/motion-plus-dom.ts'
          ),
        },
  },
})
