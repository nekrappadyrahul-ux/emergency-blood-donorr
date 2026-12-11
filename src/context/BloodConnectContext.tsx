import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
  UserRole,
} from '../types';
import {
  AUTH_SESSION_KEY,
  DEMO_STORE_KEY,
  demoApi,
  readDemoStoreSync,
  readSessionSync,
  writeSessionSync,
} from '../services/api';

export type MainNavTab = 'home' | 'map' | 'activity' | 'profile';

interface BloodConnectContextType {
  // Store state
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  clearError: () => void;

  // Session & Roles
  session: AuthSession | null;
  isAuthenticated: boolean;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  activeTab: MainNavTab;
  setActiveTab: (tab: MainNavTab) => void;

  // Current personas
  currentUser: User | null;
  currentDonor: DonorProfile;
  currentHospital: Hospital;

  // Collections
  users: User[];
  hospitals: Hospital[];
  inventories: InventoryItem[];
  donors: DonorProfile[];
  requests: BloodRequest[];
  donations: DonationRecord[];
  notifications: NotificationItem[];
  liveEvents: LiveEvent[];

  // UI Helpers
  activeToast: NotificationItem | null;
  showToast: (notif: NotificationItem) => void;
  dismissToast: () => void;
  activeTrackingRequestId: string | null;
  setActiveTrackingRequestId: (id: string | null) => void;
  darkMode: boolean;
  toggleDarkMode: (origin?: { x: number; y: number }) => void;

  // Auth actions
  sendIndividualOtp: (phone10: string) => Promise<void>;
  verifyIndividualOtp: (phone10: string, token: string) => Promise<void>;
  checkPhoneRegistered: (phone10: string) => Promise<{ exists: boolean; user?: User }>;
  completeIndividualAuth: (params: {
    phone10: string;
    name?: string;
    bloodGroup?: BloodGroup;
    age?: number;
    city?: string;
    latitude?: number;
    longitude?: number;
    availableToDonate?: boolean;
  }) => Promise<void>;
  loginHospital: (hospitalId: string, password: string) => Promise<void>;
  switchHospital: (hospitalId: string) => Promise<void>;
  logout: () => void;

