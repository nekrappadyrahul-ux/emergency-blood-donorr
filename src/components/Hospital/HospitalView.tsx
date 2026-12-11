import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Droplet,
  Megaphone,
  Minus,
  Plus,
  Users,
} from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { ALL_BLOOD_GROUPS, formatRelativeTime } from '../../data/compatibility';
import { BloodGroup, RequestStatus } from '../../types';
import { BloodMap } from '../Map/BloodMap';
import { CountUpNumber, SkeletonCard, SuccessBloodDropModal } from '../common/UiPrimitives';
import { InventoryUpdateModal } from './InventoryUpdateModal';

interface HospitalViewProps {
  onRequestLogout: () => void;
}

export const HospitalView: React.FC<HospitalViewProps> = () => {
  const {
    isLoading,
    isMutating,
    activeTab,
    currentHospital,
    inventories,
    requests,
    donations,
    updateHospitalInventory,
    updateRequestStatus,
    createEmergencyRequest,
  } = useBloodConnect();

  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockModalGroup, setStockModalGroup] = useState<BloodGroup>('O+');
  const [urgentModalOpen, setUrgentModalOpen] = useState(false);
  const [urgentGroup, setUrgentGroup] = useState<BloodGroup>('AB-');
  const [urgentUnits, setUrgentUnits] = useState(3);
  const [urgentNote, setUrgentNote] = useState('Urgent ICU transfusion requirement');
  const [successInfo, setSuccessInfo] = useState<{ title: string; subtitle: string } | null>(null);

  const hospitalStock = useMemo(
    () =>
      ALL_BLOOD_GROUPS.map((g) => {
        const item = inventories.find(
          (i) => i.hospitalId === currentHospital.id && i.bloodGroup === g
        );
        const units = item?.units ?? 0;
        const level = units <= 1 ? 'Critical' : units <= 4 ? 'Low' : 'Good';
        return {
          group: g,
          units,
          updatedAt: item?.updatedAt ?? new Date().toISOString(),
          level,
        };
      }),
    [currentHospital.id, inventories]
  );

  // Scoped strictly to THIS hospital
  const hospitalRequests = useMemo(
    () =>
      requests.filter(
        (r) => r.hospitalId === currentHospital.id && r.status !== 'cancelled'
      ),
    [currentHospital.id, requests]
  );

  const scheduledDonors = useMemo(
    () =>
      hospitalRequests.filter(
        (r) =>
          r.status === 'on_the_way' && r.matchedDonorName
      ),
    [hospitalRequests]
  );

  const todaysDonations = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return donations.filter(
      (d) => d.hospitalId === currentHospital.id && d.donatedAt.slice(0, 10) === today
    );
  }, [currentHospital.id, donations]);

  const maxUnits = Math.max(12, ...hospitalStock.map((s) => s.units));

  const handleAdjustStock = async (group: BloodGroup, nextUnits: number, broadcast = false) => {
    await updateHospitalInventory(
      currentHospital.id,
      group,
      Math.max(0, nextUnits),
      'Red Blood Cells',
      broadcast
    );
  };

  const handlePostUrgentNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    const req = await createEmergencyRequest({
      bloodGroup: urgentGroup,
      units: urgentUnits,
      hospitalId: currentHospital.id,
      urgency: 'Critical',
      patientName: `${currentHospital.name} Emergency`,
      patientPhone: currentHospital.phone,
      requiredByTime: new Date().toISOString().slice(0, 10),
      notes: urgentNote,
      isHospitalUrgentNeed: true,
    });
    setUrgentModalOpen(false);
    setSuccessInfo({
      title: `Urgent Need Posted (${req.requestIdDisplay})`,
      subtitle: `Alerted compatible donors for ${urgentUnits} units ${urgentGroup}.`,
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
      {activeTab === 'map' && <BloodMap mode="hospital" />}

      {(activeTab === 'home' || activeTab === 'activity') && (
        <>
          {/* Hospital Header Bar */}
          <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-[#4A0006] text-[#8A0303] dark:text-[#A4161A] flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#8A0303] dark:text-[#A4161A]">
                    Hospital Portal • {currentHospital.city}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                    Live Sync
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black mt-0.5">{currentHospital.name}</h1>
                <p className="text-xs text-slate-500 dark:text-[#9A9A9A]">
                  {currentHospital.address} • {currentHospital.phone}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setStockModalGroup('O-');
                  setStockModalOpen(true);
                }}
                className="min-h-[44px] px-4 rounded-xl border border-[#8A0303] text-[#8A0303] dark:text-white dark:bg-[#140708] hover:bg-rose-50 dark:hover:bg-[#4A0006]/50 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Megaphone className="w-4 h-4" />
                We Have Blood Available
              </button>

              <button
                type="button"
                onClick={() => setUrgentModalOpen(true)}
                className="min-h-[44px] px-4 rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer bc-red-glow"
              >
                <AlertTriangle className="w-4 h-4" />
                Post Urgent Need
              </button>
            </div>
          </div>

          {activeTab === 'home' && (
            <>
              {/* Metrics + Mini Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-4 shadow-xs bc-card-hover">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-[#9A9A9A]">
                      Incoming Requests
                    </p>
                    <p className="text-2xl font-black text-[#8A0303] dark:text-[#A4161A] mt-1">
                      <CountUpNumber
                        value={hospitalRequests.filter((r) => r.status !== 'completed').length}
                      />
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-4 shadow-xs bc-card-hover">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-[#9A9A9A]">
                      Scheduled Donors
                    </p>
                    <p className="text-2xl font-black text-emerald-600 mt-1">
                      <CountUpNumber value={scheduledDonors.length} />
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-4 shadow-xs bc-card-hover">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-[#9A9A9A]">
                      Today Donations
                    </p>
                    <p className="text-2xl font-black text-sky-600 mt-1">
                      <CountUpNumber value={todaysDonations.length} />
                    </p>
                  </div>
                </div>

                {/* Mini Stock Bar Chart */}
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-black">Blood Stock Distribution</p>
                    <span className="text-[11px] text-slate-400">Units by group</span>
                  </div>
                  <div className="grid grid-cols-8 gap-2 items-end h-20 pt-2">
                    {hospitalStock.map((s) => {
                      const heightPct = Math.max(10, Math.round((s.units / maxUnits) * 100));
                      const barColor =
                        s.level === 'Critical'
                          ? 'bg-[#8A0303]'
                          : s.level === 'Low'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500';
                      return (
                        <div key={s.group} className="flex flex-col items-center justify-end h-full gap-1">
                          <span className="text-[10px] font-bold">{s.units}</span>
                          <div className="w-full bg-slate-100 dark:bg-[#140708] rounded-t-md h-12 flex items-end overflow-hidden">
                            <div
                              className={`w-full rounded-t-md transition-all duration-500 ${barColor}`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-black">{s.group}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 8 Blood-Group Stock Cards with Liquid Fill + Wave Motion */}
              <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-black">Live Blood Stock Matrix</h2>
                  <p className="text-xs text-slate-500 dark:text-[#9A9A9A]">
                    Updates sync instantly to Patient grid, Donor view, and this hospital&apos;s map marker
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {hospitalStock.map((s) => {
                    const fillPct = Math.max(8, Math.min(92, Math.round((s.units / 16) * 100)));
                    const liquidColor =
                      s.level === 'Critical'
                        ? 'rgba(138, 3, 3, 0.22)'
                        : s.level === 'Low'
                          ? 'rgba(217, 119, 6, 0.18)'
                          : 'rgba(5, 150, 105, 0.16)';
                    const badgeClass =
                      s.level === 'Critical'
                        ? 'bg-rose-100 text-[#8A0303] dark:bg-[#4A0006] dark:text-rose-200'
                        : s.level === 'Low'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';

                    return (
                      <div
                        key={s.group}
                        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-[#2A0A0D] p-4 space-y-3 bc-card-hover bg-white dark:bg-[#140708]"
                      >
                        {/* Liquid Fill Wave */}
                        <div
                          className="absolute inset-x-0 bottom-0 pointer-events-none transition-all duration-700 ease-out overflow-hidden"
                          style={{ height: `${fillPct}%`, backgroundColor: liquidColor }}
                        >
                          <svg
                            viewBox="0 0 180 18"
                            preserveAspectRatio="none"
                            className="w-[200%] h-3 -mt-1.5 animate-bc-wave"
                            aria-hidden="true"
                          >
                            <path
                              d="M0 9 Q 22 0 45 9 T 90 9 T 135 9 T 180 9 L 180 18 L 0 18 Z"
                              fill={liquidColor}
                            />
                          </svg>
                        </div>

                        <div className="relative z-10 flex items-center justify-between">
                          <span className="text-xl font-black font-mono text-[#8A0303] dark:text-[#A4161A]">
                            {s.group}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${badgeClass}`}>
                            {s.level}
                          </span>
                        </div>

                        <div className="relative z-10 flex items-center justify-between pt-1">
                          <button
                            type="button"
                            disabled={isMutating || s.units <= 0}
                            onClick={() => void handleAdjustStock(s.group, s.units - 1)}
                            aria-label={`Decrease ${s.group}`}
                            className="min-w-[42px] min-h-[42px] rounded-xl bg-white/90 dark:bg-black/80 border border-slate-200 dark:border-[#2A0A0D] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#140708] cursor-pointer disabled:opacity-40"
                          >
                            <Minus className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setStockModalGroup(s.group);
                              setStockModalOpen(true);
                            }}
                            className="text-center cursor-pointer"
                          >
                            <span className="text-2xl font-black">{s.units}</span>
                            <span className="block text-[10px] text-slate-500 dark:text-[#9A9A9A]">
                              units
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => void handleAdjustStock(s.group, s.units + 1)}
                            aria-label={`Increase ${s.group}`}
                            className="min-w-[42px] min-h-[42px] rounded-xl bg-white/90 dark:bg-black/80 border border-slate-200 dark:border-[#2A0A0D] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#140708] cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="relative z-10 text-[10px] text-slate-500 dark:text-[#9A9A9A] text-center">
                          Updated {formatRelativeTime(s.updatedAt)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Inbound Requests & Scheduled Donors */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5 shadow-xs space-y-3">
              <h2 className="text-base font-black flex items-center gap-2">
                <Droplet className="w-4 h-4 text-[#8A0303] fill-[#8A0303]" />
                Requests for {currentHospital.name}
              </h2>
              {hospitalRequests.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#9A9A9A] py-6 text-center">
                  No active requests for {currentHospital.name} right now.
                </p>
              ) : (
                <div className="space-y-3">
                  {hospitalRequests.map((req) => {
                    const nextAction: { label: string; status: RequestStatus } | null =
                      req.status === 'requested'
                        ? { label: 'Accept Request', status: 'request_approved' }
                        : req.status === 'hospital_notified'
                          ? { label: 'Accept Request', status: 'request_approved' }
                          : req.status === 'request_approved'
                            ? { label: 'Mark On The Way', status: 'on_the_way' }
                            : req.status === 'on_the_way'
                              ? { label: 'Mark Completed', status: 'completed' }
                              : null;

                    return (
                      <div
                        key={req.id}
                        className="rounded-xl border border-slate-200 dark:border-[#2A0A0D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono font-bold">
                              {req.requestIdDisplay}
                            </span>
                            <span className="text-xs font-black text-[#8A0303] dark:text-[#A4161A]">
                              {req.units}u {req.bloodGroup}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 dark:bg-[#140708] uppercase">
                              {req.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold mt-1">{req.patientName}</p>
                          <p className="text-xs text-slate-500 dark:text-[#9A9A9A]">
                            Phone: {req.patientPhone}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-[#9A9A9A]">
                            Blood: {req.bloodGroup} • {req.units} units • {req.notes || 'No additional note'}
                          </p>
                        </div>
                        {nextAction ? (
                          <div className="flex gap-2">
                            {req.status !== 'completed' && req.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() => void updateRequestStatus(req.id, 'cancelled')}
                                className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-[#2A0A0D] text-xs font-bold shrink-0 cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() => void updateRequestStatus(req.id, nextAction.status)}
                              className="min-h-[42px] px-4 rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white text-xs font-bold shrink-0 cursor-pointer"
                            >
                              {nextAction.label}
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#A4161A]">
                            <CheckCircle2 className="w-4 h-4" />
                            Completed
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5 shadow-xs space-y-3">
              <h2 className="text-base font-black flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                Scheduled Donors
              </h2>
              {scheduledDonors.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#9A9A9A]">
                  No donors scheduled for this hospital yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {scheduledDonors.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-slate-200 dark:border-[#2A0A0D] p-3"
                    >
                      <p className="text-xs font-extrabold">
                        {r.matchedDonorName} ({r.bloodGroup})
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#9A9A9A]">
                        For {r.requestIdDisplay} • {r.scheduledDonationTime}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <InventoryUpdateModal
        isOpen={stockModalOpen}
        onClose={() => setStockModalOpen(false)}
        defaultGroup={stockModalGroup}
      />

      {urgentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <form
            onSubmit={handlePostUrgentNeed}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-black text-[#8A0303] dark:text-[#A4161A]">
              Post Urgent Blood Need
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Blood Group</label>
                <select
                  value={urgentGroup}
                  onChange={(e) => setUrgentGroup(e.target.value as BloodGroup)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3 text-sm font-black"
                >
                  {ALL_BLOOD_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Units</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={urgentUnits}
                  onChange={(e) => setUrgentUnits(Math.max(1, Number(e.target.value)))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3 text-sm font-bold"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Message</label>
              <input
                type="text"
                value={urgentNote}
                onChange={(e) => setUrgentNote(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setUrgentModalOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isMutating}
                className="flex-1 min-h-[44px] rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white text-xs font-extrabold cursor-pointer"
              >
                Broadcast Urgent Need
              </button>
            </div>
          </form>
        </div>
      )}

      <SuccessBloodDropModal
        open={Boolean(successInfo)}
        title={successInfo?.title || ''}
        subtitle={successInfo?.subtitle || ''}
        onClose={() => setSuccessInfo(null)}
      />
    </div>
  );
};
