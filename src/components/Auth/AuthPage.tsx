import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Droplet,
  HeartHandshake,
  LockKeyhole,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { ALL_BLOOD_GROUPS } from '../../data/compatibility';
import { KARNATAKA_CITIES } from '../../data/locations';
import { BloodGroup } from '../../types';

interface AuthPageProps {
  route: 'user' | 'hospital';
  onNavigateRoute: (route: 'user' | 'hospital') => void;
}

const DEMO_OTP = '123456';

export const AuthPage: React.FC<AuthPageProps> = ({ route, onNavigateRoute }) => {
  const { checkPhoneRegistered, completeIndividualAuth, loginHospital, isMutating } =
    useBloodConnect();

  // Individual OTP Flow
  const [step, setStep] = useState<'phone' | 'otp' | 'profile'>('phone');
  const [phone, setPhone] = useState('9845011223');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState<number>(30);
  const [shakeOtp, setShakeOtp] = useState(false);
  const [demoOtpToast, setDemoOtpToast] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // First-time profile setup
  const [name, setName] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [age, setAge] = useState('26');
  const [city, setCity] = useState('Bengaluru');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [availableToDonate, setAvailableToDonate] = useState(true);
  const [locationFeedback, setLocationFeedback] = useState('');

  // Hospital Login Flow
  const [hospitalEmail, setHospitalEmail] = useState('');
  const [hospitalPassword, setHospitalPassword] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError('');
    setStep('phone');
    setOtpDigits(['', '', '', '', '', '']);
    setDemoOtpToast(false);
  }, [route]);

  useEffect(() => {
    if (step !== 'otp' || resendTimer <= 0) return;
    const t = window.setTimeout(() => setResendTimer((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [step, resendTimer]);

  const triggerOtpToast = () => {
    setDemoOtpToast(true);
    window.setTimeout(() => setDemoOtpToast(false), 6000);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setOtpDigits(['', '', '', '', '', '']);
      setResendTimer(30);
      setStep('otp');
      triggerOtpToast();
      window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
    }, 350);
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
      const focusIdx = Math.min(5, split.length - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    setOtpDigits((prev) => prev.map((d, i) => (i === idx ? clean : d)));
    if (idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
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
    if (code !== DEMO_OTP) {
      setShakeOtp(true);
      setError('Incorrect OTP. Enter demo OTP 123456 to continue.');
      window.setTimeout(() => setShakeOtp(false), 450);
      return;
    }
    setBusy(true);
    try {
      const digits = phone.replace(/\D/g, '');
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
    setBusy(true);
    try {
      await loginHospital(hospitalEmail, hospitalPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleHospitalQuickDemo = async () => {
    setError('');
    setHospitalEmail('hospital@demo.com');
    setHospitalPassword('demo123');
    setBusy(true);
    try {
      await loginHospital('hospital@demo.com', 'demo123');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Demo OTP Toast */}
      {demoOtpToast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-3 shadow-2xl border border-slate-700 dark:border-slate-200">
          <Sparkles className="w-4 h-4 text-rose-400 dark:text-rose-600" />
          <span className="text-sm font-bold">Demo OTP: 123456</span>
        </div>
      )}

      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero with Signature Network Animation */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white dark:bg-slate-900 px-3.5 py-2 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-600/25">
              <Droplet className="w-5 h-5 fill-white animate-bc-heartbeat" />
            </div>
            <div>
              <p className="text-sm font-black tracking-tight">BloodConnect</p>
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                Karnataka Live Network Demo
              </p>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight text-slate-900 dark:text-white">
            Connecting Patients, Donors &amp; Hospitals in Real Time.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-lg">
            Sign in with one mobile number to request blood or donate — or switch to the Hospital
            Portal to manage stock across Karnataka.
          </p>

          {/* Hero Network SVG Animation */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 mb-3">
              <span>LIVE NETWORK FLOW</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Active Sync
              </span>
            </div>
            <svg viewBox="0 0 420 110" className="w-full h-24 overflow-visible" aria-hidden="true">
              <path
                d="M 55 55 Q 130 15 210 55"
                fill="none"
                stroke="#e11d48"
                strokeWidth="2.5"
                className="bc-flowing-line"
              />
              <path
                d="M 210 55 Q 290 95 365 55"
                fill="none"
                stroke="#e11d48"
                strokeWidth="2.5"
                className="bc-flowing-line"
              />
              <g transform="translate(55,55)">
                <circle r="24" className="fill-emerald-50 dark:fill-emerald-950 stroke-emerald-500" strokeWidth="2" />
                <text y="4" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[11px] font-bold">
                  Donor
                </text>
              </g>
              <g transform="translate(210,55)">
                <circle r="27" className="fill-sky-50 dark:fill-sky-950 stroke-sky-500" strokeWidth="2" />
                <text y="4" textAnchor="middle" className="fill-sky-700 dark:fill-sky-300 text-[11px] font-bold">
                  Hospital
                </text>
              </g>
              <g transform="translate(365,55)">
                <circle r="24" className="fill-rose-50 dark:fill-rose-950 stroke-rose-500" strokeWidth="2" />
                <text y="4" textAnchor="middle" className="fill-rose-700 dark:fill-rose-300 text-[11px] font-bold">
                  Patient
                </text>
              </g>
            </svg>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8">
            {/* Route Switch Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-6">
              <button
                type="button"
                onClick={() => onNavigateRoute('user')}
                className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  route === 'user'
                    ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <UserRound className="w-4 h-4" />
                Patient / Donor
              </button>
              <button
                type="button"
                onClick={() => onNavigateRoute('hospital')}
                className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  route === 'hospital'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Hospital Portal
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            {route === 'hospital' ? (
              <form onSubmit={handleHospitalSubmit} className="space-y-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Hospital Staff Sign In
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Separate protected route for verified blood banks &amp; hospitals.
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1">
                  <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Demo Hospital Credentials
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 font-mono">
                    Email: <span className="font-bold">hospital@demo.com</span> • Password:{' '}
                    <span className="font-bold">demo123</span>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    Hospital Email or ID
                  </label>
                  <input
                    type="text"
                    value={hospitalEmail}
                    onChange={(e) => setHospitalEmail(e.target.value)}
                    placeholder="hospital@demo.com"
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-medium outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={hospitalPassword}
                    onChange={(e) => setHospitalPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-medium outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={busy || isMutating}
                    className="flex-1 min-h-[44px] rounded-xl bg-slate-900 dark:bg-rose-600 hover:bg-slate-800 dark:hover:bg-rose-700 text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <LockKeyhole className="w-4 h-4" />
                    {busy ? 'Signing in...' : 'Sign In'}
                  </button>
                  <button
                    type="button"
                    disabled={busy || isMutating}
                    onClick={handleHospitalQuickDemo}
                    className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4" />
                    Demo Login
                  </button>
                </div>
              </form>
            ) : step === 'phone' ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Patient &amp; Donor Sign In
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    One account works for both requesting blood and donating.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    Mobile Number (+91)
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden focus-within:ring-2 focus-within:ring-rose-500">
                    <span className="px-3.5 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700">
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
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    Tip: Try <span className="font-mono font-semibold">9845011223</span> (returning)
                    or any new 10-digit number (first-time setup).
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-md shadow-rose-600/20 cursor-pointer disabled:opacity-60"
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
                    <h2 className="text-xl font-black text-slate-900 dark:text-white">Enter OTP</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Sent to <span className="font-mono font-bold">+91 {phone}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('phone')}
                    className="min-h-[44px] px-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>

                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-between">
                  <span>Demo OTP: <strong className="font-mono text-sm">123456</strong></span>
                  <button
                    type="button"
                    onClick={() => setOtpDigits(['1', '2', '3', '4', '5', '6'])}
                    className="text-rose-600 dark:text-rose-400 font-bold underline cursor-pointer"
                  >
                    Auto-fill
                  </button>
                </div>

                <div className={`grid grid-cols-6 gap-2 ${shakeOtp ? 'animate-bc-shake' : ''}`}>
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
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
                      className="h-12 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-lg font-black font-mono outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500"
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
                    onClick={() => {
                      setResendTimer(30);
                      triggerOtpToast();
                    }}
                    className="font-bold text-rose-600 disabled:text-slate-400 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Resend
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={busy || otpDigits.join('').length < 6}
                  className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{busy ? 'Verifying...' : 'Verify & Continue'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleCompleteProfile} className="space-y-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Quick Profile Setup
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    First-time setup for +91 {phone}. Returning numbers skip this step.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rohan Shetty"
                      required
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Blood Group
                      </label>
                      <select
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm font-bold outline-none"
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
                        Age
                      </label>
                      <input
                        type="number"
                        min={18}
                        max={65}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    City
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold outline-none"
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
                      className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-rose-600" />
                      Use my location
                    </button>
                  </div>
                  {locationFeedback && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                      {locationFeedback}
                    </p>
                  )}
                </div>

                <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <HeartHandshake className="w-4 h-4 text-rose-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Available to donate blood
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Appear in nearby emergency donor matching
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={availableToDonate}
                    onChange={(e) => setAvailableToDonate(e.target.checked)}
                    className="w-5 h-5 accent-rose-600"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition cursor-pointer disabled:opacity-60"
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
