/**
 * TeacherLogin.test.tsx — proves de regressió de la pantalla d'accés docent.
 *
 * Blinda el bloqueig reportat a /teacher: la pantalla mostra els rols i el PIN,
 * però les icones decoratives `absolute` dels camps (UserCog / KeyRound) es
 * pintaven A SOBRE del <select> i de l'<input> sense `pointer-events-none`, i
 * capturaven els clics: clicar-hi no obria el selector de rol ni enfocava el
 * camp del PIN. Aquí es comprova que la marca generada:
 *   1) té el selector de rol amb els tres rols i el camp del PIN operatius;
 *   2) cap icona decorativa absolutament posicionada dins del formulari no pot
 *      rebre clics (`pointer-events-none` + `aria-hidden="true"`);
 *   3) no hi ha cap capa `fixed`/`inset-0` que pugui tapar el formulari.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TeacherLogin } from '../TeacherLogin';

const html = renderToStaticMarkup(React.createElement(TeacherLogin));

/** Icones <svg> amb posicionament absolut (no haurien de capturar mai el punter). */
function absoluteSvgs(markup: string): string[] {
  return [...markup.matchAll(/<svg\b[^>]*>/g)]
    .map((m) => m[0])
    .filter((tag) => /class="[^"]*\babsolute\b/.test(tag));
}

describe('TeacherLogin — pantalla d’accés docent', () => {
  it('mostra el selector de rol amb els tres rols i el camp del PIN', () => {
    expect(html).toContain('id="teacher-role"');
    expect(html).toContain('id="teacher-pin"');
    expect(html).toMatch(/<option value="docent"[^>]*>Docent<\/option>/);
    expect(html).toMatch(/<option value="admin"[^>]*>Administració<\/option>/);
    expect(html).toMatch(/<option value="higiene"[^>]*>Higiene Bucodental<\/option>/);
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

  it('el selector de rol no està deshabilitat', () => {
    const select =
      [...html.matchAll(/<select\b[^>]*>/g)].map((m) => m[0]).find((t) => t.includes('id="teacher-role"')) ?? '';
    expect(select).not.toBe('');
    expect(select).not.toMatch(/\sdisabled(?:="")?/);
  });

  it('les icones decoratives absolutes dels camps són transparents als clics (pointer-events-none)', () => {
    const svgs = absoluteSvgs(html);
    // UserCog (rol) i KeyRound (PIN): almenys dues icones absolutes dins del formulari
    expect(svgs.length).toBeGreaterThanOrEqual(2);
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
