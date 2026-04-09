import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server as IOServer } from 'socket.io';
import squadsRouter from './routes/squads';
import tasksRouter from './routes/tasks';
import skillsRouter from './routes/skills';
import templatesRouter from './routes/templates';
import authRouter from './routes/auth';
import usersRouter from './routes/users';
import ebooksRouter from './routes/ebooks';
import webhooksRouter from './routes/webhooks';
import { authenticateToken, optionalAuth } from './middleware/auth';
import { seedTemplates, seedUsers } from './lib/seed';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// Create HTTP server
const httpServer = createServer(app);

// Socket.io configuration
const io = new IOServer(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`✅ Cliente conectado: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`❌ Cliente desconectado: ${socket.id}`);
  });
});

// Middleware
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Attach io to app for use in routes
app.set('io', io);

// Routes
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    message: 'Backend rodando perfeitamente com WebSocket e Autenticação',
    timestamp: new Date().toISOString(),
    websocket: true,
    auth: true
  });
});

// Auth Routes (públicas)
app.use('/api/auth', authRouter);

// Protected Routes (requerem token)
app.use('/api/users', usersRouter);
app.use('/api/squads', optionalAuth, squadsRouter);
app.use('/api/tasks', optionalAuth, tasksRouter);
app.use('/api/skills', optionalAuth, skillsRouter);
app.use('/api/templates', optionalAuth, templatesRouter);
app.use('/api/ebooks', optionalAuth, ebooksRouter);
app.use('/api/webhooks', webhooksRouter); // sem auth — usa WEBHOOK_SECRET próprio

// Error handling
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Start server
httpServer.listen(PORT, async () => {
  console.log(`
🚀 ========================================
   Backend Criador de Ebooks RODANDO
🚀 ========================================
   
   📍 Local: http://localhost:${PORT}
   📡 API: http://localhost:${PORT}/api
   🔐 Auth: JWT (register/login disponível)
   🔌 WebSocket: ws://localhost:${PORT}
   🔗 CORS: ${CORS_ORIGIN}
   🌍 Ambiente: ${process.env.NODE_ENV || 'development'}
   
   ✅ Pronto para integração com dashboard!
   ✅ WebSocket disponível para real-time updates!
   ✅ Autenticação JWT configurada!
   
🚀 ========================================
  `);

  // Seed templates and users
  await seedTemplates();
  await seedUsers();
});

export { app, httpServer, io };
