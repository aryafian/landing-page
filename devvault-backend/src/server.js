require('dotenv').config();
const express = require('express');
const cors = require('cors');
const config = require('./config/env');

// Import routes
const authRoutes = require('./routes/auth');
const voucherRoutes = require('./routes/vouchers');
const cookieRoutes = require('./routes/cookies');
const quickAppRoutes = require('./routes/quickApps');

// Import middleware
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = config.port;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vouchers', voucherRoutes);
app.use('/api/cookies', cookieRoutes);
app.use('/api/quick-apps', quickAppRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ 
    status: 'online',
    message: 'DevVault Backend API is running!',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API info
app.get('/api', (req, res) => {
  res.json({
    name: 'DevVault API',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me (requires auth)'
      },
      vouchers: {
        verify: 'POST /api/vouchers/verify (requires auth)',
        generate: 'POST /api/vouchers/generate',
        check: 'GET /api/vouchers/check/:code',
        my: 'GET /api/vouchers/my (requires auth)'
      },
      cookies: {
        save: 'POST /api/cookies/:appId (requires auth)',
        get: 'GET /api/cookies/:appId (requires auth)',
        delete: 'DELETE /api/cookies/:appId (requires auth)',
        list: 'GET /api/cookies (requires auth)'
      },
      quickApps: {
        list: 'GET /api/quick-apps',
        get: 'GET /api/quick-apps/:id',
        create: 'POST /api/quick-apps'
      }
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found` 
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log('');
  console.log('═══════════════════════════════════════════════════════');
  console.log('🚀 DevVault Backend API');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`✅ Server running on: http://localhost:${PORT}`);
  console.log(`✅ Environment: ${config.nodeEnv}`);
  console.log(`✅ API docs: http://localhost:${PORT}/api`);
  console.log('═══════════════════════════════════════════════════════');
  console.log('');
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  process.exit(0);
});
