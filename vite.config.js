import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 301 Permanent Redirects for local development testing
const dev301RedirectsPlugin = () => ({
  name: 'dev-301-redirects',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const parsedUrl = (req.url || '').split('?')[0].replace(/\/+$/, '') || '/';
      const query = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';

      const redirects = {
        '/Signup': '/signup',
        '/categories/skin-moisturizer': '/category/skin/skin-moisturizer',
        '/Products/category/skin-mask': '/category/skin/skin-mask',
        '/products/category/skin-mask': '/category/skin/skin-mask',
        '/categories/eyes': '/category/makeup/eyes',
        '/categories/skin-serums-and-essences-serum': '/category/skin/skin-serums-and-essences',
      };

      if (redirects[parsedUrl]) {
        res.writeHead(301, {
          Location: `${redirects[parsedUrl]}${query}`,
        });
        return res.end();
      }
      next();
    });
  },
});

// `npm run preview`: serve dist/seo-pages/<path>.html for a URL, like the
// rule in public/.htaccess does on Hostinger, to check the built head tags.
const previewSeoPagesPlugin = () => ({
  name: 'preview-seo-pages',
  configurePreviewServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const [pathname, query = ''] = (req.url || '/').split('?');
      if (/(^|&)page=/.test(query) || /\.[a-z0-9]+$/i.test(pathname)) return next();
      const { existsSync, readFileSync } = await import('node:fs');
      const { join } = await import('node:path');
      const rel = pathname === '/' ? 'index' : decodeURIComponent(pathname).replace(/^\/+|\/+$/g, '');
      if (rel.includes('..')) return next();
      const file = join(process.cwd(), 'dist', 'seo-pages', `${rel}.html`);
      if (!existsSync(file)) return next();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(readFileSync(file));
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), dev301RedirectsPlugin(), previewSeoPagesPlugin()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/admin': {
        target: 'http://localhost:5174',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})
