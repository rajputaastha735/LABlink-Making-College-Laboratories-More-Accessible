// server/routes/bookingRoute.js
import { Router } from 'express';
import { SlotBookingService } from '../services/slotBookingService.js';
import { validateBookingInput } from '../middleware/validationMiddleware.js';
import { sendSuccess } from '../utils/responseHelper.js';

const router = Router();

// GET /api/bookings - List bookings
router.get('/', (req, res, next) => {
  try {
    const { department, equipmentId, userId } = req.query;
    const bookings = SlotBookingService.listBookings({ department, equipmentId, userId });
    return sendSuccess(res, bookings, 200, 'Bookings retrieved');
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings/calendar - Weekly slot availability grid
router.get('/calendar', (req, res, next) => {
  try {
    const { equipmentId, weekStartDate } = req.query;
    if (!equipmentId || !weekStartDate) {
      throw { statusCode: 400, message: 'Query parameters "equipmentId" and "weekStartDate" (YYYY-MM-DD) are required.' };
    }
    const calendar = SlotBookingService.getWeeklyCalendar(equipmentId, weekStartDate);
    return sendSuccess(res, calendar, 200, 'Weekly calendar schedule retrieved');
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings/suggest - Suggest best slot using availability, deadline & student requirements
router.post('/suggest', async (req, res, next) => {
  try {
    const suggestion = await SlotBookingService.suggestBestSlot(req.body, req.user);
    return sendSuccess(res, suggestion, 200, 'Best slot recommendation computed');
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings - Create new booking with clash detection and central validation
router.post('/', validateBookingInput, async (req, res, next) => {
  try {
    const booking = await SlotBookingService.createBooking(req.body, req.user);
    return sendSuccess(res, booking, 201, 'Slot booking confirmed successfully');
  } catch (err) {
    next(err);
  }
});

// DELETE /api/bookings/:id - Cancel a booking
router.delete('/:id', (req, res, next) => {
  try {
    const cancelled = SlotBookingService.cancelBooking(req.params.id, req.user);
    return sendSuccess(res, cancelled, 200, 'Booking cancelled successfully');
  } catch (err) {
    next(err);
  }
});

export default router;
