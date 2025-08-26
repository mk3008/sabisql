import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Dynamic config loading for development
const loadDevConfig = () => {
  try {
    // Try to load config (safely handle missing files)
    const fs = require('fs');
    const configPaths = [
      resolve(__dirname, 'sabisql.config.json'),
      resolve(__dirname, 'config/local.json'),
      resolve(__dirname, 'config/default.json')
    ];
    
    for (const configPath of configPaths) {
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        console.log(`📄 Vite using config from: ${configPath}`);
        return config;
      }
    }
  } catch (error) {
    console.warn('⚠️  Could not load config file, using defaults');
  }
  
  // Fallback defaults
  return {
    server: { port: 3002, host: 'localhost' },
    frontend: { port: 3001, host: 'localhost' }
  };
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isDevelopment = mode === 'development';
  const devConfig = loadDevConfig();
  
  return {
    plugins: [react()],
    
    // Entry point configuration
    root: '.',
    publicDir: 'public',
    base: '/',
    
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
          drop_console: false, // 一時的に無効化 - console.logを保持
          drop_debugger: true,
        },
      },
    },

    // Development server configuration
    server: {
      port: process.env.SABISQL_FRONTEND_PORT 
        ? Number(process.env.SABISQL_FRONTEND_PORT) 
        : devConfig.frontend?.port || 3001,
      host: true,
      open: false, // Disable automatic browser opening to avoid VSCode confusion
      cors: true,
      // Proxy API requests to backend during development
      proxy: {
        '/api': {
          target: process.env.SABISQL_PROXY_TARGET || 
                  `http://${devConfig.server?.host || 'localhost'}:${devConfig.server?.port || 3002}`,
          changeOrigin: true,
          secure: false,
          configure: (proxy, _options) => {
            proxy.on('error', (err, _req, _res) => {
              console.log('🚨 API Proxy error:', err);
            });
            proxy.on('proxyReq', (_proxyReq, req, _res) => {
              // Only log non-health check requests to reduce noise
              if (!req.url?.includes('/api/health')) {
                console.log(`🔄 Proxying ${req.method} ${req.url} to backend`);
              }
            });
          },
        },
      },
    },

    // Preview server configuration (for production preview)
    preview: {
      port: process.env.SABISQL_FRONTEND_PORT 
        ? Number(process.env.SABISQL_FRONTEND_PORT) 
        : devConfig.frontend?.port || 3001,
      host: true,
      cors: true,
      proxy: {
        '/api': {
          target: process.env.SABISQL_PROXY_TARGET || 
                  `http://${devConfig.server?.host || 'localhost'}:${devConfig.server?.port || 3002}`,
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