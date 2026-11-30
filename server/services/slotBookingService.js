// server/services/slotBookingService.js
import { store } from '../data/store.js';
import { ConflictResolver, STANDARD_SLOTS } from './conflictResolver.js';
import { sanitizeString, isValidDateFormat, isValidTimeFormat } from '../utils/sanitizer.js';
import { DEFAULT_MAX_HOURS_PER_BOOKING } from '../utils/constants.js';

// --- Booking Validation & Verification Helpers (< 40 lines each) ---

/**
 * Validates format and presence of booking input parameters.
 * @param {object} params
 * @returns {{ cleanEquipmentId: string, cleanDate: string, cleanStartTime: string, cleanEndTime: string, cleanProjectTitle: string }}
 */
function validateBookingInputParams({ equipmentId, date, startTime, endTime, projectTitle }) {
  const cleanEquipmentId = sanitizeString(equipmentId);
  const cleanDate = sanitizeString(date);
  const cleanStartTime = sanitizeString(startTime);
  const cleanEndTime = sanitizeString(endTime);
  const cleanProjectTitle = sanitizeString(projectTitle, 150);

  if (!cleanEquipmentId) {
    throw { statusCode: 400, message: 'Equipment ID is required.' };
  }
  if (!isValidDateFormat(cleanDate)) {
    throw { statusCode: 400, message: 'Invalid booking date format. Expected YYYY-MM-DD.' };
  }
  if (!isValidTimeFormat(cleanStartTime) || !isValidTimeFormat(cleanEndTime)) {
    throw { statusCode: 400, message: 'Invalid slot time format. Expected HH:MM.' };
  }
  if (!cleanProjectTitle || cleanProjectTitle.length < 3) {
    throw { statusCode: 400, message: 'Project title is required (minimum 3 characters).' };
  }

  return { cleanEquipmentId, cleanDate, cleanStartTime, cleanEndTime, cleanProjectTitle };
}

/**
 * Verifies equipment exists and is not currently under maintenance.
 * @param {string} equipmentId
 * @returns {object} Equipment entity
 */
function verifyEquipmentForBooking(equipmentId) {
  const equipment = store.getEquipmentById(equipmentId);
  if (!equipment) {
    throw { statusCode: 404, message: `Equipment ${equipmentId} does not exist.` };
  }
  if (equipment.status === 'Maintenance') {
    throw {
      statusCode: 409,
      message: `Equipment "${equipment.name}" is currently under maintenance and cannot be booked.`,
      code: 'EQUIPMENT_MAINTENANCE'
    };
  }
  return equipment;
}

/**
 * Enforces booking duration and departmental access policy eligibility.
 * @param {object} equipment
 * @param {object} user
 * @param {string} startTime
 * @param {string} endTime
 */
async function enforceBookingPolicy(equipment, user, startTime, endTime) {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const durationHours = Math.max(1, (endH * 60 + endM - (startH * 60 + startM)) / 60);

  const maxAllowedHours = equipment.accessPolicy?.maxHoursPerBooking || DEFAULT_MAX_HOURS_PER_BOOKING;
  if (durationHours > maxAllowedHours) {
    throw {
      statusCode: 400,
      message: `Booking duration (${durationHours} hrs) exceeds the maximum allowed ${maxAllowedHours} hour(s) per booking for this equipment under its access policy.`,
      code: 'MAX_HOURS_EXCEEDED'
    };
  }

  const { AccessPolicyService } = await import('./accessPolicyService.js');
  const eligibility = AccessPolicyService.checkEligibility(equipment, user, durationHours);
  if (!eligibility.isEligible) {
    throw {
      statusCode: 403,
      message: `Access Policy Restriction: ${eligibility.reasons.join(' ')}`,
      code: 'ACCESS_POLICY_RESTRICTION',
      reasons: eligibility.reasons
    };
  }
}

/**
 * Checks for slot clash with existing confirmed bookings.
 * @param {string} equipmentId
 * @param {string} date
 * @param {string} startTime
 * @param {string} endTime
 */
