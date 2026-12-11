import React, { useState } from 'react';
import { BloodConnectProvider, useBloodConnect } from './context/BloodConnectContext';
import { Navbar } from './components/Navbar';
import { NotificationToast } from './components/NotificationToast';
import { NotificationsModal } from './components/NotificationsModal';
import { PatientView } from './components/Patient/PatientView';
import { DonorView } from './components/Donor/DonorView';
import { HospitalView } from './components/Hospital/HospitalView';
import { AuthPage } from './components/Auth/AuthPage';
import { UserRole } from './types';
import { Battery, Signal, Wifi } from 'lucide-react';

const AUTH_SESSION_KEY = 'bloodconnect_auth_session_v1';

function AppContent() {
  const {
    currentRole,
    logoutPatient,
    logoutDonor,
    logoutHospital,
  } = useBloodConnect();
  const [isMobileFrame, setIsMobileFrame] = useState<boolean>(false);
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(AUTH_SESSION_KEY));
    } catch {
      return false;
    }
  });

  const handleAuthenticated = (_role: UserRole) => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    if (currentRole === 'patient') logoutPatient();
    if (currentRole === 'donor') logoutDonor();
    if (currentRole === 'hospital') logoutHospital();
    localStorage.removeItem(AUTH_SESSION_KEY);
    setIsAuthenticated(false);
    setIsNotificationsModalOpen(false);
  };

  if (!isAuthenticated) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }


  return (
    <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Navbar
        isMobileFrame={isMobileFrame}
        setIsMobileFrame={setIsMobileFrame}
        onOpenNotifications={() => setIsNotificationsModalOpen(true)}
        onLogout={handleLogout}
      />

      <NotificationToast />
      <NotificationsModal
        isOpen={isNotificationsModalOpen}
        onClose={() => setIsNotificationsModalOpen(false)}
      />

      <main className="flex-1 py-6 px-4 sm:px-6 flex justify-center items-start">
        {isMobileFrame ? (
          <div className="w-full max-w-[410px] bg-slate-900 p-3 rounded-[48px] shadow-2xl border-4 border-slate-700 relative">
            <div className="absolute top-6 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-800 rounded-full z-20 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-slate-900" />
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 rounded-[38px] overflow-hidden min-h-[720px] flex flex-col">
              <div className="pt-2 px-6 pb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>9:41</span>
                <div className="flex items-center gap-1.5">
                  <Signal className="w-3 h-3" />
                  <Wifi className="w-3 h-3" />
                  <Battery className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="flex-1 p-3 overflow-y-auto">
                {currentRole === 'patient' && <PatientView onLogout={handleLogout} />}
                {currentRole === 'donor' && <DonorView onLogout={handleLogout} />}
                {currentRole === 'hospital' && <HospitalView onLogout={handleLogout} />}
              </div>
              <div className="py-2 flex justify-center"><div className="w-32 h-1 bg-slate-400 dark:bg-slate-600 rounded-full" /></div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-xl">
            {currentRole === 'patient' && <PatientView onLogout={handleLogout} />}
            {currentRole === 'donor' && <DonorView onLogout={handleLogout} />}
            {currentRole === 'hospital' && <HospitalView onLogout={handleLogout} />}
          </div>
        )}
      </main>

      <footer className="py-4 border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            🩸 BloodConnect — Find available blood nearby and quickly connect patients with verified hospitals and donors.
          </p>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>⚡ Real-Time Matching</span><span>•</span><span>📍 5–10 km Radius</span><span>•</span><span>🔒 Donor Privacy Protected</span>
          </div>
        </div>
      </footer>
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
