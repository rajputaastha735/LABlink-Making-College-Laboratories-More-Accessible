// server/routes/requestRoute.js
import { Router } from 'express';
import { ProjectAccessRequestService } from '../services/projectAccessRequestService.js';
import { FacultyApprovalService } from '../services/facultyApprovalService.js';
import { ConflictResolver } from '../services/conflictResolver.js';
import { store } from '../data/store.js';
import { requireRole } from '../middleware/authMiddleware.js';
import {
  validateRequestInput,
  validateReviewInput,
  validateOverrideInput
} from '../middleware/validationMiddleware.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';
import { sanitizeString } from '../utils/sanitizer.js';

const router = Router();

// GET /api/requests - List requests (filtered by status, student, or faculty)
router.get('/', (req, res, next) => {
  try {
    const { status, facultyId, studentId, department } = req.query;

    if (req.user.role === 'faculty') {
      const requests = FacultyApprovalService.getFacultyRequests(req.user, { status });
      return sendSuccess(res, requests, 200, 'Faculty requests retrieved');
    }

    const requests = ProjectAccessRequestService.getRequests({ status, facultyId, studentId, department });
    return sendSuccess(res, requests, 200, 'Requests retrieved');
  } catch (err) {
    next(err);
  }
});

// GET /api/requests/audit-trail - Retrieve faculty override audit logs
router.get('/audit-trail', (req, res, next) => {
  try {
    const logs = store.getAuditTrail(req.query.requestId || null);
    return sendSuccess(res, logs, 200, 'Audit trail logs retrieved');
  } catch (err) {
    next(err);
  }
});

// GET /api/requests/allocations - Batch allocation decisions for all pending requests
router.get('/allocations', async (req, res, next) => {
  try {
    const pendingRequests = store.getAllRequests().filter(r => r.status === 'pending');
    const allocations = await ConflictResolver.batchAllocate(pendingRequests);
    return sendSuccess(res, allocations, 200, 'Batch allocations evaluated');
  } catch (err) {
    next(err);
  }
});

// GET /api/requests/:id/summary - 2-line AI summary for faculty review with fallback
router.get('/:id/summary', async (req, res, next) => {
  try {
    const request = ProjectAccessRequestService.getRequestById(req.params.id);
    const equipment = store.getEquipmentById(request.equipmentId);

    const { geminiService } = await import('../services/geminiService.js');
    const summaryResult = await geminiService.summarizeRequest(request, equipment);

    return sendSuccess(res, summaryResult, 200, 'Request summary generated');
  } catch (err) {
    next(err);
  }
});

// GET /api/requests/:id - Single request details
router.get('/:id', (req, res, next) => {
  try {
    const request = ProjectAccessRequestService.getRequestById(req.params.id);
    return sendSuccess(res, request, 200, 'Request details retrieved');
  } catch (err) {
    next(err);
  }
});

// POST /api/requests - Submit new project access request
router.post('/', validateRequestInput, (req, res, next) => {
  try {
    const newRequest = ProjectAccessRequestService.submitRequest(req.body, req.user);
    return sendSuccess(res, newRequest, 201, 'Project access request submitted successfully');
  } catch (err) {
    next(err);
  }
});

// POST /api/requests/:id/review - Faculty review (approve / reject)
router.post('/:id/review', requireRole(['faculty', 'admin']), validateReviewInput, (req, res, next) => {
  try {
    const result = FacultyApprovalService.reviewRequest(req.params.id, req.body, req.user);
    return sendSuccess(res, result, 200, result.message);
  } catch (err) {
    next(err);
  }
});

// POST /api/requests/:id/override - Faculty override an allocation decision
router.post('/:id/override', requireRole(['faculty', 'admin']), validateOverrideInput, (req, res, next) => {
  try {
    const { decision, reason, slot, equipmentId } = req.body;
    const cleanReason = sanitizeString(reason, 500);

    if (!cleanReason || cleanReason.length < 5) {
      return sendError(res, 'An override reason of at least 5 characters is required for the audit trail.', 400, null, 'REASON_REQUIRED');
    }

    const request = store.getRequestById(req.params.id);
    if (!request) {
      return sendError(res, `Request ${req.params.id} not found.`, 404, null, 'NOT_FOUND');
    }

    const originalDecision = request.allocationDecision || request.status || 'pending';
    const newDecision = sanitizeString(decision || 'allocated').toLowerCase();

    // Log in audit trail
    const auditEntry = store.addAuditLog({
      requestId: request.id,
      originalDecision,
      newDecision,
      facultyId: req.user.id,
      facultyName: req.user.name,
      reason: cleanReason
    });

    // Update request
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
      request: updated,
      auditEntry
    }, 200, `Allocation overridden to "${newDecision}" with audit log recorded.`);
  } catch (err) {
    next(err);
  }
});

export default router;
