import React, { useEffect, useState } from 'react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { BloodGroup, BloodRequest, DonorSex } from '../../types';
import {
  ALL_BLOOD_GROUPS,
  calculateDistanceKm,
  formatRelativeTime,
  getDaysRemainingUntilEligible,
  getRequiredDonationGapDays,
  isDonorCompatible,
  isDonorEligible,
  requiresHospitalConfirmation,
} from '../../data/compatibility';
import { AREA_PRESETS, resolveAreaCoordinates } from '../../data/locations';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Edit3,
  Heart,
  Lock,
  Power,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { EmailOtpAuthCard } from '../Auth/EmailOtpAuth';
import { DonorRequestDetailModal } from './DonorRequestDetailModal';

export const DonorView: React.FC = () => {
  const {
    session,
    authUser,
    donorProfile,
    upsertDonorProfile,
    toggleDonorAvailability,
    requests,
    dismissedRequestIds,
  } = useBloodConnect();

  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [togglingAvailability, setTogglingAvailability] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Registration / Edit Form State
  const [name, setName] = useState<string>(authUser?.name || '');
  const [phone, setPhone] = useState<string>(authUser?.phone || '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [sex, setSex] = useState<DonorSex>('male');
  const [age, setAge] = useState<number>(25);
  const [area, setArea] = useState<string>('Sullia Town');
  const [lat, setLat] = useState<number>(AREA_PRESETS[0].latitude);
  const [lon, setLon] = useState<number>(AREA_PRESETS[0].longitude);
  const [lastDonationDate, setLastDonationDate] = useState<string>('');
  const [consentGiven, setConsentGiven] = useState<boolean>(false);
  const [available, setAvailable] = useState<boolean>(true);

  useEffect(() => {
    if (donorProfile) {
      setName(donorProfile.name);
      setPhone(donorProfile.phone);
      setBloodGroup(donorProfile.bloodGroup);
      setSex(donorProfile.sex);
      setAge(donorProfile.age);
      setArea(donorProfile.location);
      setLat(donorProfile.latitude);
      setLon(donorProfile.longitude);
      setLastDonationDate(donorProfile.lastDonationDate || '');
      setConsentGiven(donorProfile.consentGiven);
      setAvailable(donorProfile.available);
    } else if (authUser) {
      if (authUser.name) setName(authUser.name);
      if (authUser.phone) setPhone(authUser.phone);
    }
  }, [donorProfile, authUser]);

  if (!session) {
    return (
      <EmailOtpAuthCard
        defaultRole="donor"
        title="Donor Portal Sign In"
        subtitle="Sign in with Email OTP to register your blood group, set availability, and respond to nearby emergencies."
      />
    );
  }

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setFormError('Browser geolocation unavailable. Choose an area preset.');
      return;
    }
    setFormError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLon(pos.coords.longitude);
      },
      () => {
        setFormError('GPS permission denied. Pick Sullia or Mangaluru preset instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavingProfile(true);
    try {
      await upsertDonorProfile({
        name,
        phone,
        bloodGroup,
        sex,
        age,
        location: area,
        latitude: lat,
        longitude: lon,
        lastDonationDate,
        consentGiven,
        available,
      });
      setIsEditingProfile(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save donor profile');
    } finally {
      setSavingProfile(false);
    }
  };

  if (!donorProfile || isEditingProfile) {
    return (
      <div className="w-full max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              {donorProfile ? 'Edit Donor Profile' : 'Become a Blood Donor'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Your exact location is offset 500m–1km on the server and your phone stays hidden until you accept a request.
            </p>
          </div>
          {donorProfile && (
            <button
              type="button"
              onClick={() => setIsEditingProfile(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          )}
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-semibold">
            {formError}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Full Name *
              </label>
              <input
                id="donor-reg-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Gowda"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Phone Number *
              </label>
              <input
                id="donor-reg-phone-input"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98451 88201"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Blood Group *
              </label>
              <select
                id="donor-reg-group-select"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                {ALL_BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Sex *
              </label>
              <select
                id="donor-reg-sex-select"
                value={sex}
                onChange={(e) => setSex(e.target.value as DonorSex)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="male">Male (90d gap)</option>
                <option value="female">Female (120d gap)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Age (18–65) *
              </label>
              <input
                id="donor-reg-age-input"
                type="number"
                min={18}
                max={65}
                required
                value={age}
                onChange={(e) => setAge(parseInt(e.target.value, 10) || 18)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Area / Locality *
            </label>
            <div className="flex gap-2">
              <input
                id="donor-reg-area-input"
                type="text"
                required
                value={area}
                onChange={(e) => {
                  setArea(e.target.value);
                  const resolved = resolveAreaCoordinates(e.target.value);
                  setLat(resolved.latitude);
                  setLon(resolved.longitude);
                }}
                placeholder="e.g. Kurunjibag, Sullia"
                className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <button
                type="button"
                onClick={handleDetectLocation}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold flex items-center gap-1"
              >
                <Crosshair className="w-3.5 h-3.5 text-emerald-600" />
                GPS
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AREA_PRESETS.slice(0, 4).map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setArea(p.label);
                    setLat(p.latitude);
                    setLon(p.longitude);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Last Donation Date (Optional)
              </label>
              <input
                id="donor-reg-last-date-input"
                type="date"
                value={lastDonationDate}
                onChange={(e) => setLastDonationDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="flex items-end">
              <label className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Available to Donate
                </span>
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              id="donor-reg-consent-checkbox"
              type="checkbox"
              required
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-600"
            />
            <span>
              I consent to be notified for compatible emergency blood requests within 10 km and confirm I meet medical eligibility (18–65 yrs, {getRequiredDonationGapDays(sex)}-day gap).
            </span>
          </label>

          <button
            id="donor-reg-submit-btn"
            type="submit"
            disabled={savingProfile}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-sm shadow-md shadow-emerald-600/20 transition disabled:opacity-50"
          >
            {savingProfile ? 'Saving Donor Profile...' : 'Save Donor Profile'}
          </button>
        </form>
      </div>
    );
  }

  const eligible = isDonorEligible(donorProfile.lastDonationDate, donorProfile.sex);
  const daysRemaining = getDaysRemainingUntilEligible(
    donorProfile.lastDonationDate,
    donorProfile.sex
  );
  const requiredGapDays = getRequiredDonationGapDays(donorProfile.sex);

  const compatibleEmergencyRequests = requests.filter((req) => {
    if (dismissedRequestIds.includes(req.id)) return false;
    if (req.status === 'fulfilled' || req.status === 'cancelled') return false;
    const isCompat = isDonorCompatible(
      donorProfile.bloodGroup,
      req.bloodGroup,
      req.component
    );
    const dist =
      req.latitude != null && req.longitude != null
        ? calculateDistanceKm(
            donorProfile.latitude,
            donorProfile.longitude,
            req.latitude,
            req.longitude
          )
        : req.distanceKm;
    const isAcceptedByMe = req.matchedDonorId === donorProfile.userId;
    return isAcceptedByMe || (isCompat && dist <= 10);
  });

  const handleToggle = async () => {
    setFormError(null);
    setTogglingAvailability(true);
    try {
      await toggleDonorAvailability(!donorProfile.available);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not update availability');
    } finally {
      setTogglingAvailability(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      <div
        id="donor-home-card"
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Welcome, {donorProfile.name.split(' ')[0]} 👋
              </h2>
              <span className="text-[10px] font-bold px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-sm">
                {donorProfile.sex === 'female' ? '120-day gap' : '90-day gap'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {donorProfile.location} • Age {donorProfile.age} • {donorProfile.totalDonations} donations
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 hover:bg-slate-200"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            <div className="w-10 h-10 rounded-2xl bg-red-50 dark:bg-red-950 text-red-600 flex items-center justify-center">
              <Heart className="w-5 h-5 fill-current" />
            </div>
          </div>
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {formError}
          </div>
        )}

        {/* Blood Group & Availability */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Blood Group
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-3xl font-black text-red-600 font-mono">
                  {donorProfile.bloodGroup}
                </span>
                <span className="text-[10px] text-slate-500 capitalize">
                  {donorProfile.sex}
                </span>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 flex items-center justify-center font-bold text-xs">
              🩸
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Availability
              </span>
              <span className="flex items-center gap-1.5 text-xs font-black">
                {donorProfile.available ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    AVAILABLE
                  </span>
                ) : (
                  <span className="text-slate-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    OFFLINE
                  </span>
                )}
              </span>
            </div>

            <div className="mt-3">
              <button
                id="donor-toggle-availability-btn"
                disabled={togglingAvailability}
                onClick={handleToggle}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-2xs ${
                  donorProfile.available
                    ? 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>
                  {togglingAvailability
                    ? 'Updating...'
                    : donorProfile.available
                    ? 'Turn OFF'
                    : 'Turn ON (Available)'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Eligibility & Privacy Banner */}
        <div className="mt-4 p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Last Donation:{' '}
            <strong>{donorProfile.lastDonationDate || 'None recorded'}</strong>
          </span>
          {eligible ? (
            <span className="text-emerald-600 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Eligible ({requiredGapDays}-day rule met)
            </span>
          ) : (
            <span className="text-amber-600 font-bold flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Eligible in {daysRemaining} days ({requiredGapDays}-day rule)
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
          <Lock className="w-3 h-3 shrink-0" />
          <span>
            Map pin uses server-side approximate offset ({donorProfile.approxLatitude.toFixed(4)},{' '}
            {donorProfile.approxLongitude.toFixed(4)}). Phone is revealed only to the requester after you accept.
          </span>
        </div>

        {/* Emergency Requests */}
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <span>🚨 Compatible Requests</span>
              {compatibleEmergencyRequests.length > 0 && (
                <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-mono font-bold">
                  {compatibleEmergencyRequests.length}
                </span>
              )}
            </h3>
            <span className="text-xs text-slate-400">Within 10 km</span>
          </div>

          {!eligible ? (
            <div className="p-6 text-center bg-amber-50 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-900">
              <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto mb-2" />
              <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Mandatory recovery period active ({daysRemaining} days remaining)
              </p>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-400 mt-1">
                BloodConnect enforces a {requiredGapDays}-day gap between donations for donor safety.
              </p>
            </div>
          ) : !donorProfile.available ? (
            <div className="p-6 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
              <Power className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                You are currently marked as Offline.
              </p>
              <button
                onClick={handleToggle}
                className="mt-3 px-4 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-lg"
              >
                Go Available Now
              </button>
            </div>
          ) : compatibleEmergencyRequests.length === 0 ? (
            <div className="p-6 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-70" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                No active compatible requests within 10 km.
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Component-specific matching is active for Red Cells, Whole Blood, Plasma & Platelets.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {compatibleEmergencyRequests.map((req) => {
                const isAccepted = req.matchedDonorId === donorProfile.userId;
                const plateletNotice = requiresHospitalConfirmation(req.component);

                return (
                  <div
                    key={req.id}
                    id={`donor-req-item-${req.id}`}
                    className={`p-4 rounded-2xl border transition-all ${
                      isAccepted
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                        : 'bg-white dark:bg-slate-800 border-red-200 dark:border-red-900/60 shadow-xs hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold text-slate-400">
                            {req.distanceKm || '2.0'} km away
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs text-slate-400">
                            {formatRelativeTime(req.createdAt)}
                          </span>
                          {plateletNotice && (
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                              Hospital Confirms Platelets
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-lg font-black text-red-600 font-mono">
                            {req.bloodGroup}
                          </span>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            • {req.units} {req.units === 1 ? 'unit' : 'units'} ({req.component})
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-1">
                          {req.hospitalName} • Required: {req.urgency}
                        </p>
                      </div>

                      <div>
                        {isAccepted ? (
                          <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2.5 py-1 rounded-lg">
                            ACCEPTED ✅
                          </span>
                        ) : (
                          <button
                            id={`donor-view-req-btn-${req.id}`}
                            onClick={() => setSelectedRequest(req)}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-xs shadow-red-600/20 flex items-center gap-1 transition"
                          >
                            <span>VIEW</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isAccepted && (
                      <div className="mt-3 pt-2 border-t border-emerald-200 dark:border-emerald-900 flex justify-end">
                        <button
                          onClick={() => setSelectedRequest(req)}
                          className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          View Hospital Directions & Contact →
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <DonorRequestDetailModal
        request={selectedRequest}
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
      />
    </div>
  );
};
