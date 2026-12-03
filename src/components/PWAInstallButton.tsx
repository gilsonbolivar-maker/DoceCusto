import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-choco-800 px-3.5 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-choco-900 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-4 w-4" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-choco-200 bg-white px-3 py-2 text-xs font-semibold text-choco-800 transition-colors hover:bg-cream-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Instalar no iPad/iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-choco-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl border border-choco-200 bg-cream-50 p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-choco-900">
                  Instalar Custo Doce
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-choco-700 hover:bg-cream-200 cursor-pointer"
                  aria-label="Fechar instruções"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-choco-700">
                Para usar offline como aplicativo no iPhone ou iPad:
              </p>
              <ol className="mt-3 space-y-2 text-sm text-choco-800">
                <li className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-choco-900">
                    1
                  </span>
                  <span>
                    Toque no botão <Share className="inline h-4 w-4 mx-0.5" /> <strong>Compartilhar</strong> do Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-choco-900">
                    2
                  </span>
                  <span>
                    Role e toque em <strong>Adicionar à Tela de Início</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-choco-800 py-2.5 text-sm font-semibold text-cream-50 hover:bg-choco-900 cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-20 left-4 z-40 md:bottom-4 flex items-center gap-2 rounded-xl border border-choco-300 bg-choco-800 px-3.5 py-2 text-xs font-medium text-cream-50 shadow-lg">
      <WifiOff className="h-4 w-4 text-rose-200" />
      <span>Modo offline — seus dados continuam salvos no aparelho</span>
    </div>
  );
};
