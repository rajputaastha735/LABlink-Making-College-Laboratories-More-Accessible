// server/data/store.js
import { initialEquipment, initialUsers, initialBookings, initialRequests } from './seed.js';

class LabLinkStore {
  constructor() {
    this.reset();
  }

  reset() {
    // Deep clone initial seed data
    this.equipment = JSON.parse(JSON.stringify(initialEquipment));
    this.users = JSON.parse(JSON.stringify(initialUsers));
    this.bookings = JSON.parse(JSON.stringify(initialBookings));
    this.requests = JSON.parse(JSON.stringify(initialRequests));
    this.auditTrail = [];
  }

  // Equipment methods
  getAllEquipment() {
    return [...this.equipment];
  }

  getEquipmentById(id) {
    return this.equipment.find(e => e.id === id) || null;
  }

  updateEquipmentStatus(id, status) {
    const item = this.equipment.find(e => e.id === id);
    if (item) {
      item.status = status;
      return { ...item };
    }
    return null;
  }

  // Users methods
  getAllUsers() {
    return [...this.users];
  }

  getUserById(id) {
    return this.users.find(u => u.id === id) || null;
  }

  getUsersByRole(role) {
    return this.users.filter(u => u.role === role);
  }

  // Bookings methods
  getAllBookings() {
    return [...this.bookings];
  }

  getBookingById(id) {
    return this.bookings.find(b => b.id === id) || null;
  }

  getBookingsForEquipment(equipmentId) {
    return this.bookings.filter(b => b.equipmentId === equipmentId && b.status !== 'cancelled');
  }

  getBookingsForDate(date) {
    return this.bookings.filter(b => b.date === date && b.status !== 'cancelled');
  }

  addBooking(bookingData) {
    const newBooking = {
      id: `book-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      ...bookingData
    };
    this.bookings.push(newBooking);
    return { ...newBooking };
  }

  cancelBooking(id) {
    const booking = this.bookings.find(b => b.id === id);
    if (booking) {
      booking.status = 'cancelled';
      return { ...booking };
    }
    return null;
  }

  // Requests methods
  getAllRequests() {
    return [...this.requests];
  }

  getRequestById(id) {
    return this.requests.find(r => r.id === id) || null;
  }

  getRequestsForFaculty(facultyId) {
    return this.requests.filter(r => r.facultyId === facultyId);
  }

  addRequest(requestData) {
    const newRequest = {
      id: `req-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      status: 'pending',
      facultyComment: '',
      createdAt: new Date().toISOString(),
      ...requestData
    };
    this.requests.push(newRequest);
    return { ...newRequest };
  }

  updateRequestStatus(id, status, facultyComment = '') {
    const request = this.requests.find(r => r.id === id);
    if (request) {
      request.status = status;
      request.facultyComment = facultyComment;
      request.reviewedAt = new Date().toISOString();
      return { ...request };
    }
    return null;
  }

  // Override & Allocation storage
  updateRequestAllocation(id, allocationUpdate) {
    const request = this.requests.find(r => r.id === id);
    if (request) {
      Object.assign(request, allocationUpdate);
      return { ...request };
    }
    return null;
  }

  // Audit trail for faculty overrides
  addAuditLog({ requestId, originalDecision, newDecision, facultyId, facultyName, reason }) {
    const entry = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      requestId,
      originalDecision,
      newDecision,
      facultyId,
      facultyName,
      reason,
      timestamp: new Date().toISOString()
    };
    this.auditTrail.unshift(entry);
    return { ...entry };
  }

  getAuditTrail(requestId = null) {
    if (requestId) {
      return this.auditTrail.filter(a => a.requestId === requestId);
    }
    return [...this.auditTrail];
  }
}

// Export singleton instance
export const store = new LabLinkStore();
