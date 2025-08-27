import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { DataService } from './services/dataService';
import { createUserRoutes } from './routes/users';
import { createRoomRoutes } from './routes/rooms';
import { dbConnection } from './database/connection';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Initialize data service
const dataService = new DataService();

// Routes
app.use('/api/users', createUserRoutes(dataService));
app.use('/api/rooms', createRoomRoutes(dataService, io));

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('joinRoom', (roomKey: string) => {
    socket.join(roomKey);
    console.log(`Socket ${socket.id} joined room ${roomKey}`);
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Health check endpoint
app.get('/health', (_, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3001;

async function startServer(): Promise<http.Server> {
  try {
    // Connect to MongoDB before starting the server
    await dbConnection.connect();
    
    return new Promise((resolve) => {
      const serverInstance = server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        console.log('MongoDB connection established');
        resolve(serverInstance);
      });
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    throw error;
  }
}

// Graceful shutdown handler
process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, shutting down gracefully...');
  await dataService.dispose();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Received SIGINT, shutting down gracefully...');
  await dataService.dispose();
  process.exit(0);
});

// Only start server if this file is run directly
if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}

export { app, server, dataService, startServer };