  // Data actions (async via services/api.ts)
  updateHospitalInventory: (
    hospitalId: string,
    bloodGroup: BloodGroup,
    units: number,
    component?: BloodComponent,
    broadcast?: boolean
  ) => Promise<void>;
  createEmergencyRequest: (params: {
    bloodGroup: BloodGroup;
    units: number;
    hospitalId: string;
    urgency: UrgencyLevel;
    patientName: string;
    patientPhone: string;
    requiredByTime: string;
    component?: BloodComponent;
    notes?: string;
    isHospitalUrgentNeed?: boolean;
  }) => Promise<BloodRequest>;
  acceptRequestAsDonor: (requestId: string, hospitalId?: string, scheduledTime?: string) => Promise<void>;
  updateRequestStatus: (requestId: string, status: RequestStatus) => Promise<void>;
  registerExternalDonation: (params: {
    donorName: string;
    donorPhone: string;
    bloodGroup: BloodGroup;
    units: number;
    hospitalId: string;
    linkedRequestId?: string;
    onBehalfOfPatientName: string;
    note?: string;
  }) => Promise<void>;
  startLiveDonation: (city: string, hospitalId?: string) => Promise<void>;
  toggleDonorAvailability: (available: boolean) => Promise<void>;
  updateUserLocation: (city: string, latitude: number, longitude: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  resetDemoData: () => Promise<void>;
  simulationPaused: boolean;
  setSimulationPaused: (paused: boolean) => void;
}

const BloodConnectContext = createContext<BloodConnectContextType | undefined>(undefined);
const THEME_KEY = 'bloodconnect_theme_v2';

export const BloodConnectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<DemoStore>(() => readDemoStoreSync());
  const [session, setSession] = useState<AuthSession | null>(() => readSessionSync());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MainNavTab>('home');
  const [activeToast, setActiveToast] = useState<NotificationItem | null>(null);
  const [simulationPaused, setSimulationPausedState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bloodconnect_simulation_paused') === 'true';
    } catch {
      return false;
    }
  });
  const [activeTrackingRequestId, setActiveTrackingRequestId] = useState<string | null>(
    () => store.requests[0]?.id ?? 'req-bc1024'
  );
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return true;
    } catch {
      return false;
    }
  });

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const showToast = useCallback((notif: NotificationItem) => {
    setActiveToast(notif);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToast(null);
    }, 5200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setActiveToast(null);
  }, []);

  // Initial async hydration
  useEffect(() => {
    let active = true;
    demoApi
      .fetchStore()
      .then((loaded) => {
        if (!active) return;
        setStore(loaded);
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setStore({
          users: [],
          donors: [],
          patients: [],
          hospitals: [],
          bloodStock: [],
          requests: [],
          donations: [],
          notifications: [],
          liveEvents: [],
        });
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Live database synchronization
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    void demoApi.subscribeToStore((next) => {
      setStore(next);
    }).then((cleanup) => {
      unsubscribe = cleanup;
    }).catch(() => undefined);
    return () => unsubscribe?.();
  }, []);

  useEffect(() => {
    if (simulationPaused) return;
    const timer = window.setInterval(() => {
      void demoApi.generateSimulatedEvent().then((next) => setStore(next)).catch(() => undefined);
    }, 50000);
    return () => window.clearInterval(timer);
  }, [simulationPaused]);

  const setSimulationPaused = useCallback((paused: boolean) => {
    setSimulationPausedState(paused);
    try {
      localStorage.setItem('bloodconnect_simulation_paused', String(paused));
    } catch {
      // ignore
    }
  }, []);

  const currentRole: UserRole = session?.activeRole ?? 'patient';

  const setCurrentRole = useCallback(
    (role: UserRole) => {
      if (!session || session.mode === 'hospital') return;
      if (role === 'hospital') return;
      const next: AuthSession = { ...session, activeRole: role };
      setSession(next);
      writeSessionSync(next);
    },
    [session]
  );

  const currentUser = useMemo(() => {
    if (!session || session.mode === 'hospital') return null;
    return store.users.find((u) => u.id === session.userId) ?? store.users[0] ?? null;
  }, [session, store.users]);

  const currentDonor = useMemo(() => {
    if (session?.mode === 'individual') {
      const match = store.donors.find((d) => d.userId === session.userId);
      if (match) return match;
    }
    return store.donors[0] ?? {
      userId: '',
      name: '',
      phone: '',
      bloodGroup: 'O+' as const,
      available: false,
      location: '',
      city: '',
      latitude: 0,
      longitude: 0,
      distanceKm: 0,
      lastDonationDate: '',
      totalDonations: 0,
      verified: false,
      badges: [],
    };
  }, [session, store.donors]);

  const currentHospital = useMemo(() => {
    if (session?.hospitalId) {
      const match = store.hospitals.find((h) => h.id === session.hospitalId);
      if (match) return match;
    }
    return store.hospitals[0] ?? {
      id: '',
      userId: '',
      email: '',
      name: '',
      address: '',
      city: '',
      phone: '',
      latitude: 0,
      longitude: 0,
      verified: false,
    };
  }, [session, store.hospitals]);

  const runMutation = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    setIsMutating(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setError(msg);
      throw err;
    } finally {
      setIsMutating(false);
    }
  }, []);

  const sendIndividualOtp = useCallback((phone10: string) => {
    return runMutation(() => demoApi.sendIndividualOtp(phone10));
  }, [runMutation]);

  const verifyIndividualOtp = useCallback((phone10: string, token: string) => {
    return runMutation(() => demoApi.verifyIndividualOtp(phone10, token));
  }, [runMutation]);

  const checkPhoneRegistered = useCallback((phone10: string) => {
    return demoApi.checkPhoneRegistered(phone10);
  }, []);

  const completeIndividualAuth = useCallback(
    async (params: {
      phone10: string;
      name?: string;
      bloodGroup?: BloodGroup;
      age?: number;
      city?: string;
      latitude?: number;
      longitude?: number;
      availableToDonate?: boolean;
    }) => {
      await runMutation(async () => {
        const res = await demoApi.completeIndividualAuth(params);
        setStore(res.store);
        setSession(res.session);
        setActiveTab('home');
      });
    },
    [runMutation]
  );

  const loginHospital = useCallback(
    async (hospitalId: string, password: string) => {
      await runMutation(async () => {
        const res = await demoApi.loginHospital({ hospitalId, password });
        setStore(res.store);
        setSession(res.session);
        setActiveTab('home');
      });
    },
    [runMutation]
  );

  const switchHospital = useCallback(
    async (hospitalId: string) => {
      if (!session) return;
      const next = await demoApi.switchHospital(hospitalId, session);
      setSession(next);
    },
    [session]
  );

  const logout = useCallback(() => {
    writeSessionSync(null);
    void demoApi.logout();
    setSession(null);
    setActiveTab('home');
  }, []);

  const updateHospitalInventory = useCallback(
    async (
      hospitalId: string,
      bloodGroup: BloodGroup,
      units: number,
      component: BloodComponent = 'Red Blood Cells',
      broadcast = false
    ) => {
      await runMutation(async () => {
        const res = await demoApi.updateHospitalStock({
          hospitalId,
          bloodGroup,
          units,
          component,
          broadcast,
        });
        setStore(res.store);
        showToast(res.notification);
      });
    },
    [runMutation, showToast]
  );

  const createEmergencyRequest = useCallback(
    async (params: {
      bloodGroup: BloodGroup;
      units: number;
      hospitalId: string;
      urgency: UrgencyLevel;
      patientName: string;
      patientPhone: string;
      requiredByTime: string;
      component?: BloodComponent;
      notes?: string;
      isHospitalUrgentNeed?: boolean;
    }) => {
      return runMutation(async () => {
        const res = await demoApi.createBloodRequest({
          ...params,
          patientId: currentUser?.id || 'patient-current',
        });
        setStore(res.store);
        setActiveTrackingRequestId(res.request.id);
        showToast(res.notification);
        return res.request;
      });
    },
    [currentUser, runMutation, showToast]
  );

  const acceptRequestAsDonor = useCallback(
    async (requestId: string, hospitalId?: string, scheduledTime?: string) => {
      await runMutation(async () => {
        const res = await demoApi.acceptRequestAsDonor({
          requestId,
          donorId: currentDonor.userId,
          hospitalId,
          scheduledTime,
        });
        setStore(res.store);
        showToast(res.notification);
      });
    },
    [currentDonor.userId, runMutation, showToast]
  );

  const updateRequestStatus = useCallback(
    async (requestId: string, status: RequestStatus) => {
      await runMutation(async () => {
        const res = await demoApi.updateRequestStatus({ requestId, status });
        setStore(res.store);
        showToast(res.notification);
      });
    },
    [runMutation, showToast]
  );

  const registerExternalDonation = useCallback(
    async (params: {
      donorName: string;
      donorPhone: string;
      bloodGroup: BloodGroup;
      units: number;
      hospitalId: string;
      linkedRequestId?: string;
      onBehalfOfPatientName: string;
      note?: string;
    }) => {
      await runMutation(async () => {
        const res = await demoApi.registerExternalDonation(params);
        setStore(res.store);
        showToast(res.notification);
      });
    },
    [runMutation, showToast]
  );

  const startLiveDonation = useCallback(
    async (city: string, hospitalId?: string) => {
      await runMutation(async () => {
        const res = await demoApi.startLiveDonation({
          donorId: currentDonor.userId,
          city,
          hospitalId,
        });
        setStore(res.store);
        showToast(res.notification);
      });
    },
    [currentDonor.userId, runMutation, showToast]
  );

  const toggleDonorAvailability = useCallback(
    async (available: boolean) => {
      await runMutation(async () => {
        const next = await demoApi.toggleDonorAvailability(currentDonor.userId, available);
        setStore(next);
      });
    },
    [currentDonor.userId, runMutation]
  );

  const updateUserLocation = useCallback(
    async (city: string, latitude: number, longitude: number) => {
      const uid = currentUser?.id || currentDonor.userId;
      await runMutation(async () => {
        const next = await demoApi.updateUserLocation(uid, city, latitude, longitude);
        setStore(next);
      });
    },
    [currentDonor.userId, currentUser?.id, runMutation]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const next = await demoApi.markAllNotificationsRead();
    setStore(next);
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    const next = await demoApi.markNotificationRead(id);
    setStore(next);
  }, []);

  const resetDemoData = useCallback(async () => {
    await runMutation(async () => {
      const next = await demoApi.resetDemoData();
      setStore(next);
      showToast({
        id: `reset-${Date.now()}`,
        targetRole: 'all',
        category: 'stock_update',
        title: 'Demo Data Reset',
        message: 'Seed hospitals, stock, donors, and requests were restored.',
        timestamp: new Date().toISOString(),
        read: false,
      });
    });
  }, [runMutation, showToast]);


  const toggleDarkMode = useCallback(
    (origin?: { x: number; y: number }) => {
      const prefersReduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };
      if (!doc.startViewTransition || prefersReduced) {
        setDarkMode((v) => !v);
        return;
      }
      const x = origin?.x ?? window.innerWidth - 48;
      const y = origin?.y ?? 32;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const transition = doc.startViewTransition(() => {
        setDarkMode((v) => !v);
      });
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // ignore animation fallback
        });
    },
    []
  );


  return (
    <BloodConnectContext.Provider
      value={{
        isLoading,
        isMutating,
        error,
        clearError: () => setError(null),
        session,
        isAuthenticated: Boolean(session),
        currentRole,
        setCurrentRole,
        activeTab,
        setActiveTab,
        sendIndividualOtp,
        verifyIndividualOtp,
        currentUser,
        currentDonor,
        currentHospital,
        users: store.users,
        hospitals: store.hospitals,
        inventories: store.bloodStock,
        donors: store.donors,
        requests: store.requests,
        donations: store.donations,
        notifications: store.notifications,
        liveEvents: store.liveEvents,
        activeToast,
        showToast,
        dismissToast,
        activeTrackingRequestId,
        setActiveTrackingRequestId,
        darkMode,
        toggleDarkMode,
        checkPhoneRegistered,
        completeIndividualAuth,
        loginHospital,
        switchHospital,
        logout,
        updateHospitalInventory,
        createEmergencyRequest,
        acceptRequestAsDonor,
        updateRequestStatus,
        registerExternalDonation,
        startLiveDonation,
        toggleDonorAvailability,
        updateUserLocation,
        markAllNotificationsRead,
        markNotificationRead,
        resetDemoData,
        simulationPaused,
        setSimulationPaused,
      }}
    >
      {children}
    </BloodConnectContext.Provider>
  );
};

export const useBloodConnect = (): BloodConnectContextType => {
  const ctx = useContext(BloodConnectContext);
  if (!ctx) throw new Error('useBloodConnect must be used inside BloodConnectProvider');
  return ctx;
};
