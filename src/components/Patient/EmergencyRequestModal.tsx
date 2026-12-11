import React, { useEffect, useState } from 'react';
import { AlertTriangle, Calendar, Droplet, X } from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { ALL_BLOOD_GROUPS } from '../../data/compatibility';
import { BloodComponent, BloodGroup, UrgencyLevel } from '../../types';

interface EmergencyRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultBloodGroup?: BloodGroup;
  defaultHospitalId?: string;
  onCreated?: (requestIdDisplay: string) => void;
}

export const EmergencyRequestModal: React.FC<EmergencyRequestModalProps> = ({
  isOpen,
  onClose,
  defaultBloodGroup = 'O+',
  defaultHospitalId,
  onCreated,
}) => {
  const { hospitals, currentUser, createEmergencyRequest, isMutating } = useBloodConnect();

  const [patientName, setPatientName] = useState(currentUser?.name || '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(currentUser?.bloodGroup || defaultBloodGroup);
  const [component, setComponent] = useState<BloodComponent>('Red Blood Cells');
  const [units, setUnits] = useState(2);
  const [hospitalId, setHospitalId] = useState(defaultHospitalId || hospitals[0]?.id || 'hosp-1');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Urgent');
  const [neededByDate, setNeededByDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPatientName(currentUser?.name || '');
    setBloodGroup(currentUser?.bloodGroup || defaultBloodGroup);
    if (defaultHospitalId) setHospitalId(defaultHospitalId);
  }, [currentUser?.name, defaultBloodGroup, defaultHospitalId, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.name || !currentUser.phone) {
      throw new Error('Complete your patient profile before submitting a request.');
    }
    const created = await createEmergencyRequest({
      patientName: patientName.trim() || currentUser.name,
      patientPhone: currentUser.phone,
      bloodGroup,
      component,
      units,
      hospitalId,
      urgency,
      requiredByTime: neededByDate,
      notes: note.trim() || undefined,
    });
    onClose();
    onCreated?.(created.requestIdDisplay);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center">
              <Droplet className="w-5 h-5 fill-rose-600" />
            </div>
            <div>
              <h3 className="text-base font-black">Request Blood</h3>
              <p className="text-[11px] text-slate-500">
                Broadcasts live to compatible donors, hospital &amp; map
              </p>
            </div>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Patient / Recipient Name
            </label>
            <input
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              required
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Blood Group
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-black text-rose-600"
              >
                {ALL_BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Units
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={units}
                onChange={(e) => setUnits(Math.max(1, Number(e.target.value)))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-bold"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Component
              </label>
              <select
                value={component}
                onChange={(e) => setComponent(e.target.value as BloodComponent)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-bold"
              >
                <option value="Red Blood Cells">Red Blood Cells</option>
                <option value="Whole Blood">Whole Blood</option>
                <option value="Platelets">Platelets</option>
                <option value="Plasma">Plasma</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Hospital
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Urgency
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['Normal', 'Urgent', 'Critical'] as UrgencyLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setUrgency(lvl)}
                    className={`min-h-[42px] rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      urgency === lvl
                        ? lvl === 'Critical'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : lvl === 'Urgent'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Needed By Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="date"
                  value={neededByDate}
                  onChange={(e) => setNeededByDate(e.target.value)}
                  required
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-sm font-semibold"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Note (optional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ward number, surgery timing, or instructions..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <button
            type="submit"
            disabled={isMutating}
            className="w-full min-h-[48px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20 cursor-pointer disabled:opacity-60"
          >
            <AlertTriangle className="w-4 h-4" />
            {isMutating ? 'Submitting Request...' : 'Submit Blood Request'}
          </button>
        </form>
      </div>
    </div>
  );
};
