import React, { useState } from 'react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { BloodComponent, BloodGroup } from '../../types';
import {
  ALL_BLOOD_GROUPS,
  formatRelativeTime,
  requiresHospitalConfirmation,
} from '../../data/compatibility';
import { AREA_PRESETS } from '../../data/locations';
import {
  Building2,
  CheckCheck,
  CheckCircle2,
  Clock,
  Lock,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { EmailOtpAuthCard } from '../Auth/EmailOtpAuth';
import { InventoryUpdateModal } from './InventoryUpdateModal';

export const HospitalView: React.FC = () => {
  const {
    session,
    myHospital,
    registerHospitalProfile,
    inventories,
    requests,
    confirmRequestAsHospital,
    fulfillRequest,
    refreshData,
  } = useBloodConnect();

  const [selectedComponent, setSelectedComponent] =
    useState<BloodComponent>('Red Blood Cells');
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState<boolean>(false);
  const [selectedGroupForUpdate, setSelectedGroupForUpdate] =
    useState<BloodGroup>('O+');
  const [busyReqId, setBusyReqId] = useState<string | null>(null);
  const [hospitalError, setHospitalError] = useState<string | null>(null);

  // Registration state
  const [hospName, setHospName] = useState('');
  const [hospAddress, setHospAddress] = useState('');
  const [hospCity, setHospCity] = useState('Sullia');
  const [hospPhone, setHospPhone] = useState('');
  const [hospLat, setHospLat] = useState(AREA_PRESETS[0].latitude);
  const [hospLon, setHospLon] = useState(AREA_PRESETS[0].longitude);
  const [registering, setRegistering] = useState(false);

  if (!session) {
    return (
      <EmailOtpAuthCard
        defaultRole="hospital"
        title="Hospital Blood Bank Portal"
        subtitle="Sign in with Email OTP to register your hospital. Manual verification in Supabase is required before managing inventory or requests."
      />
    );
  }

  const handleRegisterHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    setHospitalError(null);
    setRegistering(true);
    try {
      await registerHospitalProfile({
        name: hospName,
        address: hospAddress,
        city: hospCity,
        phone: hospPhone,
        latitude: hospLat,
        longitude: hospLon,
      });
    } catch (err) {
      setHospitalError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setRegistering(false);
    }
  };

  if (!myHospital) {
    return (
      <div className="w-full max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-6">
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600">
            Blood Bank Onboarding
          </span>
          <h2 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
            Register Hospital / Blood Center
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            After registering, an administrator must manually set <code className="font-mono">verified = true</code> in Supabase before stock updates or request fulfillment are enabled.
          </p>
        </div>

        {hospitalError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {hospitalError}
          </div>
        )}

        <form onSubmit={handleRegisterHospital} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Hospital / Blood Bank Name *
            </label>
            <input
              type="text"
              required
              value={hospName}
              onChange={(e) => setHospName(e.target.value)}
              placeholder="e.g. KVG Medical College Blood Bank"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Exact Street Address *
            </label>
            <input
              type="text"
              required
              value={hospAddress}
              onChange={(e) => setHospAddress(e.target.value)}
              placeholder="e.g. Kurunjibag, Sullia, Dakshina Kannada"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                City / Town *
              </label>
              <input
                type="text"
                required
                value={hospCity}
                onChange={(e) => setHospCity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                24x7 Blood Bank Phone *
              </label>
              <input
                type="tel"
                required
                value={hospPhone}
                onChange={(e) => setHospPhone(e.target.value)}
                placeholder="+91 8257 232001"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="0.0001"
                required
                value={hospLat}
                onChange={(e) => setHospLat(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="0.0001"
                required
                value={hospLon}
                onChange={(e) => setHospLon(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={registering}
            className="w-full py-3.5 bg-purple-700 hover:bg-purple-800 text-white font-black rounded-xl text-sm shadow-md transition disabled:opacity-50"
          >
            {registering ? 'Submitting...' : 'Submit Hospital for Verification'}
          </button>
        </form>
      </div>
    );
  }

  // Gate: Manual Verification in Supabase required!
  if (!myHospital.verified) {
    return (
      <div className="w-full max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-amber-300 dark:border-amber-900 shadow-md p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
              Pending Manual Verification
            </span>
            <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              {myHospital.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {myHospital.address} • {myHospital.phone}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
          <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Hospital actions are locked by Supabase RLS until verified.
          </p>
          <p className="text-slate-500">
            To verify this blood bank in your Supabase Dashboard SQL Editor, run:
          </p>
          <pre className="p-2.5 rounded-xl bg-slate-900 text-emerald-400 text-[11px] overflow-x-auto font-mono">
            {`update public.hospitals set verified = true where id = '${myHospital.id}';`}
          </pre>
        </div>

        <button
          type="button"
          onClick={() => refreshData()}
          className="w-full py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Check Verification Status
        </button>
      </div>
    );
  }

  const bloodGroups: BloodGroup[] = ALL_BLOOD_GROUPS;
  const hospitalInventoryMap = {} as Record<BloodGroup, { units: number; updatedAt: string }>;

  bloodGroups.forEach((g) => {
    const item = inventories.find(
      (i) =>
        i.hospitalId === myHospital.id &&
        i.bloodGroup === g &&
        i.component === selectedComponent
    );
    hospitalInventoryMap[g] = {
      units: item ? item.units : 0,
      updatedAt: item ? item.updatedAt : new Date().toISOString(),
    };
  });

  const activeRequests = requests.filter(
    (r) => r.hospitalId === myHospital.id && r.status !== 'cancelled'
  );

  const openUpdateForGroup = (g: BloodGroup) => {
    setSelectedGroupForUpdate(g);
    setIsUpdateModalOpen(true);
  };

  const handleConfirm = async (reqId: string) => {
    setHospitalError(null);
    setBusyReqId(reqId);
    try {
      await confirmRequestAsHospital(reqId);
    } catch (err) {
      setHospitalError(err instanceof Error ? err.message : 'Failed to confirm request');
    } finally {
      setBusyReqId(null);
    }
  };

  const handleFulfill = async (reqId: string) => {
    setHospitalError(null);
    setBusyReqId(reqId);
    try {
      await fulfillRequest(reqId);
    } catch (err) {
      setHospitalError(err instanceof Error ? err.message : 'Failed to fulfill request');
    } finally {
      setBusyReqId(null);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                Verified Blood Center
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-1.5 py-0.2 rounded-sm font-bold">
                Verified
              </span>
            </div>
            <h2 className="text-2xl font-black uppercase text-slate-900 dark:text-white tracking-tight mt-0.5">
              {myHospital.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {myHospital.address} • Hotline: {myHospital.phone}
            </p>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        {hospitalError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {hospitalError}
          </div>
        )}

        {/* Blood Inventory Matrix */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Blood Inventory (Tap any group)
            </h3>
            <select
              value={selectedComponent}
              onChange={(e) => setSelectedComponent(e.target.value as BloodComponent)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-purple-700 dark:text-purple-300 outline-none"
            >
              <option value="Red Blood Cells">Red Blood Cells</option>
              <option value="Whole Blood">Whole Blood</option>
              <option value="Platelets">Platelets</option>
              <option value="Plasma">Plasma</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {bloodGroups.map((group) => {
              const data = hospitalInventoryMap[group];
              const units = data.units;
              const isPlentiful = units >= 5;
              const isAvailable = units > 0;

              return (
                <button
                  key={group}
                  id={`hospital-inv-tile-${group.replace('+', 'pos').replace('-', 'neg')}`}
                  type="button"
                  onClick={() => openUpdateForGroup(group)}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-purple-400 dark:hover:border-purple-600 hover:bg-slate-100 transition text-left flex flex-col justify-between h-24 group relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-black font-mono text-slate-900 dark:text-white">
                      {group}
                    </span>
                    <span className="text-sm">
                      {isPlentiful ? '🟢' : isAvailable ? '🟡' : '🔴'}
                    </span>
                  </div>

                  <div>
                    <div className="text-lg font-black text-slate-900 dark:text-white font-mono">
                      {units} <span className="text-xs font-normal text-slate-500">units</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5 shrink-0" />
                      {formatRelativeTime(data.updatedAt)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4">
            <button
              id="hospital-open-update-inventory-btn"
              onClick={() => setIsUpdateModalOpen(true)}
              className="w-full py-3 px-4 bg-purple-700 hover:bg-purple-800 active:scale-[0.99] text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-md shadow-purple-700/20 flex items-center justify-center gap-2 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>UPDATE {selectedComponent.toUpperCase()} INVENTORY</span>
            </button>
          </div>
        </div>

        {/* Emergency Transfusion Queue */}
        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <span>Emergency Requests</span>
                <span className="text-xs bg-red-600 text-white font-mono font-bold px-2 py-0.5 rounded-full">
                  {activeRequests.length}
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirm reserves (especially Platelets) and mark fulfilled
              </p>
            </div>
          </div>

          {activeRequests.length === 0 ? (
            <div className="p-6 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-60" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                No emergency requests assigned to {myHospital.name}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeRequests.map((req) => {
                const isFulfilled = req.status === 'fulfilled';
                const isConfirmed = req.status === 'confirmation_pending';
                const isDonorMatched = req.status === 'donor_hospital_found';
                const isBusy = busyReqId === req.id;

                return (
                  <div
                    key={req.id}
                    id={`hospital-request-item-${req.id}`}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
                            #{req.requestIdDisplay}
                          </span>
                          <span className="text-xs text-slate-400">
                            {formatRelativeTime(req.createdAt)}
                          </span>
                          <span className="text-[10px] uppercase font-black bg-red-600 text-white px-1.5 py-0.2 rounded-sm">
                            {req.urgency}
                          </span>
                          {requiresHospitalConfirmation(req.component) && (
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-sm">
                              Platelets: Confirm Compatibility
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-xl font-black text-red-600 font-mono">
                            {req.bloodGroup}
                          </span>
                          <span className="text-slate-400 text-xs">•</span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {req.units} {req.units === 1 ? 'Unit' : 'Units'} ({req.component})
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                          Patient: <strong>{req.patientName}</strong> ({req.patientPhone})
                        </p>
                        {req.notes && (
                          <p className="text-[11px] text-slate-400 italic mt-0.5">
                            "{req.notes}"
                          </p>
                        )}
                      </div>

                      <span
                        className={`text-[10px] font-black px-2 py-1 rounded-full uppercase tracking-wider shrink-0 ${
                          isFulfilled
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : isConfirmed
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                            : isDonorMatched
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {req.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {req.matchedDonorName && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs flex items-center justify-between">
                        <span className="text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 font-bold">
                          <UserCheck className="w-3.5 h-3.5" />
                          Donor Responded: {req.matchedDonorName}
                        </span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={`tel:${req.patientPhone}`}
                        className="text-xs text-slate-600 dark:text-slate-300 font-bold hover:text-red-600 flex items-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5" /> Call Patient
                      </a>

                      <div className="flex items-center gap-2">
                        {!isFulfilled && !isConfirmed && (
                          <button
                            id={`hospital-confirm-btn-${req.id}`}
                            disabled={isBusy}
                            onClick={() => handleConfirm(req.id)}
                            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-2xs transition disabled:opacity-50"
                          >
                            {isBusy ? 'Working...' : 'Confirm Reserve'}
                          </button>
                        )}

                        {!isFulfilled && (
                          <button
                            id={`hospital-fulfill-btn-${req.id}`}
                            disabled={isBusy}
                            onClick={() => handleFulfill(req.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-1 disabled:opacity-50"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Dispense & Fulfill</span>
                          </button>
                        )}

                        {isFulfilled && (
                          <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> Fulfilled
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
      </div>

      <InventoryUpdateModal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        initialBloodGroup={selectedGroupForUpdate}
        initialComponent={selectedComponent}
      />
    </div>
  );
};