function verifySlotClash(equipmentId, date, startTime, endTime) {
  const conflictCheck = ConflictResolver.detectSlotConflict({
    equipmentId,
    date,
    startTime,
    endTime
  });

  if (conflictCheck.hasConflict) {
    throw {
      statusCode: 409,
      message: conflictCheck.reason,
      code: conflictCheck.code || 'SLOT_CONFLICT'
    };
  }
}

// --- Main SlotBookingService Class ---

export class SlotBookingService {
  /**
   * Creates a new slot booking after verifying conflict resolution.
   * @param {object} bookingData
   * @param {object} user
   * @returns {Promise<object>} Created booking entity
   */
  static async createBooking({ equipmentId, date, startTime, endTime, projectTitle }, user) {
    const {
      cleanEquipmentId,
      cleanDate,
      cleanStartTime,
      cleanEndTime,
      cleanProjectTitle
    } = validateBookingInputParams({ equipmentId, date, startTime, endTime, projectTitle });

    const equipment = verifyEquipmentForBooking(cleanEquipmentId);
    await enforceBookingPolicy(equipment, user, cleanStartTime, cleanEndTime);
    verifySlotClash(cleanEquipmentId, cleanDate, cleanStartTime, cleanEndTime);

    return store.addBooking({
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      department: equipment.department,
      userId: user.id || 'anonymous-user',
      userName: user.name || 'Anonymous User',
      userRole: user.role || 'student',
      projectTitle: cleanProjectTitle,
      date: cleanDate,
      startTime: cleanStartTime,
      endTime: cleanEndTime
    });
  }

  /**
   * Retrieves weekly calendar grid for an equipment.
   * @param {string} equipmentId
   * @param {string} weekStartDate
   * @returns {object} Weekly schedule with 1-hour slots
   */
  static getWeeklyCalendar(equipmentId, weekStartDate) {
    const cleanEquipmentId = sanitizeString(equipmentId);
    const cleanDate = sanitizeString(weekStartDate);

    if (!isValidDateFormat(cleanDate)) {
      throw { statusCode: 400, message: 'Invalid week start date. Expected YYYY-MM-DD.' };
    }

    const schedule = ConflictResolver.getWeeklySchedule(cleanEquipmentId, cleanDate);
    if (!schedule) {
      throw { statusCode: 404, message: `Equipment ${cleanEquipmentId} not found.` };
    }

    return schedule;
  }

  /**
   * Cancels a booking with permission check.
   * @param {string} bookingId
   * @param {object} user
   * @returns {object} Cancelled booking entity
   */
  static cancelBooking(bookingId, user) {
    const cleanId = sanitizeString(bookingId);
    const booking = store.getBookingById(cleanId);
    if (!booking) {
      throw { statusCode: 404, message: `Booking ${cleanId} not found.` };
    }

    if (user.role !== 'admin' && booking.userId !== user.id) {
      throw { statusCode: 403, message: 'You are not authorized to cancel this booking.' };
    }

    return store.cancelBooking(cleanId);
  }

