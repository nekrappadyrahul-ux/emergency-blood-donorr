import React, { useEffect, useState } from 'react';
import { CheckCircle2, Droplet } from 'lucide-react';

export const CountUpNumber: React.FC<{ value: number; durationMs?: number; className?: string }> = ({
  value,
  durationMs = 650,
  className = '',
}) => {
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const startVal = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return <span className={className}>{display}</span>;
};

export const SkeletonCard: React.FC<{ lines?: number; className?: string }> = ({
  lines = 3,
  className = '',
}) => (
  <div
    className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse space-y-3 ${className}`}
  >
    <div className="h-4 w-1/3 rounded-md bg-slate-200 dark:bg-slate-800" />
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className={`h-3 rounded-md bg-slate-100 dark:bg-slate-800/80 ${
          idx === lines - 1 ? 'w-2/3' : 'w-full'
        }`}
      />
    ))}
  </div>
);

export const SuccessBloodDropModal: React.FC<{
  open: boolean;
  title: string;
  subtitle: string;
  onClose: () => void;
}> = ({ open, title, subtitle, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center shadow-2xl">
        <div className="relative mx-auto w-20 h-20 rounded-full bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center overflow-hidden border-2 border-rose-200 dark:border-rose-900">
          <div className="absolute inset-0 bg-rose-600/90 animate-bc-drop-fill" />
          <Droplet className="relative z-10 w-9 h-9 text-white fill-white" />
          <CheckCircle2 className="absolute -bottom-0.5 -right-0.5 z-20 w-7 h-7 text-emerald-500 bg-white dark:bg-slate-900 rounded-full" />
        </div>
        <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition cursor-pointer"
        >
          Continue
        </button>
      </div>
    </div>
  );
};
