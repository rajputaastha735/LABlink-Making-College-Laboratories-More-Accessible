// server/middleware/validationMiddleware.js
import { sanitizeString, isValidDateFormat, isValidTimeFormat } from '../utils/sanitizer.js';
import { sendError } from '../utils/responseHelper.js';

/**
 * Recursively sanitizes any strings within an object or array.
 */
export function deepSanitize(val, maxLength = 2500) {
  if (typeof val === 'string') {
    return sanitizeString(val, maxLength);
  }
  if (Array.isArray(val)) {
    return val.map(item => deepSanitize(item, maxLength));
  }
  if (val !== null && typeof val === 'object') {
    const cleanObj = {};
    for (const [k, v] of Object.entries(val)) {
      cleanObj[k] = deepSanitize(v, maxLength);
    }
    return cleanObj;
  }
  return val;
}

/**
 * Global middleware to sanitize all string fields in req.body and req.query.
 */
export function sanitizeInputs(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = deepSanitize(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = deepSanitize(req.query, 500);
  }
  next();
}

/**
 * Validation middleware builder for declarative rule checking.
 */
export function validate(rules) {
  return (req, res, next) => {
    const data = req.body || {};

    for (const rule of rules) {
      const {
        field,
        type,
        required = false,
        minLength,
        maxLength,
        allowedValues,
        pattern,
        custom,
        label = field
      } = rule;

      const value = data[field];

      // 1. Required check
      if (required && (value === undefined || value === null || value === '')) {
        return sendError(res, `${label} is required.`, 400, null, 'VALIDATION_ERROR');
      }

      // If optional and not present, continue
      if (!required && (value === undefined || value === null || value === '')) {
        continue;
      }

      // 2. Type check
      if (type) {
        if (type === 'array') {
          if (!Array.isArray(value)) {
            return sendError(res, `${label} must be an array.`, 400, null, 'VALIDATION_ERROR');
          }
        } else if (type === 'number') {
          if (typeof value !== 'number' || isNaN(value)) {
            return sendError(res, `${label} must be a valid number.`, 400, null, 'VALIDATION_ERROR');
          }
        } else if (type === 'boolean') {
          if (typeof value !== 'boolean') {
            return sendError(res, `${label} must be a boolean.`, 400, null, 'VALIDATION_ERROR');
          }
        } else if (typeof value !== type) {
          return sendError(res, `${label} must be of type ${type}.`, 400, null, 'VALIDATION_ERROR');
        }
      }

      // 3. String Length / Array Size
      if (typeof value === 'string' || Array.isArray(value)) {
        if (minLength !== undefined && value.length < minLength) {
          return sendError(
            res,
            `${label} must be at least ${minLength} ${typeof value === 'string' ? 'characters' : 'items'}.`,
            400,
            null,
            'VALIDATION_ERROR'
          );
        }
        if (maxLength !== undefined && value.length > maxLength) {
          return sendError(
            res,
            `${label} cannot exceed ${maxLength} ${typeof value === 'string' ? 'characters' : 'items'}.`,
            400,
            null,
            'VALIDATION_ERROR'
          );
        }
      }

      // 4. Allowed values (Enum check)
      if (allowedValues && !allowedValues.includes(value)) {
        return sendError(
          res,
          `Invalid value for ${label}. Allowed values: [${allowedValues.join(', ')}].`,
          400,
          null,
          'INVALID_ENUM_VALUE'
        );
      }

      // 5. Pattern check (RegExp)
      if (pattern && typeof value === 'string' && !pattern.test(value)) {
        return sendError(res, `${label} format is invalid.`, 400, null, 'VALIDATION_ERROR');
      }

      // 6. Custom validator
      if (custom && typeof custom === 'function') {
        const customResult = custom(value, data);
        if (customResult !== true) {
          const errMsg = typeof customResult === 'string' ? customResult : `Invalid ${label}.`;
          return sendError(res, errMsg, 400, null, 'VALIDATION_ERROR');
        }
      }
    }

    next();
  };
}

// -------------------------------------------------------------
// Pre-configured validation middlewares for all core API routes
// -------------------------------------------------------------

/**
 * POST /api/assistant/analyse validation
 */
