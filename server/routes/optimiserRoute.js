// server/routes/optimiserRoute.js
import { Router } from 'express';
import { UtilisationOptimiser } from '../services/utilisationOptimiser.js';
import { sendSuccess } from '../utils/responseHelper.js';

const router = Router();

// GET /api/optimiser/simulate - Compare FCFS vs ConflictResolver batch allocation simulation
router.get('/simulate', async (req, res, next) => {
  try {
    const simulation = await UtilisationOptimiser.runSimulation();
    return sendSuccess(res, simulation, 200, 'Laboratory allocation simulation completed');
  } catch (err) {
    next(err);
  }
});

// GET /api/optimiser - Utilisation metrics & optimization insights (Admin only)
router.get('/', async (req, res, next) => {
  try {
    const metrics = await UtilisationOptimiser.getUtilisationMetrics(req.user);
    return sendSuccess(res, metrics, 200, 'Laboratory utilisation metrics and optimization insights retrieved');
  } catch (err) {
    next(err);
  }
});

export default router;
