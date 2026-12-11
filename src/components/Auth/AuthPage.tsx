import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock3,
  HeartHandshake,
  Hospital,
  LockKeyhole,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  UserRound,
  UsersRound,
  HeartPulse,
  Droplet,
} from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { BloodGroup, UserRole } from '../../types';

interface AuthPageProps {
  onAuthenticated: (role: UserRole) => void;
}

type LoginMode = 'individual' | 'hospital';
type IndividualRole = 'patient' | 'donor';
type AuthStep = 'details' | 'otp';

const DEMO_OTP = '123456';

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthenticated }) => {
  const { hospitals, loginPatient, loginDonor, loginHospital, setCurrentRole } = useBloodConnect();
  const [mode, setMode] = useState<LoginMode>('individual');
  const [individualRole, setIndividualRole] = useState<IndividualRole>('patient');
  const [step, setStep] = useState<AuthStep>('details');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id ?? 'hosp-1');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const selectedHospital = useMemo(
    () => hospitals.find((hospital) => hospital.id === hospitalId) ?? hospitals[0],
    [hospitalId, hospitals],
  );

  const activeRole: UserRole = mode === 'hospital' ? 'hospital' : individualRole;
  const displayRole = activeRole === 'hospital' ? 'Hospital team' : activeRole === 'donor' ? 'Blood donor' : 'Patient / attendant';

  const changeMode = (nextMode: LoginMode) => {
    setMode(nextMode);
    setStep('details');
    setOtp('');
    setError('');
  };

  const handleSendOtp = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!/^\d{10}$/.test(phone)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (mode === 'individual' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (mode === 'hospital' && !selectedHospital) {
      setError('Please select your hospital or blood bank.');
      return;
    }

    setIsSending(true);
    // Prototype flow: this simulates requesting an OTP. A server and SMS gateway
    // are required before OTPs can be delivered or verified in production.
    window.setTimeout(() => {
      setIsSending(false);
      setOtp('');
      setStep('otp');
    }, 550);
  };

  const handleVerifyOtp = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (otp !== DEMO_OTP) {
      setError('That code is not correct. For this demo, use 123456.');
      return;
    }

    setIsVerifying(true);
    window.setTimeout(() => {
      if (mode === 'hospital') {
        loginHospital(hospitalId);
      } else if (individualRole === 'donor') {
        loginDonor(`+91 ${phone}`, name.trim(), bloodGroup);
      } else {
        loginPatient(`+91 ${phone}`, name.trim());
      }
      setCurrentRole(activeRole);
      localStorage.setItem(
        'bloodconnect_auth_session_v1',
        JSON.stringify({ role: activeRole, phone: `+91 ${phone}`, signedInAt: new Date().toISOString() }),
      );
      setIsVerifying(false);
      onAuthenticated(activeRole);
    }, 450);
  };

  const colorClasses = activeRole === 'hospital'
    ? { selected: 'border-violet-500 bg-violet-50 text-violet-800', icon: 'bg-violet-100 text-violet-700', button: 'bg-violet-700 hover:bg-violet-800 shadow-violet-900/20', ring: 'focus:ring-violet-500', accent: 'text-violet-700', soft: 'bg-violet-50 text-violet-700 border-violet-100' }
    : activeRole === 'donor'
      ? { selected: 'border-rose-500 bg-rose-50 text-rose-800', icon: 'bg-rose-100 text-rose-700', button: 'bg-rose-700 hover:bg-rose-800 shadow-rose-900/20', ring: 'focus:ring-rose-500', accent: 'text-rose-700', soft: 'bg-rose-50 text-rose-700 border-rose-100' }
      : { selected: 'border-red-500 bg-red-50 text-red-800', icon: 'bg-red-100 text-red-700', button: 'bg-red-700 hover:bg-red-800 shadow-red-900/20', ring: 'focus:ring-red-500', accent: 'text-red-700', soft: 'bg-red-50 text-red-700 border-red-100' };

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-slate-900 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(480px,0.88fr)]">
      {/* Brand panel */}
      <section className="relative isolate overflow-hidden bg-[#190a10] px-6 py-8 text-white sm:px-10 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:px-14 lg:py-12 xl:px-20">
        <div className="pointer-events-none absolute -left-28 top-24 h-72 w-72 rounded-full bg-rose-700/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-red-500/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'radial-gradient(#fff 0.7px, transparent 0.7px)', backgroundSize: '18px 18px' }} />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-rose-700 shadow-lg shadow-red-950/50">
            <Droplet className="h-7 w-7 fill-white" strokeWidth={1.8} />
          </div>
          <div>
            <div className="text-xl font-black tracking-tight">BloodConnect<span className="text-rose-400">.</span></div>
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.22em] text-rose-100/55">Emergency blood network</div>
          </div>
        </div>

        <div className="relative z-10 mx-auto mt-9 max-w-xl pb-4 lg:mx-0 lg:my-auto lg:py-16">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-rose-100/90 backdrop-blur-sm">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
            Connecting people when every second matters
          </div>
          <h1 className="max-w-xl text-[2.55rem] font-black leading-[1.04] tracking-[-0.045em] sm:text-5xl xl:text-6xl">
            One small step.<br />
            <span className="bg-gradient-to-r from-rose-300 via-red-300 to-orange-200 bg-clip-text text-transparent">A life-changing</span><br />connection.
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-rose-50/65 sm:text-base">
            Find nearby blood availability, help someone in an emergency, or keep your hospital blood bank connected to people who need it most.
          </p>

          <div className="mt-8 grid max-w-lg grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-3.5 backdrop-blur-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-400/15 text-rose-200"><HeartPulse className="h-5 w-5" /></div>
              <div><div className="text-xs font-bold">Emergency-first</div><div className="mt-0.5 text-[10px] text-white/45">Fast access to help</div></div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-3.5 backdrop-blur-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-200"><ShieldCheck className="h-5 w-5" /></div>
              <div><div className="text-xs font-bold">Privacy in mind</div><div className="mt-0.5 text-[10px] text-white/45">Protected user details</div></div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-3.5 backdrop-blur-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-300/15 text-amber-200"><Activity className="h-5 w-5" /></div>
              <div><div className="text-xs font-bold">Live coordination</div><div className="mt-0.5 text-[10px] text-white/45">Donors, patients & hospitals</div></div>
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden items-center justify-between border-t border-white/10 pt-5 text-[11px] text-white/40 lg:flex">
          <span className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> Built for local communities</span>
          <span>Care starts with connection.</span>
        </div>
      </section>

      {/* Sign-in panel */}
      <section className="flex items-center justify-center px-4 py-8 sm:px-8 lg:min-h-screen lg:px-10 lg:py-12">
        <div className="w-full max-w-[490px]">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-700 text-white"><Droplet className="h-5 w-5 fill-white" /></div>
              <span className="font-black tracking-tight">BloodConnect</span>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500">MVP PREVIEW</span>
          </div>

          <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_80px_-32px_rgba(50,14,30,0.22)] sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.17em] text-slate-400"><LockKeyhole className="h-3.5 w-3.5" /> Secure sign in</div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-[28px]">
                  {step === 'otp' ? 'Verify your number' : 'Welcome to BloodConnect'}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-slate-500">
                  {step === 'otp' ? `Enter the 6-digit demo code for +91 ${phone}.` : 'Choose how you want to access the network.'}
                </p>
              </div>
              <div className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:flex ${colorClasses.icon}`}>
                {activeRole === 'hospital' ? <Building2 className="h-6 w-6" /> : activeRole === 'donor' ? <HeartHandshake className="h-6 w-6" /> : <UserRound className="h-6 w-6" />}
              </div>
            </div>

            {step === 'details' ? (
              <>
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
                  <button type="button" onClick={() => changeMode('individual')} className={`flex min-h-[55px] items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-extrabold transition sm:text-sm ${mode === 'individual' ? 'bg-white text-slate-900 shadow-sm ring-1 ring-black/[0.03]' : 'text-slate-500 hover:text-slate-800'}`}>
                    <UsersRound className="h-4 w-4" /> Donor / Patient
                  </button>
                  <button type="button" onClick={() => changeMode('hospital')} className={`flex min-h-[55px] items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-extrabold transition sm:text-sm ${mode === 'hospital' ? 'bg-white text-slate-900 shadow-sm ring-1 ring-black/[0.03]' : 'text-slate-500 hover:text-slate-800'}`}>
                    <Hospital className="h-4 w-4" /> Hospital
                  </button>
                </div>

                {mode === 'individual' && (
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => { setIndividualRole('patient'); setError(''); }} className={`rounded-2xl border p-3.5 text-left transition ${individualRole === 'patient' ? 'border-red-500 bg-red-50/80 ring-2 ring-red-100' : 'border-slate-200 hover:border-slate-300'}`}>
                      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${individualRole === 'patient' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}><UserRound className="h-4.5 w-4.5" /></div>
                      <div className="flex items-center justify-between gap-1"><span className="text-sm font-extrabold">Patient</span>{individualRole === 'patient' && <CheckCircle2 className="h-4 w-4 text-red-600" />}</div>
                      <p className="mt-1 text-[11px] leading-4 text-slate-500">Find available blood nearby</p>
                    </button>
                    <button type="button" onClick={() => { setIndividualRole('donor'); setError(''); }} className={`rounded-2xl border p-3.5 text-left transition ${individualRole === 'donor' ? 'border-rose-500 bg-rose-50/80 ring-2 ring-rose-100' : 'border-slate-200 hover:border-slate-300'}`}>
                      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${individualRole === 'donor' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'}`}><HeartHandshake className="h-4.5 w-4.5" /></div>
                      <div className="flex items-center justify-between gap-1"><span className="text-sm font-extrabold">Donor</span>{individualRole === 'donor' && <CheckCircle2 className="h-4 w-4 text-rose-600" />}</div>
                      <p className="mt-1 text-[11px] leading-4 text-slate-500">Help someone in need</p>
                    </button>
                  </div>
                )}

                {mode === 'hospital' && (
                  <div className="mt-5">
                    <label htmlFor="auth-hospital" className="mb-1.5 block text-xs font-bold text-slate-700">Hospital / blood bank</label>
                    <div className="relative">
                      <select id="auth-hospital" value={hospitalId} onChange={(event) => setHospitalId(event.target.value)} className={`w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-10 text-sm font-semibold outline-none transition focus:border-transparent focus:ring-2 ${colorClasses.ring}`}>
                        {hospitals.map((hospital) => <option key={hospital.id} value={hospital.id}>{hospital.name} · {hospital.city}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                    {selectedHospital && <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-slate-500"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{selectedHospital.address}</p>}
                  </div>
                )}

                <form className="mt-5 space-y-4" onSubmit={handleSendOtp}>
                  {mode === 'individual' && (
                    <div>
                      <label htmlFor="auth-name" className="mb-1.5 block text-xs font-bold text-slate-700">Full name</label>
                      <input id="auth-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" required className={`w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-transparent focus:bg-white focus:ring-2 ${colorClasses.ring}`} />
                    </div>
                  )}
                  <div>
                    <label htmlFor="auth-phone" className="mb-1.5 block text-xs font-bold text-slate-700">{mode === 'hospital' ? 'Official contact mobile' : 'Mobile number'}</label>
                    <div className={`flex rounded-xl border border-slate-200 bg-slate-50 transition focus-within:border-transparent focus-within:bg-white focus-within:ring-2 ${colorClasses.ring}`}>
                      <span className="flex items-center gap-1.5 border-r border-slate-200 px-3.5 text-sm font-bold text-slate-600"><span className="text-base">🇮🇳</span> +91</span>
                      <input id="auth-phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="98765 43210" required className="min-w-0 flex-1 rounded-r-xl bg-transparent px-3.5 py-3.5 text-sm font-semibold tracking-wide outline-none placeholder:font-normal placeholder:text-slate-400" />
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] leading-4 text-slate-400"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Your number is used for account verification.</p>
                  </div>

                  {mode === 'individual' && individualRole === 'donor' && (
                    <div>
                      <label htmlFor="auth-blood-group" className="mb-1.5 block text-xs font-bold text-slate-700">Your blood group</label>
                      <select id="auth-blood-group" value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value as BloodGroup)} className={`w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-semibold outline-none focus:border-transparent focus:ring-2 ${colorClasses.ring}`}>
                        {(['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as BloodGroup[]).map((group) => <option key={group}>{group}</option>)}
                      </select>
                    </div>
                  )}

                  {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs font-semibold leading-5 text-red-700">{error}</div>}
                  <button type="submit" disabled={isSending || phone.length !== 10 || (mode === 'individual' && name.trim().length < 2)} className={`group flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${colorClasses.button}`}>
                    {isSending ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />Sending code…</> : <>Continue with mobile <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></>}
                  </button>
                </form>
              </>
            ) : (
              <form className="mt-1 space-y-5" onSubmit={handleVerifyOtp}>
                <div className={`rounded-2xl border p-4 ${colorClasses.soft}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white"><MessageSquareText className="h-5 w-5" /></div>
                    <div className="min-w-0 flex-1"><p className="text-sm font-extrabold">Verification requested for +91 {phone}</p><p className="mt-1 text-xs leading-5 opacity-80">Sign in as {displayRole.toLowerCase()}. SMS delivery is simulated in this preview.</p></div>
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-otp" className="mb-2 block text-xs font-bold text-slate-700">6-digit verification code</label>
                  <input id="auth-otp" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="• • • • • •" className={`w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center font-mono text-2xl font-black tracking-[0.45em] outline-none transition focus:border-transparent focus:bg-white focus:ring-2 ${colorClasses.ring}`} />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>Demo code: <strong className="font-mono text-slate-800">123456</strong></span>
                    <button type="button" onClick={() => { setStep('details'); setOtp(''); setError(''); }} className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-3.5 w-3.5" /> Edit details</button>
                  </div>
                </div>

                {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs font-semibold leading-5 text-red-700">{error}</div>}
                <button type="submit" disabled={isVerifying || otp.length !== 6} className={`group flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${colorClasses.button}`}>
                  {isVerifying ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />Verifying…</> : <>Verify & open dashboard <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></>}
                </button>
                <p className="text-center text-[11px] leading-5 text-slate-400">No real SMS is sent in this MVP preview. A production release needs an OTP service and server-side verification.</p>
              </form>
            )}

            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Your privacy and safety matter</div>
              <p className="mt-2 text-center text-[10px] leading-5 text-slate-400">By continuing, you agree to use BloodConnect responsibly and provide accurate information.</p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-5 text-[10px] font-semibold text-slate-400">
            <span className="flex items-center gap-1.5"><BadgeCheck className="h-3.5 w-3.5" />Community driven</span>
            <span className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />Made for urgent moments</span>
          </div>
          <p className="mt-4 text-center text-[10px] text-slate-400">BloodConnect · Emergency Blood Donor Network</p>
        </div>
      </section>
    </div>
  );
};
