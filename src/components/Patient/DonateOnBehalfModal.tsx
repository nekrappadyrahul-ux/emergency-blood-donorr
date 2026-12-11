import React, { useState } from 'react';
import { HeartHandshake, X } from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { ALL_BLOOD_GROUPS } from '../../data/compatibility';
import { BloodGroup } from '../../types';

interface DonateOnBehalfModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleted?: (donorName: string) => void;
}

export const DonateOnBehalfModal: React.FC<DonateOnBehalfModalProps> = ({
  isOpen,
  onClose,
  onCompleted,
}) => {
  const { hospitals, requests, currentUser, registerExternalDonation, isMutating } =
    useBloodConnect();

  const openRequests = requests.filter(
    (r) => r.status !== 'fulfilled' && r.status !== 'cancelled'
  );

  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(currentUser?.bloodGroup || 'O+');
  const [units, setUnits] = useState(1);
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id || 'hosp-1');
  const [linkedRequestId, setLinkedRequestId] = useState<string>(openRequests[0]?.id || '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (donorName.trim().length < 2) {
      setError('Enter the donor’s full name.');
      return;
    }
    const digits = donorPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Enter a valid 10-digit donor phone number.');
      return;
    }

    await registerExternalDonation({
      donorName: donorName.trim(),
      donorPhone: `+91 ${digits.slice(-10, -5)} ${digits.slice(-5)}`,
      bloodGroup,
      units,
      hospitalId,
      linkedRequestId: linkedRequestId || undefined,
      onBehalfOfPatientName: currentUser?.name || 'Patient',
      note: note.trim() || undefined,
    });
    const savedName = donorName.trim();
    setDonorName('');
    setDonorPhone('');
    setNote('');
    onClose();
    onCompleted?.(savedName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black">Donate / Add a Donor</h3>
              <p className="text-[11px] text-slate-500">
                Registered under the entered donor (family/friend), not your own profile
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
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 p-3 text-xs font-bold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Donor Name
              </label>
              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="e.g. Kiran Shetty (Brother)"
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Donor Phone
              </label>
              <input
                type="tel"
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value)}
                placeholder="10-digit mobile"
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Donor Blood Group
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
                Units Donated
              </label>
              <input
                type="number"
                min={1}
                max={4}
                value={units}
                onChange={(e) => setUnits(Math.max(1, Number(e.target.value)))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Donation Hospital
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
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Link to Open Request (Optional)
            </label>
            <select
              value={linkedRequestId}
              onChange={(e) => setLinkedRequestId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold"
            >
              <option value="">General Replacement Donation (Unlinked)</option>
              {openRequests.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.requestIdDisplay} • {r.patientName} ({r.bloodGroup}, {r.units}u)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Relationship / Note
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Brother donating for surgery replacement"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isMutating}
            className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm cursor-pointer disabled:opacity-60"
          >
            {isMutating ? 'Registering Donation...' : 'Register Donation Under Donor'}
          </button>
        </form>
      </div>
    </div>
  );
};
