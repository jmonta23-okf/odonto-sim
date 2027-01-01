/**
 * Component compacte de selecció d'idioma (CA / ES / EN)
 * Sincronitzat amb i18next i persistit a localStorage.
 */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';

export type SupportedLanguage = 'ca' | 'es' | 'en';

interface LanguageSwitcherProps {
  compact?: boolean;
  onChange?: (lang: SupportedLanguage) => void;
}

const LANGUAGES: Array<{ code: SupportedLanguage; label: string; title: string }> = [
  { code: 'ca', label: 'CA', title: 'Català' },
  { code: 'es', label: 'ES', title: 'Español' },
  { code: 'en', label: 'EN', title: 'English' },
];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
  onChange,
}) => {
  const { i18n, t } = useTranslation();
  const activeLang = (i18n.resolvedLanguage || i18n.language || 'ca').slice(0, 2);

  const handleSelect = (lang: SupportedLanguage) => {
    i18n.changeLanguage(lang);
    onChange?.(lang);
    clinicalAudio.play('panel-button');
  };

  return (
    <div
      role="group"
      aria-label={t('common.language', 'Idioma')}
      className={`inline-flex items-center gap-0.5 rounded-lg bg-slate-200/75 dark:bg-slate-800/85 p-0.5 shrink-0 ${
        compact ? '' : 'border border-slate-200/70 dark:border-slate-700/70'
      }`}
    >
      {LANGUAGES.map((lang) => {
        const isActive = activeLang === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            title={lang.title}
            aria-pressed={isActive}
            onClick={() => handleSelect(lang.code)}
            className={`${
              compact ? 'px-1.5 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
            } font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isActive
                ? 'bg-white dark:bg-[#111A2B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
};
