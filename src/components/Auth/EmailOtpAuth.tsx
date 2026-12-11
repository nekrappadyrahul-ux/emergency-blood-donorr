import React, { useState } from 'react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { UserRole } from '../../types';
import { ArrowRight, CheckCircle2, Mail, ShieldCheck, X } from 'lucide-react';

interface EmailOtpAuthCardProps {
  defaultRole?: UserRole;
  title?: string;
  subtitle?: string;
  onSuccess?: () => void;
  onClose?: () => void;
}

export const EmailOtpAuthCard: React.FC<EmailOtpAuthCardProps> = ({
  defaultRole = 'patient' as UserRole,
  title = 'Sign in with Email OTP',
  subtitle = 'Verify your email to request blood, register as a donor, or manage hospital stock',
  onSuccess,
  onClose,
}) => {
  const { sendEmailOtp, verifyEmailOtp } = useBloodConnect();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [otpCode, setOtpCode] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsSending(true);
    try {
      await sendEmailOtp(email, {
        name: name.trim() || undefined,
        phone: phone.trim() || undefined,
        role: defaultRole,
      });
      setStep('otp');
      setInfoMessage(`Verification code sent to ${email.trim().toLowerCase()}. Check your inbox (and spam).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send verification code');
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = otpCode.replace(/\s+/g, '');
    if (cleaned.length < 6) {
      setError('Enter the 6-digit code from your Supabase email.');
      return;
    }

    setIsVerifying(true);
    try {
      await verifyEmailOtp(email, cleaned);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired OTP code');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl relative">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="text-center pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="w-12 h-12 mx-auto mb-3 bg-red-600 rounded-2xl flex items-center justify-center text-white text-xl shadow-lg shadow-red-500/25">
          🩸
        </div>
        <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          {subtitle}
        </p>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-medium">
          {error}
        </div>
      )}

      {infoMessage && (
        <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{infoMessage}</span>
        </div>
      )}

      {step === 'email' ? (
        <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
              Email Address *
            </label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                id="auth-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Full Name
              </label>
              <input
                id="auth-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-red-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Phone (Optional)
              </label>
              <input
                id="auth-phone-input"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 11223"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-red-500 outline-none"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Secured by Supabase Email OTP & role-based Row-Level Security
          </p>

          <button
            id="auth-send-otp-btn"
            type="submit"
            disabled={isSending}
            className="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm shadow-md shadow-red-500/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {isSending ? (
              <span>Sending Email OTP...</span>
            ) : (
              <>
                <span>Send Verification Code</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
              6-Digit Email OTP Code
            </label>
            <input
              id="auth-otp-code-input"
              type="text"
              inputMode="numeric"
              maxLength={8}
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full px-4 py-3.5 text-center text-2xl font-black font-mono tracking-[0.35em] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 outline-none"
            />
            <p className="text-[11px] text-slate-400 mt-1.5 text-center">
              Tip: If your Supabase project uses Magic Links by default, clicking the email link will also sign you in automatically.
            </p>
          </div>

          <button
            id="auth-verify-otp-btn"
            type="submit"
            disabled={isVerifying}
            className="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm shadow-md shadow-red-500/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {isVerifying ? 'Verifying Code...' : 'Verify & Continue'}
          </button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setOtpCode('');
                setError(null);
              }}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              ← Change Email
            </button>
            <button
              type="button"
              disabled={isSending}
              onClick={handleSendOtp}
              className="font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
            >
              Resend Code
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export const EmailOtpAuthModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  defaultRole?: UserRole;
}> = ({ isOpen, onClose, defaultRole = 'patient' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <EmailOtpAuthCard
        defaultRole={defaultRole}
        onSuccess={onClose}
        onClose={onClose}
      />
    </div>
  );
};
