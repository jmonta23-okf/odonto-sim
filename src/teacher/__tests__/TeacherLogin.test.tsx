/**
 * TeacherLogin.test.tsx — proves de regressió de la pantalla d'accés docent.
 *
 * El taulell té un accés ÚNIC de professorat amb PIN: no hi ha selector de rol
 * (els rols només canviaven el nom mostrat, cap permís). Es blinden:
 *   1) el camp del PIN operatiu i el botó d'accés;
 *   2) cap selector de rol ni opcions `admin`/`higiene` ni noms inventats;
 *   3) el text informatiu del que permet el panell;
 *   4) les icones decoratives `absolute` dels camps amb `pointer-events-none`
 *      (capturaven els clics de la franja esquerra del camp) i cap capa
 *      `fixed`/`inset-0` que pugui tapar el formulari.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TeacherLogin } from '../TeacherLogin';

const html = renderToStaticMarkup(React.createElement(TeacherLogin));

describe('TeacherLogin — accés únic amb PIN', () => {
  it('demana el PIN i ofereix el botó d’accés', () => {
    expect(html).toContain('id="teacher-pin"');
    expect(html).toMatch(/PIN d(?:&#x27;|')accés docent/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>[^<]*Accedir al Taulell/);
  });

  it('no hi ha selector de rol ni noms inventats', () => {
    expect(html).not.toContain('teacher-role');
    expect(html).not.toContain('<select');
    expect(html).not.toMatch(/value="admin"|value="higiene"|value="docent"/);
    expect(html).not.toMatch(/Dr\. Puig|Dra\. Garcia|Administrador/);
  });

  it('explica clarament què permet el panell i que no hi ha rols diferents', () => {
    expect(html).toContain('Amb aquest PIN accedeixes a tot el Taulell Docent');
    expect(html).toMatch(/RA5\/RA6/);
    expect(html).toContain('SAGA');
    expect(html).toMatch(/no hi ha rols ni permisos diferents/i);
  });

  it('el camp del PIN és operatiu: type password, numèric, obligatori, ni disabled ni readOnly', () => {
    const input =
      [...html.matchAll(/<input\b[^>]*>/g)].map((m) => m[0]).find((t) => t.includes('id="teacher-pin"')) ?? '';
    expect(input).not.toBe('');
    expect(input).toContain('type="password"');
    expect(input).toMatch(/inputmode="numeric"/i);
    expect(input).toContain('required');
    expect(input).not.toMatch(/\sdisabled(?:="")?/);
    expect(input).not.toMatch(/\sreadonly(?:="")?/);
  });

  it("les icones decoratives absolutes dels camps són transparents als clics (pointer-events-none)", () => {
    const svgs = [...html.matchAll(/<svg\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => /class="[^"]*\babsolute\b/.test(tag));
    expect(svgs.length).toBeGreaterThanOrEqual(1);
    for (const tag of svgs) {
      expect(tag, `la icona ${tag.slice(0, 60)}… ha de portar pointer-events-none`).toMatch(
        /class="[^"]*\bpointer-events-none\b/
      );
      expect(tag, `la icona ${tag.slice(0, 60)}… ha de portar aria-hidden="true"`).toContain(
        'aria-hidden="true"'
      );
    }
  });

  it('cap capa fixed/inset-0 no pot tapar el formulari de login', () => {
    expect(html).not.toMatch(/class="[^"]*\binset-0\b/);
    expect(html).not.toMatch(/class="[^"]*\bfixed\b/);
  });
});
