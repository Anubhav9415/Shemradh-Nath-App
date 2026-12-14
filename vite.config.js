import crypto from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function createImageKitAuthPayload(privateKey) {
  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 1800;
  const signature = crypto
    .createHmac('sha1', privateKey)
    .update(token + expire)
    .digest('hex');
  return { token, expire, signature };
}

function imagekitAuthPlugin() {
  let activeMode = 'development';
  return {
    name: 'imagekit-auth-middleware',
    configResolved(config) {
      activeMode = config.mode;
    },
    configureServer(server) {
      server.middlewares.use('/api/imagekit-auth', (req, res) => {
        const env = loadEnv(activeMode, process.cwd(), '');
        const privateKey = (env.IMAGEKIT_PRIVATE_KEY || '').trim();
        res.setHeader('Content-Type', 'application/json');
        if (!privateKey || privateKey.startsWith('your_') || privateKey.includes('*')) {
          res.statusCode = 500;
          res.end(
            JSON.stringify({
              error: 'Paste the full unmasked IMAGEKIT_PRIVATE_KEY in .env (no asterisks *).',
            })
          );
          return;
        }
        res.statusCode = 200;
        res.end(JSON.stringify(createImageKitAuthPayload(privateKey)));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), imagekitAuthPlugin()],
  server: {
    port: 5173,
    open: true,
  },
});
