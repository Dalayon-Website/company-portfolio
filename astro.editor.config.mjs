// @ts-check
import node from '@astrojs/node';
import tina from '@tinacms/astro/integration';
import { tinaAdminDevRedirect } from '@tinacms/astro/vite';
import { defineConfig } from 'astro/config';
import sirv from 'sirv';
import { editorContentUpdates } from './src/editor/content-updates.mjs';

export default defineConfig({
  adapter: node({ mode: 'standalone' }),
  integrations: [
    tina(),
    {
      name: 'dalayon-editor-routes',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          injectRoute({ pattern: '/_cms/home', entrypoint: './src/editor/HomePreview.astro' });
          injectRoute({ pattern: '/_cms/header', entrypoint: './src/editor/HomePreview.astro' });
          injectRoute({ pattern: '/_cms/footer', entrypoint: './src/editor/HomePreview.astro' });
          injectRoute({ pattern: '/_cms/settings', entrypoint: './src/editor/SettingsPreview.astro' });
          injectRoute({ pattern: '/_cms/pages/[slug]', entrypoint: './src/editor/SitePagePreview.astro' });
          injectRoute({ pattern: '/_cms/work', entrypoint: './src/editor/WorkPreview.astro' });
          injectRoute({ pattern: '/_cms/page-options', entrypoint: './src/editor/page-options.ts' });
          injectRoute({ pattern: '/_cms/work/[...slug]', entrypoint: './src/editor/ProjectPreview.astro' });
          injectRoute({ pattern: '/_cms/blog/[...slug]', entrypoint: './src/editor/BlogPreview.astro' });
          injectRoute({ pattern: '/tina-island/[name]', entrypoint: './src/editor/island-route.ts' });
        },
      },
    },
  ],
  vite: {
    server: {
      // Tina writes content files in place. Wait for the write to finish before Astro reads them.
      watch: { awaitWriteFinish: { stabilityThreshold: 160, pollInterval: 25 } },
    },
    plugins: [
      tinaAdminDevRedirect(),
      editorContentUpdates(),
      {
        name: 'dalayon-editor-assets',
        configureServer(server) {
          const admin = server.config.root + '/.tina-local/admin';
          const assets = sirv(admin, { dev: true });
          // Let the Tina integration handle its bridge at /admin/bridge.js.
          server.middlewares.use('/admin', assets);
        },
      },
    ],
  },
});
