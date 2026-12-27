/**
 * Component principal del Taulell Docent
 * Orquestra totes les vistes: Login, Dashboard, Upload, Students, etc.
 */
import React, { useState, useEffect } from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import { TeacherLogin } from './TeacherLogin';
import { TeacherLayout, type TeacherView } from './TeacherLayout';
import { TeacherDashboard } from './Dashboard';
import { JSONUploader } from './JSONUploader';
import { StudentList } from './StudentList';
import { CohortAnalytics } from './CohortAnalytics';
import { ExportSAGA } from './ExportSAGA';
import { PathologyLibrary } from './PathologyLibrary';
import { TeacherSettings } from './TeacherSettings';
import { StudentImporter } from './StudentImporter';

export const TeacherApp: React.FC = () => {
  const isAuthenticated = useTeacherStore((s) => s.isAuthenticated);
  const loadAllData = useTeacherStore((s) => s.loadAllData);
  const isLoading = useTeacherStore((s) => s.isLoading);
  const [currentView, setCurrentView] = useState<TeacherView>('dashboard');

  // Carregar totes les dades a l'inici
  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Si no està autenticat, mostrar login
  if (!isAuthenticated) {
    return <TeacherLogin />;
  }

  // Pantalla de càrrega inicial
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Carregant dades del taulell...</p>
        </div>
      </div>
    );
  }

  // Renderitzar la vista activa
  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <TeacherDashboard onNavigate={setCurrentView} />;
      case 'upload':
        return <JSONUploader />;
      case 'import-students':
        return <StudentImporter />;
      case 'students':
        return <StudentList />;
      case 'analytics':
        return <CohortAnalytics />;
      case 'export':
        return <ExportSAGA />;
      case 'pathologies':
        return <PathologyLibrary />;
      case 'settings':
        return <TeacherSettings />;
      default:
        return <TeacherDashboard onNavigate={setCurrentView} />;
    }
  };

  return (
    <TeacherLayout currentView={currentView} onViewChange={setCurrentView}>
      {renderView()}
    </TeacherLayout>
  );
};
