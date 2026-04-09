import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useSquadStore } from '@/store/squadStore';
import { useTaskStore } from '@/store/taskStore';

// ─── Singleton global — só cria uma conexão para toda a aplicação ─────────────
let _socket: Socket | null = null;

export function getSocket(): Socket | null {
  return _socket;
}

export const useSocket = () => {
  const { fetchSquads } = useSquadStore();
  const { fetchTasks } = useTaskStore();

  useEffect(() => {
    // Evitar criar múltiplas conexões
    if (_socket && (_socket.connected || _socket.connecting)) return;

    const socketUrl =
      process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

    _socket = io(socketUrl, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling'],
    });

    _socket.on('connect', () => console.log('✅ WebSocket conectado:', _socket?.id));
    _socket.on('disconnect', () => console.log('❌ WebSocket desconectado'));

    _socket.on('squad:created', () => fetchSquads());
    _socket.on('squad:updated', () => fetchSquads());
    _socket.on('task:created', () => fetchTasks());
    _socket.on('task:updated', () => fetchTasks());

    // Sem cleanup — mantém o socket vivo como singleton durante toda a sessão
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { socket: _socket };
};
