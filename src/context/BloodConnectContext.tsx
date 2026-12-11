import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AcceptedDonorContact,
  BloodComponent,
  BloodGroup,
  BloodRequest,
  DonorProfile,
  DonorSex,
  Hospital,
  InventoryItem,
  NotificationItem,
  PublicDonorPin,
  UrgencyLevel,
  User,
  UserRole,
} from '../types';
import {
  calculateDistanceKm,
  isValidDonorAge,
  isValidPhone,
} from '../data/compatibility';
import { AREA_PRESETS } from '../data/locations';

export interface SearchLocationState {
  label: string;
  latitude: number;
  longitude: number;
}

interface BloodConnectContextType {
  isConfigured: boolean;
  authLoading: boolean;
  loadingData: boolean;
  dataError: string | null;
  session: Session | null;
  authUser: User | null;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;

  // Auth actions (Supabase Email OTP)
  sendEmailOtp: (email: string, metadata?: { name?: string; phone?: string; role?: UserRole }) => Promise<void>;
  verifyEmailOtp: (email: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUserProfile: (updates: { name?: string; phone?: string; role?: UserRole }) => Promise<void>;

  // Search & Map state
  searchCoords: SearchLocationState;
  setSearchCoords: (coords: SearchLocationState) => void;
  radiusKm: 5 | 10 | 25;
  setRadiusKm: (r: 5 | 10 | 25) => void;

  // Data collections
  hospitals: Hospital[];
  inventories: InventoryItem[];
  publicDonorPins: PublicDonorPin[];
  requests: BloodRequest[];
  notifications: NotificationItem[];

  // Donor self-profile
  donorProfile: DonorProfile | null;
  upsertDonorProfile: (input: {
    name: string;
    phone: string;
    bloodGroup: BloodGroup;
    sex: DonorSex;
    age: number;
    location: string;
    latitude: number;
    longitude: number;
    lastDonationDate: string;
    consentGiven: boolean;
    available: boolean;
  }) => Promise<void>;
  toggleDonorAvailability: (available: boolean) => Promise<void>;
  dismissedRequestIds: string[];

  // Hospital self-profile (requires manual verified=true in Supabase)
  myHospital: Hospital | null;
  registerHospitalProfile: (input: {
    name: string;
    address: string;
    city: string;
    phone: string;
    latitude: number;
    longitude: number;
  }) => Promise<void>;

  // Transient notification toast
  activeToast: NotificationItem | null;
  dismissToast: () => void;

  // Mutations via Supabase / RPCs
  refreshData: () => Promise<void>;
  updateHospitalInventory: (
    hospitalId: string,
    bloodGroup: BloodGroup,
    units: number,
    component?: BloodComponent
  ) => Promise<void>;
  createEmergencyRequest: (params: {
    bloodGroup: BloodGroup;
    units: number;
    hospitalId: string;
    urgency: UrgencyLevel;
    patientName: string;
    patientPhone: string;
    requiredByTime: string;
    location: string;
    latitude?: number;
    longitude?: number;
    component: BloodComponent;
    notes?: string;
  }) => Promise<BloodRequest>;
  acceptRequestAsDonor: (requestId: string) => Promise<void>;
  declineRequestAsDonor: (requestId: string) => void;
  confirmRequestAsHospital: (requestId: string) => Promise<void>;
  fulfillRequest: (requestId: string) => Promise<void>;
  cancelRequest: (requestId: string) => Promise<void>;
  getAcceptedDonorContact: (requestId: string) => Promise<AcceptedDonorContact | null>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Tracking helper
  activeTrackingRequestId: string | null;
  setActiveTrackingRequestId: (id: string | null) => void;

  // Auth modal trigger
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
}

const BloodConnectContext = createContext<BloodConnectContextType | undefined>(undefined);

function mapHospitalRow(row: Record<string, unknown>, coords: SearchLocationState): Hospital {
  const lat = Number(row.latitude);
  const lon = Number(row.longitude);
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : null,
    name: String(row.name),
    address: String(row.address),
    city: String(row.city),
    phone: String(row.phone),
    latitude: lat,
    longitude: lon,
    verified: Boolean(row.verified),
    distanceKm: calculateDistanceKm(coords.latitude, coords.longitude, lat, lon),
  };
}

function mapInventoryRow(row: Record<string, unknown>): InventoryItem {
  return {
    id: String(row.id),
    hospitalId: String(row.hospital_id),
    bloodGroup: row.blood_group as BloodGroup,
    component: row.component as BloodComponent,
    units: Number(row.units),
    updatedAt: String(row.updated_at),
  };
}

