import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, LogOut, X } from 'lucide-react';
import { BloodConnectProvider, useBloodConnect } from './context/BloodConnectContext';
import { Navbar } from './components/Navbar';
import { NotificationToast } from './components/NotificationToast';
import { NotificationsModal } from './components/NotificationsModal';
import { PatientView } from './components/Patient/PatientView';
import { DonorView } from './components/Donor/DonorView';
import { HospitalView } from './components/Hospital/HospitalView';
import { AuthPage } from './components/Auth/AuthPage';

function getAuthRouteFromLocation(): 'user' | 'hospital' {
  if (typeof window === 'undefined') return 'user';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return path.includes('hospital') || hash.includes('hospital') ? 'hospital' : 'user';
}

function AppContent() {
  const { session, isAuthenticated, currentRole, logout, error, clearError } = useBloodConnect();

  const [authRoute, setAuthRoute] = useState<'user' | 'hospital'>(getAuthRouteFromLocation);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    const onPopState = () => setAuthRoute(getAuthRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const navigateAuthRoute = (next: 'user' | 'hospital') => {
    setAuthRoute(next);
    const targetPath = next === 'hospital' ? '/hospital-login' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const confirmLogout = () => {
    setLogoutConfirmOpen(false);
    setNotificationsOpen(false);
    const wasHospital = session?.mode === 'hospital';
    logout();
    navigateAuthRoute(wasHospital ? 'hospital' : 'user');
  };

  // Protected routing guard: unauthenticated users only see AuthPage
  if (!isAuthenticated || !session) {
    return <AuthPage route={authRoute} onNavigateRoute={navigateAuthRoute} />;
  }

  // Protected role guard: hospital sessions only see HospitalView; individual sessions see Patient/Donor
  const isHospitalSession = session.mode === 'hospital';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <Navbar
        notificationsOpen={notificationsOpen}
        onOpenNotifications={() => setNotificationsOpen((v) => !v)}
        onRequestLogout={() => setLogoutConfirmOpen(true)}
      />

      <NotificationToast />

      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      {error && (
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4">
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </span>
            <button type="button" onClick={clearError} aria-label="Dismiss error" className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-8">
        <AnimatePresence mode="wait">
          {isHospitalSession ? (
            <motion.div
              key="hospital"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <HospitalView onRequestLogout={() => setLogoutConfirmOpen(true)} />
            </motion.div>
          ) : currentRole === 'donor' ? (
            <motion.div
              key="donor"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
            >
              <DonorView onRequestLogout={() => setLogoutConfirmOpen(true)} />
            </motion.div>
          ) : (
            <motion.div
              key="patient"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.22 }}
            >
              <PatientView onRequestLogout={() => setLogoutConfirmOpen(true)} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Logout Confirmation Dialog (clears session only, preserves demo data) */}
      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black">Log out of BloodConnect?</h3>
                <p className="text-xs text-slate-500">
                  Your demo requests, stock, and notifications remain saved.
                </p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BloodConnectProvider>
      <AppContent />
    </BloodConnectProvider>
  );
}
