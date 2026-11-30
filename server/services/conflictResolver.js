// server/services/conflictResolver.js
// Pure functions with deterministic core and zero network calls

import { store } from '../data/store.js';
import {
  DEADLINE_DAYS_TIER_1,
  DEADLINE_DAYS_TIER_2,
  DEADLINE_DAYS_TIER_3,
  DEADLINE_URGENCY_MAX,
  DEADLINE_URGENCY_MID,
  DEADLINE_URGENCY_LOW,
  DEADLINE_URGENCY_MIN,
  STAGE_POINTS_CRITICAL,
  STAGE_POINTS_MILESTONE,
  STAGE_POINTS_EXPLORATORY,
  USAGE_PENALTY_HEAVY,
  USAGE_PENALTY_MODERATE,
  USAGE_PENALTY_LIGHT,
  USAGE_PENALTY_NONE,
  ALTERNATIVES_PROTECTION_BONUS,
  ALTERNATIVES_BONUS_NONE,
  DEFAULT_OPERATING_START,
  DEFAULT_OPERATING_END
} from '../utils/constants.js';

export const STANDARD_SLOTS = [
  { startTime: '09:00', endTime: '10:00', label: '09:00 AM - 10:00 AM' },
  { startTime: '10:00', endTime: '11:00', label: '10:00 AM - 11:00 AM' },
  { startTime: '11:00', endTime: '12:00', label: '11:00 AM - 12:00 PM' },
  { startTime: '12:00', endTime: '13:00', label: '12:00 PM - 01:00 PM' },
  { startTime: '13:00', endTime: '14:00', label: '01:00 PM - 02:00 PM' },
  { startTime: '14:00', endTime: '15:00', label: '02:00 PM - 03:00 PM' },
  { startTime: '15:00', endTime: '16:00', label: '03:00 PM - 04:00 PM' },
  { startTime: '16:00', endTime: '17:00', label: '04:00 PM - 05:00 PM' }
];

// --- Scoring Helper Functions (< 40 lines each) ---

/**
 * Calculates deadline urgency score based on remaining days.
 * @param {string|Date} deadline
 * @returns {{ deadlineUrgency: number, daysUntilDeadline: number }}
 */
function calculateDeadlineUrgency(deadline) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const deadlineDate = new Date(deadline || now);
  const daysUntilDeadline = Math.max(0, Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24)));

  let deadlineUrgency = DEADLINE_URGENCY_MIN;
  if (daysUntilDeadline <= DEADLINE_DAYS_TIER_1) deadlineUrgency = DEADLINE_URGENCY_MAX;
  else if (daysUntilDeadline <= DEADLINE_DAYS_TIER_2) deadlineUrgency = DEADLINE_URGENCY_MID;
  else if (daysUntilDeadline <= DEADLINE_DAYS_TIER_3) deadlineUrgency = DEADLINE_URGENCY_LOW;

  return { deadlineUrgency, daysUntilDeadline };
}

/**
 * Computes project stage score from project title and description keywords.
 * @param {string} projectTitle
 * @param {string} description
 * @returns {{ projectStage: number, stageLabel: string }}
 */
function calculateProjectStage(projectTitle, description) {
  const text = `${projectTitle || ''} ${description || ''}`.toLowerCase();
  if (text.includes('capstone') || text.includes('thesis') || text.includes('final') || text.includes('failure analysis')) {
    return { projectStage: STAGE_POINTS_CRITICAL, stageLabel: 'Final Capstone / Critical Run' };
  }
  if (text.includes('exploration') || text.includes('initial') || text.includes('introductory')) {
    return { projectStage: STAGE_POINTS_EXPLORATORY, stageLabel: 'Initial Exploration' };
  }
  return { projectStage: STAGE_POINTS_MILESTONE, stageLabel: 'Milestone Prototyping' };
}

/**
 * Computes anti-hogging penalty from prior confirmed bookings count.
 * @param {number} pastBookingsCount
 * @returns {number}
 */
function calculatePastUsagePenalty(pastBookingsCount) {
  if (pastBookingsCount >= 3) return USAGE_PENALTY_HEAVY;
  if (pastBookingsCount === 2) return USAGE_PENALTY_MODERATE;
  if (pastBookingsCount === 1) return USAGE_PENALTY_LIGHT;
  return USAGE_PENALTY_NONE;
}

