import { useEffect, useRef, useState } from 'react';
import './Toast.css';

export default function Toast({ message, type = 'error', duration = 4000, onClose }) {
  const [exiting, setExiting] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      setExiting(true);
      setTimeout(onClose, 300); // wait for exit animation
    }, duration);
    return () => clearTimeout(timerRef.current);
  }, [duration, onClose]);

  const handleClose = () => {
    clearTimeout(timerRef.current);
    setExiting(true);
    setTimeout(onClose, 300);
  };

  const icon = type === 'error' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️';

  return (
    <div className={`toast toast-${type} ${exiting ? 'exiting' : ''}`}>
      <span className="toast-icon">{icon}</span>
      <span className="toast-message">{message}</span>
      <button className="toast-close" onClick={handleClose}>×</button>
    </div>
  );
}
