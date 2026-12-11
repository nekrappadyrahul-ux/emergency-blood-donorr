import { requireSupabase } from '../lib/supabase';
import {
  AuthSession,
  BloodComponent,
  BloodGroup,
  BloodRequest,
  DemoStore,
  DonationRecord,
  DonorProfile,
  LiveEvent,
  NotificationItem,
  RequestStatus,
  UrgencyLevel,
  User,
  Hospital,
  InventoryItem,
} from '../types';

export const DEMO_STORE_KEY = 'bloodconnect_demo_store_v3';
export const AUTH_SESSION_KEY = 'bloodconnect_auth_session_v3';
export const LAST_HOSPITAL_KEY = 'bloodconnect_last_hospital_id';

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export function readSessionSync(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function readDemoStoreSync(): DemoStore {
  return emptyStore();
}

export function writeSessionSync(session: AuthSession | null): void {
  if (!session) sessionStorage.removeItem(AUTH_SESSION_KEY);
  else sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export function readLastHospitalId(): string {
  try {
    return localStorage.getItem(LAST_HOSPITAL_KEY) || '';
  } catch {
    return '';
  }
}

export function writeLastHospitalId(hospitalId: string): void {
  try {
    localStorage.setItem(LAST_HOSPITAL_KEY, hospitalId);
  } catch {
    // ignore
  }
}

function emptyStore(): DemoStore {
  return {
    users: [],
    donors: [],
    patients: [],
    hospitals: [],
    bloodStock: [],
    requests: [],
    donations: [],
    notifications: [],
    liveEvents: [],
  };
}

function mapHospital(row: Record<string, unknown>): Hospital {
  return {
    id: String(row.id),
    userId: String(row.user_id || ''),
    email: String(row.email || ''),
    name: String(row.name),
    address: String(row.address || ''),
    city: String(row.city || ''),
    phone: String(row.phone || ''),
    latitude: Number(row.latitude || 0),
    longitude: Number(row.longitude || 0),
    verified: Boolean(row.verified),
  };
}

function mapRequest(row: Record<string, unknown>): BloodRequest {
  const statusMap: Record<string, RequestStatus> = {
    requested: 'requested',
    hospital_notified: 'hospital_notified',
    request_approved: 'request_approved',
    on_the_way: 'on_the_way',
    completed: 'completed',
    cancelled: 'cancelled',
  };
  return {
    id: String(row.id),
    requestIdDisplay: String(row.request_id_display),
    patientId: String(row.patient_id),
    patientName: String(row.patient_name),
    patientPhone: String(row.patient_phone),
    hospitalId: String(row.hospital_id),
    hospitalName: String(row.hospital_name),
    bloodGroup: String(row.blood_group) as BloodGroup,
    component: String(row.component) as BloodComponent,
    units: Number(row.units),
    urgency: String(row.urgency) as UrgencyLevel,
    status: statusMap[String(row.status)] || 'requested',
    location: String(row.location || ''),
    city: String(row.location || ''),
    latitude: Number(row.latitude || 0),
    longitude: Number(row.longitude || 0),
    distanceKm: Number(row.distance_km || 0),
    requiredByTime: String(row.required_by_time || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    matchedDonorId: row.matched_donor_id ? String(row.matched_donor_id) : undefined,
    matchedDonorName: row.matched_donor_name ? String(row.matched_donor_name) : undefined,
    donorAcceptedAt: row.donor_accepted_at ? String(row.donor_accepted_at) : undefined,
    hospitalConfirmedAt: row.hospital_confirmed_at ? String(row.hospital_confirmed_at) : undefined,
    notes: row.notes ? String(row.notes) : undefined,
  };
}

function mapNotification(row: Record<string, unknown>): NotificationItem {
  return {
    id: String(row.id),
    targetRole: String(row.target_role) as NotificationItem['targetRole'],
    targetUserId: row.target_user_id ? String(row.target_user_id) : undefined,
    category: 'request_matched',
    title: String(row.title),
    message: String(row.message),
    timestamp: String(row.created_at),
    read: Boolean(row.read),
    requestId: row.request_id ? String(row.request_id) : undefined,
    urgency: String(row.urgency) === 'emergency' ? 'emergency' : 'normal',
  };
}

async function fetchStore(): Promise<DemoStore> {
  const supabase = requireSupabase();
  const store = emptyStore();
  const appSession = readSessionSync();

  const [hospitalsRes, inventoryRes] = await Promise.all([
    supabase
      .from('hospitals')
      .select('*')
      .eq('verified', true)
      .order('name'),
    supabase
      .from('inventory')
      .select('*')
      .order('hospital_id'),
  ]);

  if (hospitalsRes.error) throw hospitalsRes.error;
  if (inventoryRes.error) throw inventoryRes.error;

  store.hospitals = (hospitalsRes.data || []).map((row) => mapHospital(row));
  store.bloodStock = (inventoryRes.data || []).map((row) => ({
    id: String(row.id),
    hospitalId: String(row.hospital_id),
    bloodGroup: String(row.blood_group) as BloodGroup,
    component: String(row.component) as BloodComponent,
    units: Number(row.units),
    updatedAt: String(row.updated_at),
  }));

  const { data: donationRows } = await supabase.rpc('get_demo_donations');
  store.donations = (donationRows || []).map((row) => {
    const hospital = store.hospitals.find((h) => h.id === row.hospital_id);
    return {
      id: String(row.id),
      donorId: row.donor_id ? String(row.donor_id) : undefined,
      donorName: String(row.donor_name),
      donorPhone: row.donor_phone ? String(row.donor_phone) : undefined,
      bloodGroup: String(row.blood_group) as BloodGroup,
      units: Number(row.units),
      hospitalId: String(row.hospital_id),
      hospitalName: hospital?.name || '',
      city: hospital?.city || '',
      latitude: Number(hospital?.latitude || 0),
      longitude: Number(hospital?.longitude || 0),
      donatedAt: String(row.donated_at),
      linkedRequestId: row.linked_request_id ? String(row.linked_request_id) : undefined,
      registeredByRole: 'patient',
      onBehalfOfPatientName: row.on_behalf_of_patient_name ? String(row.on_behalf_of_patient_name) : undefined,
      note: row.note ? String(row.note) : undefined,
    };
  });

  const { data: donorRows, error: donorError } = await supabase.rpc('get_demo_donors');
  if (donorError) throw donorError;
  store.donors = (donorRows || []).map((row) => ({
    userId: String(row.user_id),
    name: String(row.name),
    phone: String(row.phone),
    bloodGroup: String(row.blood_group) as BloodGroup,
    age: row.age ? Number(row.age) : undefined,
    available: Boolean(row.available),
    location: String(row.location),
    city: String(row.location),
    latitude: Number(row.approx_latitude || row.latitude || 0),
    longitude: Number(row.approx_longitude || row.longitude || 0),
    distanceKm: 0,
    lastDonationDate: row.last_donation_date ? String(row.last_donation_date) : '',
    totalDonations: Number(row.total_donations || 0),
    verified: Boolean(row.verified),
    badges: [],
  }));

  if (!appSession) return store;

  if (appSession.mode === 'individual') {
    const { data: row, error: userError } = await supabase.rpc('find_demo_patient', {
      p_phone: appSession.phone || '',
    });
    if (userError) throw userError;
    const patientRow = Array.isArray(row) ? row[0] : row;
    if (patientRow) {
    const user: User = {
      id: String(patientRow.id),
      name: String(patientRow.name || ''),
      phone: String(patientRow.phone || ''),
      bloodGroup: (patientRow.blood_group || 'O+') as BloodGroup,
      age: patientRow.age ? Number(patientRow.age) : undefined,
      city: String(patientRow.city || ''),
      latitude: Number(patientRow.latitude || 0),
      longitude: Number(patientRow.longitude || 0),
      availableToDonate: false,
      verified: Boolean(row.verified),
      createdAt: String(row.created_at),
    };
    store.users = [user];
    store.patients = [{
      userId: user.id,
      name: user.name,
      phone: user.phone,
      bloodGroup: user.bloodGroup,
      city: user.city,
      latitude: user.latitude,
      longitude: user.longitude,
      age: user.age,
    }];
    }

    if (appSession.userId) {
      const { data: requests, error: requestError } = await supabase.rpc(
        'get_demo_patient_requests',
        { p_patient_id: appSession.userId }
      );
      if (requestError) throw requestError;
      store.requests = (requests || []).map((row) => mapRequest(row));

      const { data: notifications } = await supabase.rpc('get_demo_notifications', {
        p_user_id: appSession.userId,
        p_hospital_id: null,
      });
      store.notifications = (notifications || []).map((row) => mapNotification(row));
    }
  } else if (appSession.mode === 'hospital' && appSession.hospitalId) {
    const { data: requests, error: requestError } = await supabase.rpc(
      'get_demo_hospital_requests',
      { p_hospital_id: appSession.hospitalId }
    );
    if (requestError) throw requestError;
    store.requests = (requests || []).map((row) => mapRequest(row));

    const { data: notifications } = await supabase.rpc('get_demo_notifications', {
      p_user_id: appSession.userId,
      p_hospital_id: appSession.hospitalId,
    });
    store.notifications = (notifications || []).map((row) => mapNotification(row));
  }

  return store;
}

export const demoApi = {
  async logout(): Promise<void> {
    const supabase = requireSupabase();
    await supabase.auth.signOut();
    writeSessionSync(null);
  },

  async fetchStore(): Promise<DemoStore> {
    await wait(100);
    return fetchStore();
  },

  async subscribeToStore(onChange: (store: DemoStore) => void): Promise<() => void> {
    const supabase = requireSupabase();
    const channel = supabase
      .channel('bloodconnect-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blood_requests' },
        () => void fetchStore().then(onChange).catch(() => undefined)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => void fetchStore().then(onChange).catch(() => undefined)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory' },
        () => void fetchStore().then(onChange).catch(() => undefined)
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },

  async sendIndividualOtp(phone10: string): Promise<void> {
    await wait(200);
    if (!/^\d{10}$/.test(phone10)) {
      throw new Error('Enter a valid 10-digit mobile number.');
    }
  },

  async verifyIndividualOtp(phone10: string, token: string): Promise<void> {
    if (!/^\d{10}$/.test(phone10)) {
      throw new Error('Enter a valid 10-digit mobile number.');
    }
    if (token !== '123456') {
      throw new Error('Incorrect demo OTP. Use 123456.');
    }
  },

  async checkPhoneRegistered(phone10: string): Promise<{ exists: boolean; user?: User }> {
    const supabase = requireSupabase();
    const { data, error } = await supabase.rpc('find_demo_patient', {
      p_phone: `+91${phone10}`,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return { exists: false };
    return {
      exists: true,
      user: {
        id: String(row.id),
        name: String(row.name || ''),
        phone: String(row.phone || `+91${phone10}`),
        bloodGroup: String(row.blood_group || 'O+') as BloodGroup,
        age: row.age ? Number(row.age) : undefined,
        city: String(row.city || ''),
        latitude: Number(row.latitude || 0),
        longitude: Number(row.longitude || 0),
        availableToDonate: false,
        verified: Boolean(row.verified),
        createdAt: String(row.created_at),
      },
    };
  },

  async completeIndividualAuth(params: {
    phone10: string;
    name?: string;
    bloodGroup?: BloodGroup;
    age?: number;
    city?: string;
    latitude?: number;
    longitude?: number;
    availableToDonate?: boolean;
  }): Promise<{ store: DemoStore; user: User; session: AuthSession }> {
    const supabase = requireSupabase();
    const phone = `+91${params.phone10}`;
    const { data, error } = await supabase.rpc('complete_demo_patient', {
      p_phone: phone,
      p_name: params.name?.trim() || '',
      p_blood_group: params.bloodGroup || null,
      p_age: params.age || null,
      p_city: params.city?.trim() || null,
      p_latitude: params.latitude ?? null,
      p_longitude: params.longitude ?? null,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error('Patient registration could not be completed.');

    if (params.availableToDonate) {
      await supabase.rpc('register_demo_donor', {
        p_user_id: row.id,
        p_name: row.name,
        p_phone: row.phone,
        p_blood_group: row.blood_group,
        p_age: row.age,
        p_available: true,
        p_location: row.city,
        p_latitude: row.latitude,
        p_longitude: row.longitude,
        p_last_donation_date: null,
      });
    }

    const user: User = {
      id: String(row.id),
      name: String(row.name || ''),
      phone: String(row.phone || phone),
      bloodGroup: String(row.blood_group || params.bloodGroup || 'O+') as BloodGroup,
      age: row.age ? Number(row.age) : params.age,
      city: String(row.city || params.city || ''),
      latitude: Number(row.latitude || params.latitude || 0),
      longitude: Number(row.longitude || params.longitude || 0),
      availableToDonate: false,
      verified: true,
      createdAt: String(data.created_at || new Date().toISOString()),
    };
    const session: AuthSession = {
      mode: 'individual',
      activeRole: 'patient',
      userId: user.id,
      phone: user.phone,
      signedInAt: new Date().toISOString(),
    };
    writeSessionSync(session);
    return { store: await fetchStore(), user, session };
  },

  async loginHospital(params: {
    hospitalId: string;
    password: string;
  }): Promise<{ store: DemoStore; session: AuthSession; hospitalId: string }> {
    const supabase = requireSupabase();
    if (params.password !== 'hospital123') {
      throw new Error('Incorrect hospital demo password.');
    }
    const { data: hospital, error: hospitalError } = await supabase
      .from('hospitals')
      .select('*')
      .eq('id', params.hospitalId)
      .eq('verified', true)
      .maybeSingle();
    if (hospitalError) throw hospitalError;
    if (!hospital) throw new Error('Please select a verified hospital.');

    writeLastHospitalId(hospital.id);
    const session: AuthSession = {
      mode: 'hospital',
      activeRole: 'hospital',
      userId: String(hospital.user_id || hospital.id),
      hospitalId: hospital.id,
      email: String(hospital.email || ''),
      signedInAt: new Date().toISOString(),
    };
    writeSessionSync(session);
    return { store: await fetchStore(), session, hospitalId: hospital.id };
  },

  async switchHospital(hospitalId: string, session: AuthSession): Promise<AuthSession> {
    const next = { ...session, hospitalId };
    writeSessionSync(next);
    writeLastHospitalId(hospitalId);
    return next;
  },

  async updateHospitalStock(params: {
    hospitalId: string;
    bloodGroup: BloodGroup;
    units: number;
    component?: BloodComponent;
    broadcast?: boolean;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    const supabase = requireSupabase();
    const component = params.component || 'Red Blood Cells';
    const safeUnits = Math.max(0, params.units);
    const { error } = await supabase.rpc('update_hospital_stock_demo', {
      p_hospital_id: params.hospitalId,
      p_blood_group: params.bloodGroup,
      p_units: safeUnits,
      p_component: component,
      p_password: 'hospital123',
    });
    if (error) throw error;

    const store = await fetchStore();
    const notification: NotificationItem = {
      id: `stock-${Date.now()}`,
      targetRole: 'all',
      category: 'stock_update',
      title: 'Hospital Stock Updated',
      message: `${params.units} units ${params.bloodGroup} available.`,
      timestamp: new Date().toISOString(),
      read: false,
      hospitalId: params.hospitalId,
    };
    return { store, notification };
  },

  async createBloodRequest(params: {
    patientId: string;
    patientName: string;
    patientPhone: string;
    bloodGroup: BloodGroup;
    units: number;
    hospitalId: string;
    urgency: UrgencyLevel;
    requiredByTime: string;
    component?: BloodComponent;
    notes?: string;
  }): Promise<{ store: DemoStore; request: BloodRequest; notification: NotificationItem }> {
    const supabase = requireSupabase();
    const { data, error } = await supabase.rpc('create_patient_blood_request_demo', {
      p_patient_id: params.patientId,
      p_blood_group: params.bloodGroup,
      p_units: params.units,
      p_hospital_id: params.hospitalId,
      p_urgency: params.urgency,
      p_required_by_time: params.requiredByTime,
      p_notes: params.notes || null,
    });
    if (error) throw error;
    const request = mapRequest(data as unknown as Record<string, unknown>);
    const store = await fetchStore();
    const notification: NotificationItem = {
      id: `request-${request.id}`,
      targetRole: 'hospital',
      category: 'request_matched',
      title: 'Emergency Blood Request Submitted',
      message: `${request.units} units ${request.bloodGroup} sent to ${request.hospitalName}.`,
      timestamp: new Date().toISOString(),
      read: false,
      requestId: request.id,
      hospitalId: request.hospitalId,
      urgency: 'emergency',
    };
    return { store, request, notification };
  },

  async updateRequestStatus(params: {
    requestId: string;
    status: RequestStatus;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    const supabase = requireSupabase();
    const appSession = readSessionSync();
    const dbStatus =
      params.status === 'requested'
        ? 'hospital_notified'
        : params.status;

    if (appSession?.mode === 'hospital' && appSession.hospitalId) {
      const { error } = await supabase.rpc('update_blood_request_status_demo', {
        p_request_id: params.requestId,
        p_hospital_id: appSession.hospitalId,
        p_status: dbStatus,
        p_password: 'hospital123',
      });
      if (error) throw error;
      const store = await fetchStore();
      return {
        store,
        notification: {
          id: `status-${Date.now()}`,
          targetRole: 'all',
          category: 'request_matched',
          title: 'Blood Request Updated',
          message: 'The selected hospital updated the request status.',
          timestamp: new Date().toISOString(),
          read: false,
          requestId: params.requestId,
        },
      };
    }

    if (params.status === 'cancelled') {
      const appSession = readSessionSync();
      const patientCancel = await supabase.rpc('cancel_demo_request', {
        p_request_id: params.requestId,
        p_patient_id: appSession?.mode === 'individual' ? appSession.userId : '00000000-0000-0000-0000-000000000000',
      });
      if (!patientCancel.error) {
        const store = await fetchStore();
        return {
          store,
          notification: {
            id: `status-${Date.now()}`,
            targetRole: 'all',
            category: 'request_matched',
            title: 'Blood Request Cancelled',
            message: 'The request was cancelled.',
            timestamp: new Date().toISOString(),
            read: false,
            requestId: params.requestId,
          },
        };
      }
    }
    const { error } = await supabase.rpc('update_blood_request_status', {
      p_request_id: params.requestId,
      p_status: dbStatus,
    });
    if (error) throw error;
    const store = await fetchStore();
    const notification: NotificationItem = {
      id: `status-${Date.now()}`,
      targetRole: 'all',
      category: 'request_matched',
      title: 'Blood Request Updated',
      message: 'The selected hospital updated the request status.',
      timestamp: new Date().toISOString(),
      read: false,
      requestId: params.requestId,
    };
    return { store, notification };
  },

  async acceptRequestAsDonor(params: {
    requestId: string;
    donorId: string;
    hospitalId?: string;
    scheduledTime?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    const supabase = requireSupabase();
    if (!params.hospitalId) throw new Error('A hospital is required.');
    const { error } = await supabase.rpc('accept_demo_request', {
      p_request_id: params.requestId,
      p_donor_id: params.donorId,
      p_hospital_id: params.hospitalId,
    });
    if (error) throw error;
    const store = await fetchStore();
    return {
      store,
      notification: {
        id: `accepted-${params.requestId}`,
        targetRole: 'patient',
        category: 'request_matched',
        title: 'Request Approved',
        message: 'A donor accepted the emergency blood request.',
        timestamp: new Date().toISOString(),
        read: false,
        requestId: params.requestId,
      },
    };
  },

  async registerExternalDonation(params: {
    donorName: string;
    donorPhone: string;
    bloodGroup: BloodGroup;
    units: number;
    hospitalId: string;
    linkedRequestId?: string;
    onBehalfOfPatientName: string;
    note?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    const supabase = requireSupabase();
    const { error } = await supabase.rpc('register_demo_donation', {
      p_donor_name: params.donorName,
      p_donor_phone: params.donorPhone,
      p_blood_group: params.bloodGroup,
      p_units: params.units,
      p_hospital_id: params.hospitalId,
      p_linked_request_id: params.linkedRequestId || null,
      p_on_behalf_of_patient_name: params.onBehalfOfPatientName,
      p_note: params.note || null,
    });
    if (error) throw error;
    const store = await fetchStore();
    return {
      store,
      notification: {
        id: `donation-${Date.now()}`,
        targetRole: 'all',
        category: 'donation_completed',
        title: 'Donor Registered',
        message: `${params.donorName} was registered for a blood donation.`,
        timestamp: new Date().toISOString(),
        read: false,
      },
    };
  },

  async startLiveDonation(params: {
    donorId: string;
    city: string;
    hospitalId?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    const supabase = requireSupabase();
    const store = await fetchStore();
    const donor = store.donors.find((d) => d.userId === params.donorId);
    const hospital = store.hospitals.find((h) => h.id === params.hospitalId) || store.hospitals[0];
    if (!donor) throw new Error('Complete donor registration before starting a donation.');
    if (!hospital) throw new Error('Select a hospital first.');
    const { error } = await supabase.rpc('register_demo_donation', {
      p_donor_name: donor.name,
      p_donor_phone: donor.phone,
      p_blood_group: donor.bloodGroup,
      p_units: 1,
      p_hospital_id: hospital.id,
      p_linked_request_id: null,
      p_on_behalf_of_patient_name: null,
      p_note: `Live donation in ${params.city}`,
    });
    if (error) throw error;
    const next = await fetchStore();
    return {
      store: next,
      notification: {
        id: `live-donation-${Date.now()}`,
        targetRole: 'all',
        category: 'live_donation',
        title: 'Donation Registered',
        message: `${donor.name} registered a donation at ${hospital.name}.`,
        timestamp: new Date().toISOString(),
        read: false,
        hospitalId: hospital.id,
      },
    };
  },

  async toggleDonorAvailability(userId: string, available: boolean): Promise<DemoStore> {
    const supabase = requireSupabase();
    const { error } = await supabase.rpc('set_demo_donor_availability', {
      p_user_id: userId,
      p_available: available,
    });
    if (error) throw error;
    return fetchStore();
  },

  async updateUserLocation(
    userId: string,
    city: string,
    latitude: number,
    longitude: number
  ): Promise<DemoStore> {
    const supabase = requireSupabase();
    const { error } = await supabase.rpc('update_demo_location', {
      p_user_id: userId,
      p_city: city,
      p_latitude: latitude,
      p_longitude: longitude,
    });
    if (error) throw error;
    return fetchStore();
  },

  async markAllNotificationsRead(): Promise<DemoStore> {
    const supabase = requireSupabase();
    const session = readSessionSync();
    if (session?.userId) {
      await supabase.rpc('mark_demo_notifications_read', { p_user_id: session.userId });
    }
    return fetchStore();
  },

  async markNotificationRead(id: string): Promise<DemoStore> {
    const supabase = requireSupabase();
    await supabase.rpc('mark_demo_notification_read', { p_notification_id: id });
    return fetchStore();
  },

  async setSimulationPaused(): Promise<DemoStore> {
    return fetchStore();
  },

  async generateSimulatedEvent(): Promise<null> {
    return null;
  },

};
