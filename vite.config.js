import { reactRouter } from '@react-router/dev/vite';
import { cloudflareDevProxy } from '@react-router/dev/vite/cloudflare';
import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig(({ isSsrBuild }) => ({
  assetsInclude: ['**/*.glb', '**/*.hdr', '**/*.glsl'],
  build: {
    assetsInlineLimit: 1024,
    cssMinify: true,
    // The worker bundle targets workerd; the client targets evergreen browsers.
    target: isSsrBuild ? 'es2022' : ['chrome111', 'edge111', 'firefox114', 'safari16.4'],
  },
  server: {
    port: 7777,
  },
  ssr: {
    resolve: {
      conditions: ['workerd', 'worker', 'browser'],
      externalConditions: ['workerd', 'worker'],
    },
  },
  plugins: [
    cloudflareDevProxy({ getLoadContext: ({ context }) => context }),
    reactRouter(),
    tsconfigPaths({ projects: ['./jsconfig.json'], loose: true }),
  ],
}));
