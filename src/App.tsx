import React, { useState } from 'react';
import { BloodConnectProvider, useBloodConnect } from './context/BloodConnectContext';
import { Navbar } from './components/Navbar';
import { NotificationToast } from './components/NotificationToast';
import { NotificationsModal } from './components/NotificationsModal';
import { EmailOtpAuthModal } from './components/Auth/EmailOtpAuth';
import { PatientView } from './components/Patient/PatientView';
import { DonorView } from './components/Donor/DonorView';
import { HospitalView } from './components/Hospital/HospitalView';
import {
  AlertTriangle,
  Battery,
  Database,
  Loader2,
  Signal,
  Wifi,
} from 'lucide-react';

function SetupNotice() {
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">
              BloodConnect — Connect Supabase
            </h1>
            <p className="text-xs text-slate-500">
              Environment variables are required to connect Postgres, Email OTP, and Realtime.
            </p>
          </div>
        </div>

        <ol className="list-decimal list-inside space-y-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
          <li>
            Run <code className="font-mono font-bold">supabase/schema.sql</code> then{' '}
            <code className="font-mono font-bold">supabase/seed.sql</code> in your Supabase SQL Editor.
          </li>
          <li>
            Enable Email OTP authentication in Supabase Auth &rarr; Providers &rarr; Email.
          </li>
          <li>
            Copy <code className="font-mono font-bold">.env.example</code> to{' '}
            <code className="font-mono font-bold">.env</code> and set{' '}
            <code className="font-mono font-bold">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono font-bold">VITE_SUPABASE_PUBLISHABLE_KEY</code>.
          </li>
          <li>Restart the Vite dev server.</li>
        </ol>
      </div>
    </div>
  );
}

function AppContent() {
  const {
    isConfigured,
    authLoading,
    currentRole,
    setCurrentRole,
    authUser,
    donorProfile,
    myHospital,
    isAuthModalOpen,
    setIsAuthModalOpen,
  } = useBloodConnect();

  const [isMobileFrame, setIsMobileFrame] = useState<boolean>(false);
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] =
    useState<boolean>(false);

  if (!isConfigured) {
    return <SetupNotice />;
  }

  return (
    <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Navbar
        isMobileFrame={isMobileFrame}
        setIsMobileFrame={setIsMobileFrame}
        onOpenNotifications={() => setIsNotificationsModalOpen(true)}
      />

      <NotificationToast />

      <NotificationsModal
        isOpen={isNotificationsModalOpen}
        onClose={() => setIsNotificationsModalOpen(false)}
      />

      <EmailOtpAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultRole={currentRole}
      />

      {/* Quick Role Switcher Bar */}
      <div className="bg-white/80 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 backdrop-blur-xs py-2 px-4">
        <div className="max-w-xl mx-auto flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider shrink-0">
              Active View:
            </span>
            <span
              className={`font-black px-2 py-0.5 rounded-full text-[11px] truncate ${
                currentRole === 'patient'
                  ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                  : currentRole === 'donor'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
              }`}
            >
              {currentRole === 'patient' &&
                `👤 Patient${authUser?.name ? ` (${authUser.name})` : ''}`}
              {currentRole === 'donor' &&
                `🩸 Donor${donorProfile ? ` (${donorProfile.bloodGroup})` : ''}`}
              {currentRole === 'hospital' &&
                `🏥 Hospital${myHospital ? ` (${myHospital.name})` : ''}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] text-slate-400 hidden sm:inline">Switch:</span>
            <button
              onClick={() => setCurrentRole('patient')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                currentRole === 'patient'
                  ? 'bg-red-600 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Patient
            </button>
            <button
              onClick={() => setCurrentRole('donor')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                currentRole === 'donor'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Donor
            </button>
            <button
              onClick={() => setCurrentRole('hospital')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                currentRole === 'hospital'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Hospital
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 py-6 px-4 sm:px-6 flex justify-center items-start">
        {authLoading ? (
          <div className="py-16 flex flex-col items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-red-600" />
            <span>Restoring Supabase session...</span>
          </div>
        ) : isMobileFrame ? (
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
                {currentRole === 'patient' && <PatientView />}
                {currentRole === 'donor' && <DonorView />}
                {currentRole === 'hospital' && <HospitalView />}
              </div>

              <div className="py-2 flex justify-center">
                <div className="w-32 h-1 bg-slate-400 dark:bg-slate-600 rounded-full" />
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-xl">
            {currentRole === 'patient' && <PatientView />}
            {currentRole === 'donor' && <DonorView />}
            {currentRole === 'hospital' && <HospitalView />}
          </div>
        )}
      </main>

      {/* Medical Disclaimer & Footer */}
      <footer className="py-4 border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 space-y-1.5">
          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 flex items-center justify-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Not a medical decision system — always verify blood compatibility, cross-matching, and donor fitness with a licensed blood bank or physician.
            </span>
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
            <p className="font-semibold text-slate-600 dark:text-slate-300">
              🩸 BloodConnect — Real-time blood bank &amp; donor coordination
            </p>
            <div className="flex items-center gap-3">
              <span>⚡ Supabase Realtime + RLS</span>
              <span>•</span>
              <span>🗺️ Leaflet OpenStreetMap</span>
              <span>•</span>
              <span>🔒 0.5–1 km Privacy Offset</span>
            </div>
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
