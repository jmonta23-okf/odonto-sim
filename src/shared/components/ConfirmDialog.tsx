import React, { useEffect, useRef } from 'react';
import { AlertTriangle, ShieldAlert, Info, X } from 'lucide-react';

export type ConfirmDialogTone = 'warning' | 'danger' | 'info';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmDialogTone;
  hideCancel?: boolean;
  theme?: 'dark' | 'light';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  detail,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancel·lar',
  tone = 'warning',
  hideCancel = false,
  theme = 'dark',
  onConfirm,
  onCancel,
}) => {
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    confirmButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const isLight = theme === 'light';

  const toneStyles = {
    danger: {
      icon: ShieldAlert,
      iconBg: isLight ? 'bg-red-100 text-red-700' : 'bg-red-500/15 text-red-400',
      border: isLight ? 'border-red-200' : 'border-red-500/40',
      confirmBtn: 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500',
    },
    warning: {
      icon: AlertTriangle,
      iconBg: isLight ? 'bg-amber-100 text-amber-700' : 'bg-amber-500/15 text-amber-400',
      border: isLight ? 'border-amber-200' : 'border-amber-500/40',
      confirmBtn: 'bg-amber-600 hover:bg-amber-700 text-white focus:ring-amber-500',
    },
    info: {
      icon: Info,
      iconBg: isLight ? 'bg-[#2E5F7A]/10 text-[#2E5F7A]' : 'bg-[#2E5F7A]/30 text-sky-300',
      border: isLight ? 'border-slate-200' : 'border-slate-700',
      confirmBtn: 'bg-[#2E5F7A] hover:bg-[#234A60] text-white focus:ring-[#2E5F7A]',
    },
  }[tone];

  const Icon = toneStyles.icon;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      onClick={onCancel}
    >
      <div
        className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${
          isLight
            ? `bg-white text-slate-900 ${toneStyles.border}`
            : `bg-[#111A2B] text-slate-100 ${toneStyles.border}`
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${toneStyles.iconBg}`}>
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h2
                  id="confirm-dialog-title"
                  className={`font-display text-base font-semibold leading-snug ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={onCancel}
                  aria-label="Tancar diàleg"
                  className={`p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isLight
                      ? 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p
                id="confirm-dialog-description"
                className={`mt-2 text-sm leading-relaxed whitespace-pre-line ${
                  isLight ? 'text-slate-600' : 'text-slate-300'
                }`}
              >
                {message}
              </p>
              {detail && (
                <p
                  className={`mt-3 text-xs leading-relaxed px-3 py-2 rounded-lg border ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-600'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400'
                  }`}
                >
                  {detail}
                </p>
              )}
            </div>
          </div>
        </div>

        <div
          className={`px-6 py-4 flex items-center justify-end gap-2 border-t ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0D1526] border-slate-800'
          }`}
        >
          {!hideCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                isLight
                  ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                  : 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {cancelLabel}
            </button>
          )}
          <button
            ref={confirmButtonRef}
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 ${
              isLight ? 'focus:ring-offset-slate-50' : 'focus:ring-offset-[#0D1526]'
            } ${toneStyles.confirmBtn}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
