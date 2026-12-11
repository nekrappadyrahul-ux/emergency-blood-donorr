import React, { useState } from 'react';
import { Award, MapPin, Phone, ShieldCheck, User as UserIcon, LogOut, RotateCcw } from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { KARNATAKA_CITIES } from '../../data/locations';
import { computeDonorBadges, getNextEligibleDate } from '../../data/compatibility';

interface ProfilePanelProps {
  onRequestLogout: () => void;
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({ onRequestLogout }) => {
  const {
    currentUser,
    currentDonor,
    toggleDonorAvailability,
    updateUserLocation,
    isMutating,
    resetDemoData,
    darkMode,
    toggleDarkMode,
  } = useBloodConnect();

  const [selectedCity, setSelectedCity] = useState(currentUser?.city || currentDonor.city);
  const [savedMsg, setSavedMsg] = useState('');

  const badges = computeDonorBadges(currentDonor.totalDonations);

  const handleSaveLocation = async () => {
    const c = KARNATAKA_CITIES.find((item) => item.city === selectedCity) ?? KARNATAKA_CITIES[3];
    await updateUserLocation(c.city, c.latitude, c.longitude);
    setSavedMsg(`Location set to ${c.city}`);
    window.setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-rose-600 text-white text-xl font-black flex items-center justify-center">
              {(currentUser?.name || currentDonor.name)[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black">{currentUser?.name || currentDonor.name}</h2>
                <span className="px-2 py-0.5 rounded-md text-xs font-extrabold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  {currentDonor.bloodGroup}
                </span>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                <Phone className="w-3.5 h-3.5" />
                {currentUser?.phone || currentDonor.phone}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold self-start">
            <ShieldCheck className="w-4 h-4" />
            Verified Patient &amp; Donor Account
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700 space-y-2">
            <p className="text-xs font-bold text-slate-500 uppercase">Current Location</p>
            <div className="flex gap-2">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-semibold"
              >
                {KARNATAKA_CITIES.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isMutating}
                onClick={() => void handleSaveLocation()}
                className="min-h-[44px] px-3.5 rounded-xl bg-slate-900 dark:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Set
              </button>
            </div>
            {savedMsg && <p className="text-xs text-emerald-600 font-semibold">{savedMsg}</p>}
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Donor Status</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Next eligible date: <strong>{getNextEligibleDate(currentDonor.lastDonationDate)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleDonorAvailability(!currentDonor.available)}
              className={`mt-3 min-h-[44px] rounded-xl text-xs font-bold cursor-pointer ${
                currentDonor.available
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {currentDonor.available ? 'Available to Donate (ON)' : 'Not Available (OFF)'}
            </button>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold text-slate-500 uppercase mb-2 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-500" />
            Donor Badges
          </p>
          <div className="flex flex-wrap gap-2">
            {badges.length > 0 ? (
              badges.map((b) => (
                <span
                  key={b}
                  className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold"
                >
                  🏅 {b}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">
                Complete your first donation to earn badges.
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
          <UserIcon className="w-4 h-4 text-slate-400" />
          <span>Profile and request data sync through the database.</span>
        </div>
        <div className="flex gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            disabled={isMutating}
            onClick={() => {
              if (window.confirm('Reset all demo data to its original seed state?')) {
                void resetDemoData();
              }
            }}
            className="flex-1 sm:flex-none min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            type="button"
            onClick={onRequestLogout}
            className="flex-1 sm:flex-none min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};
