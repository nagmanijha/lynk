import { formatTime } from '../utils/formatTime.js';
import './Message.css';

const REACTION_EMOJIS = [
  { emoji: '👍', label: 'Thumbs up' },
  { emoji: '❤️', label: 'Heart' },
  { emoji: '😂', label: 'Laugh' },
];

export default function Message({ message, isOwn, searchTerm }) {
  const {
    content,
    sender,
    senderName: rawSenderName,
    createdAt,
    status,
    readBy,
    deliveredTo,
  } = message;
  const senderName =
    rawSenderName || (typeof sender === 'object' ? sender?.username : sender);
  const displayName = senderName || (isOwn ? 'You' : 'Unknown');
  const avatarInitial = displayName.trim().charAt(0).toUpperCase() || '?';
  const textContent = content ?? '';

  const computedStatus =
    Array.isArray(readBy) && readBy.length > 0
      ? 'read'
      : Array.isArray(deliveredTo) && deliveredTo.length > 0
        ? 'delivered'
        : status || 'sent';

  /* Highlight matching text */
  function renderContent() {
    if (!searchTerm) return textContent;
    const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = textContent.split(regex);
    return parts.map((part, i) =>
      i % 2 === 1 ? (
        <mark key={i} className="msg-highlight">
          {part}
        </mark>
      ) : (
        part
      ),
    );
  }

  /* Read receipt ticks */
  function renderStatus() {
    if (!isOwn) return null;
    switch (computedStatus) {
      case 'read':
        return (
          <span className="msg-status read" title="Read" aria-label="Read">
            ✓✓
          </span>
        );
      case 'delivered':
        return (
          <span
            className="msg-status delivered"
            title="Delivered"
            aria-label="Delivered"
          >
            ✓✓
          </span>
        );
      case 'sent':
      default:
        return (
          <span className="msg-status sent" title="Sent" aria-label="Sent">
            ✓
          </span>
        );
    }
  }

  const formattedTime = formatTime(createdAt);

  return (
    <div className={`message ${isOwn ? 'own' : 'other'}`}>
      <div className="msg-avatar" aria-hidden="true">
        {avatarInitial}
      </div>

      <div className="msg-main">
        <div className="msg-header">
          <span className="msg-sender">{displayName}</span>
          <span className="msg-meta">
            <span className="msg-time" title={formattedTime}>
              {formattedTime}
            </span>
            {renderStatus()}
          </span>
        </div>

        <div className="msg-bubble">
          <span className="msg-text">{renderContent()}</span>
        </div>
      </div>

      <div className="msg-reactions" aria-hidden="true">
        {REACTION_EMOJIS.map(({ emoji, label }) => (
          <button
            key={emoji}
            type="button"
            className="msg-reaction-btn"
            title={label}
            tabIndex={-1}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
