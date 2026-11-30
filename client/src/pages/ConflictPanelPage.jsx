// client/src/pages/ConflictPanelPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/apiClient.js';
import { useAccessibleModal } from '../utils/useAccessibleModal.js';

export function ConflictPanelPage({ currentUser, onRoleSwitch, onNotify }) {
  const [activeView, setActiveView] = useState('singleClash'); // 'singleClash' | 'batch'
  const [clashResult, setClashResult] = useState(null);
  const [batchAllocations, setBatchAllocations] = useState([]);
  const [loading, setLoading] = useState(false);

  // Override Modal state
  const [overrideTarget, setOverrideTarget] = useState(null);
  const [overrideDecision, setOverrideDecision] = useState('allocated');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState('');
  const [overrideSubmitting, setOverrideSubmitting] = useState(false);

  const modalRef = useAccessibleModal({
    isOpen: !!overrideTarget,
    onClose: () => setOverrideTarget(null)
  });

  // Load Seeded Demo Clash
  const loadDemoClash = useCallback(async () => {
    try {
      setLoading(true);
      // Empty body triggers default seeded demo clash (req-01 vs req-02 on GPU workstation)
      const result = await api.resolveConflict({});
      setClashResult(result);
      onNotify({
        type: 'success',
        message: `Seeded demo clash resolved: "${result.winner.projectTitle}" allocated contested slot.`
      });
    } catch (err) {
      onNotify({ type: 'error', message: `Failed to resolve demo clash: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  // Load Batch Allocations
  const loadBatchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getAllocations();
      setBatchAllocations(data || []);
    } catch (err) {
      onNotify({ type: 'error', message: `Could not load batch allocations: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadDemoClash();
    loadBatchAllocations();
  }, [loadDemoClash, loadBatchAllocations]);

  const openOverrideModal = (targetRequest) => {
    setOverrideTarget(targetRequest);
    setOverrideDecision(targetRequest.decision === 'waitlisted' ? 'allocated' : 'alternative');
    setOverrideReason('');
    setOverrideError('');
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    if (!overrideReason || overrideReason.trim().length < 5) {
      setOverrideError('A mandatory justification of at least 5 characters is required for the audit trail.');
      return;
    }

    try {
      setOverrideSubmitting(true);
      setOverrideError('');
      const requestId = overrideTarget.requestId || overrideTarget.id;
      const payload = {
        decision: overrideDecision,
        reason: overrideReason.trim(),
        slot: overrideTarget.slot || null,
        equipmentId: overrideTarget.equipmentId
      };

      await api.overrideAllocation(requestId, payload);
      onNotify({
        type: 'success',
        message: `Override confirmed! Decision updated to "${overrideDecision}". Audit log recorded.`
      });

      setOverrideTarget(null);
      setOverrideReason('');
      loadDemoClash();
      loadBatchAllocations();
    } catch (err) {
      setOverrideError(err.message || 'Failed to submit faculty override.');
    } finally {
      setOverrideSubmitting(false);
    }
  };

  const isFacultyOrAdmin = currentUser.role === 'faculty' || currentUser.role === 'admin';

  return (
    <section aria-labelledby="conflict-heading">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 id="conflict-heading" className="page-title">Conflict Resolver & Fairness Engine</h1>
          <p className="page-subtitle">
            Deterministic weighted factor scoring for slot contention, feasible alternative rerouting, and Gemini fairness explanations.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ backgroundColor: '#2563eb' }}
            onClick={loadDemoClash}
            disabled={loading}
          >
            ⚡ Load Seeded Demo Clash
          </button>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid #cbd5e1', paddingBottom: '0.5rem' }}>
        <button
          type="button"
          className={`btn ${activeView === 'singleClash' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveView('singleClash')}
        >
          ⚔ Single Slot Contention Clash
        </button>
        <button
          type="button"
          className={`btn ${activeView === 'batch' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveView('batch')}
        >
          ⚖ Full Batch Allocation Matrix ({batchAllocations.length})
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }} aria-live="polite">
          Resolving equipment conflicts...
        </div>
      ) : activeView === 'singleClash' && clashResult ? (
        /* SINGLE CLASH RESOLUTION PANEL */
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1rem 0 0.75rem', color: '#0f172a' }}>
            Single Slot Contention Clash Resolution
          </h2>

          {/* Contested Resource Card */}
          <div className="card" style={{ marginBottom: '1.25rem', backgroundColor: '#fffbeb', borderColor: '#fcd34d' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>
                  Contested Laboratory Resource
                </span>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#78350f' }}>
                  {clashResult.equipmentName}
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#92400e' }}>
                  📅 <strong>Contested Slot:</strong> {clashResult.slot.date} • ⏱ {clashResult.slot.startTime} - {clashResult.slot.endTime}
                </p>
              </div>
              <span className="status-badge in-use" style={{ fontSize: '0.8rem' }}>
                ⚔ Simultaneous Clash Resolved
              </span>
            </div>
          </div>

          {/* Competing Teams Side-by-Side Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
            {/* WINNING TEAM */}
            <div className="card" style={{ borderLeft: '4px solid #059669', backgroundColor: '#f0fdf4' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <span className="dept-tag">{clashResult.winner.department}</span>
                <span className="status-badge available">
                  ✓ ALLOCATED (WINNER)
                </span>
              </div>

              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#064e3b', marginBottom: '0.25rem' }}>
                {clashResult.winner.projectTitle}
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#166534', marginBottom: '0.75rem' }}>
                Lead Researcher: <strong>{clashResult.winner.studentName}</strong>
              </p>

              {/* Score Breakdown Table */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: '4px', border: '1px solid #bbf7d0', padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}>
                <strong style={{ color: '#064e3b', display: 'block', marginBottom: '0.35rem' }}>
                  Deterministic Score Breakdown:
                </strong>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Deadline Urgency:</span>
                  <strong>{clashResult.winner.score.deadlineUrgency} pts ({clashResult.winner.score.daysUntilDeadline} days)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Project Stage:</span>
                  <strong>{clashResult.winner.score.projectStage} pts ({clashResult.winner.score.stageLabel})</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Past Usage Penalty:</span>
                  <strong>{clashResult.winner.score.pastUsagePenalty} pts ({clashResult.winner.score.pastBookingsCount} prior)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Alternatives Factor:</span>
                  <strong>+{clashResult.winner.score.alternativesFactor} pts</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.35rem', marginTop: '0.35rem', borderTop: '1px solid #e2e8f0', color: '#064e3b' }}>
                  <span><strong>Total Priority Score:</strong></span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>{clashResult.winner.score.totalScore}</span>
                </div>
              </div>

              <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#166534' }}>
                <strong>Assigned Outcome:</strong> Confirmed reservation for {clashResult.slot.date} ({clashResult.slot.startTime}-{clashResult.slot.endTime}).
              </div>
            </div>

            {/* COMPETING TEAM (LOSER / ALTERNATIVE) */}
            <div className="card" style={{ borderLeft: '4px solid #2563eb', backgroundColor: '#eff6ff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <span className="dept-tag">{clashResult.loser.department}</span>
                <span className="status-badge pending">
                  🔄 ALTERNATIVE (REROUTED)
                </span>
              </div>

              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e3a8a', marginBottom: '0.25rem' }}>
                {clashResult.loser.projectTitle}
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#1e40af', marginBottom: '0.75rem' }}>
                Lead Researcher: <strong>{clashResult.loser.studentName}</strong>
              </p>

              {/* Score Breakdown Table */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: '4px', border: '1px solid #bfdbfe', padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}>
                <strong style={{ color: '#1e3a8a', display: 'block', marginBottom: '0.35rem' }}>
                  Deterministic Score Breakdown:
                </strong>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Deadline Urgency:</span>
                  <strong>{clashResult.loser.score.deadlineUrgency} pts ({clashResult.loser.score.daysUntilDeadline} days)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Project Stage:</span>
                  <strong>{clashResult.loser.score.projectStage} pts ({clashResult.loser.score.stageLabel})</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Past Usage Penalty:</span>
                  <strong>{clashResult.loser.score.pastUsagePenalty} pts ({clashResult.loser.score.pastBookingsCount} prior)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.15rem 0' }}>
                  <span>Alternatives Factor:</span>
                  <strong>+{clashResult.loser.score.alternativesFactor} pts</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.35rem', marginTop: '0.35rem', borderTop: '1px solid #e2e8f0', color: '#1e3a8a' }}>
                  <span><strong>Total Priority Score:</strong></span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>{clashResult.loser.score.totalScore}</span>
                </div>
              </div>

              {clashResult.loser.alternative && (
                <div style={{ marginTop: '0.75rem', padding: '0.5rem 0.75rem', backgroundColor: '#dbeafe', borderRadius: '4px', border: '1px solid #93c5fd', fontSize: '0.85rem', color: '#1e3a8a' }}>
                  <strong>Feasible Alternative Offered:</strong><br />
                  Instrument: <strong>{clashResult.loser.alternative.equipmentName}</strong><br />
                  Slot: 📅 {clashResult.loser.alternative.slot.date} • ⏱ {clashResult.loser.alternative.slot.startTime} - {clashResult.loser.alternative.slot.endTime}
                </div>
              )}
            </div>
          </div>

          {/* Plain-Language Fairness Explanation Card */}
          <div className="card" style={{ marginBottom: '1.25rem', borderLeft: '4px solid #3b82f6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.2rem' }} aria-hidden="true">💡</span>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                  Plain-Language Fairness Explanation
                </h3>
              </div>
              <span
                className="status-badge"
                style={{
                  backgroundColor: clashResult.aiUsed ? '#dbeafe' : '#fef3c7',
                  color: clashResult.aiUsed ? '#1e40af' : '#92400e',
                  borderColor: clashResult.aiUsed ? '#93c5fd' : '#fcd34d',
                  fontSize: '0.75rem'
                }}
              >
                {clashResult.aiUsed ? '✨ Gemini Fact Synthesis' : '⚡ Template Breakdown'}
              </span>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#1e293b', lineHeight: '1.5' }}>
              {clashResult.explanation}
            </p>
          </div>

          {/* Evaluated Constraints */}
          <div className="card" style={{ marginBottom: '1.25rem', backgroundColor: '#f8fafc' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
              Evaluated Scheduling Constraints:
            </h3>
            <ul style={{ listStyle: 'disc', paddingLeft: '1.25rem', fontSize: '0.85rem', color: '#475569' }}>
              {clashResult.constraintsConsidered?.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          {/* Faculty Override Control */}
          {isFacultyOrAdmin && (
            <div className="card" style={{ border: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>Faculty Override Authority</strong>
                <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
                  Supervisors can manually adjust this allocation decision. A reason is logged permanently to the audit trail.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openOverrideModal({
                  requestId: clashResult.loser.requestId,
                  projectTitle: clashResult.loser.projectTitle,
                  studentName: clashResult.loser.studentName,
                  equipmentId: clashResult.equipmentId,
                  slot: clashResult.slot,
                  decision: 'allocated'
                })}
              >
                ⚡ Override: Grant Slot to {clashResult.loser.studentName}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* BATCH ALLOCATION MATRIX VIEW */
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1rem 0 0.5rem', color: '#0f172a' }}>
            Batch Allocation Matrix ({batchAllocations.length} Requests Evaluated)
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1rem' }}>
            Batch allocation maximizing students served across competing requests, respecting deadlines and access policies.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {batchAllocations.map((alloc) => (
              <article key={alloc.requestId} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="dept-tag">{alloc.studentDepartment}</span>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                      {alloc.projectTitle}
                    </h3>
                  </div>
                  <span className={`status-badge ${alloc.decision === 'allocated' ? 'available' : alloc.decision === 'alternative' ? 'pending' : 'in-use'}`}>
                    {alloc.decision.toUpperCase()}
                  </span>
                </div>

                <p style={{ fontSize: '0.85rem', color: '#475569', margin: '0.35rem 0' }}>
                  Applicant: <strong>{alloc.studentName}</strong> • Target: <strong>{alloc.equipmentName}</strong>
                </p>

                {alloc.slot && (
                  <div style={{ fontSize: '0.85rem', color: '#065f46', backgroundColor: '#f0fdf4', padding: '0.35rem 0.6rem', borderRadius: '4px', marginBottom: '0.4rem' }}>
                    📅 {alloc.slot.date} • ⏱ {alloc.slot.startTime} - {alloc.slot.endTime}
                    {alloc.alternative && ` (Alternative: ${alloc.alternative.equipmentName})`}
                  </div>
                )}

                <p style={{ fontSize: '0.85rem', color: '#1e3a8a', backgroundColor: '#eff6ff', padding: '0.4rem 0.6rem', borderRadius: '4px', marginBottom: '0.5rem' }}>
                  <strong>Explanation:</strong> {alloc.explanation}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#64748b' }}>
                  <span>Priority Score: <strong>{alloc.scoreBreakdown?.totalScore}</strong></span>
                  {isFacultyOrAdmin && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                      onClick={() => openOverrideModal(alloc)}
                    >
                      Override Decision
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Override Modal */}
      {overrideTarget && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="conflict-override-title"
          onClick={() => setOverrideTarget(null)}
        >
          <div ref={modalRef} className="modal-dialog" tabIndex="-1" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="conflict-override-title" className="modal-title">
                Faculty Allocation Override
              </h2>
              <button
                type="button"
                className="alert-close-btn"
                onClick={() => setOverrideTarget(null)}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleOverrideSubmit}>
              <div className="modal-body">
                <p style={{ marginBottom: '0.75rem', color: '#334155' }}>
                  Manually overriding decision for <strong>{overrideTarget.projectTitle}</strong> (Applicant: {overrideTarget.studentName}).
                </p>

                <div className="form-group">
                  <label htmlFor="conflict-decision-select" className="form-label">
                    Adjusted Decision State:
                  </label>
                  <select
                    id="conflict-decision-select"
                    className="form-select"
                    value={overrideDecision}
                    onChange={(e) => setOverrideDecision(e.target.value)}
                  >
                    <option value="allocated">Allocated (Grant Priority Reservation)</option>
                    <option value="alternative">Alternative (Re-assign slot or instrument)</option>
                    <option value="waitlisted">Waitlisted (Postpone for schedule re-run)</option>
                    <option value="rejected">Rejected (Disallow access)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="conflict-reason-input" className="form-label">
                    Mandatory Override Justification (Logged to Audit Trail) <span className="required-star">*</span>
                  </label>
                  <textarea
                    id="conflict-reason-input"
                    rows="4"
                    className="form-textarea"
                    placeholder="Provide specific academic, safety, or experimental justification (e.g., Critical patent deadline, supervisor authorized reserve slot)..."
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    required
                    aria-required="true"
                    aria-invalid={!!overrideError}
                    aria-describedby={overrideError ? 'conflict-override-err' : undefined}
                    autoFocus
                  />
                  {overrideError && (
                    <div id="conflict-override-err" className="form-error" role="alert">
                      ⚠ {overrideError}
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setOverrideTarget(null)}
                  disabled={overrideSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={overrideSubmitting}
                >
                  {overrideSubmitting ? 'Recording Override...' : 'Confirm & Log Override'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