  /**
   * Lists all bookings with optional filtering.
   * @param {object} [filters={}]
   * @returns {Array<object>} Filtered bookings
   */
  static listBookings({ department, equipmentId, userId } = {}) {
    let bookings = store.getAllBookings();

    if (department && department !== 'All') {
      bookings = bookings.filter(b => b.department === department);
    }
    if (equipmentId) {
      bookings = bookings.filter(b => b.equipmentId === equipmentId);
    }
    if (userId) {
      bookings = bookings.filter(b => b.userId === userId);
    }

    return bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /**
   * Suggests the earliest feasible slot on the equipment (or equivalent equipment)
   * before the deadline, respecting accessPolicy and current bookings.
   * @param {object} params
   * @param {string} params.equipmentId
   * @param {string} [params.deadline]
   * @param {number} [params.durationHours=1]
   * @param {string} [params.preferredDate]
   * @param {object} user
   * @returns {Promise<object>}
   */
  static async suggestBestSlot({ equipmentId, deadline, durationHours = 1, preferredDate } = {}, user = {}) {
    const cleanEquipmentId = sanitizeString(equipmentId);
    if (!cleanEquipmentId) {
      throw { statusCode: 400, message: 'Equipment ID is required.' };
    }

    const equipment = store.getEquipmentById(cleanEquipmentId);
    if (!equipment) {
      throw { statusCode: 404, message: `Equipment ${cleanEquipmentId} does not exist.` };
    }

    const { AccessPolicyService } = await import('./accessPolicyService.js');
    const maxHours = equipment.accessPolicy?.maxHoursPerBooking || DEFAULT_MAX_HOURS_PER_BOOKING;
    const requestedHours = Math.max(1, parseInt(durationHours, 10) || 1);

    if (requestedHours > maxHours) {
      throw {
        statusCode: 400,
        message: `Requested duration (${requestedHours} hrs) exceeds the maximum allowed ${maxHours} hour(s) per booking for this equipment.`,
        code: 'MAX_HOURS_EXCEEDED'
      };
    }

    const today = new Date();
    const startDate = preferredDate && isValidDateFormat(preferredDate) ? new Date(preferredDate) : today;
    startDate.setHours(0, 0, 0, 0);

    const deadlineDate = deadline && isValidDateFormat(deadline)
      ? new Date(deadline)
      : new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
    deadlineDate.setHours(23, 59, 59, 999);

    if (deadlineDate < startDate) {
      throw { statusCode: 400, message: 'Deadline cannot be before the start date.' };
    }

    const findSlot = (eq) => {
      const eligibility = AccessPolicyService.checkEligibility(eq, user, requestedHours);
      if (!eligibility.isEligible || eq.status === 'Maintenance') return null;

      const cur = new Date(startDate);
      let count = 0;
      while (cur <= deadlineDate && count < 14) {
        count++;
        const dayOfWeek = cur.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          const dateStr = cur.toISOString().split('T')[0];
          for (const s of STANDARD_SLOTS) {
            const conflict = ConflictResolver.detectSlotConflict({
              equipmentId: eq.id,
              date: dateStr,
              startTime: s.startTime,
              endTime: s.endTime
            });
            if (!conflict.hasConflict) {
              return {
                slot: { date: dateStr, startTime: s.startTime, endTime: s.endTime, label: s.label },
                availableCapacity: conflict.availableCapacity
              };
            }
          }
        }
        cur.setDate(cur.getDate() + 1);
      }
      return null;
    };

    const targetMatch = findSlot(equipment);
    const deadlineStr = deadlineDate.toISOString().split('T')[0];

    if (targetMatch) {
      const studentDept = user.department || 'all';
      return {
        suggestionType: 'direct_slot',
        equipmentId: equipment.id,
        equipmentName: equipment.name,
        department: equipment.department,
        slot: targetMatch.slot,
        reason: `Earliest available ${requestedHours}-hour slot on ${targetMatch.slot.date} before deadline (${deadlineStr}) matching ${studentDept} student requirements with ${targetMatch.availableCapacity} unit(s) open.`
      };
    }

    // Check equivalent equipment
    const equivalentIds = equipment.equivalentIds || [];
    for (const eqId of equivalentIds) {
      const altEq = store.getEquipmentById(eqId);
      if (!altEq) continue;
      const altMatch = findSlot(altEq);
      if (altMatch) {
        return {
          suggestionType: 'equivalent_equipment',
          equipmentId: altEq.id,
          equipmentName: altEq.name,
          department: altEq.department,
          slot: altMatch.slot,
          originalEquipmentId: equipment.id,
          originalEquipmentName: equipment.name,
          reason: `Target "${equipment.name}" is unavailable before deadline (${deadlineStr}); found earliest feasible slot on eligible equivalent instrument "${altEq.name}" (${altEq.department}) for ${altMatch.slot.date}.`
        };
      }
    }

    return {
      suggestionType: 'none',
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      slot: null,
      reason: `No open slots found on "${equipment.name}" or equivalent equipment before deadline (${deadlineStr}). We recommend submitting a Project Access Request to request priority scheduling.`
    };
  }
}
