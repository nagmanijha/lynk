import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { api } from '../utils/api.js';
import Sidebar from '../components/Sidebar.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import CreateRoomModal from '../components/CreateRoomModal.jsx';
import Toast from '../components/Toast.jsx';
import './Chat.css';

export default function Chat() {
  const { user } = useAuth();
  const { socket, connected, emit } = useSocket();

  /* State */
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);
  const activeRoomRef = useRef(null);
  activeRoomRef.current = activeRoom;

  /* ---- Load rooms ---- */
  useEffect(() => {
    api.get('/rooms')
      .then((res) => {
        const list = res.data || res.rooms || res;
        setRooms(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  }, []);

  /* ---- Load messages when room changes ---- */
  useEffect(() => {
    const roomId = activeRoom?.id || activeRoom?._id;
    if (!roomId) { setMessages([]); return; }
    api.get(`/rooms/${roomId}/messages`)
      .then((res) => {
        const payload = res.data || res;
        const msgs = payload.messages || (Array.isArray(payload) ? payload : []);
        setMessages(msgs);
      })
      .catch(() => setMessages([]));
  }, [activeRoom]);

  /* ---- Socket events ---- */
  useEffect(() => {
    if (!socket) return;

    const myId = user?.id || user?._id;

    const onNewMessage = (msg) => {
      const roomId = msg.roomId || msg.room;
      const activeId = activeRoomRef.current?.id || activeRoomRef.current?._id;
      if (roomId === activeId) {
        setMessages((prev) => {
          // Deduplicate if already added via ack or optimistic update
          const msgId = msg.id || msg._id;
          if (prev.some((m) => (m.id || m._id) === msgId)) return prev;
          return [...prev, msg];
        });
        if (msg.senderId !== myId) {
          emit('mark_read', { messageId: msg.id || msg._id, roomId });
        }
      } else if (roomId && msg.senderId !== myId) {
        setUnreadCounts((prev) => ({
          ...prev,
          [roomId]: (prev[roomId] || 0) + 1,
        }));
      }
    };

    const onOfflineMessages = (queued) => {
      if (!Array.isArray(queued) || queued.length === 0) return;
      const activeId = activeRoomRef.current?.id || activeRoomRef.current?._id;
      const forActive = queued.filter((m) => (m.roomId || m.room) === activeId);
      const forInactive = queued.filter((m) => {
        const rid = m.roomId || m.room;
        return rid && rid !== activeId && m.senderId !== myId;
      });

      if (forActive.length > 0) {
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id || m._id));
          const fresh = forActive.filter((m) => !existingIds.has(m.id || m._id));
          return [...prev, ...fresh];
        });
        forActive.forEach((m) => {
          emit('mark_read', { messageId: m.id || m._id, roomId: activeId });
        });
      }

      if (forInactive.length > 0) {
        setUnreadCounts((prev) => {
          const next = { ...prev };
          forInactive.forEach((m) => {
            const rid = m.roomId || m.room;
            next[rid] = (next[rid] || 0) + 1;
          });
          return next;
        });
      }
    };

    const onMessageDelivered = ({ messageId, deliveredTo }) => {
      setMessages((prev) =>
        prev.map((m) => ((m.id || m._id) === messageId ? { ...m, deliveredTo } : m)),
      );
    };

    const onMessageRead = ({ messageId, readBy }) => {
      setMessages((prev) =>
        prev.map((m) => ((m.id || m._id) === messageId ? { ...m, readBy } : m)),
      );
    };

    const onTypingStart = ({ userId, username, roomId }) => {
      const activeId = activeRoomRef.current?.id || activeRoomRef.current?._id;
      if (roomId !== activeId || userId === myId) return;
      setTypingUsers((prev) => (prev.includes(username) ? prev : [...prev, username]));
    };

    const onTypingStop = ({ username, roomId }) => {
      const activeId = activeRoomRef.current?.id || activeRoomRef.current?._id;
      if (roomId !== activeId) return;
      setTypingUsers((prev) => prev.filter((u) => u !== username));
    };

    const onRoomCreated = (room) => {
      const roomId = room.id || room._id;
      setRooms((prev) => {
        if (prev.some((r) => (r.id || r._id) === roomId)) return prev;
        return [...prev, room];
      });
    };

    socket.on('new_message', onNewMessage);
    socket.on('offline_messages', onOfflineMessages);
    socket.on('message_delivered', onMessageDelivered);
    socket.on('message_read', onMessageRead);
    socket.on('typing_start', onTypingStart);
    socket.on('typing_stop', onTypingStop);
    socket.on('room_created', onRoomCreated);

    return () => {
      socket.off('new_message', onNewMessage);
      socket.off('offline_messages', onOfflineMessages);
      socket.off('message_delivered', onMessageDelivered);
      socket.off('message_read', onMessageRead);
      socket.off('typing_start', onTypingStart);
      socket.off('typing_stop', onTypingStop);
      socket.off('room_created', onRoomCreated);
    };
  }, [socket, user, emit]);

  /* ---- Close mobile sidebar on Escape ---- */
  useEffect(() => {
    if (!sidebarOpen) return;
    const handleEscape = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen]);

  /* ---- Room selection ---- */
  const handleSelectRoom = useCallback((room) => {
    const prevId = activeRoomRef.current?.id || activeRoomRef.current?._id;
    const nextId = room.id || room._id;
    if (prevId && prevId !== nextId) {
      emit('leave_room', { roomId: prevId });
    }
    setActiveRoom(room);
    setTypingUsers([]);
    setSearchTerm('');
    setSidebarOpen(false);
    setUnreadCounts((prev) => {
      if (!prev[nextId]) return prev;
      const next = { ...prev };
      delete next[nextId];
      return next;
    });
    emit('join_room', { roomId: nextId });
  }, [emit]);

  /* ---- Create room ---- */
  const handleCreateRoom = useCallback(async (name) => {
    const res = await api.post('/rooms', { name });
    const room = res.data || res.room || res;
    const roomId = room.id || room._id;
    setRooms((prev) => {
      if (prev.some((r) => (r.id || r._id) === roomId)) return prev;
      return [...prev, room];
    });
    handleSelectRoom(room);
  }, [handleSelectRoom]);

  /* ---- Leave room ---- */
  const handleLeaveRoom = useCallback((roomId) => {
    emit('leave_room', { roomId });
    setUnreadCounts((prev) => {
      if (!prev[roomId]) return prev;
      const next = { ...prev };
      delete next[roomId];
      return next;
    });
    if ((activeRoom?.id || activeRoom?._id) === roomId) {
      setActiveRoom(null);
      setMessages([]);
    }
  }, [emit, activeRoom]);

  /* ---- Send message ---- */
  const handleSendMessage = useCallback((content) => {
    const roomId = activeRoom?.id || activeRoom?._id;
    if (!roomId) return;

    emit('send_message', { roomId, content }, (ack) => {
      if (ack && !ack.success) {
        setToast({
          message: ack.retryAfterMs
            ? `Slow down! Try again in ${Math.ceil(ack.retryAfterMs / 1000)}s.`
            : ack.message || 'Failed to send message',
          type: 'error',
        });
      }
    });

    // Stop typing
    if (isTypingRef.current) {
      emit('typing_stop', { roomId });
      isTypingRef.current = false;
    }
    clearTimeout(typingTimerRef.current);
  }, [activeRoom, emit]);

  /* ---- Typing events (from ChatWindow input) ---- */
  useEffect(() => {
    const roomId = activeRoom?.id || activeRoom?._id;
    if (!roomId || !socket) return;

    const handleKeyDown = () => {
      if (!isTypingRef.current) {
        emit('typing_start', { roomId });
        isTypingRef.current = true;
      }
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        emit('typing_stop', { roomId });
        isTypingRef.current = false;
      }, 2000);
    };

    const inputEl = document.querySelector('.chat-input');
    if (inputEl) {
      inputEl.addEventListener('keydown', handleKeyDown);
      return () => inputEl.removeEventListener('keydown', handleKeyDown);
    }
  }, [activeRoom, socket, emit]);

  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  return (
    <div className={`app-container${sidebarOpen ? ' sidebar-open' : ''}`}>
      {/* Offline banner */}
      {!connected && (
        <div className="offline-banner" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span>Reconnecting...</span>
        </div>
      )}

      {/* Mobile sidebar toggle (<768px) */}
      <button
        type="button"
        className="mobile-sidebar-toggle"
        onClick={handleToggleSidebar}
        aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        aria-expanded={sidebarOpen}
      >
        {sidebarOpen ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        )}
      </button>

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={handleCloseSidebar}
          aria-hidden="true"
        />
      )}

      <Sidebar
        rooms={rooms}
        activeRoom={activeRoom}
        onSelectRoom={handleSelectRoom}
        onCreateRoom={() => setShowCreateModal(true)}
        onLeaveRoom={handleLeaveRoom}
        unreadCounts={unreadCounts}
        isOpen={sidebarOpen}
        onClose={handleCloseSidebar}
      />

      <ChatWindow
        room={activeRoom}
        messages={messages}
        typingUsers={typingUsers}
        onSendMessage={handleSendMessage}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onToggleSidebar={handleToggleSidebar}
        sidebarOpen={sidebarOpen}
      />

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRoom}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
