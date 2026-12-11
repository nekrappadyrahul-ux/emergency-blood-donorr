import { BloodComponent, BloodGroup, DonorSex } from '../types';

export const ALL_BLOOD_GROUPS: BloodGroup[] = [
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
];

/**
 * Red Blood Cells: Standard ABO + Rh compatibility
 * Key: Recipient blood group
 * Value: Compatible donor blood groups
 */
export const RECIPIENT_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
};

/**
 * Plasma: Reverse ABO compatibility (AB is universal plasma donor, O is universal plasma recipient)
 */
export const PLASMA_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A-', 'A+', 'AB-', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B-', 'B+', 'AB-', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB-', 'AB+'],
};

/**
 * Whole Blood: Same ABO group with compatible Rh (Rh- can donate to Rh- or Rh+; Rh+ only to Rh+)
 */
export const WHOLE_BLOOD_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-'],
  'A+': ['A+', 'A-'],
  'B-': ['B-'],
  'B+': ['B+', 'B-'],
  'AB-': ['AB-'],
  'AB+': ['AB+', 'AB-'],
};

/**
 * Get compatible donor blood groups for a given recipient blood group and component.
 */
export function getCompatibleDonorGroups(
  recipientGroup: BloodGroup,
  component: BloodComponent = 'Red Blood Cells'
): BloodGroup[] {
  switch (component) {
    case 'Plasma':
      return PLASMA_COMPATIBILITY[recipientGroup] ?? [];
    case 'Whole Blood':
      return WHOLE_BLOOD_COMPATIBILITY[recipientGroup] ?? [];
    case 'Platelets':
      // Platelets require hospital blood bank confirmation; ABO/Rh used for initial screening
      return RECIPIENT_COMPATIBILITY[recipientGroup] ?? [];
    case 'Red Blood Cells':
    default:
      return RECIPIENT_COMPATIBILITY[recipientGroup] ?? [];
  }
}

/**
 * Check if a donor blood group can donate to a recipient for a specific component.
 */
export function isDonorCompatible(
  donorGroup: BloodGroup,
  recipientGroup: BloodGroup,
  component: BloodComponent = 'Red Blood Cells'
): boolean {
  const allowed = getCompatibleDonorGroups(recipientGroup, component);
  return allowed.includes(donorGroup);
}

/**
 * Platelets always require hospital blood bank confirmation.
 */
export function requiresHospitalConfirmation(component: BloodComponent): boolean {
  return component === 'Platelets';
}

export function getCompatibilityRuleSummary(
  recipientGroup: BloodGroup,
  component: BloodComponent
): {
  compatibleGroups: BloodGroup[];
  requiresHospitalConfirm: boolean;
  ruleDescription: string;
} {
  const compatibleGroups = getCompatibleDonorGroups(recipientGroup, component);
  const requiresHospitalConfirm = requiresHospitalConfirmation(component);

  const ruleDescription =
    component === 'Plasma'
      ? `Reverse ABO plasma matching for ${recipientGroup}: ${compatibleGroups.join(', ')}`
      : component === 'Whole Blood'
      ? `Same ABO, compatible Rh for ${recipientGroup}: ${compatibleGroups.join(', ')}`
      : component === 'Platelets'
      ? `Hospital confirmation required for Platelets (pre-screened: ${compatibleGroups.join(', ')})`
      : `Standard RBC ABO/Rh matching for ${recipientGroup}: ${compatibleGroups.join(', ')}`;

  return { compatibleGroups, requiresHospitalConfirm, ruleDescription };
}

/**
 * Required recovery gap in days based on donor sex:
 * 90 days for men, 120 days for women.
 */
export function getRequiredDonationGapDays(sex: DonorSex = 'male'): number {
  return sex === 'female' ? 120 : 90;
}

/**
 * Check donor eligibility based on last donation date and sex (90 days men, 120 days women).
 */
export function isDonorEligible(
  lastDonationDate: string | null | undefined,
  sex: DonorSex = 'male',
  referenceDate: Date = new Date()
): boolean {
  if (!lastDonationDate) return true;
  const last = new Date(lastDonationDate).getTime();
  if (Number.isNaN(last)) return true;
  const diffDays = (referenceDate.getTime() - last) / (1000 * 60 * 60 * 24);
  return diffDays >= getRequiredDonationGapDays(sex);
}

export function getDaysRemainingUntilEligible(
  lastDonationDate: string | null | undefined,
  sex: DonorSex = 'male',
  referenceDate: Date = new Date()
): number {
  if (!lastDonationDate) return 0;
  const last = new Date(lastDonationDate).getTime();
  if (Number.isNaN(last)) return 0;
  const required = getRequiredDonationGapDays(sex);
  const diffDays = Math.floor((referenceDate.getTime() - last) / (1000 * 60 * 60 * 24));
  return Math.max(0, required - diffDays);
}

/**
 * Haversine distance in kilometers between two coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Format relative time (e.g. "Updated 5 min ago", "Updated just now")
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 45) return 'Updated just now';
  if (diffSec < 90) return 'Updated 1 min ago';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Updated ${diffMin} min ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  return `Updated ${Math.floor(diffHours / 24)}d ago`;
}

/**
 * Validate phone input (10-15 digits allowing +91 and spaces/dashes)
 */
export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function isValidDonorAge(age: number): boolean {
  return Number.isInteger(age) && age >= 18 && age <= 65;
}
