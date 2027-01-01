import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export type NoticeTone = 'success' | 'warning' | 'error' | 'info';

export interface InlineNoticeProps {
  tone: NoticeTone;
  message: string;
  onDismiss?: () => void;
  theme?: 'dark' | 'light';
  className?: string;
}

export const InlineNotice: React.FC<InlineNoticeProps> = ({
  tone,
  message,
  onDismiss,
  theme = 'dark',
  className = '',
}) => {
  const isLight = theme === 'light';

  const config = {
    success: {
      icon: CheckCircle2,
      role: 'status' as const,
      styles: isLight
        ? 'bg-teal-50 border-teal-200 text-teal-800'
        : 'bg-teal-950/60 border-teal-700/60 text-teal-200',
    },
    warning: {
      icon: AlertTriangle,
      role: 'alert' as const,
      styles: isLight
        ? 'bg-amber-50 border-amber-200 text-amber-900'
        : 'bg-amber-950/60 border-amber-700/60 text-amber-200',
    },
    error: {
      icon: XCircle,
      role: 'alert' as const,
      styles: isLight
        ? 'bg-red-50 border-red-200 text-red-800'
        : 'bg-red-950/60 border-red-700/60 text-red-200',
    },
    info: {
      icon: Info,
      role: 'status' as const,
      styles: isLight
        ? 'bg-sky-50 border-sky-200 text-sky-900'
        : 'bg-sky-950/60 border-sky-700/60 text-sky-200',
    },
  }[tone];

  const Icon = config.icon;

  return (
    <div
      role={config.role}
      className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border text-xs leading-relaxed ${config.styles} ${className}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tancar avís"
          className="p-0.5 rounded hover:bg-black/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
