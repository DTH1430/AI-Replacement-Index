import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { createApi } from './server/api';
import { createAnalyzer } from './server/gemini';

export default defineConfig(({ mode }) => {
  const configure = () => {
    const env = loadEnv(mode, '.', 'GEMINI_');
    return createApi(createAnalyzer(env.GEMINI_API_KEY, env.GEMINI_MODEL));
  };
  return {
    plugins: [
      react(), tailwindcss(),
      {
        name: 'analysis-api',
        configureServer(server) { server.middlewares.use(configure()); },
        configurePreviewServer(server) { server.middlewares.use(configure()); },
      },
    ],
    server: { hmr: process.env.DISABLE_HMR !== 'true' },
  };
});
