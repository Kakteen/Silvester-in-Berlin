import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Translations } from '../i18n/translations';

interface PWAInstallButtonProps {
  t: Translations;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border-[2.5px] border-[#1a1715] bg-[#f6c945] px-3.5 py-2 text-xs font-extrabold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#eab933] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>{t.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border-[2.5px] border-[#1a1715] bg-[#f6c945] px-3.5 py-2 text-xs font-extrabold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#eab933] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{t.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231b14]/60 p-4 backdrop-blur-[1.5px]">
            <div className="w-full max-w-sm rounded-xl border-[3px] border-[#1a1715] bg-[#fdf3dd] p-6 text-[#1a1715] shadow-[0_8px_0_#1a1715]">
              <h3 className="font-display text-lg font-extrabold">{t.iosTitle}</h3>
              <p className="mt-3 text-sm font-medium leading-relaxed text-[#574b3e]">
                {t.iosStep1}
                <br />
                {t.iosStep2}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-11 w-full rounded-lg border-[2.5px] border-[#1a1715] bg-[#76b958] px-4 py-2.5 text-sm font-extrabold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#69aa4d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c945]"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
