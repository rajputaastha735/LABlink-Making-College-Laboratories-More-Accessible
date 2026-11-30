// tests/slotBooking.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { store } from '../server/data/store.js';

describe('slotBooking & conflictResolver Feature', () => {
  beforeEach(() => {
    store.reset();
  });

  it('should return weekly calendar schedule for equipment', async () => {
    const res = await request(app)
      .get('/api/bookings/calendar?equipmentId=eq-ece-01&weekStartDate=2026-11-23');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.equipmentId).toBe('eq-ece-01');
    expect(res.body.data.days.length).toBe(5);
    expect(res.body.data.days[0].slots.length).toBe(8);
  });

  it('should successfully book an available 1-hour slot with project title', async () => {
    const bookingPayload = {
      equipmentId: 'eq-ece-01',
      date: '2026-11-25',
      startTime: '10:00',
      endTime: '11:00',
      projectTitle: 'FPGA Signal Generator Interface'
    };

    const res = await request(app)
      .post('/api/bookings')
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-02')
      .send(bookingPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.projectTitle).toBe('FPGA Signal Generator Interface');
    expect(res.body.data.equipmentId).toBe('eq-ece-01');
    expect(res.body.data.date).toBe('2026-11-25');
  });

  it('should reject booking with 400 when project title is missing or too short', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('x-user-role', 'student')
      .send({
        equipmentId: 'eq-ece-01',
        date: '2026-11-25',
        startTime: '10:00',
        endTime: '11:00',
        projectTitle: 'hi'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toContain('Project title');
  });

  it('should reject booking on maintenance equipment', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('x-user-role', 'student')
      .send({
        equipmentId: 'eq-ece-04', // Spectrum Analyzer is Maintenance
        date: '2026-11-25',
        startTime: '10:00',
        endTime: '11:00',
        projectTitle: 'Microwave Antenna Calibration'
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toContain('under maintenance');
  });

  it('should detect clash and reject double booking when capacity is reached', async () => {
    // Universal Tensile Machine (eq-me-02) has quantity: 1
    const slot = {
      equipmentId: 'eq-me-02',
      date: '2026-11-26',
      startTime: '14:00',
      endTime: '15:00',
      projectTitle: 'Stress Strain Test 1'
    };

    // First booking succeeds
    const firstRes = await request(app)
      .post('/api/bookings')
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-03')
      .send(slot);
    expect(firstRes.status).toBe(201);

    // Second booking on exact same slot clashes and returns 409 Conflict
    const secondRes = await request(app)
      .post('/api/bookings')
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-08')
      .send({
        ...slot,
        projectTitle: 'Conflicting Tensile Run'
      });

    expect(secondRes.status).toBe(409);
    expect(secondRes.body.success).toBe(false);
    expect(secondRes.body.error.code).toBe('SLOT_CLASH');
  });

  it('should allow user or admin to cancel an active booking', async () => {
    // Book a slot
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-01')
      .send({
        equipmentId: 'eq-cse-01',
        date: '2026-11-27',
        startTime: '09:00',
        endTime: '10:00',
        projectTitle: 'Neural Net Training Run'
      });

    const bookingId = bookRes.body.data.id;

    // Cancel as student who booked it
    const cancelRes = await request(app)
      .delete(`/api/bookings/${bookingId}`)
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-01');

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('cancelled');
  });

  describe('Intelligent Slot Suggestion (POST /api/bookings/suggest)', () => {
    it('should suggest the earliest feasible slot before deadline with clear reasoning', async () => {
      const res = await request(app)
        .post('/api/bookings/suggest')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-01')
        .send({
          equipmentId: 'eq-ece-01',
          preferredDate: '2026-11-25',
          deadline: '2026-11-28',
          durationHours: 1
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slot).toBeDefined();
      expect(res.body.data.slot.date >= '2026-11-25').toBe(true);
      expect(res.body.data.slot.date <= '2026-11-28').toBe(true);
      expect(res.body.data.reason).toMatch(/deadline|availability|student requirements/i);
    });

    it('should never suggest an already booked slot on saturated equipment', async () => {
      // Book the 09:00 slot on eq-me-02 (quantity: 1)
      await request(app)
        .post('/api/bookings')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-01')
        .send({
          equipmentId: 'eq-me-02',
          date: '2026-11-25',
          startTime: '09:00',
          endTime: '10:00',
          projectTitle: 'Existing Tensile Booking'
        });

      const res = await request(app)
        .post('/api/bookings/suggest')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-02')
        .send({
          equipmentId: 'eq-me-02',
          preferredDate: '2026-11-25',
          deadline: '2026-11-25',
          durationHours: 1
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      // It should NOT suggest 09:00 on 2026-11-25
      if (res.body.data.slot && res.body.data.slot.date === '2026-11-25') {
        expect(res.body.data.slot.startTime).not.toBe('09:00');
      }
    });

    it('should respect maxHoursPerBooking policy and reject duration exceeding allowed hours', async () => {
      const res = await request(app)
        .post('/api/bookings/suggest')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-01')
        .send({
          equipmentId: 'eq-ece-01',
          preferredDate: '2026-11-25',
          deadline: '2026-11-28',
          durationHours: 8 // default max is 4
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('MAX_HOURS_EXCEEDED');
    });

    it('should fallback to equivalent equipment when target instrument is unavailable', async () => {
      // Place eq-chem-01 in maintenance so it cannot be used
      const target = store.getEquipmentById('eq-chem-01');
      target.status = 'Maintenance';

      const res = await request(app)
        .post('/api/bookings/suggest')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-05') // Chemistry student
        .send({
          equipmentId: 'eq-chem-01',
          preferredDate: '2026-11-25',
          deadline: '2026-11-28',
          durationHours: 1
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.suggestionType).toBe('equivalent_equipment');
      expect(res.body.data.equipmentId).toBe('eq-phy-01'); // Equivalent instrument
      expect(res.body.data.slot).toBeDefined();
      expect(res.body.data.reason).toContain('equivalent instrument');
    });
  });
});
