// client/src/components/EquipmentCard.jsx
import React from 'react';

/**
 * Individual equipment catalogue card displaying specs, access policy, and actions.
 */
export function EquipmentCard({
  item,
  onSelectForBooking,
  onSelectForRequest,
  onOpenDetails
}) {
  const statusClass =
    item.status === 'Available'
      ? 'available'
      : item.status === 'In Use'
      ? 'in-use'
      : 'maintenance';

  const statusIcon =
    item.status === 'Available' ? '✓' : item.status === 'In Use' ? '⏱' : '⚠';

  const eligibility = item.eligibility;

  return (
    <article className="equipment-card" role="listitem">
      <div>
        <div className="card-top">
          <span className="dept-tag">{item.department}</span>
          <span
            className={`status-badge ${statusClass}`}
            aria-label={`Status: ${item.status}`}
          >
            <span aria-hidden="true">{statusIcon}</span> {item.status}
          </span>
        </div>

        <h3 className="equipment-title">{item.name}</h3>
        <p className="equipment-lab">📍 {item.lab}</p>
        <p className="equipment-specs">{item.specs}</p>

        {/* Plain Language Access Policy */}
        <div style={{ fontSize: '0.8rem', color: '#1e3a8a', backgroundColor: '#eff6ff', padding: '0.45rem 0.6rem', borderRadius: '4px', border: '1px solid #bfdbfe', marginBottom: '0.6rem' }}>
          <strong>Access Policy:</strong> {item.policySummary}
        </div>

        {/* Student Eligibility Pill */}
        {eligibility && (
          <div style={{ fontSize: '0.78rem', marginBottom: '0.6rem' }}>
            <span
              className={`status-badge ${eligibility.isEligible ? 'available' : 'maintenance'}`}
              style={{ fontSize: '0.75rem', padding: '0.15rem 0.45rem' }}
            >
              {eligibility.isEligible ? '✓ You Are Eligible' : '⚠ Restricted'}
            </span>
            {!eligibility.isEligible && eligibility.reasons?.length > 0 && (
              <p style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: '0.2rem' }}>
                {eligibility.reasons[0]}
              </p>
            )}
          </div>
        )}

        <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.5rem' }}>
          <strong>Category:</strong> {item.category} • <strong>Units:</strong> {item.quantity}
          {item.equivalentIds?.length > 0 && ' • 🔄 Has Lab Equivalent'}
        </div>

        {item.tags && item.tags.length > 0 && (
          <div className="tag-list" aria-label="Tags">
            {item.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="card-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={item.status === 'Maintenance'}
          onClick={() => onSelectForBooking(item)}
          aria-label={`Book slot for ${item.name}`}
        >
          📅 Book Slot
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onSelectForRequest(item)}
          aria-label={`Request access for ${item.name}`}
        >
          📝 Request Access
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onOpenDetails(item)}
          aria-label={`View details for ${item.name}`}
        >
          ℹ Info
        </button>
      </div>
    </article>
  );
}
