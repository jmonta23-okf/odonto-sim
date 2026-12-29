/**
 * pinConfig.test.ts — proves del PIN docent d'exemple i del seu avís.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import { isDefaultTeacherPin, DEFAULT_TEACHER_PIN } from '../pinConfig';

describe('isDefaultTeacherPin', () => {
  it("detecta el PIN d'exemple i el valor buit", () => {
    expect(DEFAULT_TEACHER_PIN).toBe('1234');
    expect(isDefaultTeacherPin('1234')).toBe(true);
    expect(isDefaultTeacherPin(' 1234 ')).toBe(true);
    expect(isDefaultTeacherPin('')).toBe(true);
    expect(isDefaultTeacherPin(undefined)).toBe(true);
    expect(isDefaultTeacherPin(null)).toBe(true);
  });

  it("un PIN definit pel centre no es considera d'exemple", () => {
    expect(isDefaultTeacherPin('B7k2')).toBe(false);
    expect(isDefaultTeacherPin('12345')).toBe(false);
  });
});
