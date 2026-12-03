import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportJSON: () => string;
  onImportJSON: (raw: string) => { ok: boolean; message: string };
  onResetExamples: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  onExportJSON,
  onImportJSON,
  onResetExamples,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleDownload = () => {
    const json = onExportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `custo-doce-backup-${today}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFeedback({ ok: true, text: 'Backup exportado com sucesso!' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportJSON(content);
      setFeedback({ ok: result.ok, text: result.message });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-choco-900/50 sm:p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-choco-200 bg-cream-50 p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-choco-900">
            Backup e dados do aparelho
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-choco-700 hover:bg-cream-200 cursor-pointer"
            aria-label="Fechar janela de backup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-sm text-choco-700 leading-relaxed">
          Seus ingredientes, receitas e configurações ficam salvos neste aparelho. Exporte um
          backup em JSON para guardar uma cópia ou transferir para outro celular/iPad.
        </p>

        {feedback && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
              feedback.ok
                ? 'border-choco-200 bg-white text-choco-900'
                : 'border-rose-200 bg-rose-50 text-rose-600'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={handleDownload}
            className="flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-2xl bg-choco-800 px-5 py-3 text-sm font-semibold text-cream-50 hover:bg-choco-900 cursor-pointer"
          >
            <Download className="h-5 w-5" />
            <span>Exportar backup (JSON)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-2xl border border-choco-200 bg-white px-5 py-3 text-sm font-semibold text-choco-900 hover:bg-cream-100 cursor-pointer"
          >
            <Upload className="h-5 w-5" />
            <span>Importar backup (JSON)</span>
          </button>
        </div>

        <div className="mt-6 border-t border-cream-200 pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-semibold text-choco-600 hover:bg-cream-200/60 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restaurar receitas e insumos de exemplo</span>
            </button>
          ) : (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-xs font-medium text-choco-900">
                Isso vai substituir os dados atuais pelas 3 receitas de exemplo. Deseja continuar?
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 min-h-[40px] rounded-xl border border-choco-200 bg-white text-xs font-semibold text-choco-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetExamples();
                    setConfirmReset(false);
                    setFeedback({ ok: true, text: 'Exemplos restaurados com sucesso!' });
                  }}
                  className="flex-1 min-h-[40px] rounded-xl bg-rose-600 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
