import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { SITE_NAME, SITE_TAGLINE } from './src/config/site.js';

// Swaps %SITE_NAME% / %SITE_TAGLINE% placeholders in index.html for the
// values in src/config/site.js, so the tab title stays in sync with the UI.
const siteNamePlugin = {
  name: 'site-name',
  transformIndexHtml: (html) =>
    html.replaceAll('%SITE_NAME%', SITE_NAME).replaceAll('%SITE_TAGLINE%', SITE_TAGLINE),
};

export default defineConfig({
  plugins: [react(), siteNamePlugin],
});