function mapPublicDonorRow(row: Record<string, unknown>): PublicDonorPin {
  return {
    userId: String(row.user_id),
    firstName: String(row.first_name),
    bloodGroup: row.blood_group as BloodGroup,
    sex: (row.sex as DonorSex) || 'male',
    approxArea: String(row.approx_area),
    approxLatitude: Number(row.approx_latitude),
    approxLongitude: Number(row.approx_longitude),
    lastDonationDate: row.last_donation_date ? String(row.last_donation_date) : null,
    totalDonations: Number(row.total_donations ?? 0),
    available: Boolean(row.available),
    verified: Boolean(row.verified),
    eligible: Boolean(row.eligible),
    distanceKm: Number(row.distance_km ?? 0),
  };
}

function mapDonorProfileRow(row: Record<string, unknown>): DonorProfile {
  return {
    userId: String(row.user_id),
    name: String(row.name),
    phone: String(row.phone),
    bloodGroup: row.blood_group as BloodGroup,
    sex: (row.sex as DonorSex) || 'male',
    age: Number(row.age ?? 25),
    available: Boolean(row.available),
    location: String(row.location),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    approxLatitude: Number(row.approx_latitude),
    approxLongitude: Number(row.approx_longitude),
    lastDonationDate: row.last_donation_date ? String(row.last_donation_date) : '',
    totalDonations: Number(row.total_donations ?? 0),
    consentGiven: Boolean(row.consent_given),
    verified: Boolean(row.verified),
  };
}

function mapRequestRow(row: Record<string, unknown>): BloodRequest {
  return {
    id: String(row.id),
    requestIdDisplay: String(row.request_id_display),
    patientId: String(row.patient_id),
    patientName: String(row.patient_name),
    patientPhone: String(row.patient_phone),
    hospitalId: String(row.hospital_id),
    hospitalName: String(row.hospital_name),
    bloodGroup: row.blood_group as BloodGroup,
    component: row.component as BloodComponent,
    units: Number(row.units),
    urgency: row.urgency as UrgencyLevel,
    status: row.status as BloodRequest['status'],
    location: String(row.location),
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    distanceKm: Number(row.distance_km ?? 0),
    requiredByTime: String(row.required_by_time),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    matchedDonorId: row.matched_donor_id ? String(row.matched_donor_id) : null,
    matchedDonorName: row.matched_donor_name ? String(row.matched_donor_name) : null,
    donorAcceptedAt: row.donor_accepted_at ? String(row.donor_accepted_at) : null,
    hospitalConfirmedAt: row.hospital_confirmed_at ? String(row.hospital_confirmed_at) : null,
    notes: row.notes ? String(row.notes) : null,
  };
}

function mapNotificationRow(row: Record<string, unknown>): NotificationItem {
  return {
    id: String(row.id),
    targetRole: row.target_role as UserRole,
    targetUserId: row.target_user_id ? String(row.target_user_id) : null,
    title: String(row.title),
    message: String(row.message),
    timestamp: String(row.created_at),
    read: Boolean(row.read),
    requestId: row.request_id ? String(row.request_id) : null,
    urgency: (row.urgency as 'normal' | 'emergency') || 'normal',
  };
}

