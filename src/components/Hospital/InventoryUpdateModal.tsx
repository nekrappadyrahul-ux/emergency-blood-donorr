import React, { useEffect, useState } from 'react';
import { Building2, Megaphone, X } from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { ALL_BLOOD_GROUPS } from '../../data/compatibility';
import { BloodGroup } from '../../types';

interface InventoryUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultGroup?: BloodGroup;
}

export const InventoryUpdateModal: React.FC<InventoryUpdateModalProps> = ({
  isOpen,
  onClose,
  defaultGroup = 'O+',
}) => {
  const { currentHospital, inventories, updateHospitalInventory, isMutating } = useBloodConnect();
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(defaultGroup);
  const [units, setUnits] = useState<number>(4);
  const [broadcast, setBroadcast] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen) return;
    setBloodGroup(defaultGroup);
    const existing = inventories.find(
      (i) => i.hospitalId === currentHospital.id && i.bloodGroup === defaultGroup
    );
    setUnits(existing?.units ?? 0);
  }, [currentHospital.id, defaultGroup, inventories, isOpen]);

  if (!isOpen) return null;

  const handleGroupChange = (g: BloodGroup) => {
    setBloodGroup(g);
    const existing = inventories.find(
      (i) => i.hospitalId === currentHospital.id && i.bloodGroup === g
    );
    setUnits(existing?.units ?? 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateHospitalInventory(currentHospital.id, bloodGroup, units, 'Red Blood Cells', broadcast);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-sky-600" />
            <h3 className="text-sm font-black">Update Stock &amp; Broadcast</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Blood Group
            </label>
            <select
              value={bloodGroup}
              onChange={(e) => handleGroupChange(e.target.value as BloodGroup)}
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
              Available Units
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUnits((u) => Math.max(0, u - 1))}
                className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 font-black text-lg cursor-pointer"
              >
                -
              </button>
              <input
                type="number"
                min={0}
                value={units}
                onChange={(e) => setUnits(Math.max(0, Number(e.target.value)))}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center text-lg font-black"
              />
              <button
                type="button"
                onClick={() => setUnits((u) => u + 1)}
                className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 font-black text-lg cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={broadcast}
              onChange={(e) => setBroadcast(e.target.checked)}
              className="w-4 h-4 accent-rose-600"
            />
            Send live notification (“We have blood available”)
          </label>

          <button
            type="submit"
            disabled={isMutating}
            className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
            {isMutating ? 'Saving...' : 'Save & Sync Live'}
          </button>
        </form>
      </div>
    </div>
  );
};
