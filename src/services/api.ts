import {
  AuthSession,
  BloodComponent,
  BloodGroup,
  BloodRequest,
  DemoStore,
  DonationRecord,
  DonorProfile,
  Hospital,
  InventoryItem,
  LiveEvent,
  NotificationItem,
  RequestStatus,
  UrgencyLevel,
  User,
} from '../types';

export const DEMO_STORE_KEY = 'bloodconnect_demo_store_v4';
export const AUTH_SESSION_KEY = 'bloodconnect_auth_session_v4';
export const LAST_HOSPITAL_KEY = 'bloodconnect_last_hospital_id';

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const now = () => new Date().toISOString();
const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function readSessionSync(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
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

const groups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function seedStore(): DemoStore {
  const hospitals: Hospital[] = [
    ['hosp-1', 'KVG Medical College & Hospital', 'Sullia', 12.562, 75.394],
    ['hosp-2', 'Government Taluk Hospital', 'Sullia', 12.558, 75.386],
    ['hosp-3', 'Government Taluk Hospital', 'Puttur', 12.762, 75.204],
    ['hosp-4', 'Wenlock District Hospital', 'Mangaluru', 12.914, 74.862],
    ['hosp-5', 'KMC Hospital', 'Mangaluru', 12.907, 74.851],
    ['hosp-6', 'Victoria Hospital', 'Bengaluru', 12.958, 77.589],
    ['hosp-7', 'K.R. Hospital', 'Mysuru', 12.305, 76.646],
    ['hosp-8', 'District Hospital', 'Madikeri', 12.423, 75.738],
  ].map(([id, name, city, latitude, longitude]) => ({
    id: String(id),
    userId: `staff-${String(id)}`,
    email: '',
    name: String(name),
    address: `${String(name)}, ${String(city)}`,
    city: String(city),
    phone: '+91 0824 220 2020',
    latitude: Number(latitude),
    longitude: Number(longitude),
    verified: true,
  }));

  const bloodStock: InventoryItem[] = hospitals.flatMap((hospital, hospitalIndex) =>
    groups.map((group, groupIndex) => ({
      id: `stock-${hospital.id}-${group}`,
      hospitalId: hospital.id,
      bloodGroup: group,
      component: 'Red Blood Cells' as BloodComponent,
      units: (hospitalIndex * 3 + groupIndex * 2 + 1) % 13,
      updatedAt: now(),
    }))
  );

  const donorSeeds: Array<[string, string, BloodGroup, string, number, number, number]> = [
    ['don-1', 'Ravi Kumar', 'O+', 'Sullia', 12.560, 75.390, 2],
    ['don-2', 'Ananya Rao', 'B+', 'Bengaluru', 12.971, 77.594, 4],
    ['don-3', 'Mohammed Ayaan', 'A+', 'Mangaluru', 12.916, 74.855, 2],
    ['don-4', 'Meera Shenoy', 'AB-', 'Puttur', 12.758, 75.196, 3],
    ['don-5', 'Arjun Bhat', 'O-', 'Madikeri', 12.419, 75.735, 5],
    ['don-6', 'Divya Nair', 'A-', 'Mysuru', 12.307, 76.638, 1],
    ['don-7', 'Sanjay Gowda', 'B-', 'Sullia', 12.566, 75.398, 7],
    ['don-8', 'Kavya Pai', 'AB+', 'Mangaluru', 12.901, 74.864, 4],
    ['don-9', 'Rahul Shetty', 'O+', 'Puttur', 12.766, 75.210, 6],
    ['don-10', 'Pooja Hegde', 'A+', 'Bengaluru', 12.953, 77.601, 3],
    ['don-11', 'Vikram Reddy', 'B+', 'Mysuru', 12.292, 76.651, 8],
    ['don-12', 'Neha Kulkarni', 'AB-', 'Madikeri', 12.428, 75.745, 2],
    ['don-13', 'Irfan Khan', 'O-', 'Bengaluru', 12.978, 77.580, 5],
    ['don-14', 'Shruthi Prasad', 'A-', 'Mangaluru', 12.923, 74.869, 9],
    ['don-15', 'Nikhil Jain', 'B-', 'Sullia', 12.554, 75.402, 4],
  ];

  const donors: DonorProfile[] = donorSeeds.map((seed, index) => ({
    userId: seed[0],
    name: seed[1],
    phone: `+91 98XXX XX${String(120 + index).padStart(3, '0')}`,
    bloodGroup: seed[2],
    age: 24 + (index % 18),
    available: index % 4 !== 3,
    location: seed[3],
    city: seed[3],
    latitude: seed[4],
    longitude: seed[5],
    distanceKm: seed[6],
    lastDonationDate: index % 5 === 0 ? '2026-09-01' : '2026-11-15',
    totalDonations: (index % 4) + 1,
    verified: true,
    badges: index >= 10 ? ['First Donation', 'Life Saver'] : ['First Donation'],
  }));

  const requests: BloodRequest[] = [
    ['req-bc1024', 'BC1024', 'Arun Verma', 'O+', 'hosp-1', 'Critical', 'requested'],
    ['req-bc1025', 'BC1025', 'Lakshmi Iyer', 'A-', 'hosp-4', 'Urgent', 'hospital_notified'],
    ['req-bc1026', 'BC1026', 'David Fernandes', 'B+', 'hosp-6', 'Critical', 'on_the_way'],
    ['req-bc1027', 'BC1027', 'Farah Sheikh', 'AB-', 'hosp-3', 'Normal', 'request_approved'],
  ].map((seed, index) => {
    const hospital = hospitals.find((h) => h.id === seed[4])!;
    const status = seed[6] as RequestStatus;
    return {
      id: String(seed[0]),
      requestIdDisplay: String(seed[1]),
      patientId: `patient-${index + 1}`,
      patientName: String(seed[2]),
      patientPhone: `+91 97XXX XX${100 + index}`,
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      bloodGroup: seed[3] as BloodGroup,
      component: 'Red Blood Cells',
      units: index === 2 ? 2 : 1,
      urgency: seed[5] as UrgencyLevel,
      status,
      location: hospital.city,
      city: hospital.city,
      latitude: hospital.latitude,
      longitude: hospital.longitude,
      distanceKm: index + 1.7,
      requiredByTime: '2026-12-12',
      createdAt: new Date(Date.now() - (index + 1) * 22 * 60 * 1000).toISOString(),
      updatedAt: now(),
      matchedDonorId: status === 'on_the_way' ? 'don-2' : undefined,
      matchedDonorName: status === 'on_the_way' ? 'Ananya Rao' : undefined,
      matchedDonorPhone: status === 'on_the_way' ? '+91 98XXX XX121' : undefined,
      matchedDonorLat: status === 'on_the_way' ? 12.971 : undefined,
      matchedDonorLng: status === 'on_the_way' ? 77.594 : undefined,
      scheduledDonationTime: status === 'on_the_way' ? 'Today, 18:30' : undefined,
      notes: 'Replacement blood request',
    };
  });

  const donations: DonationRecord[] = hospitals.slice(0, 8).map((hospital, index) => ({
    id: `donation-${index + 1}`,
    donorId: donors[index % donors.length].userId,
    donorName: donors[index % donors.length].name,
    donorPhone: donors[index % donors.length].phone,
    bloodGroup: groups[(index * 2) % groups.length],
    units: 1,
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    city: hospital.city,
    latitude: hospital.latitude,
    longitude: hospital.longitude,
    donatedAt: new Date(Date.now() - index * 3 * 60 * 60 * 1000).toISOString(),
    registeredByRole: index % 3 === 0 ? 'patient' : 'donor',
  }));

  const liveEvents: LiveEvent[] = [
    {
      id: 'live-ravi',
      type: 'donating_now',
      title: 'Ravi is donating now',
      description: 'O+ donation in progress',
      donorName: 'Ravi Kumar',
      hospitalId: 'hosp-1',
      hospitalName: 'KVG Medical College & Hospital',
      bloodGroup: 'O+',
      city: 'Sullia',
      latitude: 12.563,
      longitude: 75.392,
      createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    },
    {
      id: 'live-ananya',
      type: 'donating_now',
      title: 'Ananya is donating now',
      description: 'B+ donation in progress',
      donorName: 'Ananya Rao',
      hospitalId: 'hosp-6',
      hospitalName: 'Victoria Hospital',
      bloodGroup: 'B+',
      city: 'Bengaluru',
      latitude: 12.959,
      longitude: 77.591,
      createdAt: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      targetRole: 'all',
      category: 'urgent_need',
      title: 'Urgent blood request',
      message: '3 units AB- needed in Puttur.',
      timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      read: false,
      requestId: 'req-bc1027',
      hospitalId: 'hosp-3',
      urgency: 'emergency',
    },
  ];

  return {
    users: [],
    donors,
    patients: [],
    hospitals,
    bloodStock,
    requests,
    donations,
    notifications,
    liveEvents,
  };
}

export function readDemoStoreSync(): DemoStore {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) return JSON.parse(raw) as DemoStore;
  } catch {
    // fall through to seed
  }
  const seeded = seedStore();
  try {
    localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(seeded));
  } catch {
    // ignore storage restrictions
  }
  return seeded;
}

