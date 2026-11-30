// client/src/pages/FacultyApprovalPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/apiClient.js';
import { useAccessibleModal } from '../utils/useAccessibleModal.js';

export function FacultyApprovalPage({ currentUser, onRoleSwitch, onNotify }) {
  const [activeSubTab, setActiveSubTab] = useState('allocations'); // 'allocations' | 'requests' | 'audit'
  const [requests, setRequests] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [auditTrail, setAuditTrail] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(false);

  // Review Modal state (Approve/Reject)
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewAction, setReviewAction] = useState('approved');
  const [facultyComment, setFacultyComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reviewModalRef = useAccessibleModal({
    isOpen: !!reviewingId,
    onClose: () => setReviewingId(null)
  });

  // Override Modal state
  const [overrideModalReq, setOverrideModalReq] = useState(null);
  const [overrideDecision, setOverrideDecision] = useState('allocated');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState('');
  const [overrideSubmitting, setOverrideSubmitting] = useState(false);

  const overrideModalRef = useAccessibleModal({
    isOpen: !!overrideModalReq,
    onClose: () => setOverrideModalReq(null)
  });

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getAllocations();
      setAllocations(data || []);
    } catch (err) {
      onNotify({ type: 'error', message: `Could not load batch allocations: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getRequests({ status: statusFilter });
      setRequests(data || []);
    } catch (err) {
      onNotify({ type: 'error', message: `Could not load requests: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onNotify]);

  const fetchAuditTrail = useCallback(async () => {
    try {
      setLoading(true);
      const logs = await api.getAuditTrail();
      setAuditTrail(logs || []);
    } catch (err) {
      onNotify({ type: 'error', message: `Could not load audit trail: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (activeSubTab === 'allocations') {
      fetchAllocations();
    } else if (activeSubTab === 'requests') {
      fetchRequests();
    } else if (activeSubTab === 'audit') {
      fetchAuditTrail();
    }
  }, [activeSubTab, fetchAllocations, fetchRequests, fetchAuditTrail]);

  // Review (Approve/Reject)
  const openReviewModal = (requestId, action) => {
    setReviewingId(requestId);
    setReviewAction(action);
    setFacultyComment(action === 'approved' ? 'Approved for laboratory access.' : '');
    setCommentError('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (reviewAction === 'rejected' && (!facultyComment || facultyComment.trim().length < 5)) {
      setCommentError('A rejection reason of at least 5 characters is required so students understand what needs improvement.');
      return;
    }

    try {
      setSubmitting(true);
      setCommentError('');
      const res = await api.reviewRequest(reviewingId, {
        status: reviewAction,
        comment: facultyComment.trim()
      });

      onNotify({
        type: 'success',
        message: res.message || `Request ${reviewAction === 'approved' ? 'approved' : 'rejected'} successfully.`
      });

      setReviewingId(null);
      setFacultyComment('');
      fetchRequests();
    } catch (err) {
      setCommentError(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  // Override handler
  const openOverrideModal = (alloc) => {
    setOverrideModalReq(alloc);
    setOverrideDecision(alloc.decision === 'waitlisted' ? 'allocated' : 'alternative');
    setOverrideReason('');
    setOverrideError('');
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    if (!overrideReason || overrideReason.trim().length < 5) {
      setOverrideError('An override justification of at least 5 characters is mandatory for the audit log.');
      return;
    }

    try {
      setOverrideSubmitting(true);
      setOverrideError('');
      const payload = {
        decision: overrideDecision,
        reason: overrideReason.trim(),
        slot: overrideModalReq.slot || null,
        equipmentId: overrideModalReq.equipmentId
      };

      const res = await api.overrideAllocation(overrideModalReq.requestId, payload);
      onNotify({
        type: 'success',
        message: `Override confirmed! Decision updated to "${overrideDecision}". Audit log recorded.`
      });

      setOverrideModalReq(null);
      setOverrideReason('');
      fetchAllocations();
      fetchAuditTrail();
    } catch (err) {
      setOverrideError(err.message || 'Failed to apply faculty override.');
    } finally {
      setOverrideSubmitting(false);
    }
  };

  const isFacultyOrAdmin = currentUser.role === 'faculty' || currentUser.role === 'admin';

  return (
    <section aria-labelledby="faculty-heading">
      <div className="page-header">
        <h1 id="faculty-heading" className="page-title">Faculty Review & Resource Allocation</h1>
        <p className="page-subtitle">
          ConflictResolver batch allocations, factual decision explanations, and faculty administrative override controls with audit logging.
        </p>
      </div>

      {!isFacultyOrAdmin && (
        <div className="alert alert-info" style={{ marginBottom: '1.5rem' }}>
          <div>
            <strong>Role Notice: </strong> You are currently viewing as <strong>{currentUser.role}</strong>. Only Faculty members and Lab Administrators have authority to review applications or execute allocation overrides.
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '0.3rem 0.75rem', fontSize: '0.85rem' }}
            onClick={() => onRoleSwitch('faculty')}
          >
            Switch to Faculty Role
          </button>
        </div>
      )}

      {/* Sub Navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid #cbd5e1', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn ${activeSubTab === 'allocations' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveSubTab('allocations')}
        >
          ⚖ Batch Allocation Decisions ({allocations.length})
        </button>
        <button
          type="button"
          className={`btn ${activeSubTab === 'requests' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveSubTab('requests')}
        >
          📋 Standard Review Dashboard
        </button>
        <button
          type="button"
          className={`btn ${activeSubTab === 'audit' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveSubTab('audit')}
        >
          📜 Override Audit Trail ({auditTrail.length})
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }} aria-live="polite">
          Loading allocation records...
        </div>
      ) : activeSubTab === 'allocations' ? (
        /* BATCH ALLOCATIONS VIEW */
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1rem 0 0.5rem', color: '#0f172a' }}>
            Batch Allocation Results ({allocations.length})
          </h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <p style={{ fontSize: '0.9rem', color: '#475569' }}>
              Deterministic multi-constraint allocation optimizing laboratory throughput, deadline urgency, and access policies.
            </p>
            <button type="button" className="btn btn-secondary" onClick={fetchAllocations}>
              🔄 Re-run Allocation Engine
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }} role="list">
            {allocations.map((a) => {
              const decisionClass =
                a.decision === 'allocated'
                  ? 'available'
                  : a.decision === 'alternative'
                  ? 'pending'
                  : 'in-use';

              const decisionIcon =
                a.decision === 'allocated' ? '✓' : a.decision === 'alternative' ? '🔄' : '⏳';

              return (
                <article key={a.requestId} className="card" role="listitem">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="dept-tag">{a.studentDepartment || 'Campus'}</span>
                      <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.05rem', fontWeight: 700 }}>
                        {a.projectTitle}
                      </h3>
                    </div>
                    <span className={`status-badge ${decisionClass}`}>
                      <span aria-hidden="true">{decisionIcon}</span> {a.decision.toUpperCase()}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.35rem' }}>
                    Researcher: <strong>{a.studentName}</strong> • Target: <strong>{a.equipmentName}</strong>
                  </p>

                  {/* Slot Details */}
                  {a.slot && (
                    <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', backgroundColor: '#f0fdf4', borderRadius: '4px', border: '1px solid #bbf7d0', fontSize: '0.85rem', color: '#166534' }}>
                      <strong>Scheduled Slot:</strong> 📅 {a.slot.date} • ⏱ {a.slot.startTime} - {a.slot.endTime}
                      {a.alternative && (
                        <span style={{ marginLeft: '0.5rem', fontWeight: 600 }}>
                          (Alternative: {a.alternative.equipmentName})
                        </span>
                      )}
                    </div>
                  )}

                  {/* Factual Decision Explanation */}
                  <div style={{ marginTop: '0.5rem', padding: '0.6rem 0.75rem', backgroundColor: '#eff6ff', borderRadius: '4px', borderLeft: '3px solid #3b82f6', fontSize: '0.85rem', color: '#1e3a8a' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                      <strong>Factual Decision Explanation:</strong>
                      <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                        {a.aiGenerated ? '✨ Gemini Fact Synthesis' : '⚡ Template Fact Breakdown'}
                      </span>
                    </div>
                    <p style={{ lineHeight: '1.4' }}>{a.explanation}</p>
                  </div>

                  {/* Score Breakdown & Evaluated Constraints */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem', marginTop: '0.5rem', backgroundColor: '#f8fafc', padding: '0.5rem 0.75rem', borderRadius: '4px', fontSize: '0.8rem' }}>
                    <div>
                      <span style={{ color: '#64748b', fontWeight: 600, display: 'block' }}>SCORE BREAKDOWN</span>
                      <span>Total Priority: <strong>{a.scoreBreakdown?.totalScore}</strong></span> •{' '}
                      <span>Urgency: {a.scoreBreakdown?.deadlineUrgency}</span> •{' '}
                      <span>Policy: {a.scoreBreakdown?.policyMatch}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748b', fontWeight: 600, display: 'block' }}>CONSTRAINTS EVALUATED</span>
                      <span style={{ color: '#334155' }}>{a.constraintsConsidered?.slice(0, 2).join(' • ')}</span>
                    </div>
                  </div>

                  {/* Faculty Override Action Button */}
                  {isFacultyOrAdmin && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ fontSize: '0.85rem' }}
                        onClick={() => openOverrideModal(a)}
                      >
                        ⚡ Faculty Override Decision
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      ) : activeSubTab === 'audit' ? (
        /* AUDIT TRAIL VIEW */
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1rem 0 0.5rem', color: '#0f172a' }}>
            Faculty Decision Override Audit Trail
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
            Permanent, tamper-evident log of manual allocation adjustments, reasons, and responsible faculty members.
          </p>

          {auditTrail.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
              No manual overrides recorded in the audit trail yet.
            </div>
          ) : (
            <div className="data-table-container">
              <table className="data-table" aria-label="Faculty Override Audit Trail">
                <thead>
                  <tr>
                    <th scope="col">Timestamp</th>
                    <th scope="col">Request ID</th>
                    <th scope="col">Original</th>
                    <th scope="col">Overridden To</th>
                    <th scope="col">Faculty In-Charge</th>
                    <th scope="col">Required Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {auditTrail.map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{new Date(log.timestamp).toLocaleString()}</td>
                      <td><code>{log.requestId}</code></td>
                      <td><span className="status-badge in-use">{log.originalDecision}</span></td>
                      <td><span className="status-badge available">{log.newDecision}</span></td>
                      <td><strong>{log.facultyName}</strong></td>
                      <td>{log.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* STANDARD REVIEW DASHBOARD VIEW */
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1rem 0 0.5rem', color: '#0f172a' }}>
            Access Requests for Review
          </h2>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            {['pending', 'approved', 'rejected', 'All'].map((s) => (
              <button
                key={s}
                type="button"
                className={`btn ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(s)}
                aria-pressed={statusFilter === s}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)} Requests
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {requests.map((req) => (
              <article key={req.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span className="dept-tag">{req.department}</span>
                  <span className={`status-badge ${req.status === 'approved' ? 'available' : req.status === 'rejected' ? 'maintenance' : 'pending'}`}>
                    {req.status.toUpperCase()}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0.4rem 0' }}>{req.projectTitle}</h3>
                <p style={{ fontSize: '0.85rem', color: '#475569' }}>{req.description}</p>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.5rem' }}>
                  Student: <strong>{req.studentName}</strong> • Equipment: <strong>{req.equipmentName}</strong> • Deadline: <strong>{req.deadline}</strong>
                </div>

                {req.status === 'pending' && isFacultyOrAdmin && (
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                    <button type="button" className="btn btn-success" onClick={() => openReviewModal(req.id, 'approved')}>
                      ✓ Approve Access
                    </button>
                    <button type="button" className="btn btn-danger" onClick={() => openReviewModal(req.id, 'rejected')}>
                      ✗ Reject Access
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Override Modal */}
      {overrideModalReq && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="override-modal-title"
          onClick={() => setOverrideModalReq(null)}
        >
          <div ref={overrideModalRef} className="modal-dialog" tabIndex="-1" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="override-modal-title" className="modal-title">
                Faculty Allocation Override
              </h2>
              <button
                type="button"
                className="alert-close-btn"
                onClick={() => setOverrideModalReq(null)}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleOverrideSubmit}>
              <div className="modal-body">
                <p style={{ marginBottom: '0.75rem', color: '#334155' }}>
                  You are overriding the automated algorithm decision for <strong>{overrideModalReq.projectTitle}</strong> (Applicant: {overrideModalReq.studentName}).
                </p>

                <div className="form-group">
                  <label htmlFor="override-decision-select" className="form-label">
                    New Decision State:
                  </label>
                  <select
                    id="override-decision-select"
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
                  <label htmlFor="override-reason-input" className="form-label">
                    Mandatory Override Justification (Logged to Audit Trail) <span className="required-star">*</span>
                  </label>
                  <textarea
                    id="override-reason-input"
                    rows="4"
                    className="form-textarea"
                    placeholder="Provide specific academic or experimental justification (e.g., Critical external conference paper deadline; supervisor granted reserve bench time)..."
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    required
                    aria-required="true"
                    aria-invalid={!!overrideError}
                    aria-describedby={overrideError ? 'override-reason-err' : undefined}
                    autoFocus
                  />
                  {overrideError && (
                    <div id="override-reason-err" className="form-error" role="alert">
                      ⚠ {overrideError}
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setOverrideModalReq(null)}
                  disabled={overrideSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={overrideSubmitting}
                >
                  {overrideSubmitting ? 'Logging Override...' : 'Confirm & Log Override'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewingId && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          onClick={() => setReviewingId(null)}
        >
          <div ref={reviewModalRef} className="modal-dialog" tabIndex="-1" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="review-modal-title" className="modal-title">
                {reviewAction === 'approved' ? 'Approve Access Application' : 'Reject Access Application'}
              </h2>
              <button
                type="button"
                className="alert-close-btn"
                onClick={() => setReviewingId(null)}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleReviewSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="faculty-comment-input" className="form-label">
                    Faculty Comment {reviewAction === 'rejected' && <span className="required-star">*</span>}
                  </label>
                  <textarea
                    id="faculty-comment-input"
                    rows="4"
                    className="form-textarea"
                    value={facultyComment}
                    onChange={(e) => setFacultyComment(e.target.value)}
                    required={reviewAction === 'rejected'}
                    aria-required={reviewAction === 'rejected'}
                    aria-invalid={!!commentError}
                    aria-describedby={commentError ? 'review-comment-err' : undefined}
                    autoFocus
                  />
                  {commentError && (
                    <div id="review-comment-err" className="form-error" role="alert">
                      ⚠ {commentError}
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setReviewingId(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn ${reviewAction === 'approved' ? 'btn-success' : 'btn-danger'}`}
                  disabled={submitting}
                >
                  {submitting ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
