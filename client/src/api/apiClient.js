// client/src/api/apiClient.js

/**
 * Client API wrapper for communicating with the LabLink Express REST backend.
 */
class ApiClient {
  constructor() {
    this.activeUser = {
      role: 'student',
      id: 'stu-01',
      name: 'Aarav Mehta'
    };
  }

  /**
   * Updates the active authenticated user profile for subsequent requests.
   * @param {{ id: string, name: string, role: string, department?: string }} user
   */
  setActiveUser(user) {
    this.activeUser = user;
  }

  /**
   * Retrieves current active user profile.
   * @returns {{ id: string, name: string, role: string, department?: string }}
   */
  getActiveUser() {
    return this.activeUser;
  }

  /**
   * Performs an HTTP request with automatic JSON parsing and error handling.
   * @param {string} endpoint - API endpoint path
   * @param {RequestInit} [options={}] - Fetch configuration
   * @returns {Promise<any>} Response data envelope
   */
  async request(endpoint, options = {}) {
    const url = endpoint.startsWith('/api') ? endpoint : `/api${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'x-user-role': this.activeUser.role,
      'x-user-id': this.activeUser.id || '',
      ...(options.headers || {})
    };

    const config = {
      ...options,
      headers
    };

    if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
      config.body = JSON.stringify(config.body);
    }

    const response = await fetch(url, config);
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.error?.message || data?.message || `HTTP error ${response.status}: ${response.statusText}`;
      const err = new Error(errorMsg);
      err.statusCode = response.status;
      err.code = data?.error?.code;
      err.details = data?.error?.details;
      throw err;
    }

    return data?.data !== undefined ? data.data : data;
  }

  /**
   * Checks backend service health and uptime status.
   * @returns {Promise<{ status: string, uptimeSeconds: number, service: string }>}
   */
  getHealth() {
    return this.request('/health');
  }

  /**
   * Fetches equipment catalogue with optional query, department, category, and availability filters.
   * @param {object} [params={}]
   * @returns {Promise<{ items: Array, total: number, filters: object }>}
   */
  getEquipment(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/equipment${query ? `?${query}` : ''}`);
  }

  /**
   * Fetches full details, access policy, and active bookings for a specific equipment item.
   * @param {string} id - Equipment identifier
   * @returns {Promise<object>}
   */
  getEquipmentById(id) {
    return this.request(`/equipment/${id}`);
  }

  /**
   * Fetches weekly calendar availability grid for an equipment item.
   * @param {string} equipmentId
   * @param {string} weekStartDate - YYYY-MM-DD
   * @returns {Promise<object>}
   */
  getWeeklyCalendar(equipmentId, weekStartDate) {
    return this.request(`/bookings/calendar?equipmentId=${encodeURIComponent(equipmentId)}&weekStartDate=${encodeURIComponent(weekStartDate)}`);
  }

  /**
   * Submits a new equipment slot booking.
   * @param {{ equipmentId: string, date: string, startTime: string, endTime: string, projectTitle: string }} bookingPayload
   * @returns {Promise<object>}
   */
  createBooking(bookingPayload) {
    return this.request('/bookings', {
      method: 'POST',
      body: bookingPayload
    });
  }

  /**
   * Suggests the earliest feasible slot or equivalent equipment before a project deadline.
   * @param {{ equipmentId: string, deadline?: string, durationHours?: number, preferredDate?: string }} params
   * @returns {Promise<object>}
   */
  suggestBestSlot(params) {
    return this.request('/bookings/suggest', {
      method: 'POST',
      body: params
    });
  }

  /**
   * Cancels an existing booking.
   * @param {string} bookingId
   * @returns {Promise<object>}
   */
  cancelBooking(bookingId) {
    return this.request(`/bookings/${bookingId}`, {
      method: 'DELETE'
    });
  }

  /**
   * Lists confirmed bookings with optional filters.
   * @param {object} [params={}]
   * @returns {Promise<Array>}
   */
  getBookings(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/bookings${query ? `?${query}` : ''}`);
  }

  /**
   * Lists project access applications with optional filtering.
   * @param {object} [params={}]
   * @returns {Promise<Array>}
   */
  getRequests(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/requests${query ? `?${query}` : ''}`);
  }

  /**
   * Triggers multi-constraint batch allocation optimization across pending requests.
   * @returns {Promise<Array>}
   */
  getAllocations() {
    return this.request('/allocations/batch', {
      method: 'POST',
      body: {}
    });
  }

  /**
   * Resolves a single slot conflict between two competing requests.
   * @param {object} [params={}]
   * @returns {Promise<object>}
   */
  resolveConflict(params = {}) {
    return this.request('/conflicts/resolve', {
      method: 'POST',
      body: params
    });
  }

  /**
   * Retrieves a concise 2-line AI summary of a project request for faculty review.
   * @param {string} requestId
   * @returns {Promise<{ summary: string, aiUsed: boolean }>}
   */
  getRequestSummary(requestId) {
    return this.request(`/requests/${requestId}/summary`);
  }

  /**
   * Overrides an allocation decision with mandatory faculty justification.
   * @param {string} requestId
   * @param {{ newDecision: string, reason: string }} payload
   * @returns {Promise<object>}
   */
  overrideAllocation(requestId, payload) {
    return this.request(`/allocations/${requestId}/override`, {
      method: 'POST',
      body: payload
    });
  }

  /**
   * Fetches faculty override audit trail logs.
   * @param {string} [requestId='']
   * @returns {Promise<Array>}
   */
  getAuditTrail(requestId = '') {
    return this.request(`/requests/audit-trail${requestId ? `?requestId=${requestId}` : ''}`);
  }

  /**
   * Submits a formal project access proposal.
   * @param {{ projectTitle: string, description: string, deadline: string, equipmentId: string, facultyId: string, preferredSlots: Array }} requestPayload
   * @returns {Promise<object>}
   */
  submitAccessRequest(requestPayload) {
    return this.request('/requests', {
      method: 'POST',
      body: requestPayload
    });
  }

  /**
   * Reviews (approves or rejects) a pending project access request.
   * @param {string} requestId
   * @param {{ status: 'approved'|'rejected', comment: string }} reviewPayload
   * @returns {Promise<object>}
   */
  reviewRequest(requestId, reviewPayload) {
    return this.request(`/requests/${requestId}/review`, {
      method: 'POST',
      body: reviewPayload
    });
  }

  /**
   * Retrieves campus-wide utilization metrics, department benchmarks, and underused assets (admin only).
   * @returns {Promise<object>}
   */
  getUtilisationMetrics() {
    return this.request('/optimiser');
  }

  /**
   * Executes empirical comparative simulation of Naive FCFS vs ConflictResolver batch allocation.
   * @returns {Promise<object>}
   */
  getSimulation() {
    return this.request('/optimiser/simulate');
  }

  /**
   * Analyzes free-text project description with Gemini AI (or keyword fallback) to recommend equipment.
   * @param {string} projectDescription
   * @returns {Promise<object>}
   */
  analyzeProjectWithAi(projectDescription) {
    return this.request('/assistant/analyse', {
      method: 'POST',
      body: { projectDescription }
    });
  }

  /**
   * Fetches available demo users filtered by role.
   * @param {string} [role='']
   * @returns {Promise<Array>}
   */
  getUsers(role = '') {
    return this.request(`/users${role ? `?role=${role}` : ''}`);
  }

  /**
   * Resets in-memory database store to initial seed state.
   * @returns {Promise<object>}
   */
  resetStore() {
    return this.request('/users/reset', { method: 'POST' });
  }
}

export const api = new ApiClient();
