/**
 * patientAppearance.test.ts
 * Proves del perfil visual determinista del pacient 3D: mateix pacient →
 * mateixa aparença, i rangs coherents segons sexe i edat (infant, adult, gran).
 *
 * © ODONTO-SIM v1.0 · Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import { resolvePatientAppearance, type PatientAppearance } from '../patientAppearance';
import type { PatientAvatar } from '@/types';

interface StubInput {
  id?: string;
  name?: string;
  age?: number;
  type?: 'adult' | 'child' | 'edentulous';
  sex?: 'M' | 'F';
}

function patient(o: StubInput = {}): Pick<PatientAvatar, 'id' | 'name' | 'age' | 'type' | 'sex'> {
  return {
    id: o.id ?? 'pac_001',
    name: o.name ?? 'Martí Soler',
    age: o.age ?? 35,
    type: o.type ?? 'adult',
    sex: o.sex ?? 'M',
  } as unknown as Pick<PatientAvatar, 'id' | 'name' | 'age' | 'type' | 'sex'>;
}

const HEX = /^#[0-9A-Fa-f]{6}$/;

describe('determinisme', () => {
  it('el mateix pacient dona sempre la mateixa aparença', () => {
    const a = resolvePatientAppearance(patient());
    const b = resolvePatientAppearance(patient());
    expect(a).toEqual(b);
  });

  it('canvia l’aparença quan canvia la identitat del pacient (id o nom)', () => {
    const base = resolvePatientAppearance(patient({ id: 'pac_a' }));
    const altres = ['pac_b', 'pac_c', 'pac_d', 'pac_e', 'pac_f'].map((id) =>
      resolvePatientAppearance(patient({ id, name: `Pacient ${id}` }))
    );
    const combinacions = new Set([base, ...altres].map((p) => `${p.skinColor}|${p.hairColor}|${p.shirtColor}`));
    expect(combinacions.size).toBeGreaterThan(1);
  });

  it('no depèn de l’ordre de les crides (sense estat global)', () => {
    const p1 = patient({ id: 'pac_x', nam: undefined } as StubInput);
    const first = resolvePatientAppearance(p1);
    resolvePatientAppearance(patient({ id: 'altre', sex: 'F', age: 70 }));
    expect(resolvePatientAppearance(p1)).toEqual(first);
  });
});

describe('sexe', () => {
  it('respecta el sexe del pacient i el sobreescriu amb sexOverride', () => {
    const home = resolvePatientAppearance(patient({ sex: 'M' }));
    expect(home.sex).toBe('M');
    expect(home.isFemale).toBe(false);

    const dona = resolvePatientAppearance(patient({ sex: 'F' }));
    expect(dona.sex).toBe('F');
    expect(dona.isFemale).toBe(true);

    expect(resolvePatientAppearance(patient({ sex: 'F' }), 'M').sex).toBe('M');
    expect(resolvePatientAppearance(patient({ sex: 'M' }), 'F').isFemale).toBe(true);
  });

  it('els rangs facials i de tòrax depenen del sexe (i de l’edat en els infants)', () => {
    const home = resolvePatientAppearance(patient({ sex: 'M', age: 35 }));
    const dona = resolvePatientAppearance(patient({ sex: 'F', age: 35 }));
    const nena = resolvePatientAppearance(patient({ sex: 'F', age: 9, type: 'child' }));

    expect(home.shoulderScale).toBeGreaterThan(dona.shoulderScale);
    expect(dona.shoulderScale).toBeGreaterThan(nena.shoulderScale);
    expect(home.jawScaleX).toBeGreaterThan(dona.jawScaleX);
    expect(nena.headScale).toBeLessThan(dona.headScale);
    expect(nena.browThickness).toBeLessThan(home.browThickness);
    expect(dona.browThickness).toBeLessThan(home.browThickness);
  });

  it('germanes/arracades i pestanyes només en dones adultes', () => {
    const dona = resolvePatientAppearance(patient({ sex: 'F', age: 30 }));
    const nena = resolvePatientAppearance(patient({ sex: 'F', age: 8, type: 'child' }));
    const home = resolvePatientAppearance(patient({ sex: 'M', age: 30 }));

    expect(dona.hasEarrings).toBe(true);
    expect(nena.hasEarrings).toBe(false);
    expect(home.hasEarrings).toBe(false);
    expect(dona.hasEyelashes).toBe(true);
    expect(home.hasEyelashes).toBe(false);
  });
});

describe('edat', () => {
  it('classifica infant, adult i gran segons edat i tipus', () => {
    expect(resolvePatientAppearance(patient({ age: 9, type: 'child' })).isChild).toBe(true);
    expect(resolvePatientAppearance(patient({ age: 13 })).isChild).toBe(true);
    expect(resolvePatientAppearance(patient({ age: 14 })).isChild).toBe(false);

    expect(resolvePatientAppearance(patient({ age: 62 })).isSenior).toBe(true);
    expect(resolvePatientAppearance(patient({ age: 61 })).isSenior).toBe(false);
    expect(resolvePatientAppearance(patient({ age: 30, type: 'edentulous' })).isSenior).toBe(true);
    expect(resolvePatientAppearance(patient({ age: 30, type: 'edentulous' })).isChild).toBe(false);
  });

  it('les persones grans porten cabell canós i celles grises', () => {
    const senior = resolvePatientAppearance(patient({ age: 70, sex: 'M' }));
    expect(['#A8ADB5', '#8E949E', '#C4C8CE']).toContain(senior.hairColor);
    expect(senior.browColor).toBe('#7B8087');
    expect(senior.hairStyle === 'senior-short' || senior.hairStyle === 'side-part').toBe(true);
    expect(senior.hasStubble).toBe(false);
  });

  it('el pentinat correspon al gènere i a l’edat', () => {
    const dones = ['pac_1', 'pac_2', 'pac_3', 'pac_4', 'pac_5'].map((id) =>
      resolvePatientAppearance(patient({ id, sex: 'F', age: 28 }))
    );
    for (const p of dones) expect(['long-layered', 'ponytail', 'bob']).toContain(p.hairStyle);

    const seniorDona = resolvePatientAppearance(patient({ sex: 'F', age: 70 }));
    expect(['bob', 'ponytail']).toContain(seniorDona.hairStyle);

    const home = resolvePatientAppearance(patient({ sex: 'M', age: 28 }));
    expect(['short-crop', 'side-part']).toContain(home.hairStyle);
  });
});

describe('rangs de color i coherència del perfil', () => {
  it('tots els colors són hexadecimals de 6 dígits', () => {
    const mostres: PatientAppearance[] = [
      resolvePatientAppearance(patient({ sex: 'M', age: 30 })),
      resolvePatientAppearance(patient({ sex: 'F', age: 30 })),
      resolvePatientAppearance(patient({ sex: 'F', age: 8, type: 'child' })),
      resolvePatientAppearance(patient({ sex: 'M', age: 72 })),
    ];
    for (const p of mostres) {
      for (const color of [
        p.skinColor, p.skinShade, p.cheekBlush, p.lipColor, p.hairColor, p.hairHighlight,
        p.browColor, p.irisColor, p.shirtColor, p.shirtShade, p.pantsColor, p.shoeColor,
      ]) {
        expect(color, `color invàlid: ${color}`).toMatch(HEX);
      }
    }
  });

  it('les escales de proporció es mantenen en un rang anatòmic raonable', () => {
    for (const edat of [7, 13, 25, 45, 63, 80]) {
      for (const sex of ['M', 'F'] as const) {
        const p = resolvePatientAppearance(patient({ sex, age: edat }));
        expect(p.shoulderScale).toBeGreaterThanOrEqual(0.8);
        expect(p.shoulderScale).toBeLessThanOrEqual(1.1);
        expect(p.neckScale).toBeGreaterThanOrEqual(0.8);
        expect(p.neckScale).toBeLessThanOrEqual(1.05);
        expect(p.jawScaleX).toBeGreaterThanOrEqual(0.9);
        expect(p.jawScaleX).toBeLessThanOrEqual(1.05);
        expect(p.headScale).toBeGreaterThanOrEqual(0.9);
        expect(p.headScale).toBeLessThanOrEqual(1.05);
        expect(p.browArch).toBeGreaterThan(0);
        expect(p.browArch).toBeLessThan(0.5);
      }
    }
  });
});
