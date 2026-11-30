import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    /* The Firebase SDK is a lazily loaded chunk of ~800 kB; the app itself is ~200 kB. */
    chunkSizeWarningLimit: 900,
  },
})
