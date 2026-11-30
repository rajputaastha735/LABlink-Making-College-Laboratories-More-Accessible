// server/routes/userRoute.js
import { Router } from 'express';
import { store } from '../data/store.js';
import { sendSuccess } from '../utils/responseHelper.js';

const router = Router();

// GET /api/users - List users with optional role filtering
router.get('/', (req, res, next) => {
  try {
    const { role } = req.query;
    let users = store.getAllUsers();
    if (role) {
      users = store.getUsersByRole(role.toLowerCase());
    }
    // Return safe user objects (no sensitive fields)
    const safeUsers = users.map(u => ({
      id: u.id,
      name: u.name,
      department: u.department,
      lab: u.lab,
      role: u.role,
      email: u.email,
      designation: u.designation,
      currentProject: u.currentProject
    }));
    return sendSuccess(res, safeUsers, 200, 'Users retrieved');
  } catch (err) {
    next(err);
  }
});

// POST /api/users/reset - Reset in-memory data store for clean testing
router.post('/reset', (req, res, next) => {
  try {
    store.reset();
    return sendSuccess(res, { message: 'Database reset to initial seed state.' }, 200);
  } catch (err) {
    next(err);
  }
});

export default router;
