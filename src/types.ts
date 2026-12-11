export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';

export type BloodComponent = 'Red Blood Cells' | 'Whole Blood' | 'Platelets' | 'Plasma';

export type UserRole = 'patient' | 'donor' | 'hospital';

export type DonorSex = 'male' | 'female';

export type RequestStatus =
  | 'created'                // Request Created
  | 'donor_hospital_found'   // Donor/Hospital Found
  | 'confirmation_pending'   // Confirmation Pending
  | 'fulfilled'              // Fulfilled
  | 'cancelled';             // Cancelled

export type UrgencyLevel = 'ASAP' | 'Within 2 hours' | 'Today';

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  verified: boolean;
  avatarUrl?: string;
}

export interface DonorProfile {
  userId: string;
  name: string;
  phone: string;
  bloodGroup: BloodGroup;
  sex: DonorSex;
  age: number;
  available: boolean;
  location: string;
  latitude: number;
  longitude: number;
  approxLatitude: number;
  approxLongitude: number;
  lastDonationDate: string; // YYYY-MM-DD or ''
  totalDonations: number;
  consentGiven: boolean;
  verified: boolean;
}

/**
 * Privacy-safe donor pin returned from Supabase RPC `get_public_donor_pins`.
 * Exact coordinates and phone number are NEVER included.
 */
export interface PublicDonorPin {
  userId: string;
  firstName: string;
  bloodGroup: BloodGroup;
  sex: DonorSex;
  approxArea: string;
  approxLatitude: number;
  approxLongitude: number;
  lastDonationDate: string | null;
  totalDonations: number;
  available: boolean;
  verified: boolean;
  eligible: boolean;
  distanceKm: number;
}

export interface AcceptedDonorContact {
  donorName: string;
  donorPhone: string;
  bloodGroup: BloodGroup;
}

export interface InventoryItem {
  id: string;
  hospitalId: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  units: number;
  updatedAt: string; // ISO string
}

export interface Hospital {
  id: string;
  userId: string | null;
  name: string;
  address: string;
  city: string;
  phone: string;
  latitude: number;
  longitude: number;
  verified: boolean;
  distanceKm?: number;
}

export interface BloodRequest {
  id: string;
  requestIdDisplay: string; // e.g., "BC1024"
  patientId: string;
  patientName: string;
  patientPhone: string;
  hospitalId: string;
  hospitalName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  units: number;
  urgency: UrgencyLevel;
  status: RequestStatus;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  distanceKm: number;
  requiredByTime: string;
  createdAt: string; // ISO string
  updatedAt: string;
  matchedDonorId?: string | null;
  matchedDonorName?: string | null;
  donorAcceptedAt?: string | null;
  hospitalConfirmedAt?: string | null;
  notes?: string | null;
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole;
  targetUserId?: string | null;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  requestId?: string | null;
  urgency?: 'normal' | 'emergency';
}
