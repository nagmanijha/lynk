import { useState, useRef, useEffect } from 'react';
import './SearchBar.css';

export default function SearchBar({ value, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef(null);
  const isOpen = Boolean(expanded || value);

  const shortcutHint =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || '')
      ? '⌘K'
      : 'Ctrl K';

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setExpanded(true);
        requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (expanded) {
      inputRef.current?.focus();
    }
  }, [expanded]);

  const handleToggle = () => {
    if (isOpen) {
      setExpanded(false);
      if (value) onChange('');
    } else {
      setExpanded(true);
    }
  };

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (value) {
        onChange('');
      } else {
        setExpanded(false);
      }
    }
  };

  return (
    <div className={`search-bar ${isOpen ? 'expanded' : ''}`} role="search">
      <button
        type="button"
        className="search-toggle"
        onClick={handleToggle}
        title={isOpen ? 'Close search' : `Search messages (${shortcutHint})`}
        aria-label={isOpen ? 'Close search' : 'Search messages'}
        aria-expanded={isOpen}
      >
        <svg
          className="search-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        {!isOpen && (
          <kbd className="search-kbd" aria-hidden="true">
            {shortcutHint}
          </kbd>
        )}
      </button>

      {isOpen && (
        <input
          ref={inputRef}
          className="search-input"
          type="text"
          placeholder="Search messages..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Search messages"
          autoFocus
        />
      )}

      {isOpen && value && (
        <button
          type="button"
          className="search-clear"
          onClick={handleClear}
          title="Clear search"
          aria-label="Clear search"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}

      {isOpen && !value && (
        <kbd className="search-kbd search-kbd-esc" aria-hidden="true">
          ESC
        </kbd>
      )}
    </div>
  );
}
