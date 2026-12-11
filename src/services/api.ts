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
  const auth = await supabase.auth.getSession();
  const authUser = auth.data.session?.user;
  const store = emptyStore();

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

  if (!authUser) return store;

  const [userRes, requestRes, notificationRes] = await Promise.all([
    supabase.from('users').select('*').eq('id', authUser.id).maybeSingle(),
    supabase
      .from('blood_requests')
      .select('*')
      .or(`patient_id.eq.${authUser.id}`)
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('*')
      .or(`target_user_id.eq.${authUser.id},target_user_id.is.null`)
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  if (userRes.error) throw userRes.error;
  if (requestRes.error) throw requestRes.error;
  if (notificationRes.error) throw notificationRes.error;

  if (userRes.data) {
    const row = userRes.data;
    const user: User = {
      id: String(row.id),
      name: String(row.name || ''),
      phone: String(row.phone || ''),
      bloodGroup: (row.blood_group || 'O+') as BloodGroup,
      age: row.age ? Number(row.age) : undefined,
      city: String(row.city || ''),
      latitude: Number(row.latitude || 0),
      longitude: Number(row.longitude || 0),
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

  store.requests = (requestRes.data || []).map((row) => mapRequest(row));
  store.notifications = (notificationRes.data || []).map((row) => mapNotification(row));

  const appSession = readSessionSync();
  const hospitalMatch =
    (appSession?.mode === 'hospital' && appSession.hospitalId
      ? store.hospitals.find((h) => h.id === appSession.hospitalId)
      : null) ||
    store.hospitals.find((h) => h.userId === authUser.id);
  if (hospitalMatch) {
    const { data: hospitalRequests, error: hospitalRequestError } = await supabase
      .from('blood_requests')
      .select('*')
      .eq('hospital_id', hospitalMatch.id)
      .order('created_at', { ascending: false });
    if (hospitalRequestError) throw hospitalRequestError;
    store.requests = (hospitalRequests || []).map((row) => mapRequest(row));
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
    const supabase = requireSupabase();
    const session = await supabase.auth.getSession();
    if (!session.data.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw new Error('Demo access could not start. Check Supabase anonymous sign-in configuration.');
    }
  },

  async checkPhoneRegistered(phone10: string): Promise<{ exists: boolean; user?: User }> {
    const supabase = requireSupabase();
    const authUser = (await supabase.auth.getSession()).data.session?.user;
    if (!authUser) return { exists: false };
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return { exists: false };
    return {
      exists: true,
      user: {
        id: String(data.id),
        name: String(data.name || ''),
        phone: String(data.phone || `+91${phone10}`),
        bloodGroup: String(data.blood_group || 'O+') as BloodGroup,
        age: data.age ? Number(data.age) : undefined,
        city: String(data.city || ''),
        latitude: Number(data.latitude || 0),
        longitude: Number(data.longitude || 0),
        availableToDonate: false,
        verified: Boolean(data.verified),
        createdAt: String(data.created_at),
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
    const authUser = (await supabase.auth.getSession()).data.session?.user;
    if (!authUser) throw new Error('Phone verification is required.');

    const phone = `+91${params.phone10}`;
    const payload = {
      id: authUser.id,
      name: params.name?.trim() || '',
      phone,
      blood_group: params.bloodGroup,
      age: params.age,
      city: params.city?.trim() || null,
      latitude: params.latitude ?? null,
      longitude: params.longitude ?? null,
      role: 'patient',
      verified: true,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await supabase
      .from('users')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) throw error;

    const user: User = {
      id: String(data.id),
      name: String(data.name || ''),
      phone: String(data.phone || phone),
      bloodGroup: String(data.blood_group || params.bloodGroup || 'O+') as BloodGroup,
      age: data.age ? Number(data.age) : params.age,
      city: String(data.city || params.city || ''),
      latitude: Number(data.latitude || params.latitude || 0),
      longitude: Number(data.longitude || params.longitude || 0),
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

    const sessionResult = await supabase.auth.getSession();
    if (!sessionResult.data.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw new Error('Demo access could not start. Check Supabase anonymous sign-in configuration.');
    }
    const authUser = (await supabase.auth.getSession()).data.session?.user;

    writeLastHospitalId(hospital.id);
    const session: AuthSession = {
      mode: 'hospital',
      activeRole: 'hospital',
      userId: authUser?.id || String(hospital.user_id || hospital.id),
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
    const { error } = await supabase
      .from('inventory')
      .update({ units: safeUnits, updated_at: new Date().toISOString() })
      .eq('hospital_id', params.hospitalId)
      .eq('blood_group', params.bloodGroup)
      .eq('component', component);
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
    const { data, error } = await supabase.rpc('create_patient_blood_request', {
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
      const patientCancel = await supabase.rpc('cancel_blood_request', {
        p_request_id: params.requestId,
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

  async acceptRequestAsDonor(_params: {
    requestId: string;
    donorId: string;
    hospitalId?: string;
    scheduledTime?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    throw new Error('Donor acceptance requires a configured donor account.');
  },

  async registerExternalDonation(_params: {
    donorName: string;
    donorPhone: string;
    bloodGroup: BloodGroup;
    units: number;
    hospitalId: string;
    linkedRequestId?: string;
    onBehalfOfPatientName: string;
    note?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    throw new Error('External donations are not configured.');
  },

  async startLiveDonation(_params: {
    donorId: string;
    city: string;
    hospitalId?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    throw new Error('Live donation events are not configured.');
  },

  async toggleDonorAvailability(_userId: string, _available: boolean): Promise<DemoStore> {
    throw new Error('Donor availability requires a configured donor account.');
  },

  async updateUserLocation(
    _userId: string,
    _city: string,
    _latitude: number,
    _longitude: number
  ): Promise<DemoStore> {
    return fetchStore();
  },

  async markAllNotificationsRead(): Promise<DemoStore> {
    const supabase = requireSupabase();
    const authUser = (await supabase.auth.getSession()).data.session?.user;
    if (authUser) {
      await supabase
        .from('notifications')
        .update({ read: true })
        .or(`target_user_id.eq.${authUser.id},target_user_id.is.null`);
    }
    return fetchStore();
  },

  async markNotificationRead(id: string): Promise<DemoStore> {
    const supabase = requireSupabase();
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    return fetchStore();
  },

  async setSimulationPaused(): Promise<DemoStore> {
    return fetchStore();
  },

  async generateSimulatedEvent(): Promise<null> {
    return null;
  },

};