function writeStore(store: DemoStore): DemoStore {
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
  return store;
}

function notification(
  category: NotificationItem['category'],
  title: string,
  message: string,
  extras: Partial<NotificationItem> = {}
): NotificationItem {
  return {
    id: makeId('notif'),
    targetRole: 'all',
    category,
    title,
    message,
    timestamp: now(),
    read: false,
    ...extras,
  };
}

export const demoApi = {
  async logout(): Promise<void> {
    writeSessionSync(null);
  },

  async fetchStore(): Promise<DemoStore> {
    await wait(300);
    return readDemoStoreSync();
  },

  async subscribeToStore(onChange: (store: DemoStore) => void): Promise<() => void> {
    const handler = (event: StorageEvent) => {
      if (event.key === DEMO_STORE_KEY) onChange(readDemoStoreSync());
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  },

  async sendIndividualOtp(phone10: string): Promise<void> {
    await wait(350);
    if (!/^\d{10}$/.test(phone10)) throw new Error('Enter a valid 10-digit mobile number.');
  },

  async verifyIndividualOtp(phone10: string, token: string): Promise<void> {
    await wait(350);
    if (!/^\d{10}$/.test(phone10)) throw new Error('Enter a valid 10-digit mobile number.');
    if (token !== '123456') throw new Error('Incorrect demo OTP. Use 123456.');
  },

  async checkPhoneRegistered(phone10: string): Promise<{ exists: boolean; user?: User }> {
    await wait(250);
    const store = readDemoStoreSync();
    const phone = `+91${phone10}`;
    const user = store.users.find((item) => item.phone === phone);
    return user ? { exists: true, user } : { exists: false };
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
    await wait(400);
    const store = readDemoStoreSync();
    const phone = `+91${params.phone10}`;
    let user = store.users.find((item) => item.phone === phone);
    if (!user) {
      user = {
        id: makeId('user'),
        name: params.name?.trim() || 'BloodConnect Member',
        phone,
        bloodGroup: params.bloodGroup || 'O+',
        age: params.age,
        city: params.city || 'Bengaluru',
        latitude: params.latitude || 12.97,
        longitude: params.longitude || 77.59,
        availableToDonate: params.availableToDonate ?? true,
        verified: true,
        createdAt: now(),
      };
      store.users.push(user);
      const donor: DonorProfile = {
        userId: user.id,
        name: user.name,
        phone: user.phone,
        bloodGroup: user.bloodGroup,
        age: user.age,
        available: user.availableToDonate,
        location: user.city,
        city: user.city,
        latitude: user.latitude,
        longitude: user.longitude,
        distanceKm: 2,
        lastDonationDate: '2026-11-15',
        totalDonations: 0,
        verified: true,
        badges: [],
      };
      store.donors.push(donor);
      store.patients.push({
        userId: user.id,
        name: user.name,
        phone: user.phone,
        bloodGroup: user.bloodGroup,
        city: user.city,
        latitude: user.latitude,
        longitude: user.longitude,
        age: user.age,
      });
      writeStore(store);
    }
    const session: AuthSession = {
      mode: 'individual',
      activeRole: 'patient',
      userId: user.id,
      phone: user.phone,
      signedInAt: now(),
    };
    writeSessionSync(session);
    return { store: readDemoStoreSync(), user, session };
  },

  async loginHospital(params: {
    hospitalId: string;
    password: string;
  }): Promise<{ store: DemoStore; session: AuthSession; hospitalId: string }> {
    await wait(650);
    if (params.password !== 'demo@123') throw new Error('Incorrect demo password.');
    const store = readDemoStoreSync();
    const hospital = store.hospitals.find((item) => item.id === params.hospitalId);
    if (!hospital) throw new Error('Please select a valid hospital.');
    writeLastHospitalId(hospital.id);
    const session: AuthSession = {
      mode: 'hospital',
      activeRole: 'hospital',
      userId: hospital.userId,
      hospitalId: hospital.id,
      signedInAt: now(),
    };
    writeSessionSync(session);
    return { store, session, hospitalId: hospital.id };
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
    await wait(350);
    const store = readDemoStoreSync();
    const component = params.component || 'Red Blood Cells';
    const item = store.bloodStock.find(
      (stock) => stock.hospitalId === params.hospitalId &&
        stock.bloodGroup === params.bloodGroup &&
        stock.component === component
    );
    if (item) {
      item.units = Math.max(0, params.units);
      item.updatedAt = now();
    }
    const hospital = store.hospitals.find((h) => h.id === params.hospitalId);
    const notif = notification(
      'stock_update',
      'Hospital Stock Updated',
      `${hospital?.name || 'Hospital'}, ${hospital?.city || ''} now has ${params.units} units ${params.bloodGroup}.`,
      { hospitalId: params.hospitalId }
    );
    store.notifications.unshift(notif);
    if (params.broadcast) {
      store.liveEvents.unshift({
        id: makeId('stock'),
        type: 'stock_update',
        title: `${params.units} units ${params.bloodGroup} available`,
        description: `${hospital?.name || 'Hospital'} stock updated`,
        hospitalId: params.hospitalId,
        hospitalName: hospital?.name,
        bloodGroup: params.bloodGroup,
        city: hospital?.city || '',
        latitude: hospital?.latitude || 0,
        longitude: hospital?.longitude || 0,
        createdAt: now(),
      });
    }
    return { store: writeStore(store), notification: notif };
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
    isHospitalUrgentNeed?: boolean;
  }): Promise<{ store: DemoStore; request: BloodRequest; notification: NotificationItem }> {
    await wait(400);
    const store = readDemoStoreSync();
    const hospital = store.hospitals.find((h) => h.id === params.hospitalId)!;
    const request: BloodRequest = {
      id: makeId('req'),
      requestIdDisplay: `BC${String(Date.now()).slice(-4)}`,
      patientId: params.patientId,
      patientName: params.patientName,
      patientPhone: params.patientPhone,
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      bloodGroup: params.bloodGroup,
      component: params.component || 'Red Blood Cells',
      units: params.units,
      urgency: params.urgency,
      status: 'requested',
      location: hospital.city,
      city: hospital.city,
      latitude: hospital.latitude,
      longitude: hospital.longitude,
      distanceKm: 2,
      requiredByTime: params.requiredByTime,
      createdAt: now(),
      updatedAt: now(),
      notes: params.notes,
      isHospitalUrgentNeed: params.isHospitalUrgentNeed,
    };
    store.requests.unshift(request);
    const notif = notification(
      params.isHospitalUrgentNeed ? 'urgent_need' : 'request_matched',
      params.isHospitalUrgentNeed ? 'Urgent Blood Need Posted' : 'Emergency Request Submitted',
      `${params.units} units ${params.bloodGroup} requested for ${hospital.name}, ${hospital.city}.`,
      { requestId: request.id, hospitalId: hospital.id, urgency: 'emergency' }
    );
    store.notifications.unshift(notif);
    return { store: writeStore(store), request, notification: notif };
  },

  async acceptRequestAsDonor(params: {
    requestId: string;
    donorId: string;
    hospitalId?: string;
    scheduledTime?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    await wait(400);
    const store = readDemoStoreSync();
    const request = store.requests.find((r) => r.id === params.requestId);
    const donor = store.donors.find((d) => d.userId === params.donorId);
    if (!request) throw new Error('Request not found.');
    if (!donor) throw new Error('Donor profile not found.');
    request.status = 'on_the_way';
    request.matchedDonorId = donor.userId;
    request.matchedDonorName = donor.name;
    request.matchedDonorPhone = donor.phone;
    request.matchedDonorLat = donor.latitude;
    request.matchedDonorLng = donor.longitude;
    request.scheduledDonationTime = params.scheduledTime;
    request.donorAcceptedAt = now();
    request.updatedAt = now();
    request.hospitalId = params.hospitalId || request.hospitalId;
    const notif = notification(
      'donor_on_the_way',
      'Donor Matched',
      `${donor.name} (${donor.bloodGroup}) is on the way to ${request.hospitalName}.`,
      { requestId: request.id, hospitalId: request.hospitalId, urgency: 'emergency' }
    );
    store.notifications.unshift(notif);
    return { store: writeStore(store), notification: notif };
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
    await wait(400);
    const store = readDemoStoreSync();
    const hospital = store.hospitals.find((h) => h.id === params.hospitalId)!;
    const donation: DonationRecord = {
      id: makeId('donation'),
      donorName: params.donorName,
      donorPhone: params.donorPhone,
      bloodGroup: params.bloodGroup,
      units: params.units,
      hospitalId: params.hospitalId,
      hospitalName: hospital.name,
      city: hospital.city,
      latitude: hospital.latitude,
      longitude: hospital.longitude,
      donatedAt: now(),
      linkedRequestId: params.linkedRequestId,
      registeredByRole: 'patient',
      onBehalfOfPatientName: params.onBehalfOfPatientName,
      note: params.note,
    };
    store.donations.unshift(donation);
    const notif = notification('donation_completed', 'Donation Registered', `${params.donorName} registered a ${params.bloodGroup} donation at ${hospital.name}.`, { hospitalId: hospital.id, urgency: 'normal' });
    store.notifications.unshift(notif);
    return { store: writeStore(store), notification: notif };
  },

  async startLiveDonation(params: {
    donorId: string;
    city: string;
    hospitalId?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    await wait(350);
    const store = readDemoStoreSync();
    const donor = store.donors.find((d) => d.userId === params.donorId) ||
      store.donors.find((d) => d.available) ||
      store.donors[0];
    const cityCoordinates: Record<string, [number, number]> = {
      Sullia: [12.56, 75.39],
      Puttur: [12.76, 75.20],
      Mangaluru: [12.91, 74.86],
      Bengaluru: [12.97, 77.59],
      Mysuru: [12.30, 76.64],
      Madikeri: [12.42, 75.74],
    };
    const coords = cityCoordinates[params.city] || [12.97, 77.59];
    const event: LiveEvent = {
      id: makeId('live'),
      type: 'donating_now',
      title: `${donor.name} (${donor.bloodGroup}) is donating now`,
      description: `Live donation in ${params.city}`,
      donorName: donor.name,
      hospitalId: params.hospitalId,
      bloodGroup: donor.bloodGroup,
      city: params.city,
      latitude: coords[0],
      longitude: coords[1],
      createdAt: now(),
    };
    store.liveEvents.unshift(event);
    const notif = notification('live_donation', 'Live Donation Nearby', `${donor.name} (${donor.bloodGroup}) is donating in ${params.city}.`, { hospitalId: params.hospitalId, urgency: 'normal' });
    store.notifications.unshift(notif);
    return { store: writeStore(store), notification: notif };
  },

  async toggleDonorAvailability(userId: string, available: boolean): Promise<DemoStore> {
    await wait(250);
    const store = readDemoStoreSync();
    const donor = store.donors.find((d) => d.userId === userId);
    if (donor) donor.available = available;
    const user = store.users.find((u) => u.id === userId);
    if (user) user.availableToDonate = available;
    return writeStore(store);
  },

  async updateUserLocation(
    userId: string,
    city: string,
    latitude: number,
    longitude: number
  ): Promise<DemoStore> {
    await wait(250);
    const store = readDemoStoreSync();
    const user = store.users.find((u) => u.id === userId);
    if (user) {
      user.city = city;
      user.latitude = latitude;
      user.longitude = longitude;
    }
    const donor = store.donors.find((d) => d.userId === userId);
    if (donor) {
      donor.city = city;
      donor.location = city;
      donor.latitude = latitude;
      donor.longitude = longitude;
    }
    return writeStore(store);
  },

  async updateRequestStatus(params: {
    requestId: string;
    status: RequestStatus;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    await wait(350);
    const store = readDemoStoreSync();
    const request = store.requests.find((r) => r.id === params.requestId);
    if (request) {
      request.status = params.status;
      request.updatedAt = now();
      if (params.status === 'on_the_way') request.donorOnWayAt = now();
      if (params.status === 'completed') {
        request.donatedAtHospitalAt = now();
        request.hospitalConfirmedAt = now();
        const donation: DonationRecord = {
          id: makeId('donation'),
          donorId: request.matchedDonorId,
          donorName: request.matchedDonorName || 'Community Donor',
          bloodGroup: request.bloodGroup,
          units: request.units,
          hospitalId: request.hospitalId,
          hospitalName: request.hospitalName,
          city: request.city,
          latitude: request.latitude,
          longitude: request.longitude,
          donatedAt: now(),
          linkedRequestId: request.id,
          registeredByRole: 'hospital',
        };
        store.donations.unshift(donation);
      }
    }
    const notif = notification(
      params.status === 'completed' ? 'donation_completed' : 'request_matched',
      'Blood Request Updated',
      request ? `${request.requestIdDisplay} is now ${params.status.replaceAll('_', ' ')}.` : 'The request status was updated.',
      { requestId: params.requestId, hospitalId: request?.hospitalId }
    );
    store.notifications.unshift(notif);
    return { store: writeStore(store), notification: notif };
  },

  async markAllNotificationsRead(): Promise<DemoStore> {
    const store = readDemoStoreSync();
    store.notifications.forEach((item) => { item.read = true; });
    return writeStore(store);
  },

  async markNotificationRead(id: string): Promise<DemoStore> {
    const store = readDemoStoreSync();
    const item = store.notifications.find((notif) => notif.id === id);
    if (item) item.read = true;
    return writeStore(store);
  },

  async resetDemoData(): Promise<DemoStore> {
    const store = seedStore();
    writeStore(store);
    return store;
  },

  async setSimulationPaused(): Promise<DemoStore> {
    return readDemoStoreSync();
  },

  async generateSimulatedEvent(): Promise<DemoStore> {
    await wait(300);
    const store = readDemoStoreSync();
    const hospital = store.hospitals[Math.floor(Math.random() * store.hospitals.length)];
    const donor = store.donors[Math.floor(Math.random() * store.donors.length)];
    const eventType = Math.floor(Math.random() * 3);

    if (eventType === 0) {
      const event: LiveEvent = {
        id: makeId('live'),
        type: 'donating_now',
        title: `${donor.name} (${donor.bloodGroup}) is donating now`,
        description: `Live donation in ${hospital.city}`,
        donorName: donor.name,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        bloodGroup: donor.bloodGroup,
        city: hospital.city,
        latitude: hospital.latitude + 0.002,
        longitude: hospital.longitude + 0.002,
        createdAt: now(),
      };
      store.liveEvents.unshift(event);
      store.notifications.unshift(notification(
        'live_donation',
        'Live Donation Nearby',
        `${donor.name} (${donor.bloodGroup}) is donating in ${hospital.city}.`,
        { hospitalId: hospital.id }
      ));
    } else if (eventType === 1) {
      const group = groups[Math.floor(Math.random() * groups.length)];
      const stock = store.bloodStock.find((item) =>
        item.hospitalId === hospital.id && item.bloodGroup === group
      );
      if (stock) {
        stock.units = Math.min(12, stock.units + 1);
        stock.updatedAt = now();
      }
      store.notifications.unshift(notification(
        'stock_update',
        'Blood Stock Updated',
        `${hospital.name}, ${hospital.city} now has ${stock?.units || 1} units ${group}.`,
        { hospitalId: hospital.id }
      ));
    } else {
      const group = groups[Math.floor(Math.random() * groups.length)];
      store.notifications.unshift(notification(
        'urgent_need',
        'Urgent Need Nearby',
        `${hospital.name}, ${hospital.city} needs compatible ${group} donors.`,
        { hospitalId: hospital.id, urgency: 'emergency' }
      ));
    }
    return writeStore(store);
  },
};
