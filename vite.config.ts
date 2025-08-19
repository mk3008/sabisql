import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const isDevelopment = mode === 'development';
  
  return {
    plugins: [react()],
    
    // Entry point configuration
    root: '.',
    publicDir: 'public',
    
    // Build configuration
    build: {
      outDir: 'dist/ui',
      emptyOutDir: true,
      sourcemap: isDevelopment,
      target: 'es2020',
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html')
        },
        output: {
          manualChunks: {
            // Monaco Editor separate chunk for better caching
            'monaco-editor': ['monaco-editor'],
            // React separate chunk
            'react-vendor': ['react', 'react-dom'],
          }
        }
      },
      // Optimize bundle size in production
      minify: isDevelopment ? false : 'terser',
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
      },
    },

    // Development server configuration
    server: {
      port: 3000,
      host: true,
      open: true,
      cors: true,
      // Proxy API requests to backend during development
      proxy: {
        '/api': {
          target: `http://localhost:${process.env.API_PORT || 3001}`,
          changeOrigin: true,
          secure: false,
          configure: (proxy, _options) => {
            proxy.on('error', (err, _req, _res) => {
              console.log('API Proxy error:', err);
            });
          },
        },
      },
    },

    // Preview server configuration (for production preview)
    preview: {
      port: 3001,
      host: true,
      cors: true,
      proxy: {
        '/api': {
          target: `http://localhost:${process.env.API_PORT || 3001}`,
          changeOrigin: true,
          secure: false,
        },
      },
    },

    // Path resolution
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@core': resolve(__dirname, 'src/core'),
        '@adapters': resolve(__dirname, 'src/adapters'),
        '@ui': resolve(__dirname, 'src/ui'),
        '@server': resolve(__dirname, 'src/server'),
        '@cli': resolve(__dirname, 'src/cli'),
      },
    },

    // Environment variables
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0'),
      __APP_NAME__: JSON.stringify('sabisql'),
      __DEV__: JSON.stringify(isDevelopment),
    },

    // Optimize dependencies
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'monaco-editor',
      ],
      exclude: [
        'rawsql-ts', // Keep rawsql-ts as external for backend compatibility
      ],
    },

    // CSS configuration
    css: {
      modules: {
        localsConvention: 'camelCaseOnly',
      },
      devSourcemap: isDevelopment,
    },

    // Worker configuration for Monaco Editor
    worker: {
      format: 'es',
    },
  };
});