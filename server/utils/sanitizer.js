// server/utils/sanitizer.js

/**
 * Sanitizes string input by stripping dangerous HTML tags and trimming.
 */
export function sanitizeString(input, maxLength = 1000) {
  if (typeof input !== 'string') return '';
  // Strip HTML tags and control characters
  const clean = input
    .replace(/<[^>]*>/g, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
  return clean.slice(0, maxLength);
}

/**
 * Validates ISO date format YYYY-MM-DD.
 */
export function isValidDateFormat(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) return false;
  const d = new Date(dateStr);
  return d instanceof Date && !isNaN(d.getTime());
}

/**
 * Validates 24-hour time format HH:MM.
 */
export function isValidTimeFormat(timeStr) {
  if (typeof timeStr !== 'string') return false;
  const regex = /^([01]\d|2[0-3]):[0-5]\d$/;
  return regex.test(timeStr);
}

/**
 * Validates basic email format.
 */
export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}
