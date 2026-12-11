import React, { useState } from 'react';
import { useBloodConnect } from '../context/BloodConnectContext';
import {
  Bell,
  Building2,
  HeartHandshake,
  Info,
  LogIn,
  LogOut,
  Monitor,
  Smartphone,
  Sparkles,
  User,
} from 'lucide-react';

interface NavbarProps {
  isMobileFrame: boolean;
  setIsMobileFrame: (val: boolean) => void;
  onOpenNotifications: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  isMobileFrame,
  setIsMobileFrame,
  onOpenNotifications,
}) => {
  const {
    session,
    authUser,
    currentRole,
    setCurrentRole,
    donorProfile,
    notifications,
    setIsAuthModalOpen,
    signOut,
  } = useBloodConnect();

  const [showDemoGuide, setShowDemoGuide] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo & Promise */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-md shadow-red-500/20">
              <span className="text-xl font-black">🩸</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  BloodConnect
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 uppercase tracking-wider">
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block truncate max-w-xs md:max-w-md">
                Supabase + Leaflet blood coordination for Sullia &amp; Mangaluru
              </p>
            </div>
          </div>

          {/* User Role Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              id="nav-role-patient"
              onClick={() => setCurrentRole('patient')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentRole === 'patient'
                  ? 'bg-white dark:bg-slate-700 text-red-600 dark:text-red-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Patient</span>
            </button>

            <button
              id="nav-role-donor"
              onClick={() => setCurrentRole('donor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentRole === 'donor'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>
                Donor{donorProfile ? ` (${donorProfile.bloodGroup})` : ''}
              </span>
              {donorProfile && (
                <span
                  className={`w-2 h-2 rounded-full ${
                    donorProfile.available ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
              )}
            </button>

            <button
              id="nav-role-hospital"
              onClick={() => setCurrentRole('hospital')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentRole === 'hospital'
                  ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Hospital</span>
            </button>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              id="nav-demo-guide-btn"
              onClick={() => setShowDemoGuide(!showDemoGuide)}
              title="How BloodConnect Works"
              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
            >
              <Info className="w-4 h-4" />
            </button>

            <button
              id="nav-toggle-frame-btn"
              onClick={() => setIsMobileFrame(!isMobileFrame)}
              title={isMobileFrame ? 'Switch to Full Screen View' : 'Switch to Mobile Frame Preview'}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors hidden sm:flex"
            >
              {isMobileFrame ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
            </button>

            <button
              id="nav-notifications-bell-btn"
              onClick={onOpenNotifications}
              title="Realtime Notifications"
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-[10px] font-black text-white rounded-full flex items-center justify-center animate-bounce">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {session ? (
              <button
                id="nav-signout-btn"
                onClick={() => signOut()}
                title={`Signed in as ${authUser?.email || 'User'} — Sign out`}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Sign Out</span>
              </button>
            ) : (
              <button
                id="nav-signin-btn"
                onClick={() => setIsAuthModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Email OTP</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Guide Dropdown */}
      {showDemoGuide && (
        <div className="absolute right-4 sm:right-16 top-18 z-50 w-80 sm:w-96 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> How BloodConnect Works
            </span>
            <button
              onClick={() => setShowDemoGuide(false)}
              className="text-slate-400 hover:text-slate-600 text-xs font-semibold"
            >
              ✕
            </button>
          </div>
          <div className="mt-3 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <p>
              <strong>1. Component Matching</strong>: Red cells use standard ABO/Rh, Plasma uses reverse ABO, Whole Blood uses same ABO + compatible Rh, and Platelets require hospital confirmation.
            </p>
            <p>
              <strong>2. Donor Privacy</strong>: Map pins are offset 500m–1km server-side. Donor phone numbers stay hidden until a donor accepts an emergency request.
            </p>
            <p>
              <strong>3. Donation Gap</strong>: 90 days for men and 120 days for women are enforced automatically.
            </p>
            <p>
              <strong>4. Hospital Verification</strong>: Hospitals must be manually marked <code className="font-mono">verified = true</code> in Supabase before updating stock or fulfilling requests.
            </p>
          </div>
          <button
            onClick={() => setShowDemoGuide(false)}
            className="w-full mt-3 py-1.5 text-xs font-bold text-center bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-200"
          >
            Got it
          </button>
        </div>
      )}
    </header>
  );
};
