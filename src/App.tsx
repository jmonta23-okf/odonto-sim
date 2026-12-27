import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { SimulationLayout } from './app/SimulationLayout';
import { Dashboard } from './app/Dashboard';
import { Debriefing } from './app/Debriefing';
import { PreClinicalPhasePage } from './app/PreClinicalPhasePage';
import { PreparationPage } from './app/PreparationPage';
import { ErrorBoundary } from './shared/components/ErrorBoundary';
import { SimulationProvider } from './shared/hooks/SimulationProvider';
import { TeacherApp } from './teacher/TeacherApp';
import { RequireTeacher } from './teacher/RequireTeacher';
import { DevPanel } from './shared/components/DevPanel';
import { PwaNotice } from './shared/components/PwaNotice';
import { SandboxEntry } from './app/SandboxEntry';

const isDevMode = import.meta.env.VITE_DEV_MODE === 'true';

function App() {
  return (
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
          <Route path="/teacher" element={<RequireTeacher><TeacherApp /></RequireTeacher>} />
          <Route path="/teacher/*" element={<RequireTeacher><TeacherApp /></RequireTeacher>} />
        </Routes>
        
        {/* Avís discret de PWA: sense connexió / nova versió disponible */}
        <PwaNotice />

        {/* Panell de Desenvolupador (només visible si VITE_DEV_MODE=true) */}
        {isDevMode && <DevPanel />}
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
