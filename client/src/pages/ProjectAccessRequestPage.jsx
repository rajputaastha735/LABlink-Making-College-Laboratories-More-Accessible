// client/src/pages/ProjectAccessRequestPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/apiClient.js';

export function ProjectAccessRequestPage({ preSelectedEquipment, prefilledDraft, currentUser, onNotify }) {
  const [equipmentList, setEquipmentList] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [requestHistory, setRequestHistory] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [projectTitle, setProjectTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState('');
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [deadline, setDeadline] = useState('');

  // Preferred slot state
  const [slotDate, setSlotDate] = useState('');
  const [slotTime, setSlotTime] = useState('10:00-11:00');
  const [preferredSlots, setPreferredSlots] = useState([]);

  // Client validation errors
  const [errors, setErrors] = useState({});

  // Effect to apply prefilledDraft when provided from AI Assistant
  useEffect(() => {
    if (prefilledDraft) {
      if (prefilledDraft.projectTitle) setProjectTitle(prefilledDraft.projectTitle);
      if (prefilledDraft.description) setDescription(prefilledDraft.description);
      if (prefilledDraft.equipmentId) setSelectedEquipmentId(prefilledDraft.equipmentId);
      if (prefilledDraft.facultyId) setSelectedFacultyId(prefilledDraft.facultyId);
      if (prefilledDraft.deadline) setDeadline(prefilledDraft.deadline);
      if (Array.isArray(prefilledDraft.preferredSlots) && prefilledDraft.preferredSlots.length > 0) {
        setPreferredSlots(prefilledDraft.preferredSlots);
      }
    }
  }, [prefilledDraft]);

  // Populate data
  useEffect(() => {
    async function initData() {
      try {
        const [eqData, facData] = await Promise.all([
          api.getEquipment(),
          api.getUsers('faculty')
        ]);
        const items = eqData.items || [];
        setEquipmentList(items);
        setFacultyList(facData || []);

        if (preSelectedEquipment && preSelectedEquipment.id) {
          setSelectedEquipmentId(preSelectedEquipment.id);
        } else if (items.length > 0 && !selectedEquipmentId) {
          setSelectedEquipmentId(items[0].id);
        }

        if (facData && facData.length > 0 && !selectedFacultyId) {
          setSelectedFacultyId(facData[0].id);
        }

        // Set default deadline 2 weeks in future
        const defaultDeadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        setDeadline(defaultDeadline);

        // Set default slot date tomorrow
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        setSlotDate(tomorrow);
        setPreferredSlots([{ date: tomorrow, startTime: '10:00', endTime: '11:00' }]);
      } catch (err) {
        onNotify({ type: 'error', message: `Initialization failed: ${err.message}` });
      }
    }
    initData();
  }, [preSelectedEquipment]);

  const loadRequests = useCallback(async () => {
    try {
      const data = await api.getRequests();
      setRequestHistory(data || []);
    } catch (err) {
      // Ignore background load error
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const addPreferredSlot = () => {
    if (!slotDate) {
      setErrors((prev) => ({ ...prev, slot: 'Please select a date for the preferred slot.' }));
      return;
    }
    const [startTime, endTime] = slotTime.split('-');
    const exists = preferredSlots.some(
      (s) => s.date === slotDate && s.startTime === startTime && s.endTime === endTime
    );
    if (exists) {
      setErrors((prev) => ({ ...prev, slot: 'This slot is already added to your preferred list.' }));
      return;
    }
    setPreferredSlots([...preferredSlots, { date: slotDate, startTime, endTime }]);
    setErrors((prev) => ({ ...prev, slot: null }));
  };

  const removePreferredSlot = (index) => {
    setPreferredSlots(preferredSlots.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const errs = {};
    if (!projectTitle || projectTitle.trim().length < 5) {
      errs.projectTitle = 'Project title is required and must be at least 5 characters.';
    }
    if (!description || description.trim().length < 15) {
      errs.description = 'Description is required and must be at least 15 characters describing research goals.';
    }
    if (!deadline) {
      errs.deadline = 'Project deadline date is required.';
    } else {
      const dDate = new Date(deadline);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (dDate < today) {
        errs.deadline = 'Deadline must be today or a future date.';
      }
    }
    if (!selectedEquipmentId) {
      errs.equipment = 'Please select a target equipment item.';
    }
    if (!selectedFacultyId) {
      errs.faculty = 'Please select a faculty supervisor to review your request.';
    }
    if (preferredSlots.length === 0) {
      errs.slots = 'At least one preferred lab time slot must be added.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const payload = {
        projectTitle: projectTitle.trim(),
        description: description.trim(),
        deadline,
        equipmentId: selectedEquipmentId,
        facultyId: selectedFacultyId,
        preferredSlots
      };

      const result = await api.submitAccessRequest(payload);
      onNotify({
        type: 'success',
        message: `Project access request submitted successfully! Application ID: ${result.id}. Awaiting faculty approval.`
      });

      // Reset form fields
      setProjectTitle('');
      setDescription('');
      setErrors({});
      loadRequests();
    } catch (err) {
      onNotify({
        type: 'error',
        message: err.message || 'Failed to submit access request due to server validation.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="request-heading">
      <div className="page-header">
        <h1 id="request-heading" className="page-title">Project Access Request</h1>
        <p className="page-subtitle">
          Submit formal project proposals for recurring access, specialized testing runs, and capstone research instrumentation.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(320px, 1.2fr)', gap: '1.5rem', alignItems: 'start' }}>
        {/* Form Card */}
        <div className="card">
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.25rem', color: '#0f172a' }}>
            New Laboratory Access Application
          </h2>

          <form onSubmit={handleSubmit} noValidate>
            {/* Project Title */}
            <div className="form-group">
              <label htmlFor="req-title" className="form-label">
                Project Title <span className="required-star">*</span>
              </label>
              <input
                id="req-title"
                type="text"
                className="form-input"
                placeholder="e.g., Deep Learning Edge Quantization on Jetson Cluster"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                aria-required="true"
                aria-invalid={!!errors.projectTitle}
                aria-describedby={errors.projectTitle ? 'err-title' : undefined}
              />
              {errors.projectTitle && (
                <div id="err-title" className="form-error" role="alert">
                  ⚠ {errors.projectTitle}
                </div>
              )}
            </div>

            {/* Target Equipment */}
            <div className="form-group">
              <label htmlFor="req-equipment" className="form-label">
                Required Laboratory Equipment <span className="required-star">*</span>
              </label>
              <select
                id="req-equipment"
                className="form-select"
                value={selectedEquipmentId}
                onChange={(e) => setSelectedEquipmentId(e.target.value)}
                aria-required="true"
                aria-invalid={!!errors.equipment}
                aria-describedby={errors.equipment ? 'err-equipment' : undefined}
              >
                {equipmentList.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    [{eq.department}] {eq.name} ({eq.lab})
                  </option>
                ))}
              </select>
              {errors.equipment && (
                <div id="err-equipment" className="form-error" role="alert">⚠ {errors.equipment}</div>
              )}
            </div>

            {/* Faculty Approver */}
            <div className="form-group">
              <label htmlFor="req-faculty" className="form-label">
                Faculty Supervisor / Lab In-Charge <span className="required-star">*</span>
              </label>
              <select
                id="req-faculty"
                className="form-select"
                value={selectedFacultyId}
                onChange={(e) => setSelectedFacultyId(e.target.value)}
                aria-required="true"
                aria-invalid={!!errors.faculty}
                aria-describedby={errors.faculty ? 'err-faculty' : undefined}
              >
                {facultyList.map((fac) => (
                  <option key={fac.id} value={fac.id}>
                    {fac.name} — {fac.department} ({fac.designation})
                  </option>
                ))}
              </select>
              {errors.faculty && (
                <div id="err-faculty" className="form-error" role="alert">⚠ {errors.faculty}</div>
              )}
            </div>

            {/* Project Deadline */}
            <div className="form-group">
              <label htmlFor="req-deadline" className="form-label">
                Project Target Deadline <span className="required-star">*</span>
              </label>
              <input
                id="req-deadline"
                type="date"
                className="form-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                aria-required="true"
                aria-invalid={!!errors.deadline}
                aria-describedby={errors.deadline ? 'err-deadline' : undefined}
              />
              {errors.deadline && (
                <div id="err-deadline" className="form-error" role="alert">
                  ⚠ {errors.deadline}
                </div>
              )}
            </div>

            {/* Project Description */}
            <div className="form-group">
              <label htmlFor="req-description" className="form-label">
                Project Objective & Research Scope <span className="required-star">*</span>
              </label>
              <textarea
                id="req-description"
                rows="4"
                className="form-textarea"
                placeholder="Explain the technical goals, proposed experiments, required test samples, and expected outcomes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-required="true"
                aria-invalid={!!errors.description}
                aria-describedby={errors.description ? 'err-desc' : undefined}
              />
              {errors.description && (
                <div id="err-desc" className="form-error" role="alert">
                  ⚠ {errors.description}
                </div>
              )}
              <p className="form-help">Minimum 15 characters. Be specific so faculty can approve without delays.</p>
            </div>

            {/* Preferred Slots Picker */}
            <div className="form-group" style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
              <label className="form-label" style={{ marginBottom: '0.5rem' }}>
                Preferred Laboratory Slot(s) <span className="required-star">*</span>
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                <label htmlFor="slot-picker-date" className="sr-only">Preferred slot date</label>
                <input
                  id="slot-picker-date"
                  type="date"
                  className="form-input"
                  style={{ flex: '1 1 140px' }}
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  aria-label="Preferred slot date"
                  aria-describedby={errors.slot || errors.slots ? 'err-slots' : undefined}
                />
                <label htmlFor="slot-picker-time" className="sr-only">Preferred slot time</label>
                <select
                  id="slot-picker-time"
                  className="form-select"
                  style={{ flex: '1 1 160px' }}
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                  aria-label="Preferred slot time"
                  aria-describedby={errors.slot || errors.slots ? 'err-slots' : undefined}
                >
                  <option value="09:00-10:00">09:00 - 10:00 AM</option>
                  <option value="10:00-11:00">10:00 - 11:00 AM</option>
                  <option value="11:00-12:00">11:00 - 12:00 PM</option>
                  <option value="12:00-13:00">12:00 - 01:00 PM</option>
                  <option value="13:00-14:00">01:00 - 02:00 PM</option>
                  <option value="14:00-15:00">02:00 - 03:00 PM</option>
                  <option value="15:00-16:00">03:00 - 04:00 PM</option>
                  <option value="16:00-17:00">04:00 - 05:00 PM</option>
                </select>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addPreferredSlot}
                >
                  + Add Slot
                </button>
              </div>

              {(errors.slot || errors.slots) && (
                <div id="err-slots" className="form-error" role="alert">
                  ⚠ {errors.slot || errors.slots}
                </div>
              )}

              {preferredSlots.length > 0 && (
                <div style={{ marginTop: '0.5rem' }}>
                  <p style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    Selected Preferred Slots ({preferredSlots.length}):
                  </p>
                  <ul style={{ listStyle: 'none', padding: 0 }}>
                    {preferredSlots.map((s, idx) => (
                      <li
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.25rem 0.5rem',
                          backgroundColor: '#ffffff',
                          borderRadius: '3px',
                          border: '1px solid #cbd5e1',
                          marginBottom: '0.25rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        <span>📅 {s.date} • ⏱ {s.startTime} - {s.endTime}</span>
                        <button
                          type="button"
                          className="alert-close-btn"
                          style={{ color: '#dc2626' }}
                          onClick={() => removePreferredSlot(idx)}
                          aria-label={`Remove slot ${s.date} ${s.startTime}-${s.endTime}`}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={submitting}
            >
              {submitting ? 'Submitting Application...' : 'Submit Access Request'}
            </button>
          </form>
        </div>

        {/* Request History Table */}
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem', color: '#0f172a' }}>
            Submitted Project Access Applications
          </h2>

          {requestHistory.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
              No project access requests on record yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {requestHistory.map((req) => {
                const statusBadge =
                  req.status === 'approved'
                    ? 'available'
                    : req.status === 'rejected'
                    ? 'maintenance'
                    : 'pending';

                const statusIcon =
                  req.status === 'approved' ? '✓' : req.status === 'rejected' ? '✗' : '⏳';

                return (
                  <article key={req.id} className="card" style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <span className="dept-tag">{req.department}</span>
                      <span className={`status-badge ${statusBadge}`}>
                        <span aria-hidden="true">{statusIcon}</span> {req.status.toUpperCase()}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                      {req.projectTitle}
                    </h3>

                    <p style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '0.5rem' }}>
                      <strong>Equipment:</strong> {req.equipmentName}
                    </p>

                    <p style={{ fontSize: '0.85rem', color: '#334155', marginBottom: '0.5rem', lineHeight: '1.4' }}>
                      {req.description}
                    </p>

                    <div style={{ fontSize: '0.8rem', color: '#64748b', display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                      <span>👤 <strong>Applicant:</strong> {req.studentName}</span>
                      <span>🎓 <strong>Supervisor:</strong> {req.facultyName}</span>
                      <span>📅 <strong>Deadline:</strong> {req.deadline}</span>
                    </div>

                    {req.facultyComment && (
                      <div
                        style={{
                          marginTop: '0.75rem',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '4px',
                          backgroundColor: req.status === 'approved' ? '#ecfdf5' : '#fef2f2',
                          borderLeft: `3px solid ${req.status === 'approved' ? '#059669' : '#dc2626'}`,
                          fontSize: '0.85rem'
                        }}
                      >
                        <strong>Faculty Comment:</strong> {req.facultyComment}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
