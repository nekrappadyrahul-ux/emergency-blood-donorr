import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  Droplet,
  Home,
  LogOut,
  Map as MapIcon,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { MainNavTab, useBloodConnect } from '../context/BloodConnectContext';

interface NavbarProps {
  onOpenNotifications: () => void;
  onRequestLogout: () => void;
  notificationsOpen: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenNotifications,
  onRequestLogout,
}) => {
  const {
    session,
    currentRole,
    setCurrentRole,
    activeTab,
    setActiveTab,
    currentUser,
    currentDonor,
    currentHospital,
    notifications,
    darkMode,
    toggleDarkMode,
    simulationPaused,
    toggleSimulationPaused,
    resetAllData,
  } = useBloodConnect();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isHospital = session?.mode === 'hospital';
  const displayName = isHospital
    ? currentHospital.name
    : currentUser?.name || currentDonor.name || 'User';
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const desktopTabs: Array<{ id: MainNavTab; label: string; icon: React.ReactNode }> = isHospital
    ? [
        { id: 'home', label: 'Dashboard', icon: <Home className="w-4 h-4" /> },
        { id: 'map', label: 'Map', icon: <MapIcon className="w-4 h-4" /> },
        { id: 'activity', label: 'Requests', icon: <Activity className="w-4 h-4" /> },
      ]
    : [
        { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
        { id: 'map', label: 'Map', icon: <MapIcon className="w-4 h-4" /> },
        { id: 'activity', label: 'Activity', icon: <Activity className="w-4 h-4" /> },
        { id: 'profile', label: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
      ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-2">
            {/* Left: Logo + App Name */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-600/25 shrink-0">
                <Droplet className="w-5 h-5 fill-white animate-bc-heartbeat" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                    BloodConnect
                  </span>
                  <span className="hidden sm:inline-block text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                    Live Demo
                  </span>
                </div>
                {isHospital ? (
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[160px] sm:max-w-xs">
                    {currentHospital.name}
                  </p>
                ) : (
                  <p className="hidden lg:block text-[11px] text-slate-500 dark:text-slate-400">
                    Karnataka Blood Network
                  </p>
                )}
              </div>
            </button>

            {/* Center: Desktop PATIENT / DONOR Sliding Switch or Hospital Badge */}
            {!isHospital ? (
              <div className="hidden sm:flex items-center">
                <div
                  role="tablist"
                  aria-label="Switch mode"
                  className="relative grid grid-cols-2 w-56 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
                >
                  <div
                    aria-hidden="true"
                    className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-xl bg-rose-600 shadow-sm transition-transform duration-300 ease-out ${
                      currentRole === 'donor' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
                    }`}
                  />
                  <button
                    type="button"
                    role="tab"
                    aria-selected={currentRole === 'patient'}
                    onClick={() => setCurrentRole('patient')}
                    className={`relative z-10 min-h-[36px] text-xs font-extrabold tracking-wide transition-colors cursor-pointer ${
                      currentRole === 'patient'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    PATIENT
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={currentRole === 'donor'}
                    onClick={() => setCurrentRole('donor')}
                    className={`relative z-10 min-h-[36px] text-xs font-extrabold tracking-wide transition-colors cursor-pointer ${
                      currentRole === 'donor'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    DONOR
                  </button>
                </div>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 py-1.5 border border-slate-200 dark:border-slate-700">
                <Building2 className="w-4 h-4 text-rose-600" />
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  {currentHospital.name}
                </span>
              </div>
            )}

            {/* Right: Desktop Nav Links + Sim Toggle + Theme + Bell + Avatar */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <nav className="hidden lg:flex items-center gap-1 mr-1">
                {desktopTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      activeTab === t.id
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                ))}
              </nav>

              <button
                type="button"
                onClick={() => void toggleSimulationPaused()}
                title={simulationPaused ? 'Resume live simulation' : 'Pause live simulation'}
                className="hidden md:inline-flex min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 items-center gap-1.5 cursor-pointer"
              >
                {simulationPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Sim Paused</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-rose-600" />
                    <span>Live Sim</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label="Toggle dark mode"
                className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-[10px] font-black text-white flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Avatar Menu */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label="Account menu"
                  className="min-h-[44px] sm:min-h-[38px] pl-1.5 pr-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-lg bg-rose-600 text-white text-xs font-black flex items-center justify-center">
                    {initials}
                  </span>
                  <span className="hidden md:inline text-xs font-bold max-w-[96px] truncate">
                    {displayName}
                  </span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 z-50">
                    <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-extrabold truncate">{displayName}</p>
                      <p className="text-[11px] text-slate-500">
                        {isHospital
                          ? currentHospital.city
                          : `${currentUser?.bloodGroup || currentDonor.bloodGroup} • ${currentUser?.city || currentDonor.city}`}
                      </p>
                    </div>
                    {!isHospital && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('profile');
                          setMenuOpen(false);
                        }}
                        className="w-full min-h-[44px] px-3.5 text-left text-xs font-semibold flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-slate-500" />
                        Profile &amp; Settings
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void toggleSimulationPaused();
                        setMenuOpen(false);
                      }}
                      className="w-full min-h-[44px] px-3.5 text-left text-xs font-semibold flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer md:hidden"
                    >
                      {simulationPaused ? (
                        <Play className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Pause className="w-4 h-4 text-rose-600" />
                      )}
                      {simulationPaused ? 'Resume Live Simulation' : 'Pause Live Simulation'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void resetAllData();
                        setMenuOpen(false);
                      }}
                      className="w-full min-h-[44px] px-3.5 text-left text-xs font-semibold flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-amber-600" />
                      Reset demo data
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onRequestLogout();
                      }}
                      className="w-full min-h-[44px] px-3.5 text-left text-xs font-bold text-rose-600 flex items-center gap-2.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Patient / Donor Switch below Top Bar */}
          {!isHospital && (
            <div className="sm:hidden pb-2.5">
              <div className="relative grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div
                  aria-hidden="true"
                  className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-rose-600 shadow-xs transition-transform duration-300 ease-out ${
                    currentRole === 'donor' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setCurrentRole('patient')}
                  className={`relative z-10 min-h-[38px] text-xs font-extrabold cursor-pointer ${
                    currentRole === 'patient' ? 'text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  PATIENT
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentRole('donor')}
                  className={`relative z-10 min-h-[38px] text-xs font-extrabold cursor-pointer ${
                    currentRole === 'donor' ? 'text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  DONOR
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1"
      >
        <div className={`grid ${isHospital ? 'grid-cols-3' : 'grid-cols-4'} gap-1`}>
          {desktopTabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/40'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
