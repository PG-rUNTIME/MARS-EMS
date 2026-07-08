import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      // Always inject a string — JSON.stringify(undefined) breaks replacement.
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY ?? ''),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'esnext',
    },
    server: {
      host: true,
      port: Number(env.VITE_DEV_PORT) || 5180,
      strictPort: true,
      // Django/Python and build output are not part of the Vite graph — ignore them so
      // editing backend files does not trigger full-page reloads of the React app.
      watch: {
        ignored: [
          '**/backend/**',
          '**/dist/**',
          '**/*.db',
          '**/.venv/**',
        ],
      },
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY || 'http://127.0.0.1:8001',
          changeOrigin: true,
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
