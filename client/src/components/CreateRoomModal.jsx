import { useState } from 'react';
import './CreateRoomModal.css';

const MAX_ROOM_NAME_LENGTH = 40;

export default function CreateRoomModal({ onClose, onCreate }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    try {
      await onCreate(trimmed);
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  const trimmedLength = name.length;
  const isNearLimit = trimmedLength >= MAX_ROOM_NAME_LENGTH - 6;
  const isAtLimit = trimmedLength >= MAX_ROOM_NAME_LENGTH;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-room-title"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-title-badge" aria-hidden="true">#</span>
            <div>
              <h3 id="create-room-title">Create a New Room</h3>
              <p className="modal-subtitle">Start a dedicated channel for your team</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close modal"
            disabled={loading}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M12 4L4 12M4 4L12 12"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="modal-label-row">
              <label htmlFor="room-name" className="modal-label">Room Name</label>
              <span
                className={`modal-char-count${isAtLimit ? ' at-limit' : isNearLimit ? ' near-limit' : ''}`}
                aria-live="polite"
              >
                {trimmedLength}/{MAX_ROOM_NAME_LENGTH}
              </span>
            </div>

            <div className={`modal-input-wrapper${error ? ' has-error' : ''}`}>
              <span className="modal-input-prefix" aria-hidden="true">#</span>
              <input
                id="room-name"
                className="modal-input"
                type="text"
                placeholder="e.g. general, random, project-x"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                maxLength={MAX_ROOM_NAME_LENGTH}
                disabled={loading}
              />
            </div>

            {error ? (
              <p className="modal-error" role="alert">{error}</p>
            ) : (
              <p className="modal-hint">Names are best kept short and lowercase with hyphens.</p>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="modal-btn cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="modal-btn primary"
              disabled={!name.trim() || loading}
            >
              {loading ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
