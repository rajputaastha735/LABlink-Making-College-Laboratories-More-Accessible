// client/src/components/LiveAlert.jsx
import React from 'react';

/**
 * Accessible ARIA live region container.
 * Must stay permanently in the DOM so that assistive technologies (NVDA, JAWS, VoiceOver)
 * detect and announce status changes, booking confirmations, conflict resolutions, and errors.
 */
export function LiveAlert({ alert, onDismiss }) {
  const isError = alert?.type === 'error';
  const role = isError ? 'alert' : 'status';
  const ariaLive = isError ? 'assertive' : 'polite';

  return (
    <div
      className="live-alert-container"
      role={role}
      aria-live={ariaLive}
      aria-atomic="true"
    >
      {alert && alert.message && (
        <div className={`alert alert-${alert.type || 'info'}`}>
          <div>
            <strong>
              {isError ? '⚠ Error: ' : alert.type === 'success' ? '✓ Success: ' : 'ℹ Notice: '}
            </strong>
            {alert.message}
          </div>
          {onDismiss && (
            <button
              type="button"
              className="alert-close-btn"
              onClick={onDismiss}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          )}
        </div>
      )}
    </div>
  );
}
