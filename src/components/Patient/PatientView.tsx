import React, { useMemo, useState } from 'react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { BloodComponent, BloodGroup } from '../../types';
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Crosshair,
  Droplet,
  Info,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import {
  ALL_BLOOD_GROUPS,
  formatRelativeTime,
  getCompatibilityRuleSummary,
  isDonorCompatible,
} from '../../data/compatibility';
import { AREA_PRESETS, resolveAreaCoordinates } from '../../data/locations';
import { BloodMap } from '../Map/BloodMap';
import { EmergencyRequestModal } from './EmergencyRequestModal';
import { RequestTracker } from './RequestTracker';

export const PatientView: React.FC = () => {
  const {
    session,
    authUser,
    signOut,
    setIsAuthModalOpen,
    searchCoords,
    setSearchCoords,
    radiusKm,
    setRadiusKm,
    hospitals,
    inventories,
    publicDonorPins,
    loadingData,
    dataError,
    refreshData,
    createEmergencyRequest,
    activeTrackingRequestId,
  } = useBloodConnect();

  const [selectedBloodGroup, setSelectedBloodGroup] = useState<BloodGroup>('O+');
  const [selectedComponent, setSelectedComponent] =
    useState<BloodComponent>('Red Blood Cells');
  const [unitsNeeded, setUnitsNeeded] = useState<number>(2);
  const [locationInput, setLocationInput] = useState<string>(searchCoords.label);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'both' | 'map' | 'list'>('both');
  const [actionError, setActionError] = useState<string | null>(null);
  const [requestingHospitalId, setRequestingHospitalId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'search' | 'tracking'>('search');
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState<boolean>(false);
  const [targetHospitalForEmergency, setTargetHospitalForEmergency] = useState<
    string | undefined
  >(undefined);

  const compatibilityInfo = useMemo(
    () => getCompatibilityRuleSummary(selectedBloodGroup, selectedComponent),
    [selectedBloodGroup, selectedComponent]
  );

  // Filter verified hospitals within selected radius and sort by distance & available stock
  const availableHospitals = useMemo(() => {
    return hospitals
      .filter((h) => h.verified && (h.distanceKm ?? 0) <= radiusKm)
      .map((hospital) => {
        const inv = inventories.find(
          (i) =>
            i.hospitalId === hospital.id &&
            i.bloodGroup === selectedBloodGroup &&
            i.component === selectedComponent
        );
        return {
          hospital,
          units: inv ? inv.units : 0,
          updatedAt: inv ? inv.updatedAt : new Date().toISOString(),
        };
      })
      .sort((a, b) => (a.hospital.distanceKm ?? 0) - (b.hospital.distanceKm ?? 0));
  }, [hospitals, inventories, radiusKm, selectedBloodGroup, selectedComponent]);

  // Compatible donors returned by privacy-safe RPC (approx coords only, no phone)
  const compatibleDonors = useMemo(() => {
    return publicDonorPins.filter(
      (d) =>
        d.available &&
        d.eligible &&
        d.distanceKm <= radiusKm &&
        isDonorCompatible(d.bloodGroup, selectedBloodGroup, selectedComponent)
    );
  }, [publicDonorPins, radiusKm, selectedBloodGroup, selectedComponent]);

  const handleApplyLocation = () => {
    const coords = resolveAreaCoordinates(locationInput);
    setSearchCoords({
      label: locationInput.trim() || AREA_PRESETS[0].label,
      latitude: coords.latitude,
      longitude: coords.longitude,
    });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setActionError('Geolocation is not supported by your browser. Choose an area preset instead.');
      return;
    }
    setActionError(null);
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const label = 'Current GPS Location';
        setLocationInput(label);
        setSearchCoords({
          label,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setIsLocating(false);
      },
      () => {
        setActionError(
          'Location permission denied. Select Sullia or Mangaluru from the area presets below.'
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleQuickRequestFromHospital = async (hospId: string, hospName: string) => {
    setActionError(null);
    if (!session) {
      setIsAuthModalOpen(true);
      return;
    }

    setRequestingHospitalId(hospId);
    try {
      await createEmergencyRequest({
        bloodGroup: selectedBloodGroup,
        units: unitsNeeded,
        component: selectedComponent,
        hospitalId: hospId,
        urgency: 'ASAP',
        patientName: authUser?.name || 'Patient Attendant',
        patientPhone: authUser?.phone || '+91 98450 00000',
        requiredByTime: 'Immediate (ASAP)',
        location: searchCoords.label,
        latitude: searchCoords.latitude,
        longitude: searchCoords.longitude,
        notes: `Requested directly from live inventory search at ${hospName}.`,
      });
      setActiveTab('tracking');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not create request');
    } finally {
      setRequestingHospitalId(null);
    }
  };

  const openEmergencyModal = (hospitalId?: string) => {
    setActionError(null);
    if (!session) {
      setIsAuthModalOpen(true);
      return;
    }
    setTargetHospitalForEmergency(hospitalId);
    setIsEmergencyModalOpen(true);
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-5">
      {/* Top Patient Bar */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 font-bold flex items-center justify-center text-sm shrink-0">
            {authUser?.name ? authUser.name[0].toUpperCase() : 'P'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {session ? authUser?.name || authUser?.email : 'Guest Patient'}
              </span>
              {session ? (
                <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded-sm shrink-0">
                  OTP Verified
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.2 rounded-sm shrink-0">
                  Read-only
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 truncate block">
              {session ? authUser?.email : 'Sign in with Email OTP to send requests'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs font-bold">
            <button
              id="patient-tab-search"
              onClick={() => setActiveTab('search')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'search'
                  ? 'bg-white dark:bg-slate-700 text-red-600 dark:text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Find Blood
            </button>
            <button
              id="patient-tab-tracking"
              onClick={() => setActiveTab('tracking')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                activeTab === 'tracking'
                  ? 'bg-white dark:bg-slate-700 text-red-600 dark:text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>Track</span>
              {activeTrackingRequestId && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>
          </div>

          {session ? (
            <button
              onClick={() => signOut()}
              title="Sign out"
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <button
              id="patient-signin-trigger-btn"
              onClick={() => setIsAuthModalOpen(true)}
              className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Error Banners */}
      {(dataError || actionError) && (
        <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
          <span>{actionError || dataError}</span>
          <button
            onClick={() => {
              setActionError(null);
              refreshData();
            }}
            className="px-2.5 py-1 bg-white dark:bg-slate-800 rounded-lg font-bold border border-red-200 dark:border-red-800 shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {activeTab === 'tracking' ? (
        <RequestTracker onNewSearch={() => setActiveTab('search')} />
      ) : (
        <div className="space-y-5">
          {/* Home Search Card */}
          <div
            id="patient-search-card"
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  Find Blood
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live hospital stock & privacy-protected compatible donors nearby
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-950 text-red-600 flex items-center justify-center">
                <Droplet className="w-4 h-4 fill-current" />
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {/* Blood Group Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Blood Group
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {ALL_BLOOD_GROUPS.map((group) => (
                    <button
                      key={group}
                      id={`blood-group-btn-${group.replace('+', 'pos').replace('-', 'neg')}`}
                      type="button"
                      onClick={() => setSelectedBloodGroup(group)}
                      className={`py-2.5 rounded-xl font-black text-sm transition-all flex items-center justify-center ${
                        selectedBloodGroup === group
                          ? 'bg-red-600 text-white shadow-md shadow-red-500/25 ring-2 ring-red-600 ring-offset-2 dark:ring-offset-slate-900'
                          : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              </div>

              {/* Component & Units */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Component
                  </label>
                  <select
                    id="patient-component-select"
                    value={selectedComponent}
                    onChange={(e) => setSelectedComponent(e.target.value as BloodComponent)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="Red Blood Cells">Red Blood Cells</option>
                    <option value="Whole Blood">Whole Blood</option>
                    <option value="Platelets">Platelets (Hospital Confirms)</option>
                    <option value="Plasma">Plasma (Reverse ABO)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Units Needed
                  </label>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setUnitsNeeded(Math.max(1, unitsNeeded - 1))}
                      className="w-10 h-10 rounded-l-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 flex items-center justify-center border border-slate-300 dark:border-slate-700"
                    >
                      -
                    </button>
                    <div className="flex-1 h-10 bg-slate-50 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-900 dark:text-white border-y border-slate-300 dark:border-slate-700 text-sm">
                      {unitsNeeded} {unitsNeeded === 1 ? 'Unit' : 'Units'}
                    </div>
                    <button
                      type="button"
                      onClick={() => setUnitsNeeded(Math.min(10, unitsNeeded + 1))}
                      className="w-10 h-10 rounded-r-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 flex items-center justify-center border border-slate-300 dark:border-slate-700"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Component Compatibility Hint */}
              <div
                className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 ${
                  compatibilityInfo.requiresHospitalConfirm
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">{compatibilityInfo.ruleDescription}</span>
                  {compatibilityInfo.requiresHospitalConfirm && (
                    <span className="block mt-0.5">
                      Platelet cross-matching & transfusion suitability require hospital blood bank confirmation.
                    </span>
                  )}
                </div>
              </div>

              {/* Location Input + Use My Location + Radius */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Location & Radius
                  </label>
                  <div className="flex items-center gap-1">
                    {([5, 10, 25] as const).map((km) => (
                      <button
                        key={km}
                        type="button"
                        onClick={() => setRadiusKm(km)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                          radiusKm === km
                            ? 'bg-red-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {km} km
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex items-center flex-1">
                    <span className="absolute left-3 text-red-600">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <input
                      id="patient-location-input"
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder="Sullia or Mangaluru..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={isLocating}
                    title="Use my GPS location"
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 shrink-0"
                  >
                    {isLocating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="w-3.5 h-3.5 text-red-600" />
                    )}
                    <span className="hidden sm:inline">Use my location</span>
                  </button>
                </div>

                {/* Quick Area Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {AREA_PRESETS.slice(0, 4).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setLocationInput(preset.label);
                        setSearchCoords({
                          label: preset.label,
                          latitude: preset.latitude,
                          longitude: preset.longitude,
                        });
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition ${
                        searchCoords.label === preset.label
                          ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Find Blood Action Button */}
              <button
                id="patient-find-blood-btn"
                type="button"
                onClick={handleApplyLocation}
                className="w-full py-3.5 bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-black rounded-xl text-sm shadow-md flex items-center justify-center gap-2 transition"
              >
                <Search className="w-4 h-4" />
                <span>SEARCH WITHIN {radiusKm} KM</span>
              </button>
            </div>

            {/* Emergency Callout */}
            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
              <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-red-500/30">
                    <AlertTriangle className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-red-700 dark:text-red-300 uppercase tracking-wide flex items-center gap-1">
                      🚨 Critical Emergency?
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Alert verified hospitals & eligible donors within 10 km immediately.
                    </p>
                  </div>
                </div>

                <button
                  id="patient-emergency-request-btn"
                  onClick={() => openEmergencyModal(availableHospitals[0]?.hospital.id)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl uppercase tracking-wider shadow-md shadow-red-500/30 shrink-0 transition"
                >
                  REQUEST BLOOD NOW
                </button>
              </div>
            </div>
          </div>

          {/* Results Header + View Switch */}
          <div className="flex items-center justify-between px-1">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span className="text-red-600 font-mono text-lg">{selectedBloodGroup}</span>
              <span>Nearby Stock & Donors</span>
            </h3>
            <div className="flex items-center gap-2">
              <div className="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-0.5 text-[11px] font-bold">
                {(['both', 'map', 'list'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`px-2.5 py-1 rounded-lg capitalize ${
                      viewMode === mode
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-500'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => refreshData()}
                title="Refresh live data"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Interactive Leaflet / OpenStreetMap View */}
          {(viewMode === 'both' || viewMode === 'map') && (
            <BloodMap
              centerLat={searchCoords.latitude}
              centerLon={searchCoords.longitude}
              radiusKm={radiusKm}
              hospitals={availableHospitals.map((h) => h.hospital)}
              inventories={inventories}
              donors={compatibleDonors}
              selectedBloodGroup={selectedBloodGroup}
              selectedComponent={selectedComponent}
              onSelectHospitalForRequest={(hospId) => openEmergencyModal(hospId)}
            />
          )}

          {/* Hospital Stock List & Compatible Donors List */}
          {(viewMode === 'both' || viewMode === 'list') && (
            <div id="available-blood-results" className="space-y-4">
              {loadingData && availableHospitals.length === 0 ? (
                <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-red-600" />
                  Loading live hospital stock and compatible donors...
                </div>
              ) : availableHospitals.length === 0 ? (
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                  <MapIcon className="w-7 h-7 mx-auto text-slate-400" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    No verified hospitals found within {radiusKm} km of {searchCoords.label}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRadiusKm(25)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold"
                  >
                    Expand radius to 25 km
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {availableHospitals.map(({ hospital, units, updatedAt }) => {
                    const isAvailable = units > 0;
                    const isPlentiful = units >= 5;
                    const isSubmitting = requestingHospitalId === hospital.id;

                    return (
                      <div
                        key={hospital.id}
                        id={`hospital-card-${hospital.id}`}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm hover:shadow-md transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {isPlentiful ? (
                              <span className="text-base" title="Plentiful stock">
                                🟢
                              </span>
                            ) : isAvailable ? (
                              <span className="text-base" title="Limited stock">
                                🟡
                              </span>
                            ) : (
                              <span className="text-base" title="Out of stock">
                                🔴
                              </span>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                {hospital.name}
                              </h4>
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded-sm border border-emerald-200 dark:border-emerald-900">
                                Verified
                              </span>
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {units} {units === 1 ? 'unit' : 'units'} available
                              </span>
                              <span>•</span>
                              <span>{hospital.distanceKm} km away</span>
                              <span>•</span>
                              <span className="text-slate-400">
                                {formatRelativeTime(updatedAt)}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-400 mt-1">
                              {hospital.address} •{' '}
                              <a
                                href={`tel:${hospital.phone}`}
                                className="text-red-600 font-semibold hover:underline"
                              >
                                {hospital.phone}
                              </a>
                            </p>
                          </div>
                        </div>

                        <div className="w-full sm:w-auto flex items-center gap-2">
                          <button
                            id={`request-hospital-btn-${hospital.id}`}
                            disabled={isSubmitting}
                            onClick={() =>
                              handleQuickRequestFromHospital(hospital.id, hospital.name)
                            }
                            className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                              isAvailable
                                ? 'bg-red-600 hover:bg-red-700 text-white shadow-xs shadow-red-500/20'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            <span>{isSubmitting ? 'SENDING...' : 'REQUEST'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Compatible Donors Nearby (Privacy-Protected Approx Pins) */}
              <div className="pt-2 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      Compatible Eligible Donors ({compatibleDonors.length})
                    </span>
                  </h4>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Approx. area only
                  </span>
                </div>

                {compatibleDonors.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-center">
                    No eligible {selectedComponent} donors currently visible within {radiusKm} km. Try expanding radius or broadcasting an emergency request.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {compatibleDonors.map((donor) => (
                      <div
                        key={donor.userId}
                        className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {donor.firstName}
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                              {donor.bloodGroup}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            📍 {donor.approxArea} (~{donor.distanceKm} km)
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {donor.totalDonations} donations • Phone hidden until accepted
                          </p>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-600 shrink-0">
                          🟢 Ready
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Live Sync Footer indicator */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>Supabase Realtime Active</span>
          </div>
        </div>
      )}

      {/* Emergency Request Modal */}
      <EmergencyRequestModal
        isOpen={isEmergencyModalOpen}
        onClose={(created) => {
          setIsEmergencyModalOpen(false);
          if (created) setActiveTab('tracking');
        }}
        initialBloodGroup={selectedBloodGroup}
        initialUnits={unitsNeeded}
        initialComponent={selectedComponent}
        initialHospitalId={targetHospitalForEmergency}
      />
    </div>
  );
};
