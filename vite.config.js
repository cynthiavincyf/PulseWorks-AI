
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(({ mode }) => {
  const { VITE_API_URL } = loadEnv(mode, process.cwd(), '')
  if (mode === 'production') {
    if (!VITE_API_URL) {
      throw new Error('Production builds require VITE_API_URL to target the deployed backend.')
    }

    const apiUrl = new URL(VITE_API_URL)
    if (apiUrl.protocol !== 'https:' || apiUrl.pathname.replace(/\/+$/, '') !== '/api') {
      throw new Error('Production VITE_API_URL must be an HTTPS backend URL ending in /api.')
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }
})
