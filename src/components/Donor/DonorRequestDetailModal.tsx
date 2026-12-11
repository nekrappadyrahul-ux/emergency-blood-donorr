import React, { useState } from 'react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { BloodRequest } from '../../types';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Navigation,
  Phone,
  X,
} from 'lucide-react';

interface DonorRequestDetailModalProps {
  request: BloodRequest | null;
  isOpen: boolean;
  onClose: () => void;
}

export const DonorRequestDetailModal: React.FC<DonorRequestDetailModalProps> = ({
  request,
  isOpen,
  onClose,
}) => {
  const {
    donorProfile,
    acceptRequestAsDonor,
    declineRequestAsDonor,
    hospitals,
  } = useBloodConnect();

  const [isAccepting, setIsAccepting] = useState<boolean>(false);
  const [hasJustAccepted, setHasJustAccepted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !request) return null;

  const hospital =
    hospitals.find((h) => h.id === request.hospitalId) || hospitals[0];

  const isAcceptedByCurrentDonor =
    (donorProfile && request.matchedDonorId === donorProfile.userId) ||
    hasJustAccepted;

  const handleAccept = async () => {
    setError(null);
    setIsAccepting(true);
    try {
      await acceptRequestAsDonor(request.id);
      setHasJustAccepted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept request');
    } finally {
      setIsAccepting(false);
    }
  };

  const handleDecline = () => {
    declineRequestAsDonor(request.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div
        id="donor-request-modal"
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        <div
          className={`p-6 ${
            isAcceptedByCurrentDonor
              ? 'bg-emerald-600 text-white'
              : 'bg-red-600 text-white'
          } flex items-center justify-between`}
        >
          <div className="flex items-center gap-2.5">
            {isAcceptedByCurrentDonor ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <AlertCircle className="w-6 h-6 animate-pulse" />
            )}
            <div>
              <h3 className="text-lg font-black tracking-tight">
                {isAcceptedByCurrentDonor
                  ? 'Request Accepted'
                  : '🚨 Urgent Blood Request'}
              </h3>
              <p className="text-xs opacity-90">
                Request #{request.requestIdDisplay} • {request.location}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-semibold">
              {error}
            </div>
          )}

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Required Group
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-3xl font-black text-red-600">
                    {request.bloodGroup}
                  </span>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {request.component}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Units
                </span>
                <p className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                  {request.units} {request.units === 1 ? 'Unit' : 'Units'}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-400 block">Hospital</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {request.hospitalName}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block">Distance</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {request.distanceKm || 2.0} km away
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
              <span className="text-slate-400">Required:</span>
              <span className="font-black text-red-600 bg-red-50 dark:bg-red-950 px-2 py-0.5 rounded-sm">
                {request.urgency}
              </span>
            </div>

            {request.notes && (
              <p className="mt-3 text-xs italic text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                "{request.notes}"
              </p>
            )}
          </div>

          {isAcceptedByCurrentDonor && hospital ? (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>You accepted this request.</span>
                </div>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                  The hospital and requester have been notified. Your phone number is now visible to the requester for coordination.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Hospital
                  </span>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    {hospital.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{hospital.address}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <a
                    href={`tel:${hospital.phone}`}
                    id="donor-call-hospital-btn"
                    className="py-3 px-3 bg-white dark:bg-slate-700 hover:bg-slate-100 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-600 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
                  >
                    <Phone className="w-4 h-4 text-red-600" />
                    <span>CALL CENTER</span>
                  </a>
                  <a
                    href={`https://maps.google.com/?q=${hospital.latitude},${hospital.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    id="donor-get-directions-btn"
                    className="py-3 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>DIRECTIONS</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-[11px] text-slate-500">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                <span>
                  Your phone number remains hidden until you tap Accept.
                </span>
              </div>

              <button
                id="donor-accept-request-btn"
                disabled={isAccepting}
                onClick={handleAccept}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-black rounded-2xl text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>{isAccepting ? 'ACCEPTING...' : 'ACCEPT REQUEST'}</span>
              </button>

              <button
                id="donor-decline-request-btn"
                onClick={handleDecline}
                className="w-full py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold rounded-2xl text-xs transition"
              >
                DECLINE
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
