import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps the built app working on any static host, including a GitHub Pages repo path.
export default defineConfig({
  plugins: [react()],
  base: './',
});
