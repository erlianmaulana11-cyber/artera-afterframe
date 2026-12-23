import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import { handleTmdb, type Env } from './api/tmdb.ts';

/** Menjalankan /api/tmdb saat di komputer. Token dibaca dari .env.local dan tidak dikirim ke browser. */
function tmdbApi(env: Env): Plugin {
  const handler: Connect.NextHandleFunction = async (req, res) => {
    const url = new URL(req.originalUrl ?? '/', 'http://localhost');
    const { status, body } = await handleTmdb(url, req.headers.authorization ?? null, env);
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'private, no-store' });
    res.end(JSON.stringify(body));
  };
  return {
    name: 'tmdb-api',
    configureServer: (server) => { server.middlewares.use('/api/tmdb', handler); },
    configurePreviewServer: (server) => { server.middlewares.use('/api/tmdb', handler); },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), tmdbApi(loadEnv(mode, '.', ''))],
}));
