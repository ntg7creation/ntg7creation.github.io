import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ command }) => ({
  plugins: [vue()],
  resolve: {
    alias: command === 'serve' ? [
      { find: /^vue$/, replacement: fileURLToPath(new URL('./src/vue-runtime.js', import.meta.url)) },
    ] : [],
  },
  envDir: false,
  envPrefix: [],
  define: {
    'import.meta.env.VERCEL_PRODUCTION': JSON.stringify(process.env.VERCEL_ENV === 'production'),
  },
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  preview: { host: '127.0.0.1', port: 4180, strictPort: true },
}))
