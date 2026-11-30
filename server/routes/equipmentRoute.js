// server/routes/equipmentRoute.js
import { Router } from 'express';
import { EquipmentDiscoveryService } from '../services/equipmentDiscoveryService.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

const router = Router();

// GET /api/equipment - Discovery search & filters
router.get('/', (req, res, next) => {
  try {
    const { q, query, department, category, availability } = req.query;
    const searchTerm = q || query || '';
    const results = EquipmentDiscoveryService.searchEquipment({
      query: searchTerm,
      department,
      category,
      availability
    }, req.user);
    return sendSuccess(res, results, 200, 'Equipment retrieved successfully');
  } catch (err) {
    next(err);
  }
});

// GET /api/equipment/:id - Single equipment details
router.get('/:id', (req, res, next) => {
  try {
    const item = EquipmentDiscoveryService.getEquipmentDetails(req.params.id, req.user);
    if (!item) {
      return sendError(res, `Equipment with ID "${req.params.id}" not found.`, 404, null, 'NOT_FOUND');
    }
    return sendSuccess(res, item, 200, 'Equipment details retrieved');
  } catch (err) {
    next(err);
  }
});

export default router;
