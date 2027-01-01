/** xcpMeta.ts — lògica pura del posicionador XCP (Rinn) codificat per colors.
 *  Separat del component 3D per poder-se testar sense WebGL i perquè el fitxer
 *  del component només exporti components (react-refresh).
 *  © ODONTO-SIM v1.0 · Josep Montañà Piqué · GPL-3.0 */
import { RadiographicTechnique, XCPColor } from '@/types';

export interface XCPMeta {
  color: XCPColor;
  hex: string;
  accentHex: string;
  label: string;
  description: string;
}

export function resolveXCPMeta(
  technique: RadiographicTechnique,
  tooth?: string
): XCPMeta {
  if (technique === RadiographicTechnique.Bitewing) {
    return {
      color: XCPColor.Red,
      hex: '#DC2626',
      accentHex: '#FCA5A5',
      label: 'XCP Vermell',
      description: 'Aleta de mossegada (corones posteriors)',
    };
  }

  const match = /^(\d)\.(\d)$/.exec(tooth ?? '');
  const toothNum = match ? Number(match[2]) : 6;
  if (toothNum >= 1 && toothNum <= 3) {
    return {
      color: XCPColor.Blue,
      hex: '#2563EB',
      accentHex: '#93C5FD',
      label: 'XCP Blau',
      description: 'Regió anterior (incisius i canins)',
    };
  }

  return {
    color: XCPColor.Yellow,
    hex: '#EAB308',
    accentHex: '#FDE047',
    label: 'XCP Groc',
    description: 'Regió posterior (premolars i molars)',
  };
}
