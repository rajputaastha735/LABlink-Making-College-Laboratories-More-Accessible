// server/routes/allocationRoute.js
import { Router } from 'express';
import { ConflictResolver } from '../services/conflictResolver.js';
import { geminiService } from '../services/geminiService.js';
import { store } from '../data/store.js';
import { requireRole } from '../middleware/authMiddleware.js';
import { validateOverrideInput } from '../middleware/validationMiddleware.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';
import { sanitizeString } from '../utils/sanitizer.js';

const router = Router();

// POST /api/allocations/batch - Batch allocation across competing requests
router.post('/batch', async (req, res, next) => {
  try {
    const inputRequests = Array.isArray(req.body?.requests) && req.body.requests.length > 0
      ? req.body.requests
      : store.getAllRequests().filter(r => r.status === 'pending');

    const allEquipment = store.getAllEquipment();
    const existingBookings = store.getAllBookings();

    // Pure deterministic batch allocation
    const allocations = ConflictResolver.batchAllocate({
      requests: inputRequests,
      allEquipment,
      existingBookings
    });

    // Attach explanations using geminiService with fallback
    for (const alloc of allocations) {
      if (!alloc.explanation) {
        alloc.explanation = alloc.decision === 'allocated'
          ? `Allocated confirmed slot ${alloc.slot.date} (${alloc.slot.startTime}-${alloc.slot.endTime}) for ${alloc.equipmentName}. Priority score: ${alloc.scoreBreakdown.totalScore} (Urgency: ${alloc.scoreBreakdown.deadlineUrgency}, Stage: ${alloc.scoreBreakdown.stageLabel}). Constraints evaluated: ${alloc.constraintsConsidered.join('; ')}.`
          : alloc.decision === 'alternative'
          ? `Preferred slot saturated; routed to feasible alternative ${alloc.alternative.equipmentName || alloc.equipmentName} on ${alloc.slot.date} (${alloc.slot.startTime}-${alloc.slot.endTime}) within deadline.`
          : `Waitlisted due to capacity constraints across all preferred windows prior to deadline ${alloc.constraintsConsidered[0] || ''}.`;
      }
    }

    return sendSuccess(res, allocations, 200, 'Batch allocation executed');
  } catch (err) {
    next(err);
  }
});

// POST /api/allocations/:id/override - Faculty override for an allocation
router.post('/:id/override', requireRole(['faculty', 'admin']), validateOverrideInput, (req, res, next) => {
  try {
    const { decision, reason, slot, equipmentId } = req.body || {};
    const cleanReason = sanitizeString(reason, 500);

    if (!cleanReason || cleanReason.length < 5) {
      return sendError(
        res,
        'A mandatory justification reason of at least 5 characters is required for the audit trail.',
        400,
        null,
        'REASON_REQUIRED'
      );
    }

    const request = store.getRequestById(req.params.id);
    if (!request) {
      return sendError(res, `Request ${req.params.id} not found.`, 404, null, 'NOT_FOUND');
    }

    const originalDecision = request.allocationDecision || request.status || 'pending';
    const newDecision = sanitizeString(decision || 'allocated').toLowerCase();

    // Audit trail logging
    const auditEntry = store.addAuditLog({
      requestId: request.id,
      originalDecision,
      newDecision,
      facultyId: req.user.id,
      facultyName: req.user.name,
      reason: cleanReason
    });

    const updated = store.updateRequestAllocation(request.id, {
      allocationDecision: newDecision,
      overrideDetails: {
        byFacultyId: req.user.id,
        byFacultyName: req.user.name,
        reason: cleanReason,
        overriddenAt: new Date().toISOString()
      },
      allocatedSlot: slot || request.preferredSlots?.[0] || null
    });

    return sendSuccess(res, {
      allocation: updated,
      auditEntry
    }, 200, `Allocation overridden to "${newDecision}". Audit trail logged.`);
  } catch (err) {
    next(err);
  }
});

export default router;
