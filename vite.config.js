import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { portfolioPages } from './tools/portfolio-pages.js';

export default defineConfig({
  plugins: [react(), portfolioPages()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/motion/') || id.includes('node_modules/motion-dom/') || id.includes('node_modules/framer-motion/')) {
            return 'vendor-motion';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5199,
    strictPort: true,
    watch: {
      // Edits in this workspace are staged in a hidden "*.tmpdir" folder next
      // to the target file and then renamed into place. Chokidar dies with
      // EBUSY if it starts watching those staged files, which killed the dev
      // server twice; the generated folders below are never in the module
      // graph either, so watching them only causes reload churn.
      ignored: [
        '**/.*.tmpdir',
        '**/.*.tmpdir/**',
        '**/*.tmp',
        '**/.git/**',
        '**/node_modules/**',
        '**/dist/**',
        '**/.file-versions/**',
        '**/.od-frames/**',
        '**/.od-skills/**',
        '**/.dsh/**',
      ],
    },
  },
});
