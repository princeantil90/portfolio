import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Separate from vite.config.js so unit tests don't boot the React Router / Cloudflare plugins.
export default defineConfig({
  plugins: [tsconfigPaths()],
  // Section components import 3D models and media; tests only need their URLs.
  assetsInclude: ['**/*.glb', '**/*.hdr', '**/*.mp4'],
  esbuild: { jsx: 'automatic' },
  test: {
    include: ['tests/unit/**/*.test.{js,jsx}'],
    environment: 'node',
  },
});
