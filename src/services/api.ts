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
} from '../types';
import { createSeedStore } from '../data/initialData';
import { ALL_BLOOD_GROUPS, computeDonorBadges, isDonorCompatible } from '../data/compatibility';
import { calculateDistanceKm, resolveAreaCoordinates } from '../data/locations';

export const DEMO_STORE_KEY = 'bloodconnect_demo_store_v2';
export const AUTH_SESSION_KEY = 'bloodconnect_auth_session_v2';

const wait = (ms?: number) => {
  const duration = ms ?? Math.floor(300 + Math.random() * 350);
  return new Promise<void>((resolve) => window.setTimeout(resolve, duration));
};

export function readDemoStoreSync(): DemoStore {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (!raw) {
      const seeded = createSeedStore();
      localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<DemoStore>;
    if (!parsed.hospitals || !parsed.donors || !parsed.bloodStock || !parsed.requests) {
      const seeded = createSeedStore();
      localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed as DemoStore;
  } catch {
    const seeded = createSeedStore();
    localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

export function writeDemoStoreSync(next: DemoStore): DemoStore {
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(next));
  return next;
}

export function readSessionSync(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function writeSessionSync(session: AuthSession | null): void {
  if (!session) {
    localStorage.removeItem(AUTH_SESSION_KEY);
    return;
  }
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

function makeNotif(
  partial: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>
): NotificationItem {
  return {
    ...partial,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    read: false,
  };
}

export const demoApi = {
  async fetchStore(): Promise<DemoStore> {
    await wait(320);
    return readDemoStoreSync();
  },

  async resetDemoData(): Promise<DemoStore> {
    await wait(350);
    const seeded = createSeedStore();
    writeDemoStoreSync(seeded);
    return seeded;
  },

  async checkPhoneRegistered(phone10: string): Promise<{ exists: boolean; user?: User }> {
    await wait(300);
    const normalized = `+91 ${phone10.slice(0, 5)} ${phone10.slice(5)}`;
    const store = readDemoStoreSync();
    const existing = store.users.find(
      (u) => u.phone.replace(/\D/g, '').slice(-10) === phone10
    );
    if (existing) {
      return { exists: true, user: existing };
    }
    const existingDonor = store.donors.find(
      (d) => d.phone.replace(/\D/g, '').slice(-10) === phone10
    );
    if (existingDonor) {
      const migratedUser: User = {
        id: existingDonor.userId,
        name: existingDonor.name,
        phone: normalized,
        bloodGroup: existingDonor.bloodGroup,
        age: existingDonor.age ?? 26,
        city: existingDonor.city,
        latitude: existingDonor.latitude,
        longitude: existingDonor.longitude,
        availableToDonate: existingDonor.available,
        verified: true,
        createdAt: new Date().toISOString(),
      };
      return { exists: true, user: migratedUser };
    }
    return { exists: false };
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
    await wait(420);
    const store = readDemoStoreSync();
    const formattedPhone = `+91 ${params.phone10.slice(0, 5)} ${params.phone10.slice(5)}`;
    let user = store.users.find(
      (u) => u.phone.replace(/\D/g, '').slice(-10) === params.phone10
    );

    if (!user) {
      const coords = params.latitude && params.longitude
        ? { city: params.city || 'Bengaluru', latitude: params.latitude, longitude: params.longitude }
        : resolveAreaCoordinates(params.city || 'Puttur');

      const newUserId = `user-${Date.now()}`;
      user = {
        id: newUserId,
        name: (params.name || 'BloodConnect User').trim(),
        phone: formattedPhone,
        bloodGroup: params.bloodGroup || 'O+',
        age: params.age || 26,
        city: coords.city,
        latitude: coords.latitude,
        longitude: coords.longitude,
        availableToDonate: params.availableToDonate ?? true,
        verified: true,
        createdAt: new Date().toISOString(),
      };
      store.users = [user, ...store.users];
      store.patients = [
        {
          userId: newUserId,
          name: user.name,
          phone: user.phone,
          bloodGroup: user.bloodGroup,
          city: user.city,
          latitude: user.latitude,
          longitude: user.longitude,
          age: user.age,
        },
        ...store.patients,
      ];
    }

    const existingDonorIdx = store.donors.findIndex(
      (d) => d.userId === user!.id || d.phone.replace(/\D/g, '').slice(-10) === params.phone10
    );
    if (existingDonorIdx === -1) {
      const newDonor: DonorProfile = {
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
        distanceKm: 1.5,
        lastDonationDate: '',
        totalDonations: 0,
        verified: true,
        badges: [],
      };
      store.donors = [newDonor, ...store.donors];
    }

    writeDemoStoreSync(store);

    const session: AuthSession = {
      mode: 'individual',
      activeRole: 'patient',
      userId: user.id,
      phone: user.phone,
      signedInAt: new Date().toISOString(),
    };
    writeSessionSync(session);
    return { store, user, session };
  },

  async loginHospital(params: {
    emailOrId: string;
    password: string;
  }): Promise<{ store: DemoStore; session: AuthSession; hospitalId: string }> {
    await wait(450);
    const store = readDemoStoreSync();
    const q = params.emailOrId.trim().toLowerCase();
    const matchedHospital =
      store.hospitals.find(
        (h) => h.email.toLowerCase() === q || h.id.toLowerCase() === q
      ) || (q === 'hospital@demo.com' ? store.hospitals[0] : undefined);

    if (!matchedHospital || params.password !== 'demo123') {
      throw new Error('Invalid hospital credentials. Use hospital@demo.com / demo123.');
    }

    const session: AuthSession = {
      mode: 'hospital',
      activeRole: 'hospital',
      userId: matchedHospital.userId,
      hospitalId: matchedHospital.id,
      email: matchedHospital.email,
      signedInAt: new Date().toISOString(),
    };
    writeSessionSync(session);
    return { store, session, hospitalId: matchedHospital.id };
  },

  async switchHospital(hospitalId: string, session: AuthSession): Promise<AuthSession> {
    await wait(300);
    const next: AuthSession = { ...session, hospitalId };
    writeSessionSync(next);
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
    const hospital = store.hospitals.find((h) => h.id === params.hospitalId) ?? store.hospitals[0];
    const comp = params.component ?? 'Red Blood Cells';
    const safeUnits = Math.max(0, params.units);
    const nowIso = new Date().toISOString();

    const idx = store.bloodStock.findIndex(
      (i) => i.hospitalId === hospital.id && i.bloodGroup === params.bloodGroup && i.component === comp
    );
    if (idx >= 0) {
      store.bloodStock[idx] = { ...store.bloodStock[idx], units: safeUnits, updatedAt: nowIso };
    } else {
      store.bloodStock.push({
        id: `inv-${Date.now()}`,
        hospitalId: hospital.id,
        bloodGroup: params.bloodGroup,
        component: comp,
        units: safeUnits,
        updatedAt: nowIso,
      });
    }

    const notification = makeNotif({
      targetRole: 'all',
      category: 'stock_update',
      title: params.broadcast ? 'Blood Stock Available' : 'Hospital Stock Updated',
      message: `${hospital.name} now has ${safeUnits} units ${params.bloodGroup}`,
      hospitalId: hospital.id,
      urgency: 'normal',
      navigateTo: { role: 'patient', tab: 'blood-types' },
    });

    store.notifications = [notification, ...store.notifications];
    store.liveEvents = [
      {
        id: `evt-${Date.now()}`,
        type: 'stock_update',
        title: `${hospital.name}: ${safeUnits}u ${params.bloodGroup}`,
        description: `${hospital.city} stock updated to ${safeUnits} units`,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        bloodGroup: params.bloodGroup,
        city: hospital.city,
        latitude: hospital.latitude,
        longitude: hospital.longitude,
        createdAt: nowIso,
      },
      ...store.liveEvents.slice(0, 24),
    ];

    writeDemoStoreSync(store);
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
    isHospitalUrgentNeed?: boolean;
  }): Promise<{ store: DemoStore; request: BloodRequest; notification: NotificationItem }> {
    await wait(520);
    const store = readDemoStoreSync();
    const hospital = store.hospitals.find((h) => h.id === params.hospitalId) ?? store.hospitals[0];
    const randomNum = Math.floor(1100 + Math.random() * 8800);
    const nowIso = new Date().toISOString();

    const request: BloodRequest = {
      id: `req-${Date.now()}`,
      requestIdDisplay: `BC${randomNum}`,
      patientId: params.patientId,
      patientName: params.patientName.trim(),
      patientPhone: params.patientPhone,
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      bloodGroup: params.bloodGroup,
      component: params.component ?? 'Red Blood Cells',
      units: Math.max(1, params.units),
      urgency: params.urgency,
      status: 'requested',
      location: hospital.address,
      city: hospital.city,
      latitude: hospital.latitude + (Math.random() - 0.5) * 0.015,
      longitude: hospital.longitude + (Math.random() - 0.5) * 0.015,
      distanceKm: hospital.distanceKm ?? 2.5,
      requiredByTime: params.requiredByTime,
      createdAt: nowIso,
      updatedAt: nowIso,
      notes: params.notes,
      isHospitalUrgentNeed: params.isHospitalUrgentNeed,
    };

    store.requests = [request, ...store.requests];

    const compatibleCount = store.donors.filter(
      (d) => d.available && isDonorCompatible(d.bloodGroup, request.bloodGroup)
    ).length;

    const notification = makeNotif({
      targetRole: 'donor',
      category: 'urgent_need',
      title:
        params.isHospitalUrgentNeed
          ? `Hospital Urgent Need: ${request.units}u ${request.bloodGroup}`
          : `${request.urgency} ${request.bloodGroup} Request (${request.requestIdDisplay})`,
      message: `${hospital.name} needs ${request.units} units ${request.bloodGroup} (${compatibleCount} compatible donors notified).`,
      requestId: request.id,
      hospitalId: hospital.id,
      urgency: request.urgency === 'Normal' ? 'normal' : 'emergency',
      navigateTo: { role: 'donor', tab: 'home' },
    });

    store.notifications = [notification, ...store.notifications];
    store.liveEvents = [
      {
        id: `evt-${Date.now()}`,
        type: 'urgent_request',
        title: `${request.urgency}: ${request.units}u ${request.bloodGroup} needed`,
        description: `${hospital.name}, ${hospital.city}`,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        requestId: request.id,
        bloodGroup: request.bloodGroup,
        city: hospital.city,
        latitude: request.latitude,
        longitude: request.longitude,
        createdAt: nowIso,
      },
      ...store.liveEvents.slice(0, 24),
    ];

    writeDemoStoreSync(store);
    return { store, request, notification };
  },

  async acceptRequestAsDonor(params: {
    requestId: string;
    donorId: string;
    hospitalId?: string;
    scheduledTime?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    await wait(450);
    const store = readDemoStoreSync();
    const donor = store.donors.find((d) => d.userId === params.donorId) ?? store.donors[0];
    const reqIdx = store.requests.findIndex((r) => r.id === params.requestId);
    if (reqIdx === -1) throw new Error('Request not found.');

    const nowIso = new Date().toISOString();
    const targetHosp =
      store.hospitals.find((h) => h.id === (params.hospitalId || store.requests[reqIdx].hospitalId)) ??
      store.hospitals[0];

    store.requests[reqIdx] = {
      ...store.requests[reqIdx],
      status: 'donor_matched',
      hospitalId: targetHosp.id,
      hospitalName: targetHosp.name,
      matchedDonorId: donor.userId,
      matchedDonorName: donor.name,
      matchedDonorPhone: donor.phone,
      matchedDonorLat: donor.latitude,
      matchedDonorLng: donor.longitude,
      scheduledDonationTime: params.scheduledTime || 'Within 1 hour',
      donorAcceptedAt: nowIso,
      updatedAt: nowIso,
    };

    const notification = makeNotif({
      targetRole: 'patient',
      category: 'request_matched',
      title: `Donor Matched (${store.requests[reqIdx].requestIdDisplay})`,
      message: `${donor.name} (${donor.bloodGroup}) accepted to donate at ${targetHosp.name} (${params.scheduledTime || 'Soon'}).`,
      requestId: params.requestId,
      hospitalId: targetHosp.id,
      urgency: 'emergency',
      navigateTo: { role: 'patient', tab: 'activity' },
    });

    store.notifications = [notification, ...store.notifications];
    store.liveEvents = [
      {
        id: `evt-${Date.now()}`,
        type: 'request_matched',
        title: `${donor.name} matched ${store.requests[reqIdx].requestIdDisplay}`,
        description: `Heading to ${targetHosp.name}`,
        donorName: donor.name,
        hospitalId: targetHosp.id,
        hospitalName: targetHosp.name,
        requestId: params.requestId,
        bloodGroup: donor.bloodGroup,
        city: targetHosp.city,
        latitude: donor.latitude,
        longitude: donor.longitude,
        createdAt: nowIso,
      },
      ...store.liveEvents.slice(0, 24),
    ];

    writeDemoStoreSync(store);
    return { store, notification };
  },

  async updateRequestStatus(params: {
    requestId: string;
    status: RequestStatus;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    await wait(400);
    const store = readDemoStoreSync();
    const idx = store.requests.findIndex((r) => r.id === params.requestId);
    if (idx === -1) throw new Error('Request not found.');

    const req = store.requests[idx];
    const nowIso = new Date().toISOString();
    const updated: BloodRequest = {
      ...req,
      status: params.status,
      updatedAt: nowIso,
      ...(params.status === 'donor_on_the_way' ? { donorOnWayAt: nowIso } : {}),
      ...(params.status === 'donated_at_hospital' ? { donatedAtHospitalAt: nowIso } : {}),
      ...(params.status === 'fulfilled' ? { hospitalConfirmedAt: nowIso } : {}),
    };
    store.requests[idx] = updated;

    if (params.status === 'donated_at_hospital' || params.status === 'fulfilled') {
      if (req.matchedDonorId) {
        store.donors = store.donors.map((d) => {
          if (d.userId !== req.matchedDonorId) return d;
          const total = d.totalDonations + (params.status === 'donated_at_hospital' ? 1 : 0);
          return {
            ...d,
            totalDonations: total,
            lastDonationDate: nowIso.slice(0, 10),
            badges: computeDonorBadges(total),
          };
        });
      }
      if (params.status === 'donated_at_hospital') {
        const hospital = store.hospitals.find((h) => h.id === req.hospitalId) ?? store.hospitals[0];
        const donation: DonationRecord = {
          id: `don-${Date.now()}`,
          donorId: req.matchedDonorId,
          donorName: req.matchedDonorName || 'Verified Donor',
          donorPhone: req.matchedDonorPhone,
          bloodGroup: req.bloodGroup,
          units: req.units,
          hospitalId: hospital.id,
          hospitalName: hospital.name,
          city: hospital.city,
          latitude: hospital.latitude,
          longitude: hospital.longitude,
          donatedAt: nowIso,
          linkedRequestId: req.id,
          registeredByRole: 'hospital',
          note: `Donated for request ${req.requestIdDisplay}`,
        };
        store.donations = [donation, ...store.donations];
      }
    }

    const statusLabelMap: Record<RequestStatus, string> = {
      requested: 'Requested',
      donor_matched: 'Donor Matched',
      donor_on_the_way: 'Donor On The Way',
      donated_at_hospital: 'Donated at Hospital',
      fulfilled: 'Fulfilled',
      cancelled: 'Cancelled',
    };

    const notification = makeNotif({
      targetRole: 'all',
      category:
        params.status === 'donor_on_the_way'
          ? 'donor_on_the_way'
          : params.status === 'fulfilled' || params.status === 'donated_at_hospital'
            ? 'donation_completed'
            : 'request_matched',
      title: `${req.requestIdDisplay}: ${statusLabelMap[params.status]}`,
      message: `${req.hospitalName} updated request ${req.requestIdDisplay} (${req.bloodGroup}) to ${statusLabelMap[params.status]}.`,
      requestId: req.id,
      hospitalId: req.hospitalId,
      urgency: params.status === 'fulfilled' ? 'normal' : 'emergency',
      navigateTo: { role: 'patient', tab: 'activity' },
    });

    store.notifications = [notification, ...store.notifications];
    writeDemoStoreSync(store);
    return { store, notification };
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
  }): Promise<{ store: DemoStore; donation: DonationRecord; notification: NotificationItem }> {
    await wait(500);
    const store = readDemoStoreSync();
    const hospital = store.hospitals.find((h) => h.id === params.hospitalId) ?? store.hospitals[0];
    const nowIso = new Date().toISOString();

    const donation: DonationRecord = {
      id: `don-${Date.now()}`,
      donorName: params.donorName.trim(),
      donorPhone: params.donorPhone.trim(),
      bloodGroup: params.bloodGroup,
      units: Math.max(1, params.units),
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      city: hospital.city,
      latitude: hospital.latitude + (Math.random() - 0.5) * 0.01,
      longitude: hospital.longitude + (Math.random() - 0.5) * 0.01,
      donatedAt: nowIso,
      linkedRequestId: params.linkedRequestId || undefined,
      registeredByRole: 'patient',
      onBehalfOfPatientName: params.onBehalfOfPatientName,
      isLiveNow: true,
      note: params.note || `Family/friend donation on behalf of ${params.onBehalfOfPatientName}`,
    };

    store.donations = [donation, ...store.donations];

    // Update linked request if provided
    if (params.linkedRequestId) {
      store.requests = store.requests.map((r) =>
        r.id === params.linkedRequestId
          ? {
              ...r,
              status: 'donated_at_hospital',
              matchedDonorName: donation.donorName,
              matchedDonorPhone: donation.donorPhone,
              matchedDonorLat: donation.latitude,
              matchedDonorLng: donation.longitude,
              donatedAtHospitalAt: nowIso,
              updatedAt: nowIso,
            }
          : r
      );
    }

    // Increment hospital stock by donated units
    const stockIdx = store.bloodStock.findIndex(
      (i) => i.hospitalId === hospital.id && i.bloodGroup === params.bloodGroup && i.component === 'Red Blood Cells'
    );
    if (stockIdx >= 0) {
      store.bloodStock[stockIdx] = {
        ...store.bloodStock[stockIdx],
        units: store.bloodStock[stockIdx].units + donation.units,
        updatedAt: nowIso,
      };
    }

    const notification = makeNotif({
      targetRole: 'all',
      category: 'donation_completed',
      title: `New Donation Registered (${donation.bloodGroup})`,
      message: `${donation.donorName} is donating ${donation.units}u ${donation.bloodGroup} at ${hospital.name} on behalf of ${params.onBehalfOfPatientName}.`,
      hospitalId: hospital.id,
      requestId: params.linkedRequestId,
      urgency: 'normal',
      navigateTo: { role: 'donor', tab: 'activity' },
    });

    store.notifications = [notification, ...store.notifications];
    store.liveEvents = [
      {
        id: `evt-${Date.now()}`,
        type: 'donating_now',
        title: `${donation.donorName} (${donation.bloodGroup}) donating in ${hospital.city}`,
        description: `Registered via Patient mode at ${hospital.name}`,
        donorName: donation.donorName,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        bloodGroup: donation.bloodGroup,
        city: hospital.city,
        latitude: donation.latitude,
        longitude: donation.longitude,
        createdAt: nowIso,
      },
      ...store.liveEvents.slice(0, 24),
    ];

    writeDemoStoreSync(store);
    return { store, donation, notification };
  },

  async startLiveDonation(params: {
    donorId: string;
    city: string;
    hospitalId?: string;
  }): Promise<{ store: DemoStore; notification: NotificationItem }> {
    await wait(420);
    const store = readDemoStoreSync();
    const donor = store.donors.find((d) => d.userId === params.donorId) ?? store.donors[0];
    const resolved = resolveAreaCoordinates(params.city);
    const hospital =
      store.hospitals.find((h) => h.id === params.hospitalId) ??
      store.hospitals.find((h) => h.city.toLowerCase() === resolved.city.toLowerCase()) ??
      store.hospitals[0];
    const nowIso = new Date().toISOString();

    const lat = resolved.latitude + (Math.random() - 0.5) * 0.012;
    const lng = resolved.longitude + (Math.random() - 0.5) * 0.012;

    const donation: DonationRecord = {
      id: `don-${Date.now()}`,
      donorId: donor.userId,
      donorName: donor.name,
      donorPhone: donor.phone,
      bloodGroup: donor.bloodGroup,
      units: 1,
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      city: resolved.city,
      latitude: lat,
      longitude: lng,
      donatedAt: nowIso,
      registeredByRole: 'donor',
      isLiveNow: true,
      note: `Live donation started in ${resolved.city}`,
    };
    store.donations = [donation, ...store.donations];

    store.donors = store.donors.map((d) =>
      d.userId === donor.userId
        ? {
            ...d,
            city: resolved.city,
            location: `${resolved.city}`,
            latitude: lat,
            longitude: lng,
            totalDonations: d.totalDonations + 1,
            lastDonationDate: nowIso.slice(0, 10),
            badges: computeDonorBadges(d.totalDonations + 1),
          }
        : d
    );

    const notification = makeNotif({
      targetRole: 'all',
      category: 'live_donation',
      title: `${donor.name} (${donor.bloodGroup}) is donating now`,
      message: `${donor.name} started a live blood donation in ${resolved.city} (${hospital.name}).`,
      hospitalId: hospital.id,
      urgency: 'normal',
      navigateTo: { role: 'patient', tab: 'map' },
    });

    store.notifications = [notification, ...store.notifications];
    store.liveEvents = [
      {
        id: `evt-${Date.now()}`,
        type: 'donating_now',
        title: `${donor.name} (${donor.bloodGroup}) donating in ${resolved.city}`,
        description: `Live blood donation at ${hospital.name}`,
        donorName: donor.name,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        bloodGroup: donor.bloodGroup,
        city: resolved.city,
        latitude: lat,
        longitude: lng,
        createdAt: nowIso,
      },
      ...store.liveEvents.slice(0, 24),
    ];

    writeDemoStoreSync(store);
    return { store, notification };
  },

  async toggleDonorAvailability(donorId: string, available: boolean): Promise<DemoStore> {
    await wait(300);
    const store = readDemoStoreSync();
    store.donors = store.donors.map((d) =>
      d.userId === donorId ? { ...d, available } : d
    );
    store.users = store.users.map((u) =>
      u.id === donorId ? { ...u, availableToDonate: available } : u
    );
    return writeDemoStoreSync(store);
  },

  async updateUserLocation(userId: string, city: string, latitude: number, longitude: number): Promise<DemoStore> {
    await wait(300);
    const store = readDemoStoreSync();
    store.users = store.users.map((u) =>
      u.id === userId ? { ...u, city, latitude, longitude } : u
    );
    store.donors = store.donors.map((d) =>
      d.userId === userId ? { ...d, city, location: city, latitude, longitude } : d
    );
    store.hospitals = store.hospitals.map((h) => ({
      ...h,
      distanceKm: calculateDistanceKm(latitude, longitude, h.latitude, h.longitude),
    }));
    return writeDemoStoreSync(store);
  },

  async markAllNotificationsRead(): Promise<DemoStore> {
    await wait(250);
    const store = readDemoStoreSync();
    store.notifications = store.notifications.map((n) => ({ ...n, read: true }));
    return writeDemoStoreSync(store);
  },

  async markNotificationRead(id: string): Promise<DemoStore> {
    const store = readDemoStoreSync();
    store.notifications = store.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    return writeDemoStoreSync(store);
  },

  async setSimulationPaused(paused: boolean): Promise<DemoStore> {
    const store = readDemoStoreSync();
    store.simulationPaused = paused;
    return writeDemoStoreSync(store);
  },

  async generateSimulatedEvent(): Promise<{ store: DemoStore; notification: NotificationItem } | null> {
    const store = readDemoStoreSync();
    if (store.simulationPaused) return null;

    const nowIso = new Date().toISOString();
    const pick = Math.floor(Math.random() * 3);

    if (pick === 0) {
      const donor = store.donors[Math.floor(Math.random() * store.donors.length)];
      const hospital = store.hospitals.find((h) => h.city === donor.city) ?? store.hospitals[0];
      const lat = donor.latitude + (Math.random() - 0.5) * 0.01;
      const lng = donor.longitude + (Math.random() - 0.5) * 0.01;
      const firstName = donor.name.split(' ')[0];

      const evt: LiveEvent = {
        id: `evt-${Date.now()}`,
        type: 'donating_now',
        title: `${firstName} (${donor.bloodGroup}) donating in ${donor.city}`,
        description: `Live blood donation at ${hospital.name}`,
        donorName: donor.name,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        bloodGroup: donor.bloodGroup,
        city: donor.city,
        latitude: lat,
        longitude: lng,
        createdAt: nowIso,
      };
      store.liveEvents = [evt, ...store.liveEvents.slice(0, 24)];
      store.donations = [
        {
          id: `don-sim-${Date.now()}`,
          donorId: donor.userId,
          donorName: donor.name,
          bloodGroup: donor.bloodGroup,
          units: 1,
          hospitalId: hospital.id,
          hospitalName: hospital.name,
          city: donor.city,
          latitude: lat,
          longitude: lng,
          donatedAt: nowIso,
          registeredByRole: 'donor',
          isLiveNow: true,
          note: `Live donation in ${donor.city}`,
        },
        ...store.donations.slice(0, 24),
      ];
      const notification = makeNotif({
        targetRole: 'all',
        category: 'live_donation',
        title: 'Live Donation Near You',
        message: `${firstName} (${donor.bloodGroup}) is donating now in ${donor.city}.`,
        hospitalId: hospital.id,
        urgency: 'normal',
        navigateTo: { role: 'patient', tab: 'map' },
      });
      store.notifications = [notification, ...store.notifications.slice(0, 30)];
      writeDemoStoreSync(store);
      return { store, notification };
    }

    if (pick === 1) {
      const hospital = store.hospitals[Math.floor(Math.random() * store.hospitals.length)];
      const group = ALL_BLOOD_GROUPS[Math.floor(Math.random() * ALL_BLOOD_GROUPS.length)];
      const delta = Math.random() > 0.4 ? 2 : 1;
      const idx = store.bloodStock.findIndex(
        (i) => i.hospitalId === hospital.id && i.bloodGroup === group && i.component === 'Red Blood Cells'
      );
      const nextUnits = idx >= 0 ? store.bloodStock[idx].units + delta : delta + 2;
      if (idx >= 0) {
        store.bloodStock[idx] = { ...store.bloodStock[idx], units: nextUnits, updatedAt: nowIso };
      }
      const notification = makeNotif({
        targetRole: 'all',
        category: 'stock_update',
        title: 'Hospital Stock Update',
        message: `${hospital.name} now has ${nextUnits} units ${group}.`,
        hospitalId: hospital.id,
        urgency: 'normal',
        navigateTo: { role: 'patient', tab: 'blood-types' },
      });
      store.notifications = [notification, ...store.notifications.slice(0, 30)];
      writeDemoStoreSync(store);
      return { store, notification };
    }

    const hospital = store.hospitals[Math.floor(Math.random() * store.hospitals.length)];
    const group = ALL_BLOOD_GROUPS[Math.floor(Math.random() * ALL_BLOOD_GROUPS.length)];
    const urgencies: UrgencyLevel[] = ['Urgent', 'Critical'];
    const urgency = urgencies[Math.floor(Math.random() * urgencies.length)];
    const reqNum = Math.floor(2000 + Math.random() * 7900);
    const req: BloodRequest = {
      id: `req-sim-${Date.now()}`,
      requestIdDisplay: `BC${reqNum}`,
      patientId: `pat-sim-${reqNum}`,
      patientName: ['Aravind Pai', 'Deepa Hegde', 'Nandan Shetty', 'Ranjitha Rao'][
        Math.floor(Math.random() * 4)
      ],
      patientPhone: '+91 98450 99812',
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      bloodGroup: group,
      component: 'Red Blood Cells',
      units: Math.floor(1 + Math.random() * 2),
      urgency,
      status: 'requested',
      location: hospital.address,
      city: hospital.city,
      latitude: hospital.latitude + (Math.random() - 0.5) * 0.015,
      longitude: hospital.longitude + (Math.random() - 0.5) * 0.015,
      distanceKm: hospital.distanceKm ?? 3.0,
      requiredByTime: new Date().toISOString().slice(0, 10),
      createdAt: nowIso,
      updatedAt: nowIso,
      notes: 'Simulated live emergency broadcast.',
    };
    store.requests = [req, ...store.requests.slice(0, 20)];
    const notification = makeNotif({
      targetRole: 'donor',
      category: 'urgent_need',
      title: `${urgency} Need: ${req.units}u ${group}`,
      message: `${hospital.name} needs ${req.units} units ${group} (${req.requestIdDisplay}).`,
      requestId: req.id,
      hospitalId: hospital.id,
      urgency: 'emergency',
      navigateTo: { role: 'donor', tab: 'home' },
    });
    store.notifications = [notification, ...store.notifications.slice(0, 30)];
    writeDemoStoreSync(store);
    return { store, notification };
  },
};
