/**
 * patientAppearance.ts
 * Perfil visual determinista del pacient 3D (sexe, edat, to de pell,
 * cabell, pentinat, ulls, proporcions facials i vestimenta).
 */
import type { PatientAvatar } from '@/types';
import { isFemaleFirstName } from '@/data/patientGenerator';

export type FemaleHairStyle = 'long-layered' | 'ponytail' | 'bob';
export type MaleHairStyle = 'short-crop' | 'side-part' | 'senior-short';
export type HairStyle = FemaleHairStyle | MaleHairStyle;

export interface PatientAppearance {
  sex: 'F' | 'M';
  isFemale: boolean;
  isChild: boolean;
  isSenior: boolean;
  skinColor: string;
  skinShade: string;
  cheekBlush: string;
  lipColor: string;
  hairColor: string;
  hairHighlight: string;
  browColor: string;
  irisColor: string;
  shirtColor: string;
  shirtShade: string;
  pantsColor: string;
  shoeColor: string;
  hairStyle: HairStyle;
  hasEarrings: boolean;
  hasStubble: boolean;
  hasEyelashes: boolean;
  shoulderScale: number;
  neckScale: number;
  jawScaleX: number;
  headScale: number;
  browThickness: number;
  browArch: number;
}

const SKIN_PALETTES = [
  { base: '#F0D7C5', shade: '#DFBEA8', blush: '#DC9A93' },
  { base: '#E9CBB3', shade: '#D6B196', blush: '#D48F88' },
  { base: '#DEC0A3', shade: '#C9A482', blush: '#C8847C' },
  { base: '#CCA583', shade: '#B58966', blush: '#B7726B' },
  { base: '#F3DDD0', shade: '#E2C3B1', blush: '#E09E9B' },
];

const FEMALE_HAIR_COLORS = [
  { main: '#2B1F19', hi: '#4A352A' }, // Castany molt fosc
  { main: '#5A3A28', hi: '#7B5138' }, // Castany càlid
  { main: '#8A633C', hi: '#B08758' }, // Ros fosc / mel
  { main: '#6E3626', hi: '#964E38' }, // Caoba / rogenc
  { main: '#1C1A19', hi: '#383330' }, // Negre atzabeja
];

const MALE_HAIR_COLORS = [
  { main: '#241C17', hi: '#3E3028' },
  { main: '#4A3326', hi: '#6B4B38' },
  { main: '#6B523B', hi: '#8C6E52' },
  { main: '#1A1A1A', hi: '#363636' },
];

const SENIOR_HAIR_COLORS = [
  { main: '#A8ADB5', hi: '#CBD0D6' },
  { main: '#8E949E', hi: '#B8BEC7' },
  { main: '#C4C8CE', hi: '#E2E5E9' },
];

const IRIS_COLORS = ['#4A3525', '#5C6F52', '#3F5E78', '#6B5439', '#4E6B68'];

const FEMALE_SHIRTS = [
  { main: '#8FA9BA', shade: '#748E9F' }, // Blau gris suau
  { main: '#9E8C9E', shade: '#827182' }, // Malva empolsat
  { main: '#7E9E95', shade: '#66847B' }, // Sàlvia
  { main: '#BFA39A', shade: '#A3867D' }, // Rosa sorra
];

const MALE_SHIRTS = [
  { main: '#5C768D', shade: '#485F73' }, // Blau pissarra
  { main: '#6C7A82', shade: '#546168' }, // Gris pedra
  { main: '#586E65', shade: '#43554E' }, // Verd oliva suau
  { main: '#4F5D75', shade: '#3D485C' }, // Marí apagat
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function resolvePatientAppearance(
  patient: Pick<PatientAvatar, 'id' | 'name' | 'age' | 'type' | 'sex'>,
  sexOverride?: 'M' | 'F' | null
): PatientAppearance {
  const seed = hashString(`${patient.id}:${patient.name}`);
  const detectedSex: 'F' | 'M' =
    sexOverride ?? patient.sex ?? (isFemaleFirstName(patient.name) ? 'F' : 'M');
  const isFemale = detectedSex === 'F';
  const isChild = patient.type === 'child' || patient.age <= 13;
  const isSenior = patient.type === 'edentulous' || patient.age >= 62;

  const skin = SKIN_PALETTES[seed % SKIN_PALETTES.length];
  const hairPool = isSenior
    ? SENIOR_HAIR_COLORS
    : isFemale
    ? FEMALE_HAIR_COLORS
    : MALE_HAIR_COLORS;
  const hair = hairPool[(seed >> 3) % hairPool.length];
  const irisColor = IRIS_COLORS[(seed >> 5) % IRIS_COLORS.length];

  const shirtPool = isFemale ? FEMALE_SHIRTS : MALE_SHIRTS;
  const shirt = shirtPool[(seed >> 7) % shirtPool.length];

  let hairStyle: HairStyle;
  if (isFemale) {
    const fStyles: FemaleHairStyle[] = isSenior
      ? ['bob', 'ponytail', 'bob']
      : ['long-layered', 'ponytail', 'bob'];
    hairStyle = fStyles[(seed >> 2) % fStyles.length];
  } else {
    const mStyles: MaleHairStyle[] = isSenior
      ? ['senior-short', 'side-part']
      : ['short-crop', 'side-part'];
    hairStyle = mStyles[(seed >> 2) % mStyles.length];
  }

  return {
    sex: detectedSex,
    isFemale,
    isChild,
    isSenior,
    skinColor: skin.base,
    skinShade: skin.shade,
    cheekBlush: skin.blush,
    lipColor: isFemale ? '#C07172' : '#B57D78',
    hairColor: hair.main,
    hairHighlight: hair.hi,
    browColor: isSenior ? '#7B8087' : hair.main,
    irisColor,
    shirtColor: shirt.main,
    shirtShade: shirt.shade,
    pantsColor: isFemale ? '#3C4757' : '#334155',
    shoeColor: isFemale ? '#475569' : '#2C3542',
    hairStyle,
    hasEarrings: isFemale && !isChild,
    hasStubble: !isFemale && !isChild && !isSenior && (seed % 3 !== 0),
    hasEyelashes: isFemale,
    shoulderScale: isChild ? 0.82 : isFemale ? 0.9 : 1.04,
    neckScale: isChild ? 0.84 : isFemale ? 0.86 : 1.0,
    jawScaleX: isChild ? 0.92 : isFemale ? 0.91 : 1.0,
    headScale: isChild ? 0.92 : isFemale ? 0.96 : 1.0,
    browThickness: isFemale ? 0.0036 : 0.0056,
    browArch: isFemale ? 0.2 : 0.08,
  };
}
