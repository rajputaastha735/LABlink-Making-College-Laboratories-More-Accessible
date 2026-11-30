// client/src/pages/SlotBookingPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/apiClient.js';
import { useAccessibleModal } from '../utils/useAccessibleModal.js';

function getMondayOfDate(d) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function formatDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function SlotBookingPage({ preSelectedEquipment, currentUser, onNotify }) {
  const [equipmentList, setEquipmentList] = useState([]);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState('');
  const [weekStartDate, setWeekStartDate] = useState(formatDate(getMondayOfDate(new Date())));
  const [calendarSchedule, setCalendarSchedule] = useState(null);
  const [userBookings, setUserBookings] = useState([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  // Booking Modal State with focus trap & Escape listener
  const [bookingSlot, setBookingSlot] = useState(null); // { date, startTime, endTime, label }
  const [projectTitle, setProjectTitle] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const modalRef = useAccessibleModal({
    isOpen: !!bookingSlot,
    onClose: () => setBookingSlot(null)
  });

  // Load equipment list for dropdown
  useEffect(() => {
    async function loadEquipment() {
      try {
        const data = await api.getEquipment();
        const items = data.items || [];
        setEquipmentList(items);

        if (preSelectedEquipment && preSelectedEquipment.id) {
          setSelectedEquipmentId(preSelectedEquipment.id);
        } else if (items.length > 0 && !selectedEquipmentId) {
          setSelectedEquipmentId(items[0].id);
        }
      } catch (err) {
        onNotify({ type: 'error', message: `Could not load equipment list: ${err.message}` });
      }
    }
    loadEquipment();
  }, [preSelectedEquipment]);

  // Load schedule for selected equipment & week
  const fetchSchedule = useCallback(async () => {
    if (!selectedEquipmentId || !weekStartDate) return;
    try {
      setLoadingSchedule(true);
      const schedule = await api.getWeeklyCalendar(selectedEquipmentId, weekStartDate);
      setCalendarSchedule(schedule);
    } catch (err) {
      onNotify({ type: 'error', message: `Error loading calendar: ${err.message}` });
    } finally {
      setLoadingSchedule(false);
    }
  }, [selectedEquipmentId, weekStartDate, onNotify]);

  // Load user's bookings
  const fetchUserBookings = useCallback(async () => {
    try {
      const bookings = await api.getBookings();
      setUserBookings(bookings || []);
    } catch (err) {
      // Ignore background booking load failure
    }
  }, []);

  useEffect(() => {
    fetchSchedule();
    fetchUserBookings();
  }, [fetchSchedule, fetchUserBookings]);

  // Week navigation
  const handlePrevWeek = () => {
    const cur = new Date(weekStartDate);
    cur.setDate(cur.getDate() - 7);
    setWeekStartDate(formatDate(cur));
  };

  const handleNextWeek = () => {
    const cur = new Date(weekStartDate);
    cur.setDate(cur.getDate() + 7);
    setWeekStartDate(formatDate(cur));
  };

  const handleCurrentWeek = () => {
    setWeekStartDate(formatDate(getMondayOfDate(new Date())));
  };

  // Open booking modal for an available slot
  const handleSlotClick = (dayDate, slot) => {
    if (slot.status !== 'available') return;
    setBookingSlot({
      date: dayDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      label: slot.label
    });
    setProjectTitle(currentUser.currentProject || '');
    setFormError('');
  };

  // Submit booking
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!projectTitle || projectTitle.trim().length < 3) {
      setFormError('Project title is required and must be at least 3 characters.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');
      const payload = {
        equipmentId: selectedEquipmentId,
        date: bookingSlot.date,
        startTime: bookingSlot.startTime,
        endTime: bookingSlot.endTime,
        projectTitle: projectTitle.trim()
      };

      const result = await api.createBooking(payload);
      onNotify({
        type: 'success',
        message: `Slot booked successfully! Confirmed for ${result.date} from ${result.startTime} to ${result.endTime}.`
      });

      setBookingSlot(null);
      setProjectTitle('');
      fetchSchedule();
      fetchUserBookings();
    } catch (err) {
      setFormError(err.message || 'Failed to book slot due to a conflict or validation error.');
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel booking
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await api.cancelBooking(bookingId);
      onNotify({ type: 'success', message: 'Booking cancelled successfully.' });
      fetchSchedule();
      fetchUserBookings();
    } catch (err) {
      onNotify({ type: 'error', message: `Could not cancel booking: ${err.message}` });
    }
  };

  const currentEquipment = equipmentList.find((e) => e.id === selectedEquipmentId);

  return (
    <section aria-labelledby="booking-heading">
      <div className="page-header">
        <h1 id="booking-heading" className="page-title">Slot Booking</h1>
        <p className="page-subtitle">
          Reserve 1-hour operating slots on specialized laboratory equipment with instant server-side conflict detection.
        </p>
      </div>

      {/* Equipment and Week Controls */}
      <div className="calendar-controls">
        <div style={{ flex: '1 1 320px' }}>
          <label htmlFor="equipment-select" className="form-label">
            Selected Laboratory Equipment:
          </label>
          <select
            id="equipment-select"
            className="form-select"
            value={selectedEquipmentId}
            onChange={(e) => setSelectedEquipmentId(e.target.value)}
          >
            {equipmentList.map((eq) => (
              <option key={eq.id} value={eq.id}>
                [{eq.department}] {eq.name} ({eq.status})
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handlePrevWeek}
            aria-label="Previous week"
          >
            ◀ Prev Week
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleCurrentWeek}
          >
            Current Week
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleNextWeek}
            aria-label="Next week"
          >
            Next Week ▶
          </button>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155', marginLeft: '0.5rem' }}>
            Week of {weekStartDate}
          </span>
        </div>
      </div>

      {/* Equipment Status Banner */}
      {currentEquipment && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}
        >
          <div>
            <strong>{currentEquipment.name}</strong> • 📍 {currentEquipment.lab} •{' '}
            <span>Capacity: {currentEquipment.quantity} simultaneous unit(s)</span>
          </div>
          <span
            className={`status-badge ${
              currentEquipment.status === 'Available'
                ? 'available'
                : currentEquipment.status === 'In Use'
                ? 'in-use'
                : 'maintenance'
            }`}
          >
            {currentEquipment.status}
          </span>
        </div>
      )}

      {/* Calendar Week Matrix */}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1.25rem 0 0.75rem', color: '#0f172a' }}>
        Weekly Slot Availability
      </h2>
      {loadingSchedule ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }} aria-live="polite">
          Loading weekly schedule...
        </div>
      ) : calendarSchedule && calendarSchedule.days ? (
        <div className="calendar-week-grid" role="region" aria-label="Weekly Slot Calendar">
          {calendarSchedule.days.map((day) => (
            <div key={day.date} className="calendar-day-col">
              <div className="day-header">
                <div className="day-name">{day.dayName}</div>
                <div className="day-date">{day.displayDate}</div>
              </div>

              <div className="slots-stack">
                {day.slots.map((slot) => {
                  const isAvailable = slot.status === 'available';
                  const isBooked = slot.status === 'booked';
                  const isMaintenance = slot.status === 'maintenance';

                  let statusText = 'Available';
                  if (isMaintenance) statusText = 'Maintenance';
                  else if (isBooked) statusText = 'Fully Booked';

                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      className={`slot-btn ${slot.status}`}
                      disabled={!isAvailable}
                      onClick={() => handleSlotClick(day.date, slot)}
                      aria-label={`${day.dayName} ${day.displayDate} at ${slot.label}: ${statusText}`}
                    >
                      <span>{slot.startTime} - {slot.endTime}</span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 500, marginTop: '2px' }}>
                        {isAvailable && `✓ Available (${slot.maxCapacity - slot.bookedCount} left)`}
                        {isBooked && `✗ Booked (${slot.bookedCount}/${slot.maxCapacity})`}
                        {isMaintenance && '⚠ In Maintenance'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Booking Modal / Dialog */}
      {bookingSlot && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          onClick={() => setBookingSlot(null)}
        >
          <div ref={modalRef} className="modal-dialog" tabIndex="-1" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="booking-modal-title" className="modal-title">
                Confirm Slot Reservation
              </h2>
              <button
                type="button"
                className="alert-close-btn"
                onClick={() => setBookingSlot(null)}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleConfirmBooking}>
              <div className="modal-body">
                <div style={{ backgroundColor: '#eff6ff', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem' }}>
                  <p><strong>Equipment:</strong> {currentEquipment?.name}</p>
                  <p><strong>Date:</strong> {bookingSlot.date}</p>
                  <p><strong>Time Slot:</strong> {bookingSlot.startTime} - {bookingSlot.endTime}</p>
                  <p><strong>Reserved By:</strong> {currentUser.name} ({currentUser.role})</p>
                </div>

                <div className="form-group">
                  <label htmlFor="modal-project-title" className="form-label">
                    Project / Experiment Title <span className="required-star">*</span>
                  </label>
                  <input
                    id="modal-project-title"
                    type="text"
                    className="form-input"
                    placeholder="e.g., Real-time Signal Processing for FPGA Filter"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    required
                    aria-required="true"
                    aria-describedby={formError ? 'booking-error' : undefined}
                    autoFocus
                  />
                  <p className="form-help">Enter a concise title describing your experiment or academic project.</p>
                </div>

                {formError && (
                  <div id="booking-error" className="alert alert-error" style={{ padding: '0.6rem 0.8rem' }} role="alert">
                    <span>⚠ {formError}</span>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setBookingSlot(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Existing Bookings Table */}
      <div style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: '#0f172a' }}>
          Recent Laboratory Bookings
        </h2>
        {userBookings.length === 0 ? (
          <p style={{ color: '#64748b' }}>No bookings logged yet.</p>
        ) : (
          <div className="data-table-container">
            <table className="data-table" aria-label="Recent Equipment Bookings">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Time</th>
                  <th scope="col">Equipment</th>
                  <th scope="col">Department</th>
                  <th scope="col">Project Title</th>
                  <th scope="col">Reserved By</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {userBookings.map((b) => (
                  <tr key={b.id}>
                    <td>{b.date}</td>
                    <td>{b.startTime} - {b.endTime}</td>
                    <td><strong>{b.equipmentName}</strong></td>
                    <td><span className="dept-tag">{b.department}</span></td>
                    <td>{b.projectTitle}</td>
                    <td>{b.userName}</td>
                    <td>
                      <span className={`status-badge ${b.status === 'confirmed' ? 'available' : 'maintenance'}`}>
                        {b.status}
                      </span>
                    </td>
                    <td>
                      {b.status === 'confirmed' && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                          onClick={() => handleCancelBooking(b.id)}
                          aria-label={`Cancel booking for ${b.equipmentName}`}
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
