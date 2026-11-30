// server/services/projectAccessRequestService.js
import { store } from '../data/store.js';
import { sanitizeString, isValidDateFormat, isValidTimeFormat } from '../utils/sanitizer.js';

export class ProjectAccessRequestService {
  /**
   * Submits a new project access request with thorough server-side validation.
   * @param {object} payload - Access request payload
   * @param {object} user - Authenticated user submitting the request
   * @returns {object} Created access request entity
   */
  static submitRequest(payload, user) {
    if (typeof payload.projectTitle === 'string' && payload.projectTitle.length > 200) {
      throw { statusCode: 400, message: 'Project title cannot exceed 200 characters.' };
    }
    if (typeof payload.description === 'string' && payload.description.length > 2000) {
      throw { statusCode: 400, message: 'Project description cannot exceed 2000 characters.' };
    }

    const projectTitle = sanitizeString(payload.projectTitle, 150);
    const description = sanitizeString(payload.description, 1500);
    const deadline = sanitizeString(payload.deadline);
    const equipmentId = sanitizeString(payload.equipmentId);
    const facultyId = sanitizeString(payload.facultyId);
    const rawSlots = Array.isArray(payload.preferredSlots) ? payload.preferredSlots : [];

    // Validation
    if (!projectTitle || projectTitle.length < 5) {
      throw { statusCode: 400, message: 'Project title is required (minimum 5 characters).' };
    }
    if (!description || description.length < 15) {
      throw { statusCode: 400, message: 'Project description is required (minimum 15 characters explaining research goals).' };
    }
    if (!deadline || !isValidDateFormat(deadline)) {
      throw { statusCode: 400, message: 'A valid future deadline date (YYYY-MM-DD) is required.' };
    }
    const deadlineDate = new Date(deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (deadlineDate < today) {
      throw { statusCode: 400, message: 'Project deadline must be today or a future date.' };
    }

    // Equipment validation
    const equipment = store.getEquipmentById(equipmentId);
    if (!equipment) {
      throw { statusCode: 400, message: `Selected equipment (${equipmentId}) is invalid or not found.` };
    }

    // Faculty validation
    const faculty = store.getUserById(facultyId);
    if (!faculty || faculty.role !== 'faculty') {
      throw { statusCode: 400, message: 'A valid faculty supervisor must be selected.' };
    }

    // Preferred slots validation
    if (rawSlots.length === 0) {
      throw { statusCode: 400, message: 'At least one preferred lab time slot must be selected.' };
    }

    const preferredSlots = rawSlots.map(s => {
      const date = sanitizeString(s.date);
      const startTime = sanitizeString(s.startTime);
      const endTime = sanitizeString(s.endTime);
      if (!isValidDateFormat(date) || !isValidTimeFormat(startTime) || !isValidTimeFormat(endTime)) {
        throw { statusCode: 400, message: `Invalid slot format: ${date} ${startTime}-${endTime}` };
      }
      return { date, startTime, endTime };
    });

    const newRequest = store.addRequest({
      projectTitle,
      description,
      deadline,
      department: equipment.department,
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      facultyId: faculty.id,
      facultyName: faculty.name,
      studentId: user.id || 'stu-guest',
      studentName: user.name || 'Student Applicant',
      studentEmail: user.email || 'student@college.edu',
      preferredSlots
    });

    return newRequest;
  }

  /**
   * Retrieves requests with optional role/user filtering.
   * @param {object} [filters={}] - Optional status, facultyId, studentId, department filters
   * @returns {Array<object>} Filtered requests
   */
  static getRequests({ status, facultyId, studentId, department } = {}) {
    let requests = store.getAllRequests();

    if (status && status !== 'All') {
      requests = requests.filter(r => r.status.toLowerCase() === status.toLowerCase());
    }
    if (facultyId) {
      requests = requests.filter(r => r.facultyId === facultyId);
    }
    if (studentId) {
      requests = requests.filter(r => r.studentId === studentId);
    }
    if (department && department !== 'All') {
      requests = requests.filter(r => r.department === department);
    }

    return requests.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /**
   * Get single request by ID.
   * @param {string} id - Access request identifier
   * @returns {object} Access request entity
   */
  static getRequestById(id) {
    const cleanId = sanitizeString(id);
    const req = store.getRequestById(cleanId);
    if (!req) {
      throw { statusCode: 404, message: `Access request ${cleanId} not found.` };
    }
    return req;
  }
}
