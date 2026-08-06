import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import { ENV } from './config/env';
import { queueService } from './queues/queue.service';

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join-room', (roomId: string) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

export const socketBroadcaster = {
  emitToRoom: (roomId: string, event: string, payload: any) => {
    io.to(roomId).emit(event, payload);
  },
};

server.listen(ENV.PORT, () => {
  queueService.init();
  console.log(`[DineMitras API] Server listening on port ${ENV.PORT}`);
});
