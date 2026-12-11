export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';

export type BloodComponent = 'Red Blood Cells' | 'Whole Blood' | 'Platelets' | 'Plasma';

export type UserRole = 'patient' | 'donor' | 'hospital';

export type RequestStatus =
  | 'requested'
  | 'donor_matched'
  | 'donor_on_the_way'
  | 'donated_at_hospital'
  | 'fulfilled'
  | 'cancelled';

export type UrgencyLevel = 'Normal' | 'Urgent' | 'Critical';

export interface User {
  id: string;
  name: string;
  phone: string;
  bloodGroup: BloodGroup;
  age?: number;
  city: string;
  latitude: number;
  longitude: number;
  availableToDonate: boolean;
  verified: boolean;
  createdAt: string;
}

export interface PatientProfile {
  userId: string;
  name: string;
  phone: string;
  bloodGroup: BloodGroup;
  city: string;
  latitude: number;
  longitude: number;
  age?: number;
}

export interface DonorProfile {
  userId: string;
  name: string;
  phone: string;
  bloodGroup: BloodGroup;
  age?: number;
  available: boolean;
  location: string;
  city: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  lastDonationDate: string; // YYYY-MM-DD
  totalDonations: number;
  verified: boolean;
  badges?: string[];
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
  userId: string;
  email: string;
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
  city: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  requiredByTime: string; // YYYY-MM-DD or readable slot
  createdAt: string;
  updatedAt: string;
  matchedDonorId?: string;
  matchedDonorName?: string;
  matchedDonorPhone?: string;
  matchedDonorLat?: number;
  matchedDonorLng?: number;
  scheduledDonationTime?: string;
  donorAcceptedAt?: string;
  donorOnWayAt?: string;
  donatedAtHospitalAt?: string;
  hospitalConfirmedAt?: string;
  notes?: string;
  isHospitalUrgentNeed?: boolean;
}

export interface DonationRecord {
  id: string;
  donorId?: string;
  donorName: string;
  donorPhone?: string;
  bloodGroup: BloodGroup;
  units: number;
  hospitalId: string;
  hospitalName: string;
  city: string;
  latitude: number;
  longitude: number;
  donatedAt: string;
  linkedRequestId?: string;
  registeredByRole: 'donor' | 'patient' | 'hospital';
  onBehalfOfPatientName?: string;
  isLiveNow?: boolean;
  note?: string;
}

export interface LiveEvent {
  id: string;
  type: 'donating_now' | 'stock_update' | 'urgent_request' | 'request_matched' | 'donation_completed';
  title: string;
  description: string;
  donorName?: string;
  hospitalId?: string;
  hospitalName?: string;
  requestId?: string;
  bloodGroup?: BloodGroup;
  city: string;
  latitude: number;
  longitude: number;
  createdAt: string;
}

export type NotificationCategory =
  | 'request_matched'
  | 'donor_on_the_way'
  | 'donation_completed'
  | 'stock_update'
  | 'urgent_need'
  | 'live_donation';

export interface NotificationItem {
  id: string;
  targetRole: UserRole | 'all';
  targetUserId?: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  requestId?: string;
  hospitalId?: string;
  urgency?: 'normal' | 'emergency';
  navigateTo?: {
    role?: UserRole;
    tab?: string;
  };
}

export interface AuthSession {
  mode: 'individual' | 'hospital';
  activeRole: UserRole; // 'patient' | 'donor' for individual; 'hospital' for hospital
  userId: string;
  phone?: string;
  hospitalId?: string;
  email?: string;
  signedInAt: string;
}

export interface DemoStore {
  users: User[];
  donors: DonorProfile[];
  patients: PatientProfile[];
  hospitals: Hospital[];
  bloodStock: InventoryItem[];
  requests: BloodRequest[];
  donations: DonationRecord[];
  notifications: NotificationItem[];
  liveEvents: LiveEvent[];
  simulationPaused: boolean;
}
