// server/routes/conflictRoute.js
import { Router } from 'express';
import { ConflictResolver } from '../services/conflictResolver.js';
import { geminiService } from '../services/geminiService.js';
import { store } from '../data/store.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

const router = Router();

// POST /api/conflicts/resolve - Resolves single clash between competing requests
router.post('/resolve', async (req, res, next) => {
  try {
    const { requestAId, requestBId, equipmentId } = req.body || {};

    let reqA = requestAId ? store.getRequestById(requestAId) : null;
    let reqB = requestBId ? store.getRequestById(requestBId) : null;

    // Seeded demo clash fallback: req-01 vs req-02 on scarce GPU Workstation (eq-cse-01)
    if (!reqA || !reqB) {
      reqA = store.getRequestById('req-01');
      reqB = store.getRequestById('req-02');
    }

    if (!reqA || !reqB) {
      return sendError(res, 'Competing requests for clash resolution could not be loaded.', 404);
    }

    const targetEqId = equipmentId || reqA.equipmentId || reqB.equipmentId;
    const equipment = store.getEquipmentById(targetEqId);
    if (!equipment) {
      return sendError(res, `Target equipment ${targetEqId} not found.`, 404);
    }

    const existingBookings = store.getAllBookings();
    const allEquipment = store.getAllEquipment();

    // Pure deterministic conflict resolution
    const clashResult = ConflictResolver.resolveSingleClash({
      requestA: reqA,
      requestB: reqB,
      equipment,
      existingBookings,
      allEquipment
    });

    // Generate plain-language fairness explanation (Gemini with template fallback)
    const { explanation, aiUsed } = await geminiService.explainClashDecision(clashResult);

    return sendSuccess(res, {
      ...clashResult,
      explanation,
      aiUsed,
      demoClash: !requestAId && !requestBId
    }, 200, 'Single clash resolved with deterministic weighted scoring');
  } catch (err) {
    next(err);
  }
});

export default router;
