import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import shellPlugin from './shell-plugin.mjs';
import {readFileSync} from 'node:fs';
const companionVersion=JSON.parse(readFileSync(new URL('./companion/version.json',import.meta.url),'utf8')).version;

export default defineConfig({
  define: {__GC_SUPPORT_RELEASE__:JSON.stringify(companionVersion)},
  plugins: [react(), shellPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/auth': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
});
