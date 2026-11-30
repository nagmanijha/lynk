import { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Message from './Message.jsx';
import SearchBar from './SearchBar.jsx';
import './ChatWindow.css';

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🎉', '🚀', '👀', '🔥', '✨'];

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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef(null);
  const listRef = useRef(null);
  const textareaRef = useRef(null);
  const headerRef = useRef(null);
  const [isNearBottom, setIsNearBottom] = useState(true);

  /* Auto-scroll to bottom */
  useEffect(() => {
    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isNearBottom]);

  /* Auto-resize composer textarea */
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  /* Reset emoji popover when switching rooms */
  useEffect(() => {
    setShowEmojiPicker(false);
  }, [room]);

  /* Cmd/Ctrl+K shortcut to focus message search */
  useEffect(() => {
    if (!room) return;
    const handleGlobalKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const headerEl = headerRef.current;
        if (!headerEl) return;
        const searchInput = headerEl.querySelector('.search-input');
        if (searchInput) {
          searchInput.focus();
        } else {
          headerEl.querySelector('.search-toggle')?.click();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [room]);

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const threshold = 120;
    setIsNearBottom(el.scrollHeight - el.scrollTop - el.clientHeight < threshold);
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setIsNearBottom(true);
  }, []);

  /* Send message */
  const handleSend = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !room) return;
    onSendMessage(text);
    setInput('');
    setShowEmojiPicker(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  /* Typing indicator debounce */
  const handleInputChange = (e) => {
    setInput(e.target.value);
    // Typing events are handled by the parent; we emit via socket in Chat.jsx
  };

  const handleComposerKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    } else if (e.key === 'Escape' && showEmojiPicker) {
      setShowEmojiPicker(false);
    }
  };

  /* Wrap selected text or insert markdown delimiters */
  const applyFormat = (prefix, suffix = prefix) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const selected = input.slice(start, end);
    const nextValue =
      input.slice(0, start) + prefix + selected + suffix + input.slice(end);
    setInput(nextValue);

    requestAnimationFrame(() => {
      el.focus();
      if (selected) {
        el.setSelectionRange(
          start + prefix.length,
          start + prefix.length + selected.length,
        );
      } else {
        const cursor = start + prefix.length;
        el.setSelectionRange(cursor, cursor);
      }
    });
  };

  /* Insert emoji at current caret position */
  const insertEmoji = (emoji) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? input.length;
    const end = el?.selectionEnd ?? input.length;
    const nextValue = input.slice(0, start) + emoji + input.slice(end);
    setInput(nextValue);
    setShowEmojiPicker(false);

    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const cursor = start + emoji.length;
      el.setSelectionRange(cursor, cursor);
    });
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
          <div className="empty-icon" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path
                d="M10 7V23H22"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15 7V18H22"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h2>Welcome to Lynk</h2>
          <p>Select a room from the sidebar or create a new one to start chatting.</p>
          <div className="empty-hints">
            <span className="empty-hint-chip">
              <kbd>⌘K</kbd> Quick search
            </span>
            <span className="empty-hint-chip">
              <kbd>Enter</kbd> Send message
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-window">
      {/* Header */}
      <header className="chat-header" ref={headerRef}>
        <div className="chat-header-info">
          <span className="chat-room-hash" aria-hidden="true">#</span>
          <h2 className="chat-room-name">{room.name}</h2>
          {room.description && (
            <span className="chat-room-desc">{room.description}</span>
          )}
          {searchTerm && (
            <span className="chat-search-count">
              {filteredMessages.length}{' '}
              {filteredMessages.length === 1 ? 'result' : 'results'}
            </span>
          )}
        </div>

        <div className="chat-header-actions">
          <div className="chat-search-wrapper">
            <SearchBar value={searchTerm} onChange={onSearchChange} />
            {!searchTerm && (
              <kbd className="chat-kbd-badge" title="Search messages (Cmd/Ctrl + K)">
                ⌘K
              </kbd>
            )}
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="chat-messages-container">
        <div className="chat-messages" ref={listRef} onScroll={handleScroll}>
          {filteredMessages.length === 0 && (
            <div className="chat-no-messages">
              <div className="chat-no-messages-icon" aria-hidden="true">
                {searchTerm ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                )}
              </div>
              <p>
                {searchTerm
                  ? 'No messages match your search.'
                  : 'No messages yet. Say something!'}
              </p>
            </div>
          )}

          {filteredMessages.map((msg) => {
            const senderId =
              msg.senderId ||
              (typeof msg.sender === 'object' ? msg.sender?.id || msg.sender?._id : msg.sender);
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

        {!isNearBottom && filteredMessages.length > 0 && (
          <button
            type="button"
            className="chat-scroll-bottom-btn"
            onClick={scrollToBottom}
            aria-label="Scroll to latest messages"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
            <span>Jump to latest</span>
          </button>
        )}
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="chat-typing" role="status" aria-live="polite">
          <span className="typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="chat-typing-text">
            {typingUsers.length === 1
              ? `${typingUsers[0]} is typing...`
              : `${typingUsers.slice(0, 2).join(', ')}${
                  typingUsers.length > 2 ? ` and ${typingUsers.length - 2} more` : ''
                } are typing...`}
          </span>
        </div>
      )}

      {/* Composer */}
      <form className="chat-input-bar chat-composer" onSubmit={handleSend}>
        <div className="chat-composer-surface">
          <textarea
            ref={textareaRef}
            className="chat-input chat-composer-textarea"
            rows={1}
            placeholder={`Message #${room.name}`}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleComposerKeyDown}
            aria-label={`Message #${room.name}`}
            autoFocus
          />

          <div className="chat-composer-toolbar">
            <div className="chat-composer-tools">
              <button
                type="button"
                className="composer-tool-btn"
                onClick={() => applyFormat('**')}
                title="Bold"
                aria-label="Bold"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
                  <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
                </svg>
              </button>

              <button
                type="button"
                className="composer-tool-btn"
                onClick={() => applyFormat('*')}
                title="Italic"
                aria-label="Italic"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="4" x2="10" y2="4" />
                  <line x1="14" y1="20" x2="5" y2="20" />
                  <line x1="15" y1="4" x2="9" y2="20" />
                </svg>
              </button>

              <button
                type="button"
                className="composer-tool-btn"
                onClick={() => applyFormat('`')}
                title="Inline code"
                aria-label="Inline code"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
              </button>

              <span className="composer-tool-divider" aria-hidden="true" />

              <button
                type="button"
                className="composer-tool-btn"
                onClick={() => textareaRef.current?.focus()}
                title="Attach file"
                aria-label="Attach file"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
              </button>

              <div className="composer-emoji-wrap">
                <button
                  type="button"
                  className={`composer-tool-btn ${showEmojiPicker ? 'active' : ''}`}
                  onClick={() => setShowEmojiPicker((prev) => !prev)}
                  title="Insert emoji"
                  aria-label="Insert emoji"
                  aria-expanded={showEmojiPicker}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                    <line x1="9" y1="9" x2="9.01" y2="9" />
                    <line x1="15" y1="9" x2="15.01" y2="9" />
                  </svg>
                </button>

                {showEmojiPicker && (
                  <div className="composer-emoji-popover" role="menu" aria-label="Quick emojis">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        className="composer-emoji-option"
                        onClick={() => insertEmoji(emoji)}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="chat-composer-actions">
              <div className="chat-composer-hints">
                <span className="composer-kbd-hint">
                  <kbd>Enter</kbd> send
                </span>
                <span className="composer-kbd-hint">
                  <kbd>Shift</kbd>+<kbd>Enter</kbd> newline
                </span>
              </div>

              <button
                type="submit"
                className="chat-send-btn"
                disabled={!input.trim()}
                title="Send message"
                aria-label="Send message"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
