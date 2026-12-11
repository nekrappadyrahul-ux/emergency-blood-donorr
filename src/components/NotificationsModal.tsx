import React from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  CheckCheck,
  Droplet,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { useBloodConnect } from '../context/BloodConnectContext';
import { formatRelativeTime } from '../data/compatibility';
import { NotificationItem } from '../types';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({ isOpen, onClose }) => {
  const {
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    setCurrentRole,
    setActiveTab,
    setActiveTrackingRequestId,
    session,
    simulationPaused,
    toggleSimulationPaused,
  } = useBloodConnect();

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNotificationTap = (notif: NotificationItem) => {
    void markNotificationRead(notif.id);
    if (notif.requestId) {
      setActiveTrackingRequestId(notif.requestId);
    }
    if (notif.navigateTo) {
      if (
        session?.mode === 'individual' &&
        notif.navigateTo.role &&
        notif.navigateTo.role !== 'hospital'
      ) {
        setCurrentRole(notif.navigateTo.role);
      }
      if (notif.navigateTo.tab === 'map') setActiveTab('map');
      else if (notif.navigateTo.tab === 'activity') setActiveTab('activity');
      else setActiveTab('home');
    }
    onClose();
  };

  const getIcon = (cat: NotificationItem['category']) => {
    switch (cat) {
      case 'urgent_need':
        return <AlertTriangle className="w-4 h-4 text-rose-600" />;
      case 'stock_update':
        return <Building2 className="w-4 h-4 text-sky-600" />;
      case 'live_donation':
        return <Droplet className="w-4 h-4 text-rose-600 fill-rose-600" />;
      default:
        return <Activity className="w-4 h-4 text-emerald-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 sm:bg-transparent bg-slate-950/40" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-0 sm:inset-auto sm:top-18 sm:right-6 sm:w-[400px] sm:max-h-[78vh] bg-white dark:bg-slate-900 sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-rose-600" />
            <h3 className="text-sm font-black">Notifications</h3>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                {unreadCount} new
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void toggleSimulationPaused()}
              className="min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {simulationPaused ? (
                <>
                  <Play className="w-3 h-3 text-emerald-600" /> Resume
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3 text-rose-600" /> Pause Sim
                </>
              )}
            </button>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No notifications yet. Live network updates appear here.
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => handleNotificationTap(n)}
                className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer ${
                  !n.read ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(n.category)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {n.title}
                    </p>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {formatRelativeTime(n.timestamp)}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
