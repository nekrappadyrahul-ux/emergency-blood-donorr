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
    hospitals,
    switchHospital,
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

  const hospitalRequests = useMemo(
    () =>
      requests
        .filter((r) => r.status !== 'cancelled')
        .sort((a, b) => (a.hospitalId === currentHospital.id ? -1 : 1) - (b.hospitalId === currentHospital.id ? -1 : 1)),
    [currentHospital.id, requests]
  );

  const scheduledDonors = useMemo(
    () =>
      requests.filter(
        (r) =>
          (r.status === 'donor_matched' || r.status === 'donor_on_the_way') &&
          r.matchedDonorName
      ),
    [requests]
  );

  const todaysDonations = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return donations.filter((d) => d.donatedAt.slice(0, 10) === today);
  }, [donations]);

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
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-950 text-sky-600 flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-600">
                    Hospital Portal
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                    Live Sync Active
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black mt-0.5">{currentHospital.name}</h1>
                <p className="text-xs text-slate-500">
                  {currentHospital.address} • {currentHospital.phone}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Switch hospital"
                value={currentHospital.id}
                onChange={(e) => void switchHospital(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setStockModalGroup('O-');
                  setStockModalOpen(true);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Megaphone className="w-4 h-4" />
                We Have Blood Available
              </button>

              <button
                type="button"
                onClick={() => setUrgentModalOpen(true)}
                className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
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
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                    <p className="text-[11px] font-bold text-slate-500">Incoming Requests</p>
                    <p className="text-2xl font-black text-rose-600 mt-1">
                      <CountUpNumber
                        value={hospitalRequests.filter((r) => r.status !== 'fulfilled').length}
                      />
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                    <p className="text-[11px] font-bold text-slate-500">Scheduled Donors</p>
                    <p className="text-2xl font-black text-emerald-600 mt-1">
                      <CountUpNumber value={scheduledDonors.length} />
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                    <p className="text-[11px] font-bold text-slate-500">Today Donations</p>
                    <p className="text-2xl font-black text-sky-600 mt-1">
                      <CountUpNumber value={todaysDonations.length} />
                    </p>
                  </div>
                </div>

                {/* Mini Stock Bar Chart */}
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-black">Blood Stock Distribution</p>
                    <span className="text-[11px] text-slate-400">Units by group</span>
                  </div>
                  <div className="grid grid-cols-8 gap-2 items-end h-20 pt-2">
                    {hospitalStock.map((s) => {
                      const heightPct = Math.max(10, Math.round((s.units / maxUnits) * 100));
                      const barColor =
                        s.level === 'Critical'
                          ? 'bg-rose-500'
                          : s.level === 'Low'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500';
                      return (
                        <div key={s.group} className="flex flex-col items-center justify-end h-full gap-1">
                          <span className="text-[10px] font-bold">{s.units}</span>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-md h-12 flex items-end overflow-hidden">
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

              {/* 8 Blood-Group Stock Cards with +/- Controls */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-black">Live Blood Stock Matrix</h2>
                    <p className="text-xs text-slate-500">
                      +/- changes sync instantly to Patient grid, Donor view, Map popup &amp; tabs
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {hospitalStock.map((s) => {
                    const barColor =
                      s.level === 'Critical'
                        ? 'bg-rose-600'
                        : s.level === 'Low'
                          ? 'bg-amber-500'
                          : 'bg-emerald-600';
                    const badgeClass =
                      s.level === 'Critical'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : s.level === 'Low'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
                    const fillPct = Math.min(100, Math.round((s.units / 16) * 100));

                    return (
                      <div
                        key={s.group}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xl font-black font-mono text-rose-600">
                            {s.group}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${badgeClass}`}>
                            {s.level}
                          </span>
                        </div>

                        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            disabled={isMutating || s.units <= 0}
                            onClick={() => void handleAdjustStock(s.group, s.units - 1)}
                            aria-label={`Decrease ${s.group}`}
                            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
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
                            <span className="block text-[10px] text-slate-400">units</span>
                          </button>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => void handleAdjustStock(s.group, s.units + 1)}
                            aria-label={`Increase ${s.group}`}
                            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 text-center">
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
            <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h2 className="text-base font-black flex items-center gap-2">
                <Droplet className="w-4 h-4 text-rose-600 fill-rose-600" />
                Blood Requests Queue
              </h2>
              <div className="space-y-3">
                {hospitalRequests.map((req) => {
                  const nextAction: { label: string; status: RequestStatus } | null =
                    req.status === 'requested'
                      ? { label: 'Assign / Match', status: 'donor_matched' }
                      : req.status === 'donor_matched'
                        ? { label: 'Donor On The Way', status: 'donor_on_the_way' }
                        : req.status === 'donor_on_the_way'
                          ? { label: 'Mark Donated', status: 'donated_at_hospital' }
                          : req.status === 'donated_at_hospital'
                            ? { label: 'Mark Fulfilled', status: 'fulfilled' }
                            : null;

                  return (
                    <div
                      key={req.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-bold">
                            {req.requestIdDisplay}
                          </span>
                          <span className="text-xs font-black text-rose-600">
                            {req.units}u {req.bloodGroup}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 dark:bg-slate-800 uppercase">
                            {req.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-sm font-extrabold mt-1">
                          {req.patientName} • {req.hospitalName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {req.matchedDonorName
                            ? `Donor: ${req.matchedDonorName} (${req.scheduledDonationTime || 'Confirmed'})`
                            : 'Awaiting donor match'}
                        </p>
                      </div>
                      {nextAction ? (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void updateRequestStatus(req.id, nextAction.status)}
                          className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-rose-600 hover:opacity-90 text-white text-xs font-bold shrink-0 cursor-pointer"
                        >
                          {nextAction.label}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                          <CheckCircle2 className="w-4 h-4" />
                          Fulfilled
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h2 className="text-base font-black flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                Scheduled Donors
              </h2>
              {scheduledDonors.length === 0 ? (
                <p className="text-xs text-slate-500">No donors en route yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {scheduledDonors.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"
                    >
                      <p className="text-xs font-extrabold">
                        {r.matchedDonorName} ({r.bloodGroup})
                      </p>
                      <p className="text-[11px] text-slate-500">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handlePostUrgentNeed}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-black text-rose-600">Post Urgent Blood Need</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Blood Group</label>
                <select
                  value={urgentGroup}
                  onChange={(e) => setUrgentGroup(e.target.value as BloodGroup)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-black"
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
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-bold"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Message</label>
              <input
                type="text"
                value={urgentNote}
                onChange={(e) => setUrgentNote(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setUrgentModalOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isMutating}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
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