export const validateAssistantInput = (req, res, next) => {
  const input = req.body?.projectDescription || req.body?.description;
  if (!input || typeof input !== 'string' || input.trim().length < 10) {
    return sendError(res, 'Please provide a project description of at least 10 characters.', 400, null, 'VALIDATION_ERROR');
  }
  if (input.length > 2500) {
    return sendError(res, 'Project description cannot exceed 2500 characters.', 400, null, 'VALIDATION_ERROR');
  }
  if (req.body.department && typeof req.body.department !== 'string') {
    return sendError(res, 'Department must be a string.', 400, null, 'VALIDATION_ERROR');
  }
  next();
};

/**
 * POST /api/bookings validation
 */
export const validateBookingInput = validate([
  { field: 'equipmentId', label: 'Equipment ID', type: 'string', required: true, minLength: 3, maxLength: 50 },
  {
    field: 'date',
    label: 'Booking date',
    type: 'string',
    required: true,
    custom: val => isValidDateFormat(val) || 'Invalid booking date format. Expected YYYY-MM-DD.'
  },
  {
    field: 'startTime',
    label: 'Start time',
    type: 'string',
    required: true,
    custom: val => isValidTimeFormat(val) || 'Invalid slot time format. Expected HH:MM.'
  },
  {
    field: 'endTime',
    label: 'End time',
    type: 'string',
    required: true,
    custom: val => isValidTimeFormat(val) || 'Invalid slot time format. Expected HH:MM.'
  },
  { field: 'projectTitle', label: 'Project title', type: 'string', required: true, minLength: 3, maxLength: 150 }
]);

/**
 * POST /api/requests validation
 */
export const validateRequestInput = validate([
  { field: 'projectTitle', label: 'Project title', type: 'string', required: true, minLength: 5, maxLength: 150 },
  { field: 'description', label: 'Project description', type: 'string', required: true, minLength: 15, maxLength: 2000 },
  {
    field: 'deadline',
    label: 'Project deadline',
    type: 'string',
    required: true,
    custom: val => {
      if (!isValidDateFormat(val)) return 'A valid future deadline date (YYYY-MM-DD) is required.';
      const d = new Date(val);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (d < today) return 'Project deadline must be today or a future date.';
      return true;
    }
  },
  { field: 'equipmentId', label: 'Equipment ID', type: 'string', required: true, minLength: 3, maxLength: 50 },
  { field: 'facultyId', label: 'Faculty ID', type: 'string', required: true, minLength: 3, maxLength: 50 },
  {
    field: 'preferredSlots',
    label: 'Preferred lab slots',
    type: 'array',
    required: true,
    custom: slots => {
      if (!Array.isArray(slots) || slots.length === 0) {
        return 'At least one preferred lab time slot must be selected.';
      }
      for (const s of slots) {
        if (!s || typeof s !== 'object') return 'Each preferred slot must be an object.';
        if (!isValidDateFormat(s.date) || !isValidTimeFormat(s.startTime) || !isValidTimeFormat(s.endTime)) {
          return `Invalid slot format: ${s.date} ${s.startTime}-${s.endTime}`;
        }
      }
      return true;
    }
  }
]);

/**
 * POST /api/requests/:id/review validation
 */
export const validateReviewInput = validate([
  {
    field: 'status',
    label: 'Review status',
    type: 'string',
    required: true,
    allowedValues: ['approved', 'rejected']
  },
  {
    field: 'comment',
    label: 'Review comment',
    type: 'string',
    required: false,
    maxLength: 500,
    custom: (comment, data) => {
      if (data.status === 'rejected' && (!comment || comment.trim().length < 5)) {
        return 'A constructive rejection comment (minimum 5 characters) is required.';
      }
      return true;
    }
  }
]);

/**
 * POST /api/allocations/:id/override and POST /api/requests/:id/override validation
 */
export const validateOverrideInput = (req, res, next) => {
  const { decision, reason } = req.body || {};
  if (decision && !['allocated', 'alternative', 'waitlisted'].includes(decision.toLowerCase())) {
    return sendError(res, 'Invalid decision. Allowed values: [allocated, alternative, waitlisted].', 400, null, 'VALIDATION_ERROR');
  }
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';
  if (!cleanReason || cleanReason.length < 5) {
    return sendError(
      res,
      'A mandatory justification reason of at least 5 characters is required for the audit trail.',
      400,
      null,
      'REASON_REQUIRED'
    );
  }
  if (cleanReason.length > 500) {
    return sendError(res, 'Override justification reason cannot exceed 500 characters.', 400, null, 'VALIDATION_ERROR');
  }
  next();
};
