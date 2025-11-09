import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const initializeSocket = (token: string) => {
  if (!socket || !socket.connected) {
    socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('✅ Socket.IO connected');
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket.IO disconnected');
    });

    socket.on('error', (error: any) => {
      console.error('Socket error:', error);
    });
  }

  return socket;
};

export const getSocket = (): Socket => {
  if (!socket) {
    throw new Error('Socket not initialized. Call initializeSocket first.');
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// Message events
export const sendMessage = (receiverId: string, message: string) => {
  const s = getSocket();
  s.emit('send-message', { receiverId, message });
};

export const onNewMessage = (callback: (data: any) => void) => {
  getSocket().on('new-message', callback);
};

export const onMessageSent = (callback: (data: any) => void) => {
  getSocket().on('message-sent', callback);
};

export const sendTyping = (receiverId: string) => {
  getSocket().emit('typing', { receiverId });
};

export const sendStopTyping = (receiverId: string) => {
  getSocket().emit('stop-typing', { receiverId });
};

export const onUserTyping = (callback: (data: any) => void) => {
  getSocket().on('user-typing', callback);
};

export const onUserStoppedTyping = (callback: (data: any) => void) => {
  getSocket().on('user-stopped-typing', callback);
};

export default {
  initializeSocket,
  getSocket,
  disconnectSocket,
  sendMessage,
  onNewMessage,
  onMessageSent,
  sendTyping,
  sendStopTyping,
  onUserTyping,
  onUserStoppedTyping
};
