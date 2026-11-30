// server/services/facultyApprovalService.js
import { store } from '../data/store.js';
import { sanitizeString } from '../utils/sanitizer.js';
import { ConflictResolver } from './conflictResolver.js';

export class FacultyApprovalService {
  /**
   * Retrieves access requests for faculty review with role enforcement.
   * @param {object} facultyUser - Authenticated faculty or admin user
   * @param {object} [filters={}] - Optional status filter
   * @returns {Array<object>} Sorted list of requests
   */
  static getFacultyRequests(facultyUser, { status } = {}) {
    if (facultyUser.role !== 'faculty' && facultyUser.role !== 'admin') {
      throw { statusCode: 403, message: 'Forbidden: Only faculty members can access the approval dashboard.' };
    }

    let requests = store.getAllRequests();

    // If specific faculty member, show their requests or all if admin
    if (facultyUser.role === 'faculty' && facultyUser.id) {
      // Filter for this faculty or unassigned
      const facultySpecific = requests.filter(r => r.facultyId === facultyUser.id);
      // If none explicitly matched, show all so any faculty can review in demo/testing
      requests = facultySpecific.length > 0 ? facultySpecific : requests;
    }

    if (status && status !== 'All') {
      requests = requests.filter(r => r.status.toLowerCase() === status.toLowerCase());
    }

    return requests.sort((a, b) => {
      // Pending first, then by date
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  /**
   * Reviews (approves or rejects) a project access request with comment and auto-booking.
   * @param {string} requestId - Target access request ID
   * @param {{ status: 'approved'|'rejected', comment: string }} payload - Review decision
   * @param {object} facultyUser - Authenticated faculty/admin user
   * @returns {{ request: object, autoBookedSlots: Array, message: string }}
   */
  static reviewRequest(requestId, { status, comment }, facultyUser) {
    if (facultyUser.role !== 'faculty' && facultyUser.role !== 'admin') {
      throw { statusCode: 403, message: 'Forbidden: Only faculty members have permission to approve or reject requests.' };
    }

    const cleanId = sanitizeString(requestId);
    const cleanStatus = sanitizeString(status).toLowerCase();
    const cleanComment = sanitizeString(comment, 500);

    if (cleanStatus !== 'approved' && cleanStatus !== 'rejected') {
      throw { statusCode: 400, message: 'Status must be either "approved" or "rejected".' };
    }

    if (cleanStatus === 'rejected' && (!cleanComment || cleanComment.length < 5)) {
      throw { statusCode: 400, message: 'A rejection comment explaining the reason is required (minimum 5 characters).' };
    }

    const request = store.getRequestById(cleanId);
    if (!request) {
      throw { statusCode: 404, message: `Access request ${cleanId} not found.` };
    }

    if (request.status !== 'pending') {
      throw { statusCode: 400, message: `Request is already ${request.status} and cannot be modified.` };
    }

    // Auto-booking preferred slots on approval if no conflict
    const bookedSlots = [];
    if (cleanStatus === 'approved' && Array.isArray(request.preferredSlots)) {
      for (const slot of request.preferredSlots) {
        const conflict = ConflictResolver.detectSlotConflict({
          equipmentId: request.equipmentId,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime
        });

        if (!conflict.hasConflict) {
          const newBooking = store.addBooking({
            equipmentId: request.equipmentId,
            equipmentName: request.equipmentName,
            department: request.department,
            userId: request.studentId,
            userName: request.studentName,
            userRole: 'student',
            projectTitle: request.projectTitle,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime
          });
          bookedSlots.push(newBooking);
        }
      }
    }

    const updated = store.updateRequestStatus(cleanId, cleanStatus, cleanComment);

    return {
      request: updated,
      autoBookedSlots: bookedSlots,
      message: cleanStatus === 'approved'
        ? (bookedSlots.length > 0 ? `Request approved and ${bookedSlots.length} slot(s) reserved.` : 'Request approved. Slots can now be booked in calendar.')
        : 'Request rejected.'
    };
  }
}
