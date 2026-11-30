// client/src/utils/debounce.js

/**
 * Creates a debounced function that delays invoking func until wait milliseconds
 * have elapsed since the last time it was invoked.
 */
export function debounce(func, wait = 300) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, wait);
  };
}