// --- Single Clash Helper Functions (< 40 lines each) ---

/**
 * Finds feasible alternative for single clash loser.
 * @param {object} equipment
 * @param {Array} eqList
 * @param {object} slot
 * @returns {object|null}
 */
function findSingleClashAlternative(equipment, eqList, slot) {
  // Option 1: Equivalent equipment
  const equivalentIds = equipment.equivalentIds || [];
  for (const eqId of equivalentIds) {
    const altEq = eqList.find(e => e.id === eqId);
    if (altEq && altEq.status !== 'Maintenance') {
      return {
        type: 'equivalent_equipment',
        equipmentId: altEq.id,
        equipmentName: altEq.name,
        department: altEq.department,
        slot: { ...slot }
      };
    }
  }

  // Option 2: Next open 1-hour slot on same equipment
  const nextSlot = STANDARD_SLOTS.find(s => s.startTime !== slot.startTime);
  if (nextSlot) {
    return {
      type: 'alternative_slot',
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      department: equipment.department,
      slot: {
        date: slot.date,
        startTime: nextSlot.startTime,
        endTime: nextSlot.endTime
      }
    };
  }

  return null;
}

/**
 * Constructs audit constraints considered for a single clash.
 * @param {object} equipment
 * @param {object} slot
 * @param {object} scoreA
 * @param {object} scoreB
 * @param {number} pastA
 * @param {number} pastB
 * @returns {string[]}
 */
function buildSingleClashConstraints(equipment, slot, scoreA, scoreB, pastA, pastB) {
  return [
    `Equipment: ${equipment.name} (${equipment.lab})`,
    `Contested Slot: ${slot.date} (${slot.startTime}-${slot.endTime})`,
    `Deadline Urgency: Team A (${scoreA.daysUntilDeadline} days) vs Team B (${scoreB.daysUntilDeadline} days)`,
    `Past Usage Penalty: Team A (${pastA} prior bookings, ${scoreA.pastUsagePenalty} pts) vs Team B (${pastB} prior bookings, ${scoreB.pastUsagePenalty} pts)`,
    `Stage: Team A (${scoreA.stageLabel}) vs Team B (${scoreB.stageLabel})`
  ];
}

// --- Batch Allocation Helper Functions (< 40 lines each) ---

/**
 * Builds slot usage registry map from existing non-cancelled bookings.
 * @param {Array} existingBookings
 * @returns {Map<string, number>}
 */
function buildSlotUsageRegistry(existingBookings) {
  const slotUsage = new Map();
  for (const b of existingBookings) {
    if (b.status !== 'cancelled') {
      const key = `${b.equipmentId}_${b.date}_${b.startTime}`;
      slotUsage.set(key, (slotUsage.get(key) || 0) + 1);
    }
  }
  return slotUsage;
}

/**
 * Scores and deterministically sorts pending requests.
 * @param {Array} requests
 * @param {Array} allEquipment
 * @param {Array} existingBookings
 * @returns {Array}
 */
function scoreAndSortBatchRequests(requests, allEquipment, existingBookings) {
  const scored = requests.map(req => {
    const equipment = allEquipment.find(e => e.id === req.equipmentId);
    const pastCount = existingBookings.filter(b => b.userId === req.studentId && b.status === 'confirmed').length;
    const hasAlt = (equipment?.equivalentIds?.length > 0);
    const score = ConflictResolver.scoreRequestForClash(req, pastCount, hasAlt);

    // Deterministic tiebreaker component from creation timestamp
    const submitTime = new Date(req.createdAt || 0).getTime();
    const tieBreakComponent = Math.round((2000000000000 - submitTime) / 10000000) % 10;
    score.totalScore += tieBreakComponent;

    return { ...req, equipment, score };
  });

  scored.sort((a, b) => {
    if (b.score.totalScore !== a.score.totalScore) {
      return b.score.totalScore - a.score.totalScore;
    }
    return a.id.localeCompare(b.id);
  });

  return scored;
}

/**
 * Tries to allocate one of the student's preferred slots.
 * @param {object} req
 * @param {Function} hasCapacity
 * @param {Function} bookSlot
 * @param {string[]} constraintsConsidered
 * @returns {object|null}
 */
