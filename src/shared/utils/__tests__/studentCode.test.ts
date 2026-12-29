/**
 * studentCode.test.ts
 * Proves de la validació estricta del codi/àlies d'alumne (pseudonimització).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  validateStudentCode,
  isValidStudentCode,
  STUDENT_CODE_ERROR_TEXT,
} from '../studentCode';

describe('validateStudentCode · accepta codis d\'aula', () => {
  it.each(['HBD01', 'A01', 'G205', 'demo3d', 'DEMO3D', 'alumne-01', 'HBD_02'])('accepta %s', (code) => {
    expect(validateStudentCode(code)).toBeNull();
    expect(isValidStudentCode(code)).toBe(true);
  });
});

describe('validateStudentCode · rebutja DNI/NIE i telèfons', () => {
  it.each(['12345678Z', '12345678-Z', '12345678_Z', 'X1234567_L', 'x1234567l', '612345678', '12345678'])(
    'rebutja %s com a DNI/telèfon',
    (code) => {
      expect(validateStudentCode(code)).toBe('dni');
      expect(STUDENT_CODE_ERROR_TEXT.dni).toMatch(/DNI/);
    }
  );
});

describe('validateStudentCode · rebutja noms i cognoms', () => {
  it.each(['Maria.Garcia', 'Joan Marti', 'Josep_Montañà', 'maria@escola.cat', 'Pérez'])(
    'rebutja %s',
    (code) => {
      expect(validateStudentCode(code)).not.toBeNull();
      expect(['spaces', 'name', 'chars', 'format']).toContain(validateStudentCode(code));
    }
  );
});

describe('validateStudentCode · altres errors', () => {
  it('buit → required', () => {
    expect(validateStudentCode('   ')).toBe('required');
  });
  it('massa curt → too_short', () => {
    expect(validateStudentCode('A')).toBe('too_short');
  });
  it('sense xifres → format', () => {
    expect(validateStudentCode('HBD')).toBe('format');
  });
  it('massa llarg → chars', () => {
    expect(validateStudentCode('HBD010203040506')).toBe('chars');
  });
  it('caràcters prohibits → chars', () => {
    expect(validateStudentCode('HBD01!')).toBe('chars');
  });
  it('tots els missatges són textos no buits', () => {
    for (const msg of Object.values(STUDENT_CODE_ERROR_TEXT)) {
      expect(msg.trim().length).toBeGreaterThan(10);
    }
  });
});
