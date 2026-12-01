import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const isProfiling = mode === 'profiling';

  return {
    plugins: [react()],

    resolve: {
      alias: isProfiling
        ? [
            {
              find: /^react-dom\/client$/,
              replacement: 'react-dom/profiling',
            },
          ]
        : [],
    },

    build: {
      outDir: isProfiling ? 'dist-profiling' : 'dist',
    },
  };
});