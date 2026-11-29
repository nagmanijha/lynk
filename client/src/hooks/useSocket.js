import { useEffect, useCallback, useRef } from 'react';
import { useSocket } from '../context/SocketContext.jsx';

/**
 * Custom hook for socket event subscription and helpers.
 *
 * @param {Object} handlers – map of event name → handler fn
 * @returns {{ emit, connected, onlineUsers }}
 */
export default function useSocketHook(handlers = {}) {
  const { socket, connected, onlineUsers, emit } = useSocket();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!socket) return;

    const entries = Object.entries(handlersRef.current);
    entries.forEach(([event, fn]) => socket.on(event, fn));

    return () => {
      entries.forEach(([event, fn]) => socket.off(event, fn));
    };
  }, [socket]);

  const joinRoom = useCallback((roomId) => emit('room:join', roomId), [emit]);
  const leaveRoom = useCallback((roomId) => emit('room:leave', roomId), [emit]);

  const sendMessage = useCallback(
    (roomId, content) => emit('message:send', { roomId, content }),
    [emit],
  );

  const startTyping = useCallback(
    (roomId) => emit('typing:start', roomId),
    [emit],
  );

  const stopTyping = useCallback(
    (roomId) => emit('typing:stop', roomId),
    [emit],
  );

  const markRead = useCallback(
    (messageId, roomId) => emit('message:read', { messageId, roomId }),
    [emit],
  );

  return {
    socket,
    connected,
    onlineUsers,
    emit,
    joinRoom,
    leaveRoom,
    sendMessage,
    startTyping,
    stopTyping,
    markRead,
  };
}
