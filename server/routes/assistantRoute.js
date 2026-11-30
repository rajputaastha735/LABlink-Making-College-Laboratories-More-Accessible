// server/routes/assistantRoute.js
import { Router } from 'express';
import { AiAssistantService } from '../services/aiAssistantService.js';
import { validateAssistantInput } from '../middleware/validationMiddleware.js';
import { sendSuccess } from '../utils/responseHelper.js';

const router = Router();

// POST /api/assistant/analyse - Free-text project requirement analysis with input validation
router.post('/analyse', validateAssistantInput, async (req, res, next) => {
  try {
    const { projectDescription, description, department } = req.body;
    const input = projectDescription || description || '';
    const studentDept = department || req.user?.department || '';
    const result = await AiAssistantService.analyzeProject(input, studentDept, req.user);
    return sendSuccess(res, result, 200, 'Project analysis completed');
  } catch (err) {
    next(err);
  }
});

export default router;
