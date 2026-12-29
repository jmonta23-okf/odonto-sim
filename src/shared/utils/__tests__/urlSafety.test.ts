/**
 * urlSafety.test.ts — proves de `isSafeHttpUrl()`.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import { isSafeHttpUrl } from '../urlSafety';

describe('isSafeHttpUrl', () => {
  it.each([
    'https://github.com/jmonta23-okf/odonto-sim',
    'http://example.org/docs',
    'https://www.boe.es/buscar/doc.php?id=BOE-A-2022-21682',
  ])('accepta %s', (url) => {
    expect(isSafeHttpUrl(url)).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html;base64,PHNjcmlwdD4=',
    'file:///etc/passwd',
    'vbscript:msgbox(1)',
    '//example.org/x',
    'docs/PRD.md',
    '',
    '   ',
  ])('rebutja %j', (url) => {
    expect(isSafeHttpUrl(url)).toBe(false);
  });

  it('rebutja valors que no són text', () => {
    expect(isSafeHttpUrl(null)).toBe(false);
    expect(isSafeHttpUrl(undefined)).toBe(false);
    expect(isSafeHttpUrl(42)).toBe(false);
  });
});
