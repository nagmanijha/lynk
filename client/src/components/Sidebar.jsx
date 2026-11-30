import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import './Sidebar.css';

export default function Sidebar({
  rooms,
  activeRoom,
  onSelectRoom,
  onCreateRoom,
  onLeaveRoom,
  unreadCounts = {},
}) {
  const { user, logout } = useAuth();
  const { onlineUsers, connected } = useSocket();
  const [showUsers, setShowUsers] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelectRoom = (room) => {
    onSelectRoom(room);
    setMobileOpen(false);
  };

  const handleCreateRoom = () => {
    onCreateRoom();
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile hamburger toggle (<768px) */}
      <button
        type="button"
        className={`sidebar-mobile-toggle ${mobileOpen ? 'is-open' : ''}`}
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-label={mobileOpen ? 'Close sidebar' : 'Open sidebar'}
        aria-expanded={mobileOpen}
        aria-controls="lynk-sidebar"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {mobileOpen ? (
            <>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </>
          ) : (
            <>
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </>
          )}
        </svg>
      </button>

      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="lynk-sidebar"
        className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Workspace navigation"
      >
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
              <rect width="32" height="32" rx="6" fill="var(--accent)" />
              <path
                d="M11 8.5V22.5H21.5"
                stroke="#FFFFFF"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="21.5" cy="10.5" r="2" fill="var(--accent-read, #38BDF8)" />
            </svg>
          </div>
          <span className="sidebar-brand-name">Lynk</span>
          <span
            className={`sidebar-connection ${connected ? 'online' : 'offline'}`}
            title={connected ? 'Connected' : 'Disconnected'}
            aria-label={connected ? 'Connected' : 'Disconnected'}
          />
        </div>

        {/* Tabs */}
        <div className="sidebar-tabs" role="tablist" aria-label="Sidebar views">
          <button
            type="button"
            role="tab"
            aria-selected={!showUsers}
            className={`sidebar-tab ${!showUsers ? 'active' : ''}`}
            onClick={() => setShowUsers(false)}
          >
            <span>Rooms</span>
            <span className="sidebar-tab-count">{rooms.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={showUsers}
            className={`sidebar-tab ${showUsers ? 'active' : ''}`}
            onClick={() => setShowUsers(true)}
          >
            <span className="sidebar-tab-dot" aria-hidden="true" />
            <span>Online</span>
            <span className="sidebar-tab-count">{onlineUsers.length}</span>
          </button>
        </div>

        {/* Content */}
        <div className="sidebar-content">
          {!showUsers ? (
            <>
              <button
                type="button"
                className="sidebar-create-btn"
                onClick={handleCreateRoom}
              >
                <span className="plus-icon" aria-hidden="true">+</span>
                <span>New Room</span>
              </button>

              <div className="sidebar-section-label">Channels</div>

              <ul className="sidebar-room-list">
                {rooms.map((room) => {
                  const roomId = room.id || room._id;
                  const activeId = activeRoom?.id || activeRoom?._id;
                  const isActive = activeId === roomId;
                  const unreadCount = Number(
                    unreadCounts?.[roomId] ?? room.unreadCount ?? 0,
                  );

                  return (
                    <li
                      key={roomId}
                      className={`sidebar-room-item ${isActive ? 'active' : ''} ${
                        unreadCount > 0 && !isActive ? 'has-unread' : ''
                      }`}
                      onClick={() => handleSelectRoom(room)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectRoom(room);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <span className="room-active-bar" aria-hidden="true" />
                      <span className="room-hash" aria-hidden="true">#</span>
                      <span className="room-name">{room.name}</span>
                      {unreadCount > 0 && !isActive && (
                        <span
                          className="room-unread-badge"
                          aria-label={`${unreadCount} unread messages`}
                        >
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                      {isActive && (
                        <button
                          type="button"
                          className="room-leave-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLeaveRoom(roomId);
                          }}
                          title="Leave room"
                          aria-label={`Leave ${room.name}`}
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
            <>
              <div className="sidebar-section-label">
                Online Members ({onlineUsers.length})
              </div>
              <ul className="sidebar-user-list">
                {onlineUsers.map((u) => {
                  const uid = u.userId || u.id || u._id;
                  const myId = user?.id || user?._id;
                  const isMe = uid === myId;
                  return (
                    <li
                      key={uid}
                      className={`sidebar-user-item ${isMe ? 'is-self' : ''}`}
                    >
                      <span className="user-presence online" aria-hidden="true" />
                      <span className="user-name">{u.username}</span>
                      {isMe && <span className="user-you">(you)</span>}
                    </li>
                  );
                })}
                {onlineUsers.length === 0 && (
                  <li className="sidebar-empty">Nobody online</li>
                )}
              </ul>
            </>
          )}
        </div>

        {/* Footer — user info */}
        <div className="sidebar-footer">
          <div className="sidebar-user-info">
            <div className="sidebar-avatar">
              {user?.username?.charAt(0).toUpperCase() || '?'}
              <span
                className={`sidebar-avatar-status ${connected ? 'online' : 'offline'}`}
                aria-hidden="true"
              />
            </div>
            <div className="sidebar-user-meta">
              <span className="sidebar-username">{user?.username}</span>
              <span className="sidebar-user-status-text">
                {connected ? 'Active' : 'Reconnecting'}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-logout"
            onClick={logout}
            title="Logout"
            aria-label="Logout"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>
    </>
  );
}
