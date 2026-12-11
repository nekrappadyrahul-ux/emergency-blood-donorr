import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Building2,
  Droplet,
  HeartHandshake,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import {
  ALL_BLOOD_GROUPS,
  formatRelativeTime,
  getCompatibleDonorGroups,
  isDonorCompatible,
  maskPhone,
} from '../../data/compatibility';
import { BloodGroup } from '../../types';
import { BloodMap } from '../Map/BloodMap';
import { CountUpNumber, SkeletonCard, SuccessBloodDropModal } from '../common/UiPrimitives';
import { ProfilePanel } from '../common/ProfilePanel';
import { EmergencyRequestModal } from './EmergencyRequestModal';
import { RequestTracker } from './RequestTracker';

interface PatientViewProps {
  onRequestLogout: () => void;
}

export const PatientView: React.FC<PatientViewProps> = ({ onRequestLogout }) => {
  const {
    isLoading,
    activeTab,
    setActiveTab,
    currentUser,
    hospitals,
    inventories,
    donors,
    requests,
    donations,
      currentDonor,
      toggleDonorAvailability,
      acceptRequestAsDonor,
      isMutating,
  } = useBloodConnect();

  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>(
    currentUser?.bloodGroup || 'O+'
  );
  const [compatGroup, setCompatGroup] = useState<BloodGroup>(currentUser?.bloodGroup || 'O+');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestDefaultHospital, setRequestDefaultHospital] = useState<string | undefined>(undefined);
  const [successInfo, setSuccessInfo] = useState<{ title: string; subtitle: string } | null>(null);

  const compatibleDonorGroups = useMemo(
    () => getCompatibleDonorGroups(compatGroup),
    [compatGroup]
  );

  const groupSummaries = useMemo(
    () =>
      ALL_BLOOD_GROUPS.map((g) => {
        const unitsAvailable = inventories
          .filter((i) => i.bloodGroup === g)
          .reduce((sum, i) => sum + i.units, 0);
        const donorsCount = donors.filter(
          (d) => d.available && isDonorCompatible(d.bloodGroup, g)
        ).length;
        const exactDonorsCount = donors.filter((d) => d.available && d.bloodGroup === g).length;
        return { group: g, unitsAvailable, donorsCount, exactDonorsCount };
      }),
    [donors, inventories]
  );

  const hospitalsForSelectedGroup = useMemo(
    () =>
      hospitals
        .map((h) => {
          const item = inventories.find(
            (i) => i.hospitalId === h.id && i.bloodGroup === selectedGroup
          );
          return {
            hospital: h,
            units: item?.units ?? 0,
            updatedAt: item?.updatedAt ?? new Date().toISOString(),
          };
        })
        .sort((a, b) => b.units - a.units),
    [hospitals, inventories, selectedGroup]
  );

  const donorsForSelectedGroup = useMemo(
    () =>
      donors
        .filter((d) => d.available && isDonorCompatible(d.bloodGroup, selectedGroup))
        .sort((a, b) => a.distanceKm - b.distanceKm),
    [donors, selectedGroup]
  );

  const activeRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status !== 'completed' &&
          r.status !== 'cancelled' &&
          (r.patientId === currentUser?.id || r.patientName === currentUser?.name)
      ),
    [requests, currentUser]
  );

  const compatibleRequests = useMemo(
    () =>
      requests
        .filter(
          (r) =>
            r.status !== 'completed' &&
            r.status !== 'cancelled' &&
            currentDonor.available &&
            isDonorCompatible(currentDonor.bloodGroup, r.bloodGroup)
        )
        .slice(0, 4),
    [requests, currentDonor.available, currentDonor.bloodGroup]
  );

  const totalNearbyUnits = useMemo(
    () => inventories.reduce((sum, i) => sum + i.units, 0),
    [inventories]
  );

  const openRequestModal = (hospId?: string, group?: BloodGroup) => {
    if (group) setSelectedGroup(group);
    setRequestDefaultHospital(hospId);
    setRequestModalOpen(true);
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
        <BloodMap
          mode="patient"
          onRequestFromHospital={(hospId, grp) => openRequestModal(hospId, grp)}
        />
      )}

      {activeTab === 'activity' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black">Request Tracking &amp; Activity</h2>
              <p className="text-xs text-slate-500">
                Real-time 5-stage progress &amp; donations registered on your behalf
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleDonorAvailability(!currentDonor.available)}
              disabled={isMutating}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4" />
              {currentDonor.available ? 'Pause Donation Availability' : 'Available to Donate'}
            </button>
          </div>
          <RequestTracker />
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-black mb-3">Recent Network &amp; Replacement Donations</h3>
            <div className="space-y-2.5">
              {donations.slice(0, 6).map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-extrabold">
                      {d.donorName} ({d.bloodGroup}) • {d.units}u
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {d.hospitalName} ({d.city})
                      {d.onBehalfOfPatientName ? ` • On behalf of ${d.onBehalfOfPatientName}` : ''}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {formatRelativeTime(d.donatedAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && <ProfilePanel onRequestLogout={onRequestLogout} />}

      {activeTab === 'home' && (
        <>
          {/* Hero Greeting + Actions */}
          <div className="rounded-2xl bg-gradient-to-br from-[#8A0303] via-[#8A0303] to-[#4A0006] text-white p-6 shadow-lg bc-red-glow flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-100">
                Patient Dashboard • {currentUser?.city || 'Karnataka'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                Hello, {currentUser?.name || 'Patient'}
              </h1>
              <p className="text-xs sm:text-sm text-rose-100 max-w-xl">
                Check real-time hospital blood availability across Karnataka, match compatible
                donors, or broadcast an emergency request immediately.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => openRequestModal()}
                className="min-h-[48px] px-5 rounded-xl bg-white text-[#8A0303] hover:bg-rose-50 font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition hover:-translate-y-0.5"
              >
                <Plus className="w-4 h-4" />
                Request Blood
              </button>
              <button
                type="button"
                onClick={() => void toggleDonorAvailability(!currentDonor.available)}
                disabled={isMutating}
                className="min-h-[48px] px-4 rounded-xl bg-rose-800/70 hover:bg-rose-800 border border-rose-400/40 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4" />
                {currentDonor.available ? 'Pause Donating' : 'Become a Donor'}
              </button>
            </div>
          </div>

          {/* Unified Donation & Request Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <motion.button
              type="button"
              whileHover={{ y: -4, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => void toggleDonorAvailability(!currentDonor.available)}
              disabled={isMutating}
              className={`relative overflow-hidden min-h-[132px] rounded-2xl p-5 text-left border shadow-sm transition cursor-pointer disabled:opacity-60 ${
                currentDonor.available
                  ? 'bg-emerald-50 border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-800'
                  : 'bg-white border-slate-200 dark:bg-[#0F0F0F] dark:border-[#2A0A0D]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Donate Blood
                  </p>
                  <h2 className="mt-1 text-xl font-black">
                    {currentDonor.available ? 'You are available' : 'Become available'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#9A9A9A]">
                    Use this account to respond to compatible requests.
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center bc-red-glow">
                  <Droplet className="w-6 h-6 fill-white animate-bc-heartbeat" />
                </div>
              </div>
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold bg-white/70 dark:bg-black/40">
                <span className={`w-2 h-2 rounded-full ${currentDonor.available ? 'bg-emerald-500' : 'bg-slate-400'} animate-pulse`} />
                {currentDonor.available ? 'Availability ON' : 'Availability OFF'}
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -4, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => openRequestModal()}
              className="relative overflow-hidden min-h-[132px] rounded-2xl p-5 text-left border border-rose-300 bg-gradient-to-br from-[#8A0303] to-[#4A0006] text-white shadow-lg bc-red-glow cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-rose-100">
                    Request Blood
                  </p>
                  <h2 className="mt-1 text-xl font-black">Request for yourself or a family member</h2>
                  <p className="mt-1 text-xs text-rose-100">
                    Linked securely to this unified account.
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
                  <Activity className="w-6 h-6 animate-pulse" />
                </div>
              </div>
            </motion.button>
          </div>

          {compatibleRequests.length > 0 && currentDonor.available && (
            <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-black">Compatible Blood Requests</h2>
                  <p className="text-xs text-slate-500">Requests you can respond to with this account.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {compatibleRequests.map((request) => (
                  <div key={request.id} className="rounded-xl border border-slate-200 dark:border-[#2A0A0D] p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold">{request.patientName} • {request.bloodGroup}</p>
                      <p className="text-[11px] text-slate-500">{request.hospitalName} • {request.urgency}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => void acceptRequestAsDonor(request.id, request.hospitalId, 'Immediate (Within 30 mins)')}
                      className="min-h-[44px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      I&apos;ll Donate
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Summary Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-4 shadow-xs bc-card-hover">
              <p className="text-xs font-bold text-slate-500 dark:text-[#9A9A9A]">Units Nearby</p>
              <p className="text-2xl font-black text-[#8A0303] dark:text-[#A4161A] mt-1">
                <CountUpNumber value={totalNearbyUnits} />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Across {hospitals.length} hospitals</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
              <p className="text-xs font-bold text-slate-500">Available Donors</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                <CountUpNumber value={donors.filter((d) => d.available).length} />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Verified in Karnataka</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
              <p className="text-xs font-bold text-slate-500">Active Requests</p>
              <p className="text-2xl font-black text-amber-600 mt-1">
                <CountUpNumber value={activeRequests.length} />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Live tracking enabled</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs text-left hover:border-rose-300 transition cursor-pointer"
            >
              <p className="text-xs font-bold text-slate-500">Live Network Map</p>
              <p className="text-sm font-black text-slate-900 dark:text-white mt-2 flex items-center gap-1.5">
                Open Map <ArrowRight className="w-4 h-4 text-rose-600" />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Hospitals, donors &amp; live drives</p>
            </button>
          </div>

          {/* Active Request Live Preview */}
          {activeRequests[0] && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold">
                      {activeRequests[0].requestIdDisplay}
                    </span>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                      {activeRequests[0].status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold mt-0.5">
                    {activeRequests[0].units}u {activeRequests[0].bloodGroup} at{' '}
                    {activeRequests[0].hospitalName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('activity')}
                className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Track Timeline
              </button>
            </div>
          )}

          {/* 8 Blood Groups Grid + Compatibility Helper */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black">Blood Types Availability</h2>
                  <p className="text-xs text-slate-500">
                    Tap any group to view hospital stock &amp; compatible donors
                  </p>
                </div>
                <span className="text-xs font-bold text-rose-600">Selected: {selectedGroup}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {groupSummaries.map((item) => {
                  const active = selectedGroup === item.group;
                  return (
                    <button
                      key={item.group}
                      type="button"
                      onClick={() => setSelectedGroup(item.group)}
                      className={`min-h-[96px] rounded-2xl p-3.5 text-left border transition cursor-pointer hover:-translate-y-0.5 ${
                        active
                          ? 'border-rose-600 bg-rose-50/70 dark:bg-rose-950/40 ring-2 ring-rose-500/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-black text-rose-600 font-mono">
                          {item.group}
                        </span>
                        <Droplet className="w-4 h-4 text-rose-500 fill-rose-500" />
                      </div>
                      <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100 mt-2">
                        {item.unitsAvailable} units nearby
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.donorsCount} compatible donors
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compatibility Helper */}
            <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-black flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Compatibility Helper
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select patient blood group to highlight safe ABO/Rh donors
                </p>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {ALL_BLOOD_GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setCompatGroup(g)}
                    className={`min-h-[40px] rounded-xl text-xs font-black border cursor-pointer ${
                      compatGroup === g
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-rose-600 dark:border-rose-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-3.5">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-2">
                  Patient ({compatGroup}) can safely receive from:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {compatibleDonorGroups.map((cg) => (
                    <span
                      key={cg}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 text-xs font-black text-emerald-700 dark:text-emerald-300"
                    >
                      {cg}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Drilldown for Selected Blood Group: Hospitals + Compatible Donors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Hospitals with stock */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  Hospitals with {selectedGroup} Stock
                </h3>
                <span className="text-xs text-slate-500">{hospitalsForSelectedGroup.length} centers</span>
              </div>
              <div className="space-y-2.5">
                {hospitalsForSelectedGroup.map(({ hospital, units, updatedAt }) => (
                  <div
                    key={hospital.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold truncate">{hospital.name}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        {hospital.city} • {hospital.distanceKm ?? 3.0} km •{' '}
                        {formatRelativeTime(updatedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                          units >= 4
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : units > 0
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {units}u
                      </span>
                      <button
                        type="button"
                        onClick={() => openRequestModal(hospital.id, selectedGroup)}
                        className="min-h-[38px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Request
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Available Donors */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Compatible Available Donors ({selectedGroup})
                </h3>
                <span className="text-xs text-slate-500">{donorsForSelectedGroup.length} available</span>
              </div>
              {donorsForSelectedGroup.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No available donors for {selectedGroup} right now. Submit an emergency request to
                  alert nearby donors.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {donorsForSelectedGroup.map((d) => (
                    <div
                      key={d.userId}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-extrabold truncate">{d.name}</p>
                          <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[11px] font-black">
                            {d.bloodGroup}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {d.city} ({d.distanceKm} km) • Last donated:{' '}
                          {d.lastDonationDate || 'Never'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" />
                          {maskPhone(d.phone)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openRequestModal(hospitals[0]?.id, selectedGroup)}
                        className="min-h-[38px] px-3 rounded-xl bg-slate-900 dark:bg-rose-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <EmergencyRequestModal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        defaultBloodGroup={selectedGroup}
        defaultHospitalId={requestDefaultHospital}
        onCreated={(idDisplay) => {
          setSuccessInfo({
            title: `Request ${idDisplay} Broadcasted`,
            subtitle:
              'Compatible donors, hospital portal, map & notifications updated in real time.',
          });
        }}
      />

      <SuccessBloodDropModal
        open={Boolean(successInfo)}
        title={successInfo?.title || ''}
        subtitle={successInfo?.subtitle || ''}
        onClose={() => {
          setSuccessInfo(null);
          setActiveTab('activity');
        }}
      />
    </div>
  );
};
