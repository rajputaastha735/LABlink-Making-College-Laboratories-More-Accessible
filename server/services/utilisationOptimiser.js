// server/services/utilisationOptimiser.js
import { store } from '../data/store.js';
import { ConflictResolver } from './conflictResolver.js';
import { AccessPolicyService } from './accessPolicyService.js';
import { SLOTS_PER_UNIT_PER_WEEK, UNDERUTILISATION_THRESHOLD } from '../utils/constants.js';

const CAMPUS_DEPARTMENTS = ['ECE', 'CSE', 'Mechanical', 'Chemistry', 'Physics'];

// --- Utilisation Calculation Helper Functions (< 40 lines each) ---

/**
 * Computes individual utilization metrics for each equipment item.
 * @param {Array} allEquipment
 * @param {Array} allBookings
 * @returns {Array<object>}
 */
function calculatePerEquipmentMetrics(allEquipment, allBookings) {
  return allEquipment.map(item => {
    const itemBookings = allBookings.filter(b => b.equipmentId === item.id);
    const bookedHours = itemBookings.length;
    const unitCapacity = (item.quantity || 1) * SLOTS_PER_UNIT_PER_WEEK;
    const utilisationRate = Math.min(100, Math.round((bookedHours / unitCapacity) * 100));

    return {
      id: item.id,
      name: item.name,
      department: item.department,
      lab: item.lab,
      category: item.category,
      quantity: item.quantity,
      status: item.status,
      bookedHours,
      unitCapacity,
      utilisationRate,
      isUnderused: item.status !== 'Maintenance' && utilisationRate < UNDERUTILISATION_THRESHOLD
    };
  });
}

/**
 * Aggregates equipment metrics into department-level statistics.
 * @param {Array} equipmentMetrics
 * @returns {Array<object>}
 */
function calculatePerDepartmentMetrics(equipmentMetrics) {
  return CAMPUS_DEPARTMENTS.map(dept => {
    const deptEquipment = equipmentMetrics.filter(e => e.department === dept);
    const totalUnits = deptEquipment.reduce((acc, curr) => acc + curr.quantity, 0);
    const totalBookedHours = deptEquipment.reduce((acc, curr) => acc + curr.bookedHours, 0);
    const totalCapacity = deptEquipment.reduce((acc, curr) => acc + curr.unitCapacity, 0);
    const utilisationRate = totalCapacity > 0
      ? Math.min(100, Math.round((totalBookedHours / totalCapacity) * 100))
      : 0;

    return {
      department: dept,
      totalItems: deptEquipment.length,
      totalUnits,
      totalBookedHours,
      totalCapacity,
      utilisationRate
    };
  });
}

// --- Simulation Model Helper Functions (< 40 lines each) ---

/**
 * Simulates naive First-Come-First-Served allocation.
 * @param {Array} allRequests
 * @param {number} totalCapacitySlots
 * @returns {object}
 */
function simulateFcfs(allRequests, totalCapacitySlots) {
  const fcfsSorted = [...allRequests].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const fcfsSlotUsage = new Map();
  let fcfsServed = 0;
  let fcfsDeadlinesMet = 0;
  let fcfsTotalWaitDays = 0;
  let fcfsBookedHours = 0;

  for (const req of fcfsSorted) {
    const student = store.getUserById(req.studentId) || { department: req.department };
    const eq = store.getEquipmentById(req.equipmentId);
    if (!eq || eq.status === 'Maintenance') continue;

    const eligibility = AccessPolicyService.checkEligibility(eq, student, 1);
    if (!eligibility.isEligible) continue;

    const slot = req.preferredSlots?.[0];
    if (!slot) continue;

    const key = `${req.equipmentId}_${slot.date}_${slot.startTime}`;
    const used = fcfsSlotUsage.get(key) || 0;
    if (used < (eq.quantity || 1)) {
      fcfsSlotUsage.set(key, used + 1);
      fcfsServed++;
      fcfsBookedHours++;

      if (req.deadline && slot.date <= req.deadline) fcfsDeadlinesMet++;

      const createdDate = new Date(req.createdAt || Date.now());
      const slotDate = new Date(slot.date);
      const wait = Math.max(0, Math.round((slotDate - createdDate) / (1000 * 60 * 60 * 24)));
      fcfsTotalWaitDays += wait;
    }
  }

  const total = allRequests.length;
  return {
    model: 'First-Come-First-Served (Naive FCFS)',
    totalRequests: total,
    requestsServed: fcfsServed,
    requestsServedPercent: total > 0 ? Math.round((fcfsServed / total) * 100) : 0,
    deadlinesMet: fcfsDeadlinesMet,
    deadlinesMetPercent: fcfsServed > 0 ? Math.round((fcfsDeadlinesMet / fcfsServed) * 100) : 0,
    averageWaitDays: fcfsServed > 0 ? Number((fcfsTotalWaitDays / fcfsServed).toFixed(1)) : 0,
    utilisationPercent: totalCapacitySlots > 0 ? Math.round((fcfsBookedHours / totalCapacitySlots) * 100) : 0
  };
}

