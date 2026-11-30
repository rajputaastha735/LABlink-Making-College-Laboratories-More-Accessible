// client/src/components/EquipmentDetailsModal.jsx
import React from 'react';

/**
 * Accessible modal dialog displaying deep technical specifications,
 * access policy rules, and eligibility breakdown for an equipment item.
 */
export function EquipmentDetailsModal({
  detailItem,
  modalRef,
  onClose,
  onSelectForBooking
}) {
  if (!detailItem) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div ref={modalRef} className="modal-dialog" tabIndex="-1" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="modal-title" className="modal-title">
            {detailItem.name}
          </h2>
          <button
            type="button"
            className="alert-close-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>
        <div className="modal-body">
          <div style={{ marginBottom: '1rem' }}>
            <span className="dept-tag">{detailItem.department}</span>{' '}
            <span className={`status-badge ${detailItem.status === 'Available' ? 'available' : detailItem.status === 'In Use' ? 'in-use' : 'maintenance'}`}>
              {detailItem.status}
            </span>
          </div>
          <p><strong>Department:</strong> {detailItem.department}</p>
          <p><strong>Laboratory Location:</strong> {detailItem.lab}</p>
          <p><strong>Category:</strong> {detailItem.category}</p>
          <p><strong>Total Installed Units:</strong> {detailItem.quantity}</p>

          <div style={{ marginTop: '0.75rem', padding: '0.75rem', backgroundColor: '#eff6ff', borderRadius: '4px', border: '1px solid #bfdbfe' }}>
            <strong style={{ color: '#1e3a8a' }}>Laboratory Access Policy:</strong>
            <p style={{ marginTop: '0.25rem', color: '#1e40af', fontSize: '0.9rem' }}>
              {detailItem.policySummary}
            </p>
            {detailItem.eligibility && (
              <div style={{ marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #bfdbfe', fontSize: '0.85rem' }}>
                <strong>Your Current Eligibility:</strong>{' '}
                <span style={{ fontWeight: 600, color: detailItem.eligibility.isEligible ? '#059669' : '#dc2626' }}>
                  {detailItem.eligibility.status.toUpperCase()}
                </span>
                <ul style={{ listStyle: 'disc', paddingLeft: '1.25rem', marginTop: '0.25rem', color: '#334155' }}>
                  {detailItem.eligibility.reasons?.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div style={{ marginTop: '0.75rem', padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
            <strong>Technical Specifications:</strong>
            <p style={{ marginTop: '0.25rem', color: '#334155' }}>{detailItem.specs}</p>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <strong>Keywords & Tags:</strong>
            <div className="tag-list" style={{ marginTop: '0.5rem' }}>
              {detailItem.tags?.map((t) => (
                <span key={t} className="tag-chip">
                  #{t}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
          >
            Close
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={detailItem.status === 'Maintenance'}
            onClick={() => {
              const itm = detailItem;
              onClose();
              onSelectForBooking(itm);
            }}
          >
            Book a Slot
          </button>
        </div>
      </div>
    </div>
  );
}
