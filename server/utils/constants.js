// server/utils/constants.js
/**
 * Shared system constants, capacity baselines, and scoring weights for LabLink.
 */

// Capacity & Utilisation baselines
export const SLOTS_PER_UNIT_PER_WEEK = 40; // 5 days * 8 hours per week
export const UNDERUTILISATION_THRESHOLD = 25; // Utilization % threshold for underused equipment (< 25%)

// ConflictResolver: Deadline Urgency Scoring
export const DEADLINE_DAYS_TIER_1 = 3;
export const DEADLINE_DAYS_TIER_2 = 7;
export const DEADLINE_DAYS_TIER_3 = 14;

export const DEADLINE_URGENCY_MAX = 40;
export const DEADLINE_URGENCY_MID = 30;
export const DEADLINE_URGENCY_LOW = 20;
export const DEADLINE_URGENCY_MIN = 15;
export const DEADLINE_URGENCY_FLOOR = 5;

// ConflictResolver: Project Stage Scoring
export const STAGE_POINTS_CRITICAL = 30; // Capstone / Thesis / Final
export const STAGE_POINTS_MILESTONE = 15; // Midterm / Regular lab work
export const STAGE_POINTS_EXPLORATORY = 10; // Initial exploration

// ConflictResolver: Past Usage Penalties (anti-hogging)
export const USAGE_PENALTY_HEAVY = -15; // 3+ prior bookings
export const USAGE_PENALTY_MODERATE = -10; // 2 prior bookings
export const USAGE_PENALTY_LIGHT = -5; // 1 prior booking
export const USAGE_PENALTY_NONE = 0; // 0 prior bookings

// ConflictResolver: Alternatives Factor
export const ALTERNATIVES_PROTECTION_BONUS = 15; // Bonus for students with zero feasible alternatives
export const ALTERNATIVES_BONUS_NONE = 0;

// Slot Booking Defaults
export const DEFAULT_OPERATING_START = '08:00';
export const DEFAULT_OPERATING_END = '18:00';
export const DEFAULT_MAX_HOURS_PER_BOOKING = 4;