function allocatePreferredSlot(req, hasCapacity, bookSlot, constraintsConsidered) {
  const preferredSlots = Array.isArray(req.preferredSlots) ? req.preferredSlots : [];
  for (const slot of preferredSlots) {
    if (req.deadline && slot.date > req.deadline) {
      constraintsConsidered.push(`Preferred slot ${slot.date} exceeds deadline ${req.deadline}`);
      continue;
    }
    if (hasCapacity(req.equipmentId, slot.date, slot.startTime)) {
      bookSlot(req.equipmentId, slot.date, slot.startTime);
      constraintsConsidered.push(`Allocated preferred slot ${slot.date} (${slot.startTime}-${slot.endTime})`);
      return { ...slot, equipmentId: req.equipmentId, equipmentName: req.equipmentName };
    }
    constraintsConsidered.push(`Preferred slot ${slot.date} (${slot.startTime}-${slot.endTime}) saturated`);
  }
  return null;
}

/**
 * Searches for a feasible alternative on equivalent equipment.
 * @param {object} req
 * @param {object} equipment
 * @param {Array} allEquipment
 * @param {Function} hasCapacity
 * @param {Function} bookSlot
 * @param {string[]} constraintsConsidered
 * @returns {object|null}
 */
function findEquivalentAlternative(req, equipment, allEquipment, hasCapacity, bookSlot, constraintsConsidered) {
  const equivalentIds = equipment?.equivalentIds || [];
  const preferredSlots = Array.isArray(req.preferredSlots) ? req.preferredSlots : [];

  for (const eqId of equivalentIds) {
    const altEq = allEquipment.find(e => e.id === eqId);
    if (!altEq || altEq.status === 'Maintenance') continue;

    if (altEq.accessPolicy && altEq.accessPolicy.allowedDepartments !== 'all') {
      const allowed = Array.isArray(altEq.accessPolicy.allowedDepartments)
        ? altEq.accessPolicy.allowedDepartments
        : [altEq.accessPolicy.allowedDepartments];
      if (!allowed.includes(req.department)) continue;
    }

    for (const slot of preferredSlots) {
      if (hasCapacity(eqId, slot.date, slot.startTime)) {
        bookSlot(eqId, slot.date, slot.startTime);
        constraintsConsidered.push(`Feasible alternative found on equivalent instrument: ${altEq.name} (${altEq.department})`);
        return {
          type: 'equivalent_equipment',
          equipmentId: altEq.id,
          equipmentName: altEq.name,
          department: altEq.department,
          slot
        };
      }
    }
  }
  return null;
}

/**
 * Searches for a feasible alternative time slot on the same equipment prior to deadline.
 * @param {object} req
 * @param {object} equipment
 * @param {Function} hasCapacity
 * @param {Function} bookSlot
 * @param {string[]} constraintsConsidered
 * @returns {object|null}
 */
function findTimeAlternative(req, equipment, hasCapacity, bookSlot, constraintsConsidered) {
  if (!equipment || equipment.status === 'Maintenance') return null;

  const preferredSlots = Array.isArray(req.preferredSlots) ? req.preferredSlots : [];
  const refDate = preferredSlots[0]?.date || req.deadline;
  if (!refDate || (req.deadline && refDate > req.deadline)) return null;

  for (const s of STANDARD_SLOTS) {
    if (hasCapacity(equipment.id, refDate, s.startTime)) {
      bookSlot(equipment.id, refDate, s.startTime);
      constraintsConsidered.push(`Feasible alternative scheduled on same equipment at ${refDate} (${s.startTime}-${s.endTime})`);
      return {
        type: 'alternative_time_slot',
        equipmentId: equipment.id,
        equipmentName: equipment.name,
        slot: { date: refDate, startTime: s.startTime, endTime: s.endTime }
      };
    }
  }
  return null;
}

/**
 * Validates whether a student satisfies the departmental access policy.
 * @param {object} equipment
 * @param {string} department
 * @param {string[]} constraintsConsidered
 * @returns {boolean}
 */
function checkDepartmentAccess(equipment, department, constraintsConsidered) {
  if (equipment?.accessPolicy && equipment.accessPolicy.allowedDepartments !== 'all') {
    const allowed = Array.isArray(equipment.accessPolicy.allowedDepartments)
      ? equipment.accessPolicy.allowedDepartments
      : [equipment.accessPolicy.allowedDepartments];
    if (!allowed.includes(department)) {
      constraintsConsidered.push(`Ineligible under access policy: restricted to [${allowed.join(', ')}]`);
      return false;
    }
  }
  return true;
}

