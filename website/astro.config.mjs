import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { fileURLToPath } from 'node:url';

const preview = process.env.YIDA_BUILD_MODE === 'preview';


export default defineConfig({
  integrations: [react()],
  output: 'static',
  vite: { define: { 'import.meta.env.PUBLIC_LOCAL_DESK': JSON.stringify(preview) }, resolve: { alias: { '@yida/home': fileURLToPath(new URL('./src/views/LearningDesk.astro', import.meta.url)) } } },
  outDir: preview ? './.preview' : './dist',
  base: preview ? '/' : process.env.YIDA_BASE_PATH || '/',
  site: process.env.YIDA_SITE_URL || undefined,
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
