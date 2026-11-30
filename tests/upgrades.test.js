// tests/upgrades.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { store } from '../server/data/store.js';

describe('LabLink Feature Upgrades', () => {
  beforeEach(() => {
    store.reset();
  });

  describe('1. accessPolicy & Max Hours Enforcement', () => {
    it('should include accessPolicy and plain-language summary in equipment catalogue', async () => {
      const res = await request(app).get('/api/equipment');
      expect(res.status).toBe(200);
      const items = res.body.data.items;
      expect(items.length).toBe(20);

      const firstItem = items[0];
      expect(firstItem).toHaveProperty('accessPolicy');
      expect(firstItem).toHaveProperty('policySummary');
      expect(firstItem.policySummary).toContain('Allowed:');
      expect(firstItem.policySummary).toContain('booking');
    });

    it('should evaluate student eligibility based on department and training', async () => {
      // eq-chem-02 is restricted to Chemistry department only
      const resChem = await request(app)
        .get('/api/equipment/eq-chem-02')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-01'); // stu-01 is CSE

      expect(resChem.status).toBe(200);
      expect(resChem.body.data.eligibility.isEligible).toBe(false);
      expect(resChem.body.data.eligibility.status).toBe('restricted');
      expect(resChem.body.data.eligibility.reasons[0]).toContain('Department Restriction');
    });

    it('should enforce maxHoursPerBooking in slotBooking', async () => {
      // eq-ece-02 maxHoursPerBooking is 2 hours
      const res = await request(app)
        .post('/api/bookings')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-02') // ECE student with completed training
        .send({
          equipmentId: 'eq-ece-02',
          date: '2026-11-27',
          startTime: '09:00',
          endTime: '12:00', // 3 hours requested (> 2 hrs limit)
          projectTitle: 'FPGA Accelerator Long Run'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('MAX_HOURS_EXCEEDED');
    });
  });

  describe('2. Enhanced Seed Data Verification', () => {
    it('should verify 20 equipment items, scarce items, and equivalent items across 5 departments', () => {
      const equipment = store.getAllEquipment();
      expect(equipment.length).toBe(20);

      const departments = new Set(equipment.map(e => e.department));
      expect(departments.size).toBe(5);

      // Check scarce items (quantity: 1)
      const scarceItems = equipment.filter(e => e.quantity === 1);
      expect(scarceItems.length).toBeGreaterThanOrEqual(4);
      const scarceIds = scarceItems.map(s => s.id);
      expect(scarceIds).toContain('eq-cse-01'); // RTX 4090 Workstation
      expect(scarceIds).toContain('eq-me-02');  // Tensile Machine

      // Check equivalent items
      const itemWithEquiv = equipment.find(e => e.id === 'eq-chem-01');
      expect(itemWithEquiv.equivalentIds).toContain('eq-phy-01');
    });

    it('should verify 10 students and 20 seeded pending requests', () => {
      const students = store.getUsersByRole('student');
      expect(students.length).toBe(10);

      const pendingRequests = store.getAllRequests().filter(r => r.status === 'pending');
      expect(pendingRequests.length).toBe(20);

      // Check varied deadlines
      const deadlines = new Set(pendingRequests.map(r => r.deadline));
      expect(deadlines.size).toBeGreaterThanOrEqual(5);
    });
  });

  describe('3. LabLink AI Assistant (POST /api/assistant/analyse)', () => {
    it('should reject descriptions that are too short with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/assistant/analyse')
        .set('x-user-role', 'student')
        .send({ projectDescription: 'short' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should analyze project text, return valid catalogue recommendations, reasons, alternatives, and draft request', async () => {
      const res = await request(app)
        .post('/api/assistant/analyse')
        .set('x-user-role', 'student')
        .set('x-user-id', 'stu-01')
        .send({
          projectDescription: 'I need to train deep neural networks with GPU acceleration and deploy to edge Jetson devices.'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const data = res.body.data;
      expect(data).toHaveProperty('aiUsed');
      expect(Array.isArray(data.requirements)).toBe(true);
      expect(Array.isArray(data.recommendations)).toBe(true);
      expect(data.recommendations.length).toBeGreaterThan(0);

      const firstRec = data.recommendations[0];
      expect(firstRec).toHaveProperty('equipmentId');
      expect(firstRec).toHaveProperty('reason');
      expect(firstRec).toHaveProperty('eligibilityStatus');
      expect(['eligible', 'restricted', 'unavailable']).toContain(firstRec.eligibilityStatus);

      // Draft request prefill
      expect(data.draftRequest).toHaveProperty('projectTitle');
      expect(data.draftRequest).toHaveProperty('equipmentId');
      expect(data.draftRequest).toHaveProperty('preferredSlots');
    });
  });

  describe('4 & 5. ConflictResolver Batch Allocation & Explanations', () => {
    it('should resolve single clash between competing requests with weighted factors and plain-language fairness explanation', async () => {
      // Calls POST /api/conflicts/resolve with seeded demo clash (req-01 vs req-02 on GPU workstation)
      const res = await request(app).post('/api/conflicts/resolve').send({});

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const data = res.body.data;
      expect(data).toHaveProperty('slot');
      expect(data).toHaveProperty('winner');
      expect(data).toHaveProperty('loser');
      expect(data).toHaveProperty('explanation');
      expect(data.explanation.length).toBeGreaterThan(15);

      // Verify transparent weighted scoring breakdown
      expect(data.winner.score).toHaveProperty('deadlineUrgency');
      expect(data.winner.score).toHaveProperty('projectStage');
      expect(data.winner.score).toHaveProperty('pastUsagePenalty');
      expect(data.winner.score).toHaveProperty('totalScore');

      // Verify feasible alternative offered to competing team
      expect(data.loser).toHaveProperty('decision');
      expect(data.loser.decision).toBe('alternative');
      expect(data.loser.alternative).toHaveProperty('slot');
    });

    it('should run batch allocation on pending requests and return decisions, slots, score breakdowns, constraints, and explanations', async () => {
      const res = await request(app).post('/api/allocations/batch').send({});

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const allocations = res.body.data;
      expect(allocations.length).toBe(20);

      const validDecisions = ['allocated', 'alternative', 'waitlisted'];
      for (const a of allocations) {
        expect(validDecisions).toContain(a.decision);
        expect(a).toHaveProperty('scoreBreakdown');
        expect(a.scoreBreakdown).toHaveProperty('totalScore');
        expect(a.scoreBreakdown).toHaveProperty('deadlineUrgency');
        expect(Array.isArray(a.constraintsConsidered)).toBe(true);
        expect(typeof a.explanation).toBe('string');
        expect(a.explanation.length).toBeGreaterThan(10);
      }
    });

    it('should generate a 2-line AI summary for faculty review (GET /api/requests/:id/summary)', async () => {
      const res = await request(app).get('/api/requests/req-01/summary');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('summary');
      expect(typeof res.body.data.summary).toBe('string');
      expect(res.body.data.summary.includes('\n')).toBe(true);
    });
  });

  describe('6. Faculty Allocation Override & Audit Trail', () => {
    it('should reject override without role permissions (student)', async () => {
      const res = await request(app)
        .post('/api/allocations/req-01/override')
        .set('x-user-role', 'student')
        .send({
          decision: 'allocated',
          reason: 'Student attempting self override'
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject override with missing or short reason', async () => {
      const res = await request(app)
        .post('/api/allocations/req-01/override')
        .set('x-user-role', 'faculty')
        .set('x-user-id', 'fac-02')
        .send({
          decision: 'allocated',
          reason: 'no'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('reason');
    });

    it('should allow faculty to override allocation and log in audit trail', async () => {
      const res = await request(app)
        .post('/api/allocations/req-01/override')
        .set('x-user-role', 'faculty')
        .set('x-user-id', 'fac-02')
        .send({
          decision: 'allocated',
          reason: 'Critical paper submission deadline; supervisor approved priority compute slot.'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.auditEntry).toHaveProperty('id');
      expect(res.body.data.auditEntry.newDecision).toBe('allocated');

      // Verify audit trail retrieval
      const auditRes = await request(app).get('/api/requests/audit-trail');
      expect(auditRes.status).toBe(200);
      expect(auditRes.body.data.length).toBeGreaterThan(0);
      expect(auditRes.body.data[0].reason).toContain('Critical paper submission');
    });
  });

  describe('7. Simulation (GET /api/optimiser/simulate)', () => {
    it('should run simulation comparing FCFS vs ConflictResolver and return computed metrics only', async () => {
      const res = await request(app).get('/api/optimiser/simulate');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const sim = res.body.data;
      expect(sim.totalRequestsEvaluated).toBe(20);

      // FCFS computed metrics
      expect(typeof sim.fcfsResults.requestsServed).toBe('number');
      expect(typeof sim.fcfsResults.deadlinesMet).toBe('number');
      expect(typeof sim.fcfsResults.averageWaitDays).toBe('number');
      expect(typeof sim.fcfsResults.utilisationPercent).toBe('number');

      // ConflictResolver computed metrics
      expect(typeof sim.conflictResolverResults.requestsServed).toBe('number');
      expect(typeof sim.conflictResolverResults.deadlinesMet).toBe('number');
      expect(typeof sim.conflictResolverResults.averageWaitDays).toBe('number');
      expect(typeof sim.conflictResolverResults.utilisationPercent).toBe('number');

      // Net improvements (ConflictResolver serves equal or more, meets more deadlines)
      expect(sim.conflictResolverResults.requestsServed).toBeGreaterThanOrEqual(sim.fcfsResults.requestsServed);
      expect(sim.conflictResolverResults.deadlinesMet).toBeGreaterThanOrEqual(sim.fcfsResults.deadlinesMet);
      expect(sim.comparison).toHaveProperty('servedImprovement');
      expect(sim.comparison).toHaveProperty('utilisationGainPercent');
    });
  });
});
