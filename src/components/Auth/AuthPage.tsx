import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Droplet,
  Eye,
  EyeOff,
  HeartHandshake,
  LockKeyhole,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { ALL_BLOOD_GROUPS } from '../../data/compatibility';
import { KARNATAKA_CITIES } from '../../data/locations';
import { readLastHospitalId } from '../../services/api';
import { BloodGroup } from '../../types';

const DEMO_OTP = '123456';

interface AuthPageProps {
  route: 'user' | 'hospital';
  onNavigateRoute: (route: 'user' | 'hospital') => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ route, onNavigateRoute }) => {
  const {
    hospitals,
    sendIndividualOtp,
    verifyIndividualOtp,
    checkPhoneRegistered,
    completeIndividualAuth,
    loginHospital,
    isMutating,
  } = useBloodConnect();

  // Individual OTP Flow
  const [step, setStep] = useState<'phone' | 'otp' | 'profile'>('phone');
  const [phone, setPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState<number>(30);
  const [shakeOtp, setShakeOtp] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // First-time profile setup
  const [name, setName] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [age, setAge] = useState('26');
  const [city, setCity] = useState('Bengaluru');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [availableToDonate, setAvailableToDonate] = useState(true);
  const [locationFeedback, setLocationFeedback] = useState('');

  // Hospital Picker Login Flow
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(() => {
    const last = readLastHospitalId();
    return hospitals.some((h) => h.id === last) ? last : '';
  });
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hospitalPassword, setHospitalPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shakeHospital, setShakeHospital] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedHospital = useMemo(
    () => hospitals.find((h) => h.id === selectedHospitalId) ?? null,
    [hospitals, selectedHospitalId]
  );

  const filteredHospitals = useMemo(() => {
    const q = hospitalSearch.trim().toLowerCase();
    if (!q) return hospitals;
    return hospitals.filter(
      (h) => h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)
    );
  }, [hospitalSearch, hospitals]);

  useEffect(() => {
    setError('');
    setStep('phone');
    setOtpDigits(['', '', '', '', '', '']);
    setPickerOpen(false);
  }, [route]);

  useEffect(() => {
    if (step !== 'otp' || resendTimer <= 0) return;
    const t = window.setTimeout(() => setResendTimer((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [step, resendTimer]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    try {
      await sendIndividualOtp(digits);
      setOtpDigits(['', '', '', '', '', '']);
      setResendTimer(30);
      setStep('otp');
      window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification code.');
    } finally {
      setBusy(false);
    }
  };

  const handleOtpInput = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      setOtpDigits((prev) => prev.map((d, i) => (i === idx ? '' : d)));
      return;
    }
    if (clean.length > 1) {
      const split = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      split.forEach((ch, i) => {
        next[i] = ch;
      });
      setOtpDigits(next);
      otpRefs.current[Math.min(5, split.length - 1)]?.focus();
      return;
    }
    setOtpDigits((prev) => prev.map((d, i) => (i === idx ? clean : d)));
    if (idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setShakeOtp(true);
      setError('Enter the 6-digit verification code.');
      window.setTimeout(() => setShakeOtp(false), 450);
      return;
    }
    if (code !== DEMO_OTP) {
      setShakeOtp(true);
      setError('Incorrect demo OTP. Use 123456.');
      window.setTimeout(() => setShakeOtp(false), 450);
      return;
    }
    setBusy(true);
    try {
      const digits = phone.replace(/\D/g, '');
      await verifyIndividualOtp(digits, code);
      const check = await checkPhoneRegistered(digits);
      if (check.exists) {
        await completeIndividualAuth({ phone10: digits });
      } else {
        setStep('profile');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleUseDemoLocation = () => {
    const selected = KARNATAKA_CITIES.find((c) => c.city === city) ?? KARNATAKA_CITIES[3];
    setCity(selected.city);
    setCoords({ lat: selected.latitude, lng: selected.longitude });
    setLocationFeedback(`Detected ${selected.city} (${selected.latitude}, ${selected.longitude})`);
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const parsedAge = Number(age);
    if (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 65) {
      setError('Age must be between 18 and 65.');
      return;
    }
    setBusy(true);
    try {
      const selected = KARNATAKA_CITIES.find((c) => c.city === city) ?? KARNATAKA_CITIES[3];
      await completeIndividualAuth({
        phone10: phone.replace(/\D/g, ''),
        name: name.trim(),
        bloodGroup,
        age: parsedAge,
        city: selected.city,
        latitude: coords?.lat ?? selected.latitude,
        longitude: coords?.lng ?? selected.longitude,
        availableToDonate,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleHospitalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedHospitalId) {
      setError('Please select your hospital first.');
      return;
    }
    setBusy(true);
    try {
      await loginHospital(selectedHospitalId, hospitalPassword);
    } catch (err) {
      setShakeHospital(true);
      window.setTimeout(() => setShakeHospital(false), 450);
      setError(err instanceof Error ? err.message : 'Incorrect password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F7] dark:bg-black text-[#1A1A1A] dark:text-[#F5F5F5] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero with Vein-like Network Animation & Flowing Blood Cells */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white dark:bg-[#0F0F0F] px-3.5 py-2 border border-slate-200 dark:border-[#2A0A0D] shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-[#8A0303] text-white flex items-center justify-center shadow-md bc-red-glow">
              <Droplet className="w-5 h-5 fill-white animate-bc-heartbeat" />
            </div>
            <div>
              <p className="text-sm font-black tracking-tight">BloodConnect</p>
              <p className="text-[11px] font-semibold text-[#8A0303] dark:text-[#A4161A]">
                Karnataka Live Network
              </p>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            Every Drop Connected. Patients, Donors &amp; Hospitals in Sync.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-[#9A9A9A] max-w-lg">
            One mobile number gives you one account for donating blood and requesting blood — or sign in to any of our 8
            verified Karnataka hospitals.
          </p>

          {/* Vein-like SVG Network with Flowing Blood Cells */}
          <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-[#9A9A9A] mb-3">
              <span>LIVE VEIN NETWORK</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Real-Time Sync
              </span>
            </div>
            <svg viewBox="0 0 420 110" className="w-full h-24 overflow-visible" aria-hidden="true">
              <path
                id="bc-vein-1"
                d="M 55 55 C 105 10, 160 15, 210 55"
                fill="none"
                stroke="#8A0303"
                strokeWidth="3"
                strokeOpacity="0.35"
              />
              <path
                id="bc-vein-2"
                d="M 210 55 C 260 95, 315 95, 365 55"
                fill="none"
                stroke="#8A0303"
                strokeWidth="3"
                strokeOpacity="0.35"
              />
              <path
                d="M 55 55 C 105 10, 160 15, 210 55"
                fill="none"
                stroke="#A4161A"
                strokeWidth="2"
                className="bc-flowing-line"
              />
              <path
                d="M 210 55 C 260 95, 315 95, 365 55"
                fill="none"
                stroke="#A4161A"
                strokeWidth="2"
                className="bc-flowing-line"
              />
              <circle r="4" fill="#A4161A">
                <animateMotion dur="2.2s" repeatCount="indefinite" path="M 55 55 C 105 10, 160 15, 210 55" />
              </circle>
              <circle r="4" fill="#A4161A">
                <animateMotion dur="2.2s" begin="0.8s" repeatCount="indefinite" path="M 210 55 C 260 95, 315 95, 365 55" />
              </circle>
              <g transform="translate(55,55)">
                <circle r="24" className="fill-emerald-50 dark:fill-[#140708] stroke-emerald-600" strokeWidth="2" />
                <text y="4" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-bold">
                  Donor
                </text>
              </g>
              <g transform="translate(210,55)">
                <circle r="27" className="fill-rose-50 dark:fill-[#140708] stroke-[#8A0303]" strokeWidth="2.2" />
                <text y="4" textAnchor="middle" className="fill-[#8A0303] dark:fill-[#F5F5F5] text-[11px] font-bold">
                  Hospital
                </text>
              </g>
              <g transform="translate(365,55)">
                <circle r="24" className="fill-rose-50 dark:fill-[#140708] stroke-[#A4161A]" strokeWidth="2" />
                <text y="4" textAnchor="middle" className="fill-[#8A0303] dark:fill-rose-300 text-[11px] font-bold">
                  Patient
                </text>
              </g>
            </svg>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] shadow-xl p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#140708] mb-6">
              <button
                type="button"
                onClick={() => onNavigateRoute('user')}
                className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  route === 'user'
                    ? 'bg-white dark:bg-[#8A0303] text-[#8A0303] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#9A9A9A]'
                }`}
              >
                <UserRound className="w-4 h-4" />
                Unified User
              </button>
              <button
                type="button"
                onClick={() => onNavigateRoute('hospital')}
                className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  route === 'hospital'
                    ? 'bg-white dark:bg-[#8A0303] text-[#8A0303] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#9A9A9A]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Hospital Portal
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-300 dark:border-[#8A0303] bg-rose-50 dark:bg-[#4A0006]/40 px-4 py-3 text-xs sm:text-sm font-semibold text-[#8A0303] dark:text-rose-200">
                {error}
              </div>
            )}

            {route === 'hospital' ? (
              <form
                onSubmit={handleHospitalSubmit}
                className={`space-y-4 ${shakeHospital ? 'animate-bc-shake' : ''}`}
              >
                <div>
                  <h2 className="text-xl font-black">Hospital Staff Sign In</h2>
                  <p className="text-xs text-slate-500 dark:text-[#9A9A9A] mt-1">
                    Select your hospital to manage its live blood stock, requests &amp; map.
                  </p>
                </div>

                {/* Searchable Hospital Picker (Desktop dropdown + Mobile bottom sheet) */}
                <div className="relative" ref={pickerRef}>
                  <label className="block text-xs font-bold text-slate-600 dark:text-[#9A9A9A] mb-1.5">
                    Select your hospital
                  </label>
                  <button
                    type="button"
                    onClick={() => setPickerOpen((v) => !v)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:border-[#8A0303]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Building2 className="w-4 h-4 text-[#8A0303] dark:text-[#A4161A] shrink-0" />
                      {selectedHospital ? (
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{selectedHospital.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-[#9A9A9A]">
                            {selectedHospital.city}
                          </p>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400">Choose hospital...</span>
                      )}
                    </div>
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>

                  {pickerOpen && (
                    <>
                      {/* Mobile Bottom Sheet Backdrop */}
                      <div
                        className="sm:hidden fixed inset-0 z-40 bg-black/70"
                        onClick={() => setPickerOpen(false)}
                      />
                      <div className="fixed sm:absolute inset-x-0 bottom-0 sm:inset-x-auto sm:bottom-auto sm:top-full sm:left-0 sm:right-0 sm:mt-2 z-50 rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] shadow-2xl overflow-hidden max-h-[75vh] sm:max-h-72 flex flex-col">
                        <div className="p-3 border-b border-slate-100 dark:border-[#2A0A0D] flex items-center gap-2">
                          <Search className="w-4 h-4 text-slate-400 shrink-0" />
                          <input
                            type="text"
                            value={hospitalSearch}
                            onChange={(e) => setHospitalSearch(e.target.value)}
                            placeholder="Search hospital or city..."
                            autoFocus
                            className="flex-1 bg-transparent text-sm outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setPickerOpen(false)}
                            className="sm:hidden p-1 text-slate-400"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-[#2A0A0D]/70">
                          {filteredHospitals.map((h, idx) => (
                            <motion.button
                              key={h.id}
                              type="button"
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.18, delay: idx * 0.025 }}
                              onClick={() => {
                                setSelectedHospitalId(h.id);
                                setPickerOpen(false);
                                setHospitalSearch('');
                              }}
                              className={`w-full min-h-[48px] px-4 py-2.5 text-left flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-[#140708] cursor-pointer ${
                                selectedHospitalId === h.id ? 'bg-rose-50/70 dark:bg-[#4A0006]/40' : ''
                              }`}
                            >
                              <Building2 className="w-4 h-4 text-[#8A0303] dark:text-[#A4161A] shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs sm:text-sm font-bold truncate">{h.name}</p>
                                <p className="text-[11px] text-slate-500 dark:text-[#9A9A9A]">
                                  {h.city}
                                </p>
                              </div>
                            </motion.button>
                          ))}
                          {filteredHospitals.length === 0 && (
                            <p className="p-4 text-xs text-center text-slate-400">
                              No matching hospitals.
                            </p>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Password field with Eye toggle */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-[#9A9A9A] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={hospitalPassword}
                      onChange={(e) => setHospitalPassword(e.target.value)}
                      placeholder="Enter hospital password"
                      required
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] pl-3.5 pr-11 text-sm font-medium outline-none focus:ring-2 focus:ring-[#8A0303]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-[#9A9A9A]">
                    Demo password: <span className="font-mono font-bold">demo@123</span>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={!selectedHospitalId || busy || isMutating}
                  className="relative overflow-hidden w-full min-h-[48px] rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white font-extrabold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bc-red-glow"
                >
                  {(busy || isMutating) ? (
                    <div className="flex items-center gap-2.5">
                      <svg viewBox="0 0 120 24" className="w-20 h-5" aria-hidden="true">
                        <path
                          d="M0 12 H30 L38 4 L44 21 L52 2 L59 17 L65 12 H120"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="animate-bc-ecg"
                        />
                      </svg>
                      <span>Verifying...</span>
                    </div>
                  ) : (
                    <>
                      <LockKeyhole className="w-4 h-4" />
                      <span>Open Hospital Portal</span>
                    </>
                  )}
                </button>
              </form>
            ) : step === 'phone' ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <h2 className="text-xl font-black">Patient &amp; Donor Sign In</h2>
                  <p className="text-xs text-slate-500 dark:text-[#9A9A9A] mt-1">
                    One account works for both requesting blood and donating.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-[#9A9A9A] mb-1.5">
                    Mobile Number (+91)
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] overflow-hidden focus-within:ring-2 focus-within:ring-[#8A0303]">
                    <span className="px-3.5 py-2.5 text-sm font-bold text-slate-600 dark:text-[#9A9A9A] bg-slate-50 dark:bg-black border-r border-slate-200 dark:border-[#2A0A0D]">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      className="flex-1 min-h-[44px] px-3.5 text-sm font-semibold bg-transparent outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[48px] rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 bc-red-glow"
                >
                  <Phone className="w-4 h-4" />
                  <span>{busy ? 'Sending OTP...' : 'Send OTP'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : step === 'otp' ? (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black">Enter OTP</h2>
                    <p className="text-xs text-slate-500 dark:text-[#9A9A9A] mt-0.5">
                      Sent to <span className="font-mono font-bold">+91 {phone}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('phone')}
                    className="min-h-[44px] px-2.5 text-xs font-bold text-slate-500 hover:text-[#8A0303] flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>

                <div className="rounded-xl border border-[#8A0303]/30 bg-[#4A0006]/10 px-3.5 py-2 text-xs font-semibold text-[#8A0303] dark:text-[#A4161A]">
                  Demo OTP: <span className="font-mono font-bold">123456</span>
                </div>

                <div className={`grid grid-cols-6 gap-2 ${shakeOtp ? 'animate-bc-shake' : ''}`}>
                  {otpDigits.map((digit, idx) => (
                    <motion.input
                      key={idx}
                      initial={{ opacity: 0, scale: 0.85, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.04 }}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpInput(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      aria-label={`OTP digit ${idx + 1}`}
                      className="h-12 w-full rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-slate-50 dark:bg-[#140708] text-center text-lg font-black font-mono outline-none focus:border-[#8A0303] focus:ring-2 focus:ring-[#8A0303]"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : 'Did not receive code?'}
                  </span>
                  <button
                    type="button"
                    disabled={resendTimer > 0}
                    onClick={() => void sendIndividualOtp(phone.replace(/\D/g, '')).then(() => setResendTimer(30))}
                    className="font-bold text-[#8A0303] disabled:text-slate-400 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Resend
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={busy || otpDigits.join('').length < 6}
                  className="w-full min-h-[48px] rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 bc-red-glow"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{busy ? 'Verifying...' : 'Verify & Continue'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleCompleteProfile} className="space-y-4">
                <div>
                  <h2 className="text-xl font-black">Quick Profile Setup</h2>
                  <p className="text-xs text-slate-500 dark:text-[#9A9A9A] mt-0.5">
                    First-time setup for +91 {phone}. Returning numbers skip this step.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rohan Shetty"
                      required
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3 text-sm outline-none focus:ring-2 focus:ring-[#8A0303]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold mb-1">Blood Group</label>
                      <select
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-2.5 text-sm font-bold"
                      >
                        {ALL_BLOOD_GROUPS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Age</label>
                      <input
                        type="number"
                        min={18}
                        max={65}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">City</label>
                  <div className="flex gap-2">
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3 text-sm font-semibold"
                    >
                      {KARNATAKA_CITIES.map((c) => (
                        <option key={c.city} value={c.city}>
                          {c.city}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleUseDemoLocation}
                      className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-[#2A0A0D] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#8A0303]" />
                      Use my location
                    </button>
                  </div>
                  {locationFeedback && (
                    <p className="text-[11px] text-emerald-600 mt-1 font-medium">
                      {locationFeedback}
                    </p>
                  )}
                </div>

                <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#2A0A0D] bg-slate-50 dark:bg-[#140708] px-4 py-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <HeartHandshake className="w-4 h-4 text-[#8A0303]" />
                    <div>
                      <p className="text-xs font-bold">Available to donate blood</p>
                      <p className="text-[11px] text-slate-500 dark:text-[#9A9A9A]">
                        Appear in nearby emergency donor matching
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={availableToDonate}
                    onChange={(e) => setAvailableToDonate(e.target.checked)}
                    className="w-5 h-5 accent-[#8A0303]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[48px] rounded-xl bg-[#8A0303] hover:bg-[#A4161A] text-white font-bold text-sm transition cursor-pointer bc-red-glow"
                >
                  {busy ? 'Saving Profile...' : 'Enter BloodConnect'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
