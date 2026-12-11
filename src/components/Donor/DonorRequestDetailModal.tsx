import React, { useEffect, useState } from 'react';
import { Building2, Clock, HeartHandshake, MapPin, ShieldCheck, X } from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { formatRelativeTime } from '../../data/compatibility';
import { BloodRequest } from '../../types';

interface DonorRequestDetailModalProps {
  request: BloodRequest | null;
  onClose: () => void;
  onAccepted?: (req: BloodRequest) => void;
}

const TIME_SLOTS = [
  'Immediate (Within 30 mins)',
  'Within 1 hour',
  'Within 2 hours',
  'Today, Evening (5:00 PM)',
  'Tomorrow Morning (9:00 AM)',
];

export const DonorRequestDetailModal: React.FC<DonorRequestDetailModalProps> = ({
  request,
  onClose,
  onAccepted,
}) => {
  const { hospitals, acceptRequestAsDonor, isMutating } = useBloodConnect();
  const [hospitalId, setHospitalId] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);

  useEffect(() => {
    if (request) {
      setHospitalId(request.hospitalId);
      setTimeSlot(request.urgency === 'Critical' ? TIME_SLOTS[0] : TIME_SLOTS[1]);
    }
  }, [request]);

  if (!request) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    await acceptRequestAsDonor(request.id, hospitalId || request.hospitalId, timeSlot);
    onClose();
    onAccepted?.(request);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-black uppercase text-rose-600">
              {request.urgency} • {request.requestIdDisplay}
            </span>
            <h3 className="text-base font-black">
              {request.units}u {request.bloodGroup} ({request.component})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5">
            <p className="font-extrabold text-slate-900 dark:text-white">
              Patient: {request.patientName}
            </p>
            <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-600" />
              {request.hospitalName} ({request.city}) • {request.distanceKm} km
            </p>
            <p className="text-slate-500">
              Requested {formatRelativeTime(request.createdAt)} • Needed by {request.requiredByTime}
            </p>
            {request.notes && <p className="italic text-slate-500">“{request.notes}”</p>}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-1">
              <Building2 className="w-3.5 h-3.5 text-sky-600" />
              Pick Donation Hospital
            </label>
            <select
              value={hospitalId}
              onChange={(e) => setHospitalId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold"
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-1">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              Arrival / Donation Time
            </label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Accepting updates the patient timeline, hospital queue, and map route instantly.
            </span>
          </div>

          <button
            type="submit"
            disabled={isMutating}
            className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <HeartHandshake className="w-4 h-4" />
            {isMutating ? 'Confirming...' : "Confirm — I'll Donate"}
          </button>
        </form>
      </div>
    </div>
  );
};
