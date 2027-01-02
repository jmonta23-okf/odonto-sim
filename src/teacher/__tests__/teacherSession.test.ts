/**
 * teacherSession.test.ts — proves de la sessió docent (useTeacherStore).
 *
 * El taulell no té rols: el PIN és l'únic que decideix l'accés i la sessió es
 * desa sempre amb `role: 'docent'`. Els valors històrics `admin`/`higiene` de
 * sessionStorage continuen sent vàlids (compatibilitat) i es normalitzen al
 * perfil únic de professorat.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { useTeacherStore } from '../hooks/useTeacherStore';

const SESSION_KEY = 'odontosim_teacher_session';

describe('useTeacherStore — accés docent', () => {
  beforeEach(() => {
    useTeacherStore.getState().logout();
  });

  it('amb el PIN correcte obre la sessió amb el perfil únic de docent', () => {
    const ok = useTeacherStore.getState().login('docent', '1234');
    expect(ok).toBe(true);
    const { isAuthenticated, currentTeacher } = useTeacherStore.getState();
    expect(isAuthenticated).toBe(true);
    expect(currentTeacher?.role).toBe('docent');
    expect(currentTeacher?.displayName).toBe('Equip docent');
    expect(currentTeacher?.displayName).not.toMatch(/Puig|Garcia/);
  });

  it('la sessió es desa a sessionStorage amb role docent', () => {
    useTeacherStore.getState().login('docent', '1234');
    const raw = sessionStorage.getItem(SESSION_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string) as { role: string; loginAt: string };
    expect(parsed.role).toBe('docent');
    expect(Number.isNaN(Date.parse(parsed.loginAt))).toBe(false);
  });

  it('el PIN incorrecte no obre la sessió', () => {
    expect(useTeacherStore.getState().login('docent', '0000')).toBe(false);
    expect(useTeacherStore.getState().isAuthenticated).toBe(false);
  });

  it('un rol inexistent es rebutja', () => {
    // @ts-expect-error — valor fora del tipus TeacherRole
    expect(useTeacherStore.getState().login('alumne', '1234')).toBe(false);
    expect(useTeacherStore.getState().isAuthenticated).toBe(false);
  });

  it("un rol llegat ('admin'/'higiene') entra igualment i es normalitza a docent", () => {
    expect(useTeacherStore.getState().login('admin', '1234')).toBe(true);
    expect(useTeacherStore.getState().currentTeacher?.role).toBe('docent');
    expect(JSON.parse(sessionStorage.getItem(SESSION_KEY) as string).role).toBe('docent');
  });

  it('logout tanca la sessió i esborra sessionStorage', () => {
    useTeacherStore.getState().login('docent', '1234');
    useTeacherStore.getState().logout();
    expect(useTeacherStore.getState().isAuthenticated).toBe(false);
    expect(useTeacherStore.getState().currentTeacher).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
