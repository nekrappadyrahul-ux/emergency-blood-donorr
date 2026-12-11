import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Droplet,
  Heart,
  MapPin,
  Power,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import {
  computeDonorBadges,
  formatRelativeTime,
  getDaysRemainingUntilEligible,
  getNextEligibleDate,
  isDonorCompatible,
  isDonorEligible,
} from '../../data/compatibility';
import { KARNATAKA_CITIES } from '../../data/locations';
import { BloodRequest, UrgencyLevel } from '../../types';
import { BloodMap } from '../Map/BloodMap';
import { CountUpNumber, SkeletonCard, SuccessBloodDropModal } from '../common/UiPrimitives';
import { ProfilePanel } from '../common/ProfilePanel';
import { DonorRequestDetailModal } from './DonorRequestDetailModal';

interface DonorViewProps {
  onRequestLogout: () => void;
}

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  Critical: 0,
  Urgent: 1,
  Normal: 2,
};

export const DonorView: React.FC<DonorViewProps> = ({ onRequestLogout }) => {
  const {
    isLoading,
    isMutating,
    activeTab,
    currentDonor,
    toggleDonorAvailability,
    requests,
    donations,
    liveEvents,
    startLiveDonation,
    updateRequestStatus,
  } = useBloodConnect();

  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(null);
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [liveCity, setLiveCity] = useState(currentDonor.city || 'Bengaluru');
  const [successInfo, setSuccessInfo] = useState<{ title: string; subtitle: string } | null>(null);

  const eligible = isDonorEligible(currentDonor.lastDonationDate);
  const daysLeft = getDaysRemainingUntilEligible(currentDonor.lastDonationDate);
  const nextEligible = getNextEligibleDate(currentDonor.lastDonationDate);
  const badges = computeDonorBadges(currentDonor.totalDonations);
  const livesImpacted = currentDonor.totalDonations * 3;

  const compatibleRequests = useMemo(
    () =>
      requests
        .filter(
          (r) =>
            r.status !== 'completed' &&
            r.status !== 'cancelled' &&
            isDonorCompatible(currentDonor.bloodGroup, r.bloodGroup)
        )
        .sort((a, b) => {
          const uDiff = URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency];
          if (uDiff !== 0) return uDiff;
          return a.distanceKm - b.distanceKm;
        }),
    [currentDonor.bloodGroup, requests]
  );

  const donatingNowList = useMemo(
    () => liveEvents.filter((e) => e.type === 'donating_now').slice(0, 6),
    [liveEvents]
  );

  const myHistory = useMemo(
    () =>
      donations.filter(
        (d) =>
          d.donorId === currentDonor.userId ||
          d.donorName.toLowerCase() === currentDonor.name.toLowerCase()
      ),
    [currentDonor.name, currentDonor.userId, donations]
  );

  const handleStartLiveDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    await startLiveDonation(liveCity);
    setLiveModalOpen(false);
    setSuccessInfo({
      title: `Live Donation Active in ${liveCity}`,
      subtitle: 'Your pulsing marker is now visible across Patient, Donor & Hospital maps.',
    });
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {activeTab === 'map' && (
        <BloodMap mode="donor" onAcceptRequest={(req) => setSelectedRequest(req)} />
      )}

      {activeTab === 'profile' && <ProfilePanel onRequestLogout={onRequestLogout} />}

      {activeTab === 'activity' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h2 className="text-base font-black flex items-center gap-2 mb-3">
              <Award className="w-5 h-5 text-amber-500" />
              Donor Badges &amp; Milestones
            </h2>
            <div className="flex flex-wrap gap-2">
              {['First Donation', 'Life Saver', '5x Hero', 'Karnataka Champion'].map((badge) => {
                const earned = badges.includes(badge);
                return (
                  <span
                    key={badge}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
                      earned
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    {earned ? '🏅 ' : '🔒 '}
                    {badge}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h3 className="text-base font-black mb-3">Donation History</h3>
            {myHistory.length === 0 && donations.length === 0 ? (
              <p className="text-xs text-slate-500">No donations recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {(myHistory.length > 0 ? myHistory : donations.slice(0, 8)).map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-extrabold">
                        {d.donorName} ({d.bloodGroup}) • {d.units} unit
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {d.hospitalName} ({d.city})
                        {d.onBehalfOfPatientName
                          ? ` • On behalf of ${d.onBehalfOfPatientName}`
                          : ''}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {formatRelativeTime(d.donatedAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'home' && (
        <>
          {/* Donor Hero & Impact Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5 sm:p-6 shadow-xs bc-card-hover flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-black">
                      Welcome, {currentDonor.name}
                    </h1>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {currentDonor.city} • Blood Group{' '}
                    <strong className="text-rose-600">{currentDonor.bloodGroup}</strong>
                  </p>
                </div>
                <span className="text-2xl font-black font-mono text-rose-600 px-3 py-1.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900">
                  {currentDonor.bloodGroup}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void toggleDonorAvailability(!currentDonor.available)}
                  className={`min-h-[48px] px-4 rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                    currentDonor.available
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Power className="w-4 h-4" />
                  {currentDonor.available ? 'Available to Donate (ON)' : 'Not Available (OFF)'}
                </button>

                <button
                  type="button"
                  onClick={() => setLiveModalOpen(true)}
                  className="min-h-[48px] px-4 rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md bc-red-glow cursor-pointer"
                >
                  <Radio className="w-4 h-4 animate-pulse" />
                  I&apos;m Donating Now
                </button>
              </div>
            </div>

            {/* Eligibility & Count-up Impact */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Donations</span>
                  <Droplet className="w-4 h-4 text-rose-600 fill-rose-600" />
                </div>
                <p className="text-3xl font-black text-slate-900 dark:text-white mt-2">
                  <CountUpNumber value={currentDonor.totalDonations} />
                </p>
                <p className="text-[11px] text-emerald-600 font-bold mt-1">
                  <CountUpNumber value={livesImpacted} /> lives impacted
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>90-Day Rule</span>
                  <Calendar className="w-4 h-4 text-sky-600" />
                </div>
                <p
                  className={`text-sm font-black mt-2 ${
                    eligible ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {eligible ? 'Eligible Now' : `${daysLeft} days left`}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Next: {nextEligible}</p>
              </div>
            </div>
          </div>

          {/* Compatible Requests Feed + Live Donating Now Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black">
                    Compatible Requests for {currentDonor.bloodGroup}
                  </h2>
                  <p className="text-xs text-slate-500">Sorted by urgency then distance</p>
                </div>
                <span className="text-xs font-bold text-rose-600">
                  {compatibleRequests.length} active
                </span>
              </div>

              {compatibleRequests.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No open compatible requests right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {compatibleRequests.map((req) => {
                    const isCritical = req.urgency === 'Critical';
                    const acceptedByMe = req.matchedDonorId === currentDonor.userId;
                    return (
                      <div
                        key={req.id}
                        className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 ${
                          isCritical
                            ? 'border-rose-400 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/25'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                                  isCritical
                                    ? 'bg-rose-600 text-white animate-pulse'
                                    : req.urgency === 'Urgent'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                                }`}
                              >
                                {req.urgency}
                              </span>
                              <span className="text-xs font-mono font-bold text-slate-500">
                                {req.requestIdDisplay}
                              </span>
                              <span className="text-xs font-black text-rose-600">
                                {req.units}u {req.bloodGroup}
                              </span>
                            </div>
                            <p className="text-sm font-extrabold">
                              {req.hospitalName} ({req.city})
                            </p>
                            <p className="text-xs text-slate-500 flex items-center gap-3">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" />
                                {req.distanceKm} km away
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {formatRelativeTime(req.createdAt)}
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {req.status === 'requested' ? (
                              <button
                                type="button"
                                onClick={() => setSelectedRequest(req)}
                                className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                              >
                                I&apos;ll Donate
                              </button>
                            ) : acceptedByMe && req.status === 'request_approved' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateRequestStatus(req.id, 'on_the_way')
                                }
                                className="min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold cursor-pointer"
                              >
                                Mark On The Way
                              </button>
                            ) : (
                              <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold capitalize flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                {req.status.replace(/_/g, ' ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Donating Now Live Feed */}
            <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-600 fill-rose-600 animate-bc-heartbeat" />
                  Donating Now
                </h2>
                <span className="text-[11px] font-bold text-rose-600">LIVE</span>
              </div>
              <div className="space-y-2.5">
                {donatingNowList.map((evt) => (
                  <div
                    key={evt.id}
                    className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-3"
                  >
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span>{evt.donorName || evt.title}</span>
                      <span className="text-rose-600 font-mono">{evt.bloodGroup}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {evt.hospitalName} • {evt.city}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {formatRelativeTime(evt.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* I'm Donating Now Modal */}
      {liveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleStartLiveDonation}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-black">Broadcast Live Donation</h3>
            <p className="text-xs text-slate-500">
              Select your city so patients &amp; hospitals see your live pulsing marker on the map.
            </p>
            <select
              value={liveCity}
              onChange={(e) => setLiveCity(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-bold"
            >
              {KARNATAKA_CITIES.map((c) => (
                <option key={c.city} value={c.city}>
                  {c.city}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLiveModalOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isMutating}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                {isMutating ? 'Starting...' : 'Go Live Now'}
              </button>
            </div>
          </form>
        </div>
      )}

      <DonorRequestDetailModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onAccepted={(req) => {
          setSuccessInfo({
            title: `Matched to ${req.requestIdDisplay}!`,
            subtitle: `Connecting line drawn on map and patient timeline updated for ${req.hospitalName}.`,
          });
        }}
      />

      <SuccessBloodDropModal
        open={Boolean(successInfo)}
        title={successInfo?.title || ''}
        subtitle={successInfo?.subtitle || ''}
        onClose={() => setSuccessInfo(null)}
      />
    </div>
  );
};
