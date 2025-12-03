import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    // other plugins
  ],
  server: {
    port: 5173,
    strictPort: true,
    hmr: {
      overlay: false, // Disable HMR overlay if it interferes with development
    },
  },
});