/**
 * Picks the winner and loser of a clash using score, timestamp, and id.
 * @param {object} reqA
 * @param {object} reqB
 * @param {object} scoreA
 * @param {object} scoreB
 * @returns {{ winner: object, loser: object }}
 */
function pickClashWinnerLoser(reqA, reqB, scoreA, scoreB) {
  let aWins = scoreA.totalScore > scoreB.totalScore;
  if (scoreA.totalScore === scoreB.totalScore) {
    const timeA = new Date(reqA.createdAt || 0).getTime();
    const timeB = new Date(reqB.createdAt || 0).getTime();
    aWins = timeA !== timeB ? timeA < timeB : reqA.id.localeCompare(reqB.id) <= 0;
  }
  return {
    winner: aWins ? { ...reqA, score: scoreA } : { ...reqB, score: scoreB },
    loser: aWins ? { ...reqB, score: scoreB } : { ...reqA, score: scoreA }
  };
}

/**
 * Formats the final single clash resolution payload.
 * @param {object} equipment
 * @param {object} slot
 * @param {object} winner
 * @param {object} loser
 * @param {object|null} alternative
 * @param {string[]} constraintsConsidered
 * @returns {object}
 */
function formatClashResult(equipment, slot, winner, loser, alternative, constraintsConsidered) {
  return {
    slot,
    equipmentId: equipment.id,
    equipmentName: equipment.name,
    winner: {
      requestId: winner.id,
      projectTitle: winner.projectTitle,
      studentName: winner.studentName,
      department: winner.department,
      decision: 'allocated',
      score: winner.score
    },
    loser: {
      requestId: loser.id,
      projectTitle: loser.projectTitle,
      studentName: loser.studentName,
      department: loser.department,
      decision: alternative ? 'alternative' : 'waitlisted',
      alternative,
      score: loser.score
    },
    constraintsConsidered
  };
}

/**
 * Creates a structured allocation record for batch allocate.
 */
function createAllocationRecord(req, decision, slot, alternative, constraintsConsidered) {
  return {
    requestId: req.id,
    projectTitle: req.projectTitle,
    studentName: req.studentName,
    studentDepartment: req.department,
    equipmentId: req.equipmentId,
    equipmentName: req.equipmentName,
    decision,
    slot,
    alternative,
    scoreBreakdown: req.score,
    constraintsConsidered
  };
}

/**
 * Allocates an individual request within a batch allocation pass.
 * @param {object} req
 * @param {Array} allEquipment
 * @param {Function} hasCapacity
 * @param {Function} bookSlot
 * @returns {object}
 */
function allocateBatchRequestItem(req, allEquipment, hasCapacity, bookSlot) {
  const { equipment, score } = req;
  const constraintsConsidered = [
    `Deadline: ${req.deadline}`,
    `Priority Score: ${score.totalScore} (Urgency: ${score.deadlineUrgency}, Stage: ${score.stageLabel}, Past Usage: ${score.pastUsagePenalty})`
  ];

  const isEligible = checkDepartmentAccess(equipment, req.department, constraintsConsidered);
  if (!isEligible) {
    return createAllocationRecord(req, 'waitlisted', null, null, constraintsConsidered);
  }

  const allocatedSlot = allocatePreferredSlot(req, hasCapacity, bookSlot, constraintsConsidered);
  if (allocatedSlot) {
    return createAllocationRecord(req, 'allocated', allocatedSlot, null, constraintsConsidered);
  }

  const feasibleAlt = findEquivalentAlternative(req, equipment, allEquipment, hasCapacity, bookSlot, constraintsConsidered)
    || findTimeAlternative(req, equipment, hasCapacity, bookSlot, constraintsConsidered);

  if (feasibleAlt) {
    return createAllocationRecord(req, 'alternative', feasibleAlt.slot, feasibleAlt, constraintsConsidered);
  }

  constraintsConsidered.push('No feasible slot or equivalent instrument available prior to deadline');
  return createAllocationRecord(req, 'waitlisted', null, null, constraintsConsidered);
}

// --- Main ConflictResolver Class ---