/**
 * Computes performance metrics from ConflictResolver batch allocations.
 * @param {Array} allRequests
 * @param {Array} crAllocations
 * @param {number} totalCapacitySlots
 * @returns {object}
 */
function simulateConflictResolver(allRequests, crAllocations, totalCapacitySlots) {
  let crServed = 0;
  let crDeadlinesMet = 0;
  let crTotalWaitDays = 0;
  let crBookedHours = 0;

  for (const alloc of crAllocations) {
    if (alloc.decision === 'allocated' || alloc.decision === 'alternative') {
      crServed++;
      crBookedHours++;

      const originalReq = allRequests.find(r => r.id === alloc.requestId);
      if (alloc.slot?.date && originalReq?.deadline && alloc.slot.date <= originalReq.deadline) {
        crDeadlinesMet++;
      }

      const createdDate = new Date(originalReq?.createdAt || Date.now());
      const slotDate = new Date(alloc.slot?.date || Date.now());
      const wait = Math.max(0, Math.round((slotDate - createdDate) / (1000 * 60 * 60 * 24)));
      crTotalWaitDays += wait;
    }
  }

  const total = allRequests.length;
  return {
    model: 'LabLink ConflictResolver (Optimized Batch Allocation)',
    totalRequests: total,
    requestsServed: crServed,
    requestsServedPercent: total > 0 ? Math.round((crServed / total) * 100) : 0,
    deadlinesMet: crDeadlinesMet,
    deadlinesMetPercent: crServed > 0 ? Math.round((crDeadlinesMet / crServed) * 100) : 0,
    averageWaitDays: crServed > 0 ? Number((crTotalWaitDays / crServed).toFixed(1)) : 0,
    utilisationPercent: totalCapacitySlots > 0 ? Math.round((crBookedHours / totalCapacitySlots) * 100) : 0
  };
}

/**
 * Computes delta improvements between ConflictResolver and FCFS models.
 * @param {object} fcfsResults
 * @param {object} crResults
 * @returns {object}
 */
function computeSimulationComparison(fcfsResults, crResults) {
  return {
    servedImprovement: crResults.requestsServed - fcfsResults.requestsServed,
    servedPercentDelta: crResults.requestsServedPercent - fcfsResults.requestsServedPercent,
    deadlinesMetImprovement: crResults.deadlinesMet - fcfsResults.deadlinesMet,
    deadlinesMetPercentDelta: crResults.deadlinesMetPercent - fcfsResults.deadlinesMetPercent,
    waitDaysSaved: Number((fcfsResults.averageWaitDays - crResults.averageWaitDays).toFixed(1)),
    utilisationGainPercent: crResults.utilisationPercent - fcfsResults.utilisationPercent
  };
}

// --- Main UtilisationOptimiser Class ---

export class UtilisationOptimiser {
  /**
   * Generates comprehensive utilisation metrics and optimization insights.
   * Only accessible by Admin users.
   * @param {object} adminUser
   * @returns {Promise<object>}
   */
  static async getUtilisationMetrics(adminUser) {
    if (adminUser.role !== 'admin') {
      throw {
        statusCode: 403,
        message: 'Forbidden: Only administrators have permission to view the utilisation optimiser.'
      };
    }

    const allEquipment = store.getAllEquipment();
    const allBookings = store.getAllBookings().filter(b => b.status === 'confirmed');

    const equipmentMetrics = calculatePerEquipmentMetrics(allEquipment, allBookings);
    const departmentMetrics = calculatePerDepartmentMetrics(equipmentMetrics);
    const underusedEquipment = equipmentMetrics
      .filter(e => e.isUnderused)
      .sort((a, b) => a.utilisationRate - b.utilisationRate);

    const heuristicInsights = this.generateHeuristicRecommendations(departmentMetrics, underusedEquipment, equipmentMetrics);
    const aiRecommendations = await this.generateGenAIRecommendations(departmentMetrics, underusedEquipment);

    return {
      overview: {
        totalEquipmentCount: allEquipment.length,
        totalActiveBookings: allBookings.length,
        averageCampusUtilisation: Math.round(
          departmentMetrics.reduce((sum, d) => sum + d.utilisationRate, 0) / CAMPUS_DEPARTMENTS.length
        ),
        underusedCount: underusedEquipment.length
      },
      departmentMetrics,
      equipmentMetrics: equipmentMetrics.sort((a, b) => b.utilisationRate - a.utilisationRate),
      underusedEquipment,
      recommendations: aiRecommendations || heuristicInsights
    };
  }