export const BloodConnectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('patient');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  const [searchCoords, setSearchCoords] = useState<SearchLocationState>({
    label: AREA_PRESETS[0].label,
    latitude: AREA_PRESETS[0].latitude,
    longitude: AREA_PRESETS[0].longitude,
  });
  const [radiusKm, setRadiusKm] = useState<5 | 10 | 25>(10);

  const [rawHospitals, setRawHospitals] = useState<Record<string, unknown>[]>([]);
  const [inventories, setInventories] = useState<InventoryItem[]>([]);
  const [publicDonorPins, setPublicDonorPins] = useState<PublicDonorPin[]>([]);
  const [donorProfile, setDonorProfile] = useState<DonorProfile | null>(null);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [dismissedRequestIds, setDismissedRequestIds] = useState<string[]>([]);

  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [activeTrackingRequestId, setActiveTrackingRequestId] = useState<string | null>(null);
  const [activeToast, setActiveToast] = useState<NotificationItem | null>(null);

  const lastRequestTimestampsRef = useRef<number[]>([]);

  const pushToast = useCallback(
    (toast: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
      setActiveToast({
        ...toast,
        id: `toast-${Date.now()}`,
        timestamp: new Date().toISOString(),
        read: false,
      });
    },
    []
  );

  const dismissToast = useCallback(() => {
    setActiveToast(null);
  }, []);

  // Load user row from public.users
  const loadAuthUserProfile = useCallback(async (activeSession: Session | null) => {
    if (!supabase || !activeSession?.user) {
      setAuthUser(null);
      setDonorProfile(null);
      return;
    }

    const uid = activeSession.user.id;
    const { data: userRow } = await supabase
      .from('users')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (userRow) {
      const mapped: User = {
        id: String(userRow.id),
        email: String(userRow.email || activeSession.user.email || ''),
        name: String(userRow.name || ''),
        phone: String(userRow.phone || ''),
        role: (userRow.role as UserRole) || 'patient',
        verified: Boolean(userRow.verified),
        avatarUrl: userRow.avatar_url ? String(userRow.avatar_url) : undefined,
      };
      setAuthUser(mapped);
    } else {
      // Create public.users row if trigger hadn't run yet
      const fallbackName =
        (activeSession.user.user_metadata?.name as string | undefined) ||
        activeSession.user.email?.split('@')[0] ||
        'User';
      const fallbackRole =
        (activeSession.user.user_metadata?.role as UserRole | undefined) || 'patient';
      const { data: inserted } = await supabase
        .from('users')
        .upsert({
          id: uid,
          email: activeSession.user.email,
          name: fallbackName,
          phone: (activeSession.user.user_metadata?.phone as string | undefined) || '',
          role: fallbackRole,
          verified: true,
        })
        .select('*')
        .single();

      if (inserted) {
        setAuthUser({
          id: String(inserted.id),
          email: String(inserted.email || ''),
          name: String(inserted.name || ''),
          phone: String(inserted.phone || ''),
          role: (inserted.role as UserRole) || 'patient',
          verified: Boolean(inserted.verified),
        });
      }
    }

    // Load donor self-profile if any
    const { data: donorRow } = await supabase
      .from('donor_profiles')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    setDonorProfile(donorRow ? mapDonorProfileRow(donorRow) : null);
  }, []);

  // Initialize Supabase Auth listener
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      loadAuthUserProfile(data.session).finally(() => {
        if (mounted) setAuthLoading(false);
      });
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      loadAuthUserProfile(nextSession);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadAuthUserProfile]);

  // Fetch public & authenticated data from Supabase
  const refreshData = useCallback(async () => {
    if (!supabase) return;
    setLoadingData(true);
    setDataError(null);

    try {
      const [hospitalsRes, inventoryRes, donorsRpcRes] = await Promise.all([
        supabase.from('hospitals').select('*').order('name', { ascending: true }),
        supabase.from('inventory').select('*'),
        supabase.rpc('get_public_donor_pins', {
          p_lat: searchCoords.latitude,
          p_lon: searchCoords.longitude,
          p_radius_km: radiusKm,
        }),
      ]);

      if (hospitalsRes.error) throw hospitalsRes.error;
      if (inventoryRes.error) throw inventoryRes.error;
      if (donorsRpcRes.error) throw donorsRpcRes.error;

      setRawHospitals(hospitalsRes.data || []);
      setInventories((inventoryRes.data || []).map(mapInventoryRow));
      setPublicDonorPins((donorsRpcRes.data || []).map(mapPublicDonorRow));

      if (session?.user) {
        const [reqRes, notifRes] = await Promise.all([
          supabase
            .from('blood_requests')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('notifications')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(50),
        ]);

        if (reqRes.error) throw reqRes.error;
        if (notifRes.error) throw notifRes.error;

        const mappedReqs = (reqRes.data || []).map(mapRequestRow);
        setRequests(mappedReqs);
        setNotifications((notifRes.data || []).map(mapNotificationRow));
        setActiveTrackingRequestId((prev) => prev || mappedReqs[0]?.id || null);
      } else {
        setRequests([]);
        setNotifications([]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load data from Supabase';
      setDataError(message);
    } finally {
      setLoadingData(false);
    }
  }, [radiusKm, searchCoords.latitude, searchCoords.longitude, session?.user]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Real-time Supabase subscriptions
  useEffect(() => {
    if (!supabase) return;

    const channel = supabase
      .channel('bloodconnect-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory' },
        () => {
          refreshData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hospitals' },
        () => {
          refreshData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blood_requests' },
        () => {
          if (session?.user) refreshData();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          if (!session?.user) return;
          const row = payload.new as Record<string, unknown>;
          const mapped = mapNotificationRow(row);
          if (!mapped.targetUserId || mapped.targetUserId === session.user.id) {
            setNotifications((prev) => {
              if (prev.some((n) => n.id === mapped.id)) return prev;
              return [mapped, ...prev];
            });
            setActiveToast(mapped);
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [refreshData, session?.user]);

  const hospitals = useMemo(() => {
    return rawHospitals
      .map((row) => mapHospitalRow(row, searchCoords))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }, [rawHospitals, searchCoords]);

  const myHospital = useMemo(() => {
    if (!session?.user) return null;
    return hospitals.find((h) => h.userId === session.user.id) || null;
  }, [hospitals, session?.user]);

  // Auth Actions
  const sendEmailOtp = async (
    email: string,
    metadata?: { name?: string; phone?: string; role?: UserRole }
  ) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please enter a valid email address');
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: true,
        data: metadata,
      },
    });
    if (error) throw error;
  };

  const verifyEmailOtp = async (email: string, token: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim();
    if (!cleanToken) throw new Error('Enter the verification code from your email');

    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });
    if (error) throw error;
    if (data.session) {
      setSession(data.session);
      await loadAuthUserProfile(data.session);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setAuthUser(null);
    setDonorProfile(null);
    setRequests([]);
    setNotifications([]);
  };

  const updateUserProfile = async (updates: {
    name?: string;
    phone?: string;
    role?: UserRole;
  }) => {
    if (!supabase || !session?.user) throw new Error('Sign in required');
    const { data, error } = await supabase
      .from('users')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.user.id)
      .select('*')
      .single();

    if (error) throw error;
    if (data) {
      setAuthUser({
        id: String(data.id),
        email: String(data.email || ''),
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        role: (data.role as UserRole) || 'patient',
        verified: Boolean(data.verified),
      });
    }
  };

  const upsertDonorProfile = async (input: {
    name: string;
    phone: string;
    bloodGroup: BloodGroup;
    sex: DonorSex;
    age: number;
    location: string;
    latitude: number;
    longitude: number;
    lastDonationDate: string;
    consentGiven: boolean;
    available: boolean;
  }) => {
    if (!supabase || !session?.user) throw new Error('Please sign in with Email OTP first');
    if (!input.name.trim()) throw new Error('Full name is required');
    if (!isValidPhone(input.phone)) throw new Error('Enter a valid 10-digit phone number');
    if (!isValidDonorAge(input.age)) throw new Error('Donor age must be between 18 and 65');
    if (!input.consentGiven) throw new Error('Donor consent is required');
    if (!input.location.trim()) throw new Error('Approximate area is required');

    await updateUserProfile({ name: input.name.trim(), phone: input.phone.trim(), role: 'donor' });

    const { data, error } = await supabase
      .from('donor_profiles')
      .upsert(
        {
          user_id: session.user.id,
          name: input.name.trim(),
          phone: input.phone.trim(),
          blood_group: input.bloodGroup,
          sex: input.sex,
          age: input.age,
          location: input.location.trim(),
          latitude: input.latitude,
          longitude: input.longitude,
          last_donation_date: input.lastDonationDate || null,
          consent_given: input.consentGiven,
          available: input.available,
          verified: true,
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error) throw error;
    if (data) setDonorProfile(mapDonorProfileRow(data));
    await refreshData();
    pushToast({
      targetRole: 'donor',
      title: 'Donor Profile Saved',
      message: `Your ${input.bloodGroup} donor profile is live with server-side area privacy protection.`,
      urgency: 'normal',
    });
  };

  const toggleDonorAvailability = async (available: boolean) => {
    if (!supabase || !session?.user || !donorProfile) {
      throw new Error('Complete your donor profile first');
    }
    const { data, error } = await supabase
      .from('donor_profiles')
      .update({ available })
      .eq('user_id', session.user.id)
      .select('*')
      .single();

    if (error) throw error;
    if (data) setDonorProfile(mapDonorProfileRow(data));
    await refreshData();
  };

  const registerHospitalProfile = async (input: {
    name: string;
    address: string;
    city: string;
    phone: string;
    latitude: number;
    longitude: number;
  }) => {
    if (!supabase || !session?.user) throw new Error('Please sign in first');
    if (!input.name.trim() || !input.address.trim() || !input.city.trim()) {
      throw new Error('Hospital name, address, and city are required');
    }
    if (!isValidPhone(input.phone)) throw new Error('Enter a valid hospital hotline number');

    await updateUserProfile({ name: input.name.trim(), phone: input.phone.trim(), role: 'hospital' });

    const { error } = await supabase.from('hospitals').insert({
      user_id: session.user.id,
      name: input.name.trim(),
      address: input.address.trim(),
      city: input.city.trim(),
      phone: input.phone.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      verified: false, // Must be manually verified in Supabase!
    });

    if (error) throw error;
    await refreshData();
    pushToast({
      targetRole: 'hospital',
      title: 'Hospital Registered (Pending Verification)',
      message: 'An administrator must manually verify your hospital in Supabase before stock updates are enabled.',
      urgency: 'normal',
    });
  };

  const updateHospitalInventory = async (
    hospitalId: string,
    bloodGroup: BloodGroup,
    newUnits: number,
    component: BloodComponent = 'Red Blood Cells'
  ) => {
    if (!supabase || !session?.user) throw new Error('Sign in required');
    if (!myHospital || myHospital.id !== hospitalId || !myHospital.verified) {
      throw new Error('Hospital must be manually verified in Supabase before managing stock');
    }

    const safeUnits = Math.max(0, Math.min(500, Math.floor(newUnits)));
    const { error } = await supabase.from('inventory').upsert(
      {
        hospital_id: hospitalId,
        blood_group: bloodGroup,
        component,
        units: safeUnits,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'hospital_id,blood_group,component' }
    );

    if (error) throw error;
    await refreshData();
    pushToast({
      targetRole: 'hospital',
      title: 'Inventory Updated',
      message: `${myHospital.name} updated ${bloodGroup} (${component}) to ${safeUnits} units.`,
      urgency: 'normal',
    });
  };

  const createEmergencyRequest = async (params: {
    bloodGroup: BloodGroup;
    units: number;
    hospitalId: string;
    urgency: UrgencyLevel;
    patientName: string;
    patientPhone: string;
    requiredByTime: string;
    location: string;
    latitude?: number;
    longitude?: number;
    component: BloodComponent;
    notes?: string;
  }): Promise<BloodRequest> => {
    if (!supabase || !session?.user) {
      setIsAuthModalOpen(true);
      throw new Error('Please verify your email via OTP before sending an emergency request');
    }
    if (!params.patientName.trim()) throw new Error('Patient / attendant name is required');
    if (!isValidPhone(params.patientPhone)) throw new Error('Enter a valid contact phone number');
    if (params.units < 1 || params.units > 10) throw new Error('Units must be between 1 and 10');

    // Client-side rate limit pre-check (mirrors server 5 requests / 15 min)
    const fifteenMinAgo = Date.now() - 15 * 60 * 1000;
    lastRequestTimestampsRef.current = lastRequestTimestampsRef.current.filter(
      (t) => t > fifteenMinAgo
    );
    if (lastRequestTimestampsRef.current.length >= 5) {
      throw new Error('Rate limit exceeded: max 5 emergency requests every 15 minutes');
    }

    const { data, error } = await supabase.rpc('create_emergency_request', {
      p_blood_group: params.bloodGroup,
      p_component: params.component,
      p_units: params.units,
      p_hospital_id: params.hospitalId,
      p_urgency: params.urgency,
      p_patient_name: params.patientName.trim(),
      p_patient_phone: params.patientPhone.trim(),
      p_required_by_time: params.requiredByTime,
      p_location: params.location.trim(),
      p_latitude: params.latitude ?? searchCoords.latitude,
      p_longitude: params.longitude ?? searchCoords.longitude,
      p_notes: params.notes?.trim() || null,
    });

    if (error) throw error;

    lastRequestTimestampsRef.current.push(Date.now());
    const mapped = mapRequestRow(data as Record<string, unknown>);
    setRequests((prev) => [mapped, ...prev.filter((r) => r.id !== mapped.id)]);
    setActiveTrackingRequestId(mapped.id);
    pushToast({
      targetRole: 'patient',
      requestId: mapped.id,
      title: 'Emergency Broadcast Sent',
      message: `Request #${mapped.requestIdDisplay} sent to ${mapped.hospitalName} and eligible nearby donors.`,
      urgency: 'emergency',
    });
    await refreshData();
    return mapped;
  };

  const acceptRequestAsDonor = async (requestId: string) => {
    if (!supabase || !session?.user) throw new Error('Sign in required');
    const { data, error } = await supabase.rpc('accept_blood_request', {
      p_request_id: requestId,
    });
    if (error) throw error;
    const updated = mapRequestRow(data as Record<string, unknown>);
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    pushToast({
      targetRole: 'donor',
      requestId: updated.id,
      title: 'Request Accepted',
      message: `You accepted #${updated.requestIdDisplay}. The requester can now contact you.`,
      urgency: 'normal',
    });
    await refreshData();
  };

  const declineRequestAsDonor = (requestId: string) => {
    setDismissedRequestIds((prev) => (prev.includes(requestId) ? prev : [...prev, requestId]));
  };

  const confirmRequestAsHospital = async (requestId: string) => {
    if (!supabase || !session?.user) throw new Error('Sign in required');
    const { data, error } = await supabase.rpc('confirm_blood_request', {
      p_request_id: requestId,
    });
    if (error) throw error;
    const updated = mapRequestRow(data as Record<string, unknown>);
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    pushToast({
      targetRole: 'hospital',
      requestId: updated.id,
      title: 'Reserve Confirmed',
      message: `Request #${updated.requestIdDisplay} moved to Confirmation Pending.`,
      urgency: 'normal',
    });
    await refreshData();
  };

  const fulfillRequest = async (requestId: string) => {
    if (!supabase || !session?.user) throw new Error('Sign in required');
    const { data, error } = await supabase.rpc('fulfill_blood_request', {
      p_request_id: requestId,
    });
    if (error) throw error;
    const updated = mapRequestRow(data as Record<string, unknown>);
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    pushToast({
      targetRole: 'hospital',
      requestId: updated.id,
      title: 'Request Fulfilled',
      message: `Request #${updated.requestIdDisplay} marked as Fulfilled.`,
      urgency: 'normal',
    });
    await refreshData();
  };

  const cancelRequest = async (requestId: string) => {
    if (!supabase || !session?.user) throw new Error('Sign in required');
    const { data, error } = await supabase.rpc('cancel_blood_request', {
      p_request_id: requestId,
    });
    if (error) throw error;
    const updated = mapRequestRow(data as Record<string, unknown>);
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    pushToast({
      targetRole: 'patient',
      requestId: updated.id,
      title: 'Request Cancelled',
      message: `Request #${updated.requestIdDisplay} has been cancelled.`,
      urgency: 'normal',
    });
    await refreshData();
  };

  const getAcceptedDonorContact = async (
    requestId: string
  ): Promise<AcceptedDonorContact | null> => {
    if (!supabase || !session?.user) return null;
    const { data, error } = await supabase.rpc('get_accepted_donor_contact', {
      p_request_id: requestId,
    });
    if (error || !data || !Array.isArray(data) || data.length === 0) return null;
    const row = data[0] as Record<string, unknown>;
    return {
      donorName: String(row.donor_name),
      donorPhone: String(row.donor_phone),
      bloodGroup: row.blood_group as BloodGroup,
    };
  };

  const markNotificationRead = async (notificationId: string) => {
    if (!supabase || !session?.user) return;
    await supabase.from('notifications').update({ read: true }).eq('id', notificationId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = async () => {
    if (!supabase || !session?.user) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await supabase.from('notifications').update({ read: true }).in('id', unreadIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <BloodConnectContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        authLoading,
        loadingData,
        dataError,
        session,
        authUser,
        currentRole,
        setCurrentRole,
        sendEmailOtp,
        verifyEmailOtp,
        signOut,
        updateUserProfile,
        searchCoords,
        setSearchCoords,
        radiusKm,
        setRadiusKm,
        hospitals,
        inventories,
        publicDonorPins,
        requests,
        notifications,
        donorProfile,
        upsertDonorProfile,
        toggleDonorAvailability,
        dismissedRequestIds,
        myHospital,
        registerHospitalProfile,
        activeToast,
        dismissToast,
        refreshData,
        updateHospitalInventory,
        createEmergencyRequest,
        acceptRequestAsDonor,
        declineRequestAsDonor,
        confirmRequestAsHospital,
        fulfillRequest,
        cancelRequest,
        getAcceptedDonorContact,
        markNotificationRead,
        markAllNotificationsRead,
        activeTrackingRequestId,
        setActiveTrackingRequestId,
        isAuthModalOpen,
        setIsAuthModalOpen,
      }}
    >
      {children}
    </BloodConnectContext.Provider>
  );
};

export function useBloodConnect(): BloodConnectContextType {
  const context = useContext(BloodConnectContext);
  if (!context) {
    throw new Error('useBloodConnect must be used within a BloodConnectProvider');
  }
  return context;
}
