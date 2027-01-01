import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { SimulationLayout } from './app/SimulationLayout';
import { Dashboard } from './app/Dashboard';
import { Debriefing } from './app/Debriefing';
import { PreClinicalPhasePage } from './app/PreClinicalPhasePage';
import { PreparationPage } from './app/PreparationPage';
import { ErrorBoundary } from './shared/components/ErrorBoundary';
import { SimulationProvider } from './shared/hooks/SimulationProvider';
import { ThemeProvider } from './shared/hooks/ThemeProvider';
import { RequireTeacher } from './teacher/RequireTeacher';
import { DevPanel } from './shared/components/DevPanel';
import { PwaNotice } from './shared/components/PwaNotice';
import { SandboxEntry } from './app/SandboxEntry';

/**
 * El Taulell Docent (importació de CSV del SAGA, analítica de cohort,
 * exportació SAGA…) no el fa servir l'alumnat: es carrega sota demanda per
 * alleugerir el bundle inicial de la PWA (chunk propi).
 */
const TeacherApp = lazy(() =>
  import('./teacher/TeacherApp').then((m) => ({ default: m.TeacherApp }))
);

const teacherFallback = (
  <div className="min-h-screen flex items-center justify-center bg-slate-900">
    <div className="w-12 h-12 rounded-full border-4 border-clinical-blue border-t-transparent animate-spin" />
  </div>
);

const isDevMode = import.meta.env.VITE_DEV_MODE === 'true';

function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <Routes>
            {/* === Rutes del Simulador (Alumne) === */}
            <Route
              path="/*"
              element={
                <SimulationProvider>
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/preclinical" element={<PreClinicalPhasePage />} />
                      <Route path="/preparation" element={<PreparationPage />} />
                      <Route path="/simulation" element={<SimulationLayout />} />
                      {/* Pràctica ràpida 3D: entra directe al box sense pre-clínica ni preparació */}
                      <Route path="/sandbox" element={<SandboxEntry />} />
                      <Route path="/sandbox/:tier" element={<SandboxEntry />} />
                      <Route path="/debriefing" element={<Debriefing />} />
                      <Route path="/debriefing/:sessionId" element={<Debriefing />} />
                    </Routes>
                </SimulationProvider>
              }
            />

            {/* === Rutes del Taulell Docent (protegides per RequireTeacher) === */}
            <Route
              path="/teacher"
              element={
                <RequireTeacher>
                  <Suspense fallback={teacherFallback}>
                    <TeacherApp />
                  </Suspense>
                </RequireTeacher>
              }
            />
            <Route
              path="/teacher/*"
              element={
                <RequireTeacher>
                  <Suspense fallback={teacherFallback}>
                    <TeacherApp />
                  </Suspense>
                </RequireTeacher>
              }
            />
          </Routes>

          {/* Avís discret de PWA: sense connexió / nova versió disponible */}
          <PwaNotice />

          {/* Panell de Desenvolupador (només visible si VITE_DEV_MODE=true) */}
          {isDevMode && <DevPanel />}
        </BrowserRouter>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
