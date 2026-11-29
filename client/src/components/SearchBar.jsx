import { useState } from 'react';
import './SearchBar.css';

export default function SearchBar({ value, onChange }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`search-bar ${expanded || value ? 'expanded' : ''}`}>
      <button
        className="search-toggle"
        onClick={() => { setExpanded(!expanded); if (expanded) onChange(''); }}
        title="Search messages"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </button>
      {(expanded || value) && (
        <input
          className="search-input"
          type="text"
          placeholder="Search messages..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus
        />
      )}
      {value && (
        <button className="search-clear" onClick={() => onChange('')} title="Clear">
          ×
        </button>
      )}
    </div>
  );
}
