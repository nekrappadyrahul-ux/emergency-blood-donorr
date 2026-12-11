import React from 'react';
import { Bell, AlertTriangle, X } from 'lucide-react';
import { useBloodConnect } from '../context/BloodConnectContext';

export const NotificationToast: React.FC = () => {
  const { activeToast, dismissToast, setCurrentRole, setActiveTab, session } = useBloodConnect();

  if (!activeToast) return null;

  const isEmergency = activeToast.urgency === 'emergency';

  const handleOpen = () => {
    if (activeToast.navigateTo) {
      if (
        session?.mode === 'individual' &&
        activeToast.navigateTo.role &&
        activeToast.navigateTo.role !== 'hospital'
      ) {
        setCurrentRole(activeToast.navigateTo.role);
      }
      if (activeToast.navigateTo.tab === 'map') setActiveTab('map');
      else if (activeToast.navigateTo.tab === 'activity') setActiveTab('activity');
      else setActiveTab('home');
    }
    dismissToast();
  };

  return (
    <div className="fixed top-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm">
      <div
        onClick={handleOpen}
        className={`rounded-2xl border p-3.5 shadow-2xl cursor-pointer transition hover:-translate-y-0.5 flex items-start gap-3 ${
          isEmergency
            ? 'bg-rose-600 text-white border-rose-500'
            : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-800'
        }`}
      >
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isEmergency ? 'bg-white/20 text-white' : 'bg-rose-100 dark:bg-rose-950 text-rose-600'
          }`}
        >
          {isEmergency ? <AlertTriangle className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-extrabold truncate">{activeToast.title}</p>
          <p
            className={`text-xs mt-0.5 line-clamp-2 ${
              isEmergency ? 'text-rose-100' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {activeToast.message}
          </p>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            dismissToast();
          }}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg opacity-80 hover:opacity-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
