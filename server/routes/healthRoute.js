// server/routes/healthRoute.js
import { Router } from 'express';
import { sendSuccess } from '../utils/responseHelper.js';

const router = Router();

router.get('/health', (req, res) => {
  return sendSuccess(res, {
    status: 'healthy',
    service: 'LabLink API',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  }, 200, 'Service is operational');
});

export default router;
