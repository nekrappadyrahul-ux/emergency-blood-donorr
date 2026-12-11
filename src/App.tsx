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
import { SplashScreen } from './components/common/SplashScreen';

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

  if (!isAuthenticated || !session) {
    return (
      <>
        <SplashScreen />
        <AuthPage route={authRoute} onNavigateRoute={navigateAuthRoute} />
      </>
    );
  }

  const isHospitalSession = session.mode === 'hospital';

  return (
    <div className="min-h-screen bg-[#FAF7F7] dark:bg-black text-[#1A1A1A] dark:text-[#F5F5F5] flex flex-col transition-colors duration-200">
      <SplashScreen />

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
          <div className="rounded-2xl border border-rose-300 dark:border-[#8A0303] bg-rose-50 dark:bg-[#4A0006]/40 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-[#8A0303] dark:text-rose-200">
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
              initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <HospitalView onRequestLogout={() => setLogoutConfirmOpen(true)} />
            </motion.div>
          ) : currentRole === 'donor' ? (
            <motion.div
              key="donor"
              initial={{ opacity: 0, x: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: -18, filter: 'blur(4px)' }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <DonorView onRequestLogout={() => setLogoutConfirmOpen(true)} />
            </motion.div>
          ) : (
            <motion.div
              key="patient"
              initial={{ opacity: 0, x: -18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: 18, filter: 'blur(4px)' }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <PatientView onRequestLogout={() => setLogoutConfirmOpen(true)} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-[#4A0006] text-[#8A0303] dark:text-[#A4161A] flex items-center justify-center">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black">Log out of BloodConnect?</h3>
                <p className="text-xs text-slate-500 dark:text-[#9A9A9A]">
                  Your account requests and notifications remain saved.
                </p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] text-xs font-bold cursor-pointer"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="flex-1 min-h-[44px] rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white text-xs font-extrabold cursor-pointer"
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
