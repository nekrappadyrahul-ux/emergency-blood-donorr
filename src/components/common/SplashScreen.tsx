import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Droplet } from 'lucide-react';

const SPLASH_SEEN_KEY = 'bloodconnect_splash_seen_v1';

export const SplashScreen: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return false;
      return !sessionStorage.getItem(SPLASH_SEEN_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => setVisible(false), 1650);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[100] bg-black text-white flex flex-col items-center justify-center p-6 cursor-pointer select-none"
        >
          <div className="relative flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-[#8A0303] flex items-center justify-center shadow-[0_0_32px_rgba(138,3,3,0.75)] animate-bc-drop-fall">
              <Droplet className="w-8 h-8 fill-white text-white" />
            </div>

            <svg viewBox="0 0 240 36" className="w-56 h-9 mt-5" aria-hidden="true">
              <path
                d="M0 18 H68 L80 6 L90 30 L102 3 L114 26 L124 18 H240"
                fill="none"
                stroke="#A4161A"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-bc-ecg"
              />
            </svg>

            <p className="mt-2 text-lg font-black tracking-tight">BloodConnect</p>
            <p className="text-[11px] text-[#9A9A9A] mt-0.5">Tap anywhere to skip</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
