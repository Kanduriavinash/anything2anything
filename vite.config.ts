import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('pdf-lib') || id.includes('pdfjs-dist')) return 'pdf';
          if (id.includes('jszip')) return 'archive';
          if (id.includes('qrcode') || id.includes('jsqr') || id.includes('jsbarcode')) return 'qr';
          if (id.includes('marked') || id.includes('dompurify') || id.includes('js-yaml')) return 'text';
          return undefined;
        },
      },
    },
  },
})
