import { BloodGroup } from '../types';

export const ALL_BLOOD_GROUPS: BloodGroup[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

/**
 * Red blood cell compatibility matrix (ABO/Rh)
 * Key: Recipient (Patient) blood group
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

export function getCompatibleDonorGroups(recipientGroup: BloodGroup): BloodGroup[] {
  return RECIPIENT_COMPATIBILITY[recipientGroup] ?? [];
}

export function getCompatibleRecipientGroups(donorGroup: BloodGroup): BloodGroup[] {
  return ALL_BLOOD_GROUPS.filter((recipient) =>
    RECIPIENT_COMPATIBILITY[recipient].includes(donorGroup)
  );
}

/**
 * Check if donor can donate to recipient
 */
export function isDonorCompatible(donorGroup: BloodGroup, recipientGroup: BloodGroup): boolean {
  const allowed = RECIPIENT_COMPATIBILITY[recipientGroup];
  return allowed ? allowed.includes(donorGroup) : false;
}

/**
 * Check donor eligibility (minimum 90 days between donations)
 */
export function isDonorEligible(lastDonationDate: string): boolean {
  if (!lastDonationDate) return true;
  const last = new Date(lastDonationDate).getTime();
  if (Number.isNaN(last)) return true;
  const diffDays = (Date.now() - last) / (1000 * 60 * 60 * 24);
  return diffDays >= 90;
}

export function getDaysRemainingUntilEligible(lastDonationDate: string): number {
  if (!lastDonationDate) return 0;
  const last = new Date(lastDonationDate).getTime();
  if (Number.isNaN(last)) return 0;
  const diffDays = (Date.now() - last) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.ceil(90 - diffDays));
}

export function getNextEligibleDate(lastDonationDate: string): string {
  if (!lastDonationDate) return 'Eligible Now';
  const last = new Date(lastDonationDate);
  if (Number.isNaN(last.getTime())) return 'Eligible Now';
  const next = new Date(last.getTime() + 90 * 24 * 60 * 60 * 1000);
  if (next.getTime() <= Date.now()) return 'Eligible Now';
  return next.toISOString().slice(0, 10);
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const ten = digits.length >= 10 ? digits.slice(-10) : digits.padStart(10, '9');
  return `+91 ${ten.slice(0, 2)}XXX XX${ten.slice(7, 10)}`;
}

export function computeDonorBadges(totalDonations: number): string[] {
  const badges: string[] = [];
  if (totalDonations >= 1) badges.push('First Donation');
  if (totalDonations >= 3) badges.push('Life Saver');
  if (totalDonations >= 5) badges.push('5x Hero');
  if (totalDonations >= 10) badges.push('Karnataka Champion');
  return badges;
}

/**
 * Format relative time (e.g. "5 min ago", "just now")
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 45) return 'just now';
  if (diffSec < 90) return '1 min ago';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}
