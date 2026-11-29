import { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Message from './Message.jsx';
import SearchBar from './SearchBar.jsx';
import './ChatWindow.css';

export default function ChatWindow({
  room,
  messages,
  typingUsers,
  onSendMessage,
  searchTerm,
  onSearchChange,
}) {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const listRef = useRef(null);
  const [isNearBottom, setIsNearBottom] = useState(true);

  /* Auto-scroll to bottom */
  useEffect(() => {
    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isNearBottom]);

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const threshold = 120;
    setIsNearBottom(el.scrollHeight - el.scrollTop - el.clientHeight < threshold);
  }, []);

  /* Send message */
  const handleSend = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !room) return;
    onSendMessage(text);
    setInput('');
  };

  /* Typing indicator debounce */
  const handleInputChange = (e) => {
    setInput(e.target.value);
    // Typing events are handled by the parent; we emit via socket in Chat.jsx
  };

  /* Filter messages by search */
  const filteredMessages = searchTerm
    ? messages.filter((m) =>
        m.content.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    : messages;

  if (!room) {
    return (
      <div className="chat-window empty-state">
        <div className="empty-content">
          <div className="empty-icon">💬</div>
          <h2>Welcome to Lynk</h2>
          <p>Select a room from the sidebar or create a new one to start chatting.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-window">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-info">
          <span className="chat-room-hash">#</span>
          <h2 className="chat-room-name">{room.name}</h2>
        </div>
        <SearchBar value={searchTerm} onChange={onSearchChange} />
      </div>

      {/* Messages */}
      <div className="chat-messages" ref={listRef} onScroll={handleScroll}>
        {filteredMessages.length === 0 && (
          <div className="chat-no-messages">
            {searchTerm ? 'No messages match your search.' : 'No messages yet. Say something!'}
          </div>
        )}
        {filteredMessages.map((msg) => {
          const senderId = msg.senderId || (typeof msg.sender === 'object' ? msg.sender?.id || msg.sender?._id : msg.sender);
          const myId = user?.id || user?._id;
          return (
          <Message
            key={msg.id || msg._id || msg.tempId}
            message={msg}
            isOwn={senderId === myId}
            searchTerm={searchTerm}
          />
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="chat-typing">
          <span className="typing-dots">
            <span /><span /><span />
          </span>
          {typingUsers.length === 1
            ? `${typingUsers[0]} is typing...`
            : `${typingUsers.slice(0, 2).join(', ')}${typingUsers.length > 2 ? ` and ${typingUsers.length - 2} more` : ''} are typing...`}
        </div>
      )}

      {/* Input */}
      <form className="chat-input-bar" onSubmit={handleSend}>
        <input
          className="chat-input"
          type="text"
          placeholder={`Message #${room.name}`}
          value={input}
          onChange={handleInputChange}
          autoFocus
        />
        <button type="submit" className="chat-send-btn" disabled={!input.trim()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </form>
    </div>
  );
}
