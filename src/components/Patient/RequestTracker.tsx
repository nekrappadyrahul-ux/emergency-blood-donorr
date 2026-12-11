import React from 'react';
import { CarFront, CheckCircle2, Clock, Droplet, MapPin, Navigation, XCircle } from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { formatRelativeTime, maskPhone } from '../../data/compatibility';
import { RequestStatus } from '../../types';

const STAGES: Array<{ key: RequestStatus; label: string; sub: string }> = [
  { key: 'requested', label: 'Request Submitted', sub: 'Patient submitted the emergency request' },
  { key: 'hospital_notified', label: 'Hospital Notified', sub: 'Selected hospital received the request' },
  { key: 'request_approved', label: 'Request Accepted', sub: 'Hospital accepted and is processing it' },
  { key: 'on_the_way', label: 'Blood Arrangement / On The Way', sub: 'Blood arrangement or delivery is in progress' },
  { key: 'completed', label: 'Completed', sub: 'The emergency request has been completed' },
];

export const RequestTracker: React.FC = () => {
  const {
    requests,
    activeTrackingRequestId,
    setActiveTrackingRequestId,
    updateRequestStatus,
    setActiveTab,
  } = useBloodConnect();

  const activeReq =
    requests.find((r) => r.id === activeTrackingRequestId) ?? requests[0];

  if (!activeReq) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
        <Droplet className="w-10 h-10 text-slate-300 mx-auto" />
        <p className="mt-2 text-sm font-bold">No blood requests yet</p>
        <p className="text-xs text-slate-500 mt-1">
          Create a blood request to track live progress here.
        </p>
      </div>
    );
  }

  const stageIdx = STAGES.findIndex((s) => s.key === activeReq.status);
  const progressPct =
    activeReq.status === 'cancelled'
      ? 0
      : Math.round(((Math.max(0, stageIdx) + 1) / STAGES.length) * 100);

  return (
    <div className="space-y-4">
      {/* Selector pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {requests.slice(0, 8).map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setActiveTrackingRequestId(r.id)}
            className={`shrink-0 min-h-[38px] px-3.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              r.id === activeReq.id
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {r.requestIdDisplay} • {r.bloodGroup} ({r.status.replace(/_/g, ' ')})
          </button>
        ))}
      </div>

      {/* Main Tracker Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                {activeReq.requestIdDisplay}
              </span>
              <span
                className={`text-[11px] font-black px-2 py-0.5 rounded-full ${
                  activeReq.urgency === 'Critical'
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    : activeReq.urgency === 'Urgent'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {activeReq.urgency}
              </span>
            </div>
            <h3 className="text-lg font-black mt-1.5">
              {activeReq.units} Units {activeReq.bloodGroup} • {activeReq.patientName}
            </h3>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-rose-600" />
              {activeReq.hospitalName} ({activeReq.city}) • Needed by {activeReq.requiredByTime}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-rose-600" />
              View on Map
            </button>
            {activeReq.status !== 'completed' && activeReq.status !== 'cancelled' && (
              <button
                type="button"
                onClick={() => void updateRequestStatus(activeReq.id, 'cancelled')}
                className="min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Animated Progress Bar */}
        {activeReq.status === 'cancelled' ? (
          <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-4 text-xs font-bold text-slate-600 dark:text-slate-300">
            This request was cancelled.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative h-10 flex items-center">
              <div className="absolute left-[3%] right-[3%] h-2 rounded-full bg-slate-200 dark:bg-[#140708]" />
              <div
                className="absolute left-[3%] h-2 rounded-full bg-[#8A0303] shadow-[0_0_14px_rgba(138,3,3,0.8)] transition-all duration-700 ease-out"
                style={{ width: `${Math.max(0, Math.min(94, progressPct * 0.94))}%` }}
              />
              <CarFront
                className="absolute top-1/2 h-7 w-7 -translate-y-1/2 text-[#A4161A] drop-shadow-[0_0_8px_rgba(164,22,26,0.9)] transition-all duration-700 ease-out"
                style={{ left: `calc(3% + ${Math.max(0, Math.min(94, progressPct * 0.94))}% - 14px)` }}
                aria-label="Delivery progress"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {STAGES.map((stage, i) => {
                const done = i <= stageIdx;
                const current = i === stageIdx;
                return (
                  <div
                    key={stage.key}
                    className={`rounded-xl p-3 border transition ${
                      current
                        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40'
                        : done
                          ? 'border-[#8A0303]/50 bg-[#8A0303]/10 dark:bg-[#4A0006]/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black">Step {i + 1}</span>
                      {done ? (
                        <CheckCircle2
                          className={`w-4 h-4 ${current ? 'text-[#A4161A] animate-pulse' : 'text-[#8A0303]'}`}
                        />
                      ) : (
                        <Clock className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <p className="text-xs font-extrabold mt-1.5">{stage.label}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{stage.sub}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeReq.matchedDonorName && (
          <div className="rounded-xl bg-[#4A0006]/20 border border-[#8A0303]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-[#A4161A]">
                Matched Donor: {activeReq.matchedDonorName}
              </p>
              {activeReq.matchedDonorPhone && (
                <p className="text-[11px] text-slate-500">
                  {maskPhone(activeReq.matchedDonorPhone)}
                </p>
              )}
            </div>
            <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Updated {formatRelativeTime(activeReq.updatedAt)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
