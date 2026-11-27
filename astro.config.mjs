// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const context = process.env.CONTEXT;
const configuredUrl = process.env.SITE_URL?.trim() || (context === 'production' ? process.env.URL?.trim() : undefined);
const productionUrl = (!context || context === 'production') && configuredUrl ? new URL(configuredUrl) : undefined;
if (productionUrl && (
  !['https:', 'http:'].includes(productionUrl.protocol) || productionUrl.pathname !== '/' ||
  productionUrl.username || productionUrl.password || productionUrl.search || productionUrl.hash
)) {
  throw new Error('SITE_URL must be a site origin such as https://example.com.');
}

export default defineConfig({
  site: productionUrl?.origin,
  integrations: productionUrl ? [sitemap()] : [],
});
