import { formatTime } from '../utils/formatTime.js';
import './Message.css';

export default function Message({ message, isOwn, searchTerm }) {
  const { content, sender, senderName: rawSenderName, createdAt, status, readBy, deliveredTo } = message;
  const senderName = rawSenderName || (typeof sender === 'object' ? sender?.username : sender);

  const computedStatus =
    (Array.isArray(readBy) && readBy.length > 0) ? 'read'
      : (Array.isArray(deliveredTo) && deliveredTo.length > 0) ? 'delivered'
        : (status || 'sent');

  /* Highlight matching text */
  function renderContent() {
    if (!searchTerm) return content;
    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = content.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="msg-highlight">{part}</mark>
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
        return <span className="msg-status read" title="Read">✓✓</span>;
      case 'delivered':
        return <span className="msg-status delivered" title="Delivered">✓✓</span>;
      case 'sent':
      default:
        return <span className="msg-status sent" title="Sent">✓</span>;
    }
  }

  return (
    <div className={`message ${isOwn ? 'own' : 'other'}`}>
      {!isOwn && <div className="msg-sender">{senderName}</div>}
      <div className="msg-bubble">
        <span className="msg-text">{renderContent()}</span>
        <span className="msg-meta">
          <span className="msg-time">{formatTime(createdAt)}</span>
          {renderStatus()}
        </span>
      </div>
    </div>
  );
}
