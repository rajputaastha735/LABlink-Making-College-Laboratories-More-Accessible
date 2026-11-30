// server/services/equipmentDiscoveryService.js
import { store } from '../data/store.js';
import { sanitizeString } from '../utils/sanitizer.js';
import { AccessPolicyService } from './accessPolicyService.js';

export class EquipmentDiscoveryService {
  /**
   * Search and filter equipment catalogue.
   * @param {Object} filters
   * @param {string} [filters.query] - Search term matching name, specs, lab, tags
   * @param {string} [filters.department] - ECE, CSE, Mechanical, Chemistry, Physics
   * @param {string} [filters.category] - Equipment category
   * @param {string} [filters.availability] - Available, In Use, Maintenance
   * @param {Object} [user] - Current active user for eligibility checks
   * @returns {Object} Search results and catalogue metadata
   */
  static searchEquipment({ query = '', department = '', category = '', availability = '' } = {}, user = null) {
    const cleanQuery = sanitizeString(query).toLowerCase();
    const cleanDepartment = sanitizeString(department);
    const cleanCategory = sanitizeString(category);
    const cleanAvailability = sanitizeString(availability);

    let items = store.getAllEquipment();

    if (cleanDepartment && cleanDepartment !== 'All') {
      items = items.filter(item => item.department.toLowerCase() === cleanDepartment.toLowerCase());
    }

    if (cleanCategory && cleanCategory !== 'All') {
      items = items.filter(item => item.category.toLowerCase() === cleanCategory.toLowerCase());
    }

    if (cleanAvailability && cleanAvailability !== 'All') {
      items = items.filter(item => item.status.toLowerCase() === cleanAvailability.toLowerCase());
    }

    if (cleanQuery) {
      items = items.filter(item => {
        const nameMatch = item.name.toLowerCase().includes(cleanQuery);
        const specsMatch = item.specs.toLowerCase().includes(cleanQuery);
        const labMatch = item.lab.toLowerCase().includes(cleanQuery);
        const tagMatch = item.tags && item.tags.some(tag => tag.toLowerCase().includes(cleanQuery));
        const deptMatch = item.department.toLowerCase().includes(cleanQuery);
        return nameMatch || specsMatch || labMatch || tagMatch || deptMatch;
      });
    }

    // Attach policy summary and eligibility check
    const enrichedItems = items.map(item => {
      const policySummary = AccessPolicyService.formatPolicySummary(item.accessPolicy);
      const eligibility = user ? AccessPolicyService.checkEligibility(item, user) : null;
      return {
        ...item,
        policySummary,
        eligibility
      };
    });

    // Metadata for UI filters
    const allItems = store.getAllEquipment();
    const departments = Array.from(new Set(allItems.map(e => e.department))).sort();
    const categories = Array.from(new Set(allItems.map(e => e.category))).sort();
    const statuses = ['Available', 'In Use', 'Maintenance'];

    return {
      total: enrichedItems.length,
      items: enrichedItems,
      filters: {
        departments,
        categories,
        statuses
      }
    };
  }

  /**
   * Retrieve single equipment with its details and recent bookings.
   */
  static getEquipmentDetails(id, user = null) {
    const cleanId = sanitizeString(id);
    const item = store.getEquipmentById(cleanId);
    if (!item) return null;

    const activeBookings = store.getBookingsForEquipment(cleanId);
    const policySummary = AccessPolicyService.formatPolicySummary(item.accessPolicy);
    const eligibility = user ? AccessPolicyService.checkEligibility(item, user) : null;

    return {
      ...item,
      policySummary,
      eligibility,
      activeBookingsCount: activeBookings.length,
      recentBookings: activeBookings.slice(-5)
    };
  }
}
