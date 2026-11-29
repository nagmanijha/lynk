/**
 * Format a date/timestamp into a human-friendly time string.
 * - Today: "2:34 PM"
 * - Yesterday: "Yesterday 2:34 PM"
 * - Older: "Nov 28, 2:34 PM"
 */
export function formatTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  if (date >= today) return timeStr;
  if (date >= yesterday) return `Yesterday ${timeStr}`;

  const monthDay = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${monthDay}, ${timeStr}`;
}

/**
 * Format a date as a section divider label (e.g., "Today", "Yesterday", "Nov 28, 2024").
 */
export function formatDateLabel(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date >= today) return 'Today';
  if (date >= yesterday) return 'Yesterday';

  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}
