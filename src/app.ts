import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { initDatabase } from './config/database';
import routes from './routes';
import './models' // Must be first to register Sequelize associations
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/logger';
import { setupSocketHandlers } from './socket/handler';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

// Middleware
app.use(cors({ origin: config.cors.origin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(requestLogger);

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  message: { message: '请求过于频繁，请稍后再试' },
});
app.use('/api', limiter);

const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  message: { message: '登录尝试过于频繁，请稍后重试' },
});
app.use('/api/auth/login', authLimiter);

// Routes
app.use('/api', routes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use(errorHandler);

// WebSocket
setupSocketHandlers(io);
app.set('io', io);

// Start server
async function start(): Promise<void> {
  await initDatabase();

  // Clean stale room memberships from previous server run
  const { UserRoom, PetStatus } = require('./models');
  await UserRoom.update({ leftAt: new Date() }, { where: { leftAt: null } });
  await PetStatus.update({ status: 'slacking', roomId: null }, { where: {} });
  console.log('[Server] Cleaned stale connections from previous run.');

  httpServer.listen(config.port, () => {
    console.log(`[Server] Running on http://localhost:${config.port}`);
    console.log(`[Server] Environment: ${config.nodeEnv}`);
  });
}

start().catch(console.error);

export default app;