export class ConflictResolver {
  /**
   * Evaluates single slot clash detection against confirmed bookings.
   * @param {object} params
   * @returns {{ hasConflict: boolean, reason?: string, code?: string, availableCapacity?: number, maxCapacity?: number }}
   */
  static detectSlotConflict({ equipment, equipmentId, existingBookings, date, startTime, endTime, excludeBookingId = null }) {
    const targetEq = equipment || (equipmentId ? store.getEquipmentById(equipmentId) : null);
    if (!targetEq) {
      return { hasConflict: true, reason: 'Equipment not found in catalogue.', code: 'EQUIPMENT_NOT_FOUND' };
    }
    if (targetEq.status === 'Maintenance') {
      return {
        hasConflict: true,
        reason: `Equipment "${targetEq.name}" is currently under maintenance and cannot be booked.`,
        code: 'EQUIPMENT_MAINTENANCE'
      };
    }

    const validSlot = STANDARD_SLOTS.some(s => s.startTime === startTime && s.endTime === endTime);
    if (!validSlot) {
      const isWithinOperatingHours = (startTime >= DEFAULT_OPERATING_START && endTime <= DEFAULT_OPERATING_END && startTime < endTime);
      if (!isWithinOperatingHours) {
        return {
          hasConflict: true,
          reason: `Slot ${startTime}-${endTime} is not a valid operating slot (${DEFAULT_OPERATING_START} to ${DEFAULT_OPERATING_END}).`,
          code: 'INVALID_SLOT_HOURS'
        };
      }
    }

    const bookings = existingBookings || store.getAllBookings();
    const overlappingBookings = bookings.filter(b => {
      if (b.equipmentId !== targetEq.id) return false;
      if (excludeBookingId && b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (b.date !== date) return false;
      return !(b.endTime <= startTime || b.startTime >= endTime);
    });

    const maxCapacity = targetEq.quantity || 1;
    if (overlappingBookings.length >= maxCapacity) {
      return {
        hasConflict: true,
        reason: `Slot ${startTime}-${endTime} on ${date} is already fully booked for ${targetEq.name} (Capacity: ${maxCapacity}/${maxCapacity}).`,
        code: 'SLOT_CLASH',
        existingBookingsCount: overlappingBookings.length,
        maxCapacity
      };
    }

    return {
      hasConflict: false,
      availableCapacity: maxCapacity - overlappingBookings.length,
      maxCapacity
    };
  }

  /**
   * Generates a weekly availability grid for a given equipment and week start date.
   * @param {string|object} equipment
   * @param {Array|string} existingBookings
   * @param {string} [weekStartDate]
   * @returns {object|null}
   */
  static getWeeklySchedule(equipment, existingBookings, weekStartDate) {
    const targetEq = typeof equipment === 'string'
      ? store.getEquipmentById(equipment)
      : (equipment || (arguments[0] ? store.getEquipmentById(arguments[0]) : null));

    const startDateStr = weekStartDate || (typeof existingBookings === 'string' ? existingBookings : null);
    if (!targetEq || !startDateStr) return null;

    const bookings = Array.isArray(existingBookings) ? existingBookings : store.getAllBookings();
    const startDate = new Date(startDateStr);
    const days = [];

    for (let i = 0; i < 5; i++) {
      const currentDay = new Date(startDate);
      currentDay.setDate(startDate.getDate() + i);
      const dateStr = currentDay.toISOString().split('T')[0];
      const dayName = currentDay.toLocaleDateString('en-US', { weekday: 'short' });

      const dayBookings = bookings.filter(
        b => b.equipmentId === targetEq.id && b.date === dateStr && b.status !== 'cancelled'
      );

      const slots = STANDARD_SLOTS.map(slot => {
        const slotBookings = dayBookings.filter(b => b.startTime === slot.startTime && b.endTime === slot.endTime);
        const bookedCount = slotBookings.length;
        const maxCap = targetEq.quantity || 1;
        const isBooked = bookedCount >= maxCap;

        let status = 'available';
        if (targetEq.status === 'Maintenance') {
          status = 'maintenance';
        } else if (isBooked) {
          status = 'booked';
        }

        return {
          startTime: slot.startTime,
          endTime: slot.endTime,
          label: slot.label,
          status,
          bookedCount,
          maxCapacity: maxCap,
          bookings: slotBookings.map(b => ({
            id: b.id,
            userName: b.userName,
            projectTitle: b.projectTitle
          }))
        };
      });

      days.push({
        date: dateStr,
        dayName,
        displayDate: currentDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        slots
      });
    }

    return {
      equipmentId: targetEq.id,
      equipmentName: targetEq.name,
      department: targetEq.department,
      lab: targetEq.lab,
      status: targetEq.status,
      weekStartDate: startDateStr,
      days
    };
  }

  /**
   * Scores a single request with transparent weighted factors.
   * @param {object} req
   * @param {number} [pastBookingsCount=0]
   * @param {boolean} [hasAlternatives=false]
   * @returns {object} Score breakdown with totalScore
   */
  static scoreRequestForClash(req, pastBookingsCount = 0, hasAlternatives = false) {
    const { deadlineUrgency, daysUntilDeadline } = calculateDeadlineUrgency(req.deadline);
    const { projectStage, stageLabel } = calculateProjectStage(req.projectTitle, req.description);
    const pastUsagePenalty = calculatePastUsagePenalty(pastBookingsCount);
    const alternativesFactor = hasAlternatives ? ALTERNATIVES_BONUS_NONE : ALTERNATIVES_PROTECTION_BONUS;

    const totalScore = deadlineUrgency + projectStage + pastUsagePenalty + alternativesFactor;

    return {
      deadlineUrgency,
      daysUntilDeadline,
      projectStage,
      stageLabel,
      pastUsagePenalty,
      pastBookingsCount,
      alternativesFactor,
      hasAlternatives,
      totalScore
    };
  }

  /**
   * Resolves a direct conflict between two competing requests for the same equipment and slot.
   * @param {object} params
   * @returns {object} Winner, loser, slot, and constraints considered
   */
  static resolveSingleClash({ requestA, requestB, equipment, existingBookings = [], allEquipment = [] }) {
    const slot = requestA.preferredSlots?.[0] || requestB.preferredSlots?.[0] || {
      date: new Date().toISOString().split('T')[0],
      startTime: '10:00',
      endTime: '11:00'
    };

    const pastA = existingBookings.filter(b => b.userId === requestA.studentId && b.status === 'confirmed').length;
    const pastB = existingBookings.filter(b => b.userId === requestB.studentId && b.status === 'confirmed').length;
    const eqList = allEquipment.length > 0 ? allEquipment : [equipment];

    const scoreA = this.scoreRequestForClash(requestA, pastA, equipment.equivalentIds?.length > 0);
    const scoreB = this.scoreRequestForClash(requestB, pastB, equipment.equivalentIds?.length > 0);

    const { winner, loser } = pickClashWinnerLoser(requestA, requestB, scoreA, scoreB);
    const alternative = findSingleClashAlternative(equipment, eqList, slot);
    const constraintsConsidered = buildSingleClashConstraints(equipment, slot, scoreA, scoreB, pastA, pastB);

    return formatClashResult(equipment, slot, winner, loser, alternative, constraintsConsidered);
  }

  /**
   * Allocates across competing requests to maximise students served while respecting deadlines and accessPolicy.
   * @param {object|Array} [options={}]
   * @returns {Array<object>} Batch allocation results
   */
  static batchAllocate(options = {}) {
    const requests = Array.isArray(options)
      ? options
      : (options.requests || store.getAllRequests().filter(r => r.status === 'pending'));
    const allEquipment = Array.isArray(options) ? store.getAllEquipment() : (options.allEquipment || store.getAllEquipment());
    const existingBookings = Array.isArray(options) ? store.getAllBookings() : (options.existingBookings || store.getAllBookings());

    const slotUsage = buildSlotUsageRegistry(existingBookings);

    const hasCapacity = (equipmentId, date, startTime) => {
      const eq = allEquipment.find(e => e.id === equipmentId);
      if (!eq || eq.status === 'Maintenance') return false;
      const key = `${equipmentId}_${date}_${startTime}`;
      return (slotUsage.get(key) || 0) < (eq.quantity || 1);
    };

    const bookSlot = (equipmentId, date, startTime) => {
      const key = `${equipmentId}_${date}_${startTime}`;
      slotUsage.set(key, (slotUsage.get(key) || 0) + 1);
    };

    const scoredRequests = scoreAndSortBatchRequests(requests, allEquipment, existingBookings);
    return scoredRequests.map(req => allocateBatchRequestItem(req, allEquipment, hasCapacity, bookSlot));
  }
}