  /**
   * Alias method required by test suites calling simulateAllocationComparison.
   * @returns {Promise<object>}
   */
  static async simulateAllocationComparison() {
    return this.runSimulation();
  }

  /**
   * Runs empirical allocation simulation: FCFS vs. ConflictResolver batch allocation.
   * @returns {Promise<object>}
   */
  static async runSimulation() {
    const allRequests = store.getAllRequests().filter(r => r.status === 'pending');
    const allEquipment = store.getAllEquipment();
    const totalCapacitySlots = allEquipment.reduce((sum, e) => sum + (e.quantity || 1) * SLOTS_PER_UNIT_PER_WEEK, 0);

    const fcfsResults = simulateFcfs(allRequests, totalCapacitySlots);
    const crAllocations = await ConflictResolver.batchAllocate(allRequests);
    const crResults = simulateConflictResolver(allRequests, crAllocations, totalCapacitySlots);
    const comparison = computeSimulationComparison(fcfsResults, crResults);

    return {
      totalRequestsEvaluated: allRequests.length,
      fcfsResults,
      conflictResolverResults: crResults,
      comparison,
      allocations: crAllocations
    };
  }

  /**
   * Generates rule-based optimization insights for lab administrators.
   * @param {Array} departments
   * @param {Array} underusedList
   * @param {Array} allEquipment
   * @returns {Array<object>}
   */
  static generateHeuristicRecommendations(departments, underusedList, allEquipment) {
    const recommendations = [];
    const sortedDepts = [...departments].sort((a, b) => b.utilisationRate - a.utilisationRate);
    const highestDept = sortedDepts[0];
    const lowestDept = sortedDepts[sortedDepts.length - 1];

    if (highestDept && lowestDept && highestDept.department !== lowestDept.department) {
      recommendations.push({
        id: 'rec-cross-dept',
        title: `Inter-Department Resource Balancing: ${highestDept.department} → ${lowestDept.department}`,
        type: 'cross-department',
        impact: 'High',
        description: `${highestDept.department} laboratories have ${highestDept.utilisationRate}% utilisation while ${lowestDept.department} is at ${lowestDept.utilisationRate}%. Recommend publishing inter-departmental shared booking slots to allow interdisciplinary student teams to access underutilised benches.`
      });
    }

    if (underusedList.length > 0) {
      const topUnderused = underusedList[0];
      recommendations.push({
        id: 'rec-underused-nudge',
        title: `Promote High-Value Idle Equipment: ${topUnderused.name}`,
        type: 'curriculum',
        impact: 'High',
        description: `${topUnderused.name} (${topUnderused.department}) is running at ${topUnderused.utilisationRate}% capacity. Recommend prompting faculty capstone guides in ${topUnderused.department} to include this instrument in project lab rubrics.`
      });
    }

    const maintenanceItems = allEquipment.filter(e => e.status === 'Maintenance');
    if (maintenanceItems.length > 0) {
      const unlockedHours = maintenanceItems.reduce((acc, m) => acc + (m.quantity || 1) * SLOTS_PER_UNIT_PER_WEEK, 0);
      recommendations.push({
        id: 'rec-maintenance',
        title: 'Expedite Preventive Maintenance Scheduling',
        type: 'operational',
        impact: 'Critical',
        description: `${maintenanceItems.length} instrument(s) currently flagged for maintenance (${maintenanceItems.map(m => m.name).join(', ')}). Prioritizing repair turnaround will unlock ${unlockedHours} weekly lab hours.`
      });
    }

    return recommendations;
  }

  /**
   * Generates GenAI insights using server-side Gemini call if configured.
   * @param {Array} departmentMetrics
   * @param {Array} underusedList
   * @returns {Promise<Array<object>|null>}
   */
  static async generateGenAIRecommendations(departmentMetrics, underusedList) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;

    try {
      const prompt = `You are an AI campus laboratory resource optimiser for "LabLink".
Analyze these department laboratory utilisation statistics and provide 3 high-impact, actionable recommendations to improve laboratory access for students:
Department metrics: ${JSON.stringify(departmentMetrics)}
Underused equipment: ${JSON.stringify(underusedList.map(u => ({ name: u.name, dept: u.department, util: u.utilisationRate })))}

Respond with a JSON array of objects having fields:
"id" (string), "title" (string), "type" (string), "impact" ("High"|"Medium"|"Critical"), "description" (string).`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(1500),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' }
          })
        }
      );

      if (!response.ok) return null;
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return JSON.parse(text);
      }
    } catch {
      return null;
    }
    return null;
  }
}
