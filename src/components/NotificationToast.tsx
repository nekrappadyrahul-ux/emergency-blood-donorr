import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, AlertTriangle, X } from 'lucide-react';
import { useBloodConnect } from '../context/BloodConnectContext';

export const NotificationToast: React.FC = () => {
  const { activeToast, dismissToast, setCurrentRole, setActiveTab, session } = useBloodConnect();

  const isEmergency = activeToast?.urgency === 'emergency';

  const handleOpen = () => {
    if (activeToast?.navigateTo) {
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
    <AnimatePresence>
      {activeToast && (
        <motion.div
          key={activeToast.id}
          initial={{ opacity: 0, x: 40, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 40, scale: 0.96 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed top-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm"
        >
          <div
            onClick={handleOpen}
            className={`relative overflow-hidden rounded-2xl border p-3.5 shadow-2xl cursor-pointer flex items-start gap-3 ${
              isEmergency
                ? 'bg-[#8A0303] text-white border-[#A4161A] bc-red-glow'
                : 'bg-white dark:bg-[#0F0F0F] text-[#1A1A1A] dark:text-[#F5F5F5] border-slate-200 dark:border-[#2A0A0D]'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isEmergency
                  ? 'bg-white/20 text-white'
                  : 'bg-rose-100 dark:bg-[#4A0006] text-[#8A0303] dark:text-[#A4161A]'
              }`}
            >
              {isEmergency ? <AlertTriangle className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold truncate">{activeToast.title}</p>
              <p
                className={`text-xs mt-0.5 line-clamp-2 ${
                  isEmergency ? 'text-rose-100' : 'text-slate-600 dark:text-[#9A9A9A]'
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

            <div
              className={`absolute inset-x-0 bottom-0 h-1 animate-bc-toast-progress ${
                isEmergency ? 'bg-white/70' : 'bg-[#8A0303]'
              }`}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
