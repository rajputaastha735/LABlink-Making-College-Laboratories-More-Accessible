// server/middleware/authMiddleware.js
import { store } from '../data/store.js';
import { sendError } from '../utils/responseHelper.js';

/**
 * Extracts role and user info from headers.
 * Supported headers:
 * - 'x-user-role': 'student' | 'faculty' | 'admin' (default: 'student')
 * - 'x-user-id': ID of active user in seed store
 */
export function extractUser(req, res, next) {
  const roleHeader = (req.headers['x-user-role'] || 'student').toLowerCase();
  const userIdHeader = req.headers['x-user-id'];

  let matchedUser = null;
  if (userIdHeader) {
    matchedUser = store.getUserById(userIdHeader);
  }

  if (!matchedUser) {
    // If not found by ID, find first user matching role or create fallback profile
    const usersOfRole = store.getUsersByRole(roleHeader);
    matchedUser = usersOfRole.length > 0 ? usersOfRole[0] : {
      id: `${roleHeader}-guest`,
      name: roleHeader === 'admin' ? 'Lab Administrator' : (roleHeader === 'faculty' ? 'Faculty In-Charge' : 'Student Guest'),
      role: roleHeader,
      department: 'Campus Central',
      email: `${roleHeader}@college.edu`
    };
  }

  // Ensure role matches requested role header
  req.user = {
    ...matchedUser,
    role: roleHeader
  };

  next();
}

/**
 * Middleware factory enforcing specific role permissions.
 * @param {string[]} allowedRoles
 */
export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        `Access denied. This action requires one of the following roles: [${allowedRoles.join(', ')}]. Current role: "${req.user?.role || 'none'}".`,
        403,
        { requiredRoles: allowedRoles, currentRole: req.user?.role },
        'FORBIDDEN'
      );
    }
    next();
  };
}
