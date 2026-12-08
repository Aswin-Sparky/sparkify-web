import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dns from 'node:dns'
import https from 'node:https'

// Force IPv4 lookup first to prevent Node.js IPv6 ETIMEDOUT AggregateError
dns.setDefaultResultOrder('ipv4first');

const ipv4Agent = new https.Agent({
  keepAlive: true,
  family: 4,
});

const apiProxyConfig = {
  '/api/jiosaavn': {
    target: 'https://www.jiosaavn.com',
    changeOrigin: true,
    secure: false,
    agent: ipv4Agent,
    timeout: 10000,
    rewrite: (path: string) => path.replace(/^\/api\/jiosaavn/, '/api.php'),
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)',
      Referer: 'https://www.jiosaavn.com/',
    },
    configure: (proxy: any) => {
      proxy.on('error', (err: any) => {
        console.warn('[proxy warning - jiosaavn]:', err.message);
      });
    },
  },
  '/api/youtube': {
    target: 'https://www.youtube.com',
    changeOrigin: true,
    secure: false,
    agent: ipv4Agent,
    timeout: 10000,
    rewrite: (path: string) => path.replace(/^\/api\/youtube/, '/youtubei/v1'),
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)',
      Referer: 'https://www.youtube.com/',
    },
    configure: (proxy: any) => {
      proxy.on('error', (err: any) => {
        console.warn('[proxy warning - youtube]:', err.message);
      });
    },
  },
  '/api/spotify-embed': {
    target: 'https://open.spotify.com',
    changeOrigin: true,
    secure: false,
    agent: ipv4Agent,
    timeout: 10000,
    rewrite: (path: string) => path.replace(/^\/api\/spotify-embed/, '/embed'),
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)',
      Referer: 'https://open.spotify.com/',
    },
    configure: (proxy: any) => {
      proxy.on('error', (err: any) => {
        console.warn('[proxy warning - spotify]:', err.message);
      });
    },
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'websparkify.aswinsparky.qzz.io'
    ],
    port: 5173,
    proxy: apiProxyConfig,
  },
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    allowedHosts: [
      'websparkify.aswinsparky.qzz.io',
    ],
    proxy: apiProxyConfig,
  },
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              test: /node_modules\/(react|react-dom|lucide-react|@react-oauth|glisse|crypto-js)/,
            },
          ],
        },
      },
    },
  },
})

