/**
 * RequireTeacher.tsx
 * Guarda de ruta per a totes les rutes /teacher/*.
 * Si no hi ha sessió docent (sessionStorage), mostra el pantalla d'accés.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import { TeacherLogin } from './TeacherLogin';

export const RequireTeacher: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useTeacherStore((s) => s.isAuthenticated);
  if (!isAuthenticated) {
    return <TeacherLogin />;
  }
  return <>{children}</>;
};

export default RequireTeacher;
