import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../config.js';
import { useAuth } from './AuthContext.jsx';

const SocketContext = createContext(null);

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
}

export function SocketProvider({ children }) {
  const { token, logout } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return;

    const s = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('connect_error', (err) => {
      console.error('[socket] connect_error', err.message);
      if (err.message?.toLowerCase().includes('auth') || err.message?.toLowerCase().includes('token')) {
        logout();
      }
    });

    s.on('online_users', (users) => setOnlineUsers(Array.isArray(users) ? users : []));
    s.on('user_online', (user) => {
      const uid = user.userId || user.id || user._id;
      setOnlineUsers((prev) => {
        if (prev.some((u) => (u.userId || u.id || u._id) === uid)) return prev;
        return [...prev, { userId: uid, username: user.username }];
      });
    });
    s.on('user_offline', (payload) => {
      const uid = typeof payload === 'object' ? (payload.userId || payload.id || payload._id) : payload;
      setOnlineUsers((prev) => prev.filter((u) => (u.userId || u.id || u._id) !== uid));
    });

    socketRef.current = s;
    setSocket(s);

    return () => {
      s.removeAllListeners();
      s.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [token, logout]);

  const emit = useCallback((event, ...args) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, ...args);
    }
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected, onlineUsers, emit }}>
      {children}
    </SocketContext.Provider>
  );
}
