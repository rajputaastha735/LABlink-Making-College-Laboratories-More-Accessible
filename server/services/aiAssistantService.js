// server/services/aiAssistantService.js
import { store } from '../data/store.js';
import { geminiService } from './geminiService.js';
import { AccessPolicyService } from './accessPolicyService.js';
import { sanitizeString } from '../utils/sanitizer.js';

export class AiAssistantService {
  /**
   * Analyzes free-text project description and produces structured equipment recommendations,
   * eligibility assessments, and a draft access request.
   * @param {string} rawDescription - Unstructured project description
   * @param {string} [studentDept=''] - Student's academic department
   * @param {object} [user=null] - Authenticated user entity
   * @returns {Promise<{ aiUsed: boolean, requirements: string[], recommendations: Array, draftRequest: object }>}
   */
  static async analyzeProject(rawDescription, studentDept = '', user = null) {
    const cleanDescription = sanitizeString(rawDescription, 2500);
    if (!cleanDescription || cleanDescription.length < 10) {
      throw { statusCode: 400, message: 'Please provide a project description of at least 10 characters.' };
    }

    const allEquipment = store.getAllEquipment();
    const effectiveDept = studentDept || user?.department || '';

    // Call geminiService (with timeout, caching, schema validation, and fallback)
    const result = await geminiService.analyzeProject(cleanDescription, effectiveDept, allEquipment);

    // Apply accessPolicy and availability to each recommendation
    const validatedRecommendations = [];
    for (const rec of (result.recommendations || [])) {
      const equipment = store.getEquipmentById(rec.equipmentId);
      if (!equipment) continue;

      const eligibility = AccessPolicyService.checkEligibility(equipment, user, 1);
      const isMaintenance = equipment.status === 'Maintenance';

      let eligibilityStatus = 'eligible';
      if (isMaintenance) {
        eligibilityStatus = 'unavailable';
      } else if (!eligibility.isEligible) {
        eligibilityStatus = 'restricted';
      }

      let altEquipment = null;
      if (rec.alternativeId) {
        altEquipment = store.getEquipmentById(rec.alternativeId);
      }
      if (!altEquipment && equipment.equivalentIds?.length > 0) {
        altEquipment = store.getEquipmentById(equipment.equivalentIds[0]);
      }

      validatedRecommendations.push({
        equipmentId: equipment.id,
        equipmentName: equipment.name,
        department: equipment.department,
        lab: equipment.lab,
        specs: equipment.specs,
        reason: rec.reason || `Direct match for ${equipment.category} experimental requirements.`,
        alternative: altEquipment ? {
          equipmentId: altEquipment.id,
          equipmentName: altEquipment.name,
          department: altEquipment.department,
          reason: rec.alternativeReason || 'Feasible alternative instrument available in campus laboratories.'
        } : null,
        eligibilityStatus,
        isEligible: eligibility.isEligible,
        policyReasons: eligibility.reasons,
        policySummary: AccessPolicyService.formatPolicySummary(equipment.accessPolicy)
      });
    }

    // Build finalized draft access request
    const draft = result.draftRequest || {};
    const targetEq = store.getEquipmentById(draft.suggestedEquipment)
      || store.getEquipmentById(validatedRecommendations[0]?.equipmentId)
      || allEquipment[0];

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const deadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    return {
      aiUsed: result.aiUsed,
      requirements: result.requirements || ['General laboratory prototyping and validation'],
      recommendations: validatedRecommendations,
      draftRequest: {
        projectTitle: draft.title || 'Laboratory Research Project',
        description: draft.summary || cleanDescription,
        equipmentId: targetEq.id,
        equipmentName: targetEq.name,
        hoursNeeded: draft.hoursNeeded || 2,
        deadline,
        preferredSlots: [
          { date: tomorrow, startTime: '10:00', endTime: '11:00' }
        ]
      }
    };
  }
}
