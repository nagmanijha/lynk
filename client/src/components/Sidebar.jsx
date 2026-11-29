import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import './Sidebar.css';

export default function Sidebar({ rooms, activeRoom, onSelectRoom, onCreateRoom, onLeaveRoom }) {
  const { user, logout } = useAuth();
  const { onlineUsers, connected } = useSocket();
  const [showUsers, setShowUsers] = useState(false);

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <svg viewBox="0 0 32 32" width="28" height="28">
            <rect width="32" height="32" rx="8" fill="var(--accent)" />
            <text x="50%" y="55%" dominantBaseline="middle" textAnchor="middle"
              fontFamily="Arial,sans-serif" fontWeight="bold" fontSize="17" fill="#fff">L</text>
          </svg>
        </div>
        <span className="sidebar-brand-name">Lynk</span>
        <span className={`sidebar-connection ${connected ? 'online' : 'offline'}`}
              title={connected ? 'Connected' : 'Disconnected'} />
      </div>

      {/* Tabs */}
      <div className="sidebar-tabs">
        <button className={`sidebar-tab ${!showUsers ? 'active' : ''}`} onClick={() => setShowUsers(false)}>
          Rooms
        </button>
        <button className={`sidebar-tab ${showUsers ? 'active' : ''}`} onClick={() => setShowUsers(true)}>
          Online ({onlineUsers.length})
        </button>
      </div>

      {/* Content */}
      <div className="sidebar-content">
        {!showUsers ? (
          <>
            <button className="sidebar-create-btn" onClick={onCreateRoom}>
              <span className="plus-icon">+</span> New Room
            </button>
            <ul className="sidebar-room-list">
              {rooms.map((room) => {
                const roomId = room.id || room._id;
                const activeId = activeRoom?.id || activeRoom?._id;
                return (
                <li
                  key={roomId}
                  className={`sidebar-room-item ${activeId === roomId ? 'active' : ''}`}
                  onClick={() => onSelectRoom(room)}
                >
                  <span className="room-hash">#</span>
                  <span className="room-name">{room.name}</span>
                  {activeId === roomId && (
                    <button
                      className="room-leave-btn"
                      onClick={(e) => { e.stopPropagation(); onLeaveRoom(roomId); }}
                      title="Leave room"
                    >
                      ×
                    </button>
                  )}
                </li>
                );
              })}
              {rooms.length === 0 && (
                <li className="sidebar-empty">No rooms yet. Create one!</li>
              )}
            </ul>
          </>
        ) : (
          <ul className="sidebar-user-list">
            {onlineUsers.map((u) => {
              const uid = u.userId || u.id || u._id;
              const myId = user?.id || user?._id;
              return (
              <li key={uid} className="sidebar-user-item">
                <span className="user-presence online" />
                <span className="user-name">{u.username}</span>
                {uid === myId && <span className="user-you">(you)</span>}
              </li>
              );
            })}
            {onlineUsers.length === 0 && (
              <li className="sidebar-empty">Nobody online</li>
            )}
          </ul>
        )}
      </div>

      {/* Footer — user info */}
      <div className="sidebar-footer">
        <div className="sidebar-user-info">
          <div className="sidebar-avatar">
            {user?.username?.charAt(0).toUpperCase() || '?'}
          </div>
          <span className="sidebar-username">{user?.username}</span>
        </div>
        <button className="sidebar-logout" onClick={logout} title="Logout">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
