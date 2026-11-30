// server/services/accessPolicyService.js

export class AccessPolicyService {
  /**
   * Evaluates student eligibility for an equipment item based on its accessPolicy.
   * @param {Object} equipment
   * @param {Object} user
   * @param {number} [requestedHours=1]
   * @returns {Object} { isEligible, status: 'eligible'|'restricted'|'unavailable', reasons: string[], policy: Object }
   */
  static checkEligibility(equipment, user, requestedHours = 1) {
    const policy = equipment?.accessPolicy || {
      allowedDepartments: 'all',
      requiresFacultyApproval: false,
      maxHoursPerBooking: 4,
      trainingRequired: false
    };

    const reasons = [];

    // Equipment operational status
    if (equipment.status === 'Maintenance') {
      return {
        isEligible: false,
        status: 'unavailable',
        reasons: [`Equipment "${equipment.name}" is currently under maintenance.`],
        policy
      };
    }

    // Admin or Faculty have broader access
    if (user?.role === 'admin') {
      return {
        isEligible: true,
        status: 'eligible',
        reasons: ['Administrator override access.'],
        policy
      };
    }

    let isEligible = true;

    // 1. Department eligibility check
    if (policy.allowedDepartments !== 'all') {
      const allowed = Array.isArray(policy.allowedDepartments) ? policy.allowedDepartments : [policy.allowedDepartments];
      const userDept = user?.department || '';
      if (!allowed.includes(userDept)) {
        isEligible = false;
        reasons.push(
          `Department Restriction: Access is limited to [${allowed.join(', ')}]. You belong to "${userDept || 'Unassigned'}".`
        );
      }
    }

    // 2. Training requirement check
    if (policy.trainingRequired) {
      const hasTraining = user?.hasCompletedTraining
        || (Array.isArray(user?.completedTraining) && user.completedTraining.length > 0)
        || (Array.isArray(user?.completedTrainings) && user.completedTrainings.length > 0);
      if (!hasTraining) {
        isEligible = false;
        reasons.push(
          'Safety Training Required: You have not completed the mandatory certification training for this instrument.'
        );
      }
    }

    // 3. Max hours check
    if (requestedHours > policy.maxHoursPerBooking) {
      isEligible = false;
      reasons.push(
        `Duration Limit: Maximum allowed time is ${policy.maxHoursPerBooking} hour(s) per booking. Requested duration is ${requestedHours} hour(s).`
      );
    }

    // 4. Note if faculty approval is required
    if (policy.requiresFacultyApproval && isEligible) {
      reasons.push('Note: Requires faculty supervisor approval before reservation confirmation.');
    }

    return {
      isEligible,
      status: isEligible ? 'eligible' : 'restricted',
      reasons: reasons.length > 0 ? reasons : ['Eligible for booking and access requests.'],
      policy
    };
  }

  /**
   * Formats an equipment item's accessPolicy into clean, plain language.
   * @param {Object} policy
   * @returns {string} Plain language summary
   */
  static formatPolicySummary(policy) {
    if (!policy) return 'Open to all departments (Max 4 hrs).';
    const deptStr = policy.allowedDepartments === 'all'
      ? 'All Departments'
      : (Array.isArray(policy.allowedDepartments) ? policy.allowedDepartments.join(', ') : policy.allowedDepartments);
    const approvalStr = policy.requiresFacultyApproval ? 'Faculty Approval Required' : 'Instant Booking';
    const trainingStr = policy.trainingRequired ? 'Mandatory Training Required' : 'No Prior Training Required';
    const hoursStr = `Max ${policy.maxHoursPerBooking} hr(s)/booking`;

    return `Allowed: ${deptStr} • ${hoursStr} • ${approvalStr} • ${trainingStr}`;
  }
}
