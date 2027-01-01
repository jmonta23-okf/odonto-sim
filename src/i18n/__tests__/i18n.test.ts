/**
 * i18n.test.ts
 * Paritat honesta de claus entre `ca`, `es` i `en`: mateix conjunt exacte
 * de claus (les 190 del català) i cap valor buit.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import i18n from '../config';

type ResourceMap = Record<string, { translation: Record<string, string> }>;

const resources = i18n.options.resources as unknown as ResourceMap;
const LANGS = ['ca', 'es', 'en'] as const;

function dict(lang: (typeof LANGS)[number]): Record<string, string> {
  const bundle = resources[lang];
  expect(bundle, `falta l'idioma ${lang}`).toBeDefined();
  return bundle.translation;
}

describe('i18n · paritat de claus', () => {
  it('el català és l\'idioma complet amb 190 claus', () => {
    expect(Object.keys(dict('ca'))).toHaveLength(190);
  });

  it('es i en tenen exactament el mateix conjunt de claus que ca', () => {
    const caKeys = Object.keys(dict('ca')).sort();
    for (const lang of ['es', 'en'] as const) {
      const keys = Object.keys(dict(lang)).sort();
      expect(keys, `claus diferents a ${lang}`).toEqual(caKeys);
    }
  });

  it('cap valor buit ni fet només d\'espais en cap idioma', () => {
    for (const lang of LANGS) {
      const values = Object.entries(dict(lang));
      const buits = values.filter(([, v]) => typeof v !== 'string' || v.trim() === '');
      expect(buits, `valors buits a ${lang}`).toEqual([]);
    }
  });

  it('l\'idioma per defecte i de reserva és el català', () => {
    expect(i18n.options.lng).toBe('ca');
    const fb = i18n.options.fallbackLng;
    expect(Array.isArray(fb) ? fb : [fb]).toEqual(['ca']);
  });
});
