/**
 * Pantalla de Debriefing - Avaluació Final de la Simulació
 * 
 * Mostra un informe complet de l'actuació de l'estudiant:
 * - Puntuació global i per RA (RA5, RA6)
 * - Anàlisi de radioprotecció (Criteri 6.4)
 * - Anàlisi de precisió geomètrica (Criteri 5.8)
 * - Anàlisi de qualitat diagnòstica (Criteri 6.7)
 * - Feedback visual amb el feix ideal
 * - Recomanacions personalitzades
 * - Exportació PDF per al docent
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { OPTIMAL_ANGULATIONS } from '@/modules/xray-engine/XRayEngine';
import { 
  Award, CheckCircle2, XCircle, AlertTriangle, 
  Target, Shield, Zap, Clock, ArrowLeft, Download,
  TrendingUp, BookOpen, FileJson, RotateCcw, Lightbulb
} from 'lucide-react';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { downloadMetricsJSON, MAX_REFLECTION_LENGTH } from '@/shared/utils/exportMetrics';
import { exportDebriefingPDF } from '@/shared/utils/exportPdf';
import { renderRadiographicImage } from '@/modules/xray-engine/ImageRenderer';
import type { RadiographicImage } from '@/types';
import { computeScore, scorePreClinical, scoreRadioprotection } from '@/shared/utils/scoring';
import { saveCompletedSession } from '@/data/studentProgress';
import { SafetyBanner } from '@/shared/components/SafetyBanner';
import { InlineNotice, NoticeTone } from '@/shared/components/InlineNotice';

export const Debriefing: React.FC = () => {
  const navigate = useNavigate();
  const { 
    scenario, 
    generatedImage, 
    radioprotection, 
    angulation, 
    centering,
    startTime,
    analytics,
    setAnalytics,
    startSession,
    resetSimulation,
    studentName,
    preClinicalData,
    exposureAttempts,
    currentSessionId,
  } = useSimulationStore();
  
  // ============================================
  // CALCULAR ANALYTICS
  // ============================================
  const computedAnalytics = useMemo(() => {
    if (!scenario || !generatedImage) return null;
    
    const tooth = scenario.clinicalRequest.tooth || '1.6';
    const optimal = OPTIMAL_ANGULATIONS[tooth] || { vertical: 28, horizontal: 30 };

    // RA6 - Radioprotecció: 25 armilla + 25 collar + 50 zona segura
    const inSafeZone = radioprotection.operatorProtection.inSafeZone;
    const rpScore = scoreRadioprotection({
      leadApronPlaced: radioprotection.patientProtection.leadApronPlaced,
      thyroidCollarPlaced: radioprotection.patientProtection.thyroidCollarPlaced,
      inSafeZone,
    });

    // RA5 - Precisió geomètrica
    const vertError = Math.abs(angulation.vertical - optimal.vertical);
    const horizError = Math.abs(angulation.horizontal - optimal.horizontal);
    const centerError = Math.sqrt(centering.deviationX ** 2 + centering.deviationY ** 2);

    const vertScore = Math.max(0, 100 - vertError * 5);
    const horizScore = Math.max(0, 100 - horizError * 6);
    const centerScore = Math.max(0, 100 - centerError * 10);
    const geoScore = Math.round((vertScore + horizScore + centerScore) / 3);

    // Qualitat d'imatge
    const imgScore = generatedImage.quality.overallScore;

    // Fase pre-clínica (RA4, RA5.6, RA6.1, RA6.2): només si s'ha completat
    const preClinicalScores =
      preClinicalData &&
      preClinicalData.biologyCompleted &&
      preClinicalData.legalCompleted &&
      preClinicalData.technique !== null
        ? scorePreClinical({
            historyReviewed: true,
            anamnesisResponsesCount: Object.keys(preClinicalData.anamnesisResponses || {}).length,
            techniqueSelected: true,
            biologyCompleted: preClinicalData.biologyCompleted,
            legalCompleted: preClinicalData.legalCompleted,
          })
        : null;

    // Nota global (motor pur): 45 % pre-clínica + 55 % simulació,
    // o només simulació si no hi ha fase pre-clínica (simulationOnly).
    const score = computeScore({
      preClinical: preClinicalScores,
      simulation: { ra5: geoScore, ra6: rpScore, imageQuality: imgScore },
      inSafeZone,
    });

    // Eficiència: intents reals de la sessió (dispars fets al gabinet)
    const timeSpent = startTime
      ? Math.round((Date.now() - new Date(startTime).getTime()) / 1000)
      : 0;
    const attempts = Math.max(1, exposureAttempts);

    // Patologia oculta: només es detecta amb una imatge diagnòsticament adequada
    const pathologyDetected =
      generatedImage.quality.diagnosticAdequacy === 'apt' && scenario.hiddenFindings.length > 0;
    const pathologiesDiscovered = pathologyDetected
      ? scenario.hiddenFindings.map((p) => p.type)
      : [];

    return {
      radioprotection: {
        score: rpScore,
        leadApron: radioprotection.patientProtection.leadApronPlaced,
        thyroidCollar: radioprotection.patientProtection.thyroidCollarPlaced,
        operatorSafe: inSafeZone,
      },
      geometricAccuracy: {
        score: geoScore,
        vertical: { actual: angulation.vertical, optimal: optimal.vertical, error: vertError, score: vertScore },
        horizontal: { actual: angulation.horizontal, optimal: optimal.horizontal, error: horizError, score: horizScore },
        centering: { deviation: centerError, score: centerScore },
      },
      imageQuality: {
        score: imgScore,
        ...generatedImage.quality,
      },
      efficiency: {
        timeSpent,
        attempts,
      },
      preClinical: {
        completed: score.preClinicalCompleted,
        score: score.preClinicalScore,
        ra4: preClinicalScores?.ra4 ?? null,
        ra56: preClinicalScores?.ra56 ?? null,
        ra61: preClinicalScores?.ra61 ?? null,
        ra62: preClinicalScores?.ra62 ?? null,
      },
      scoring: score,
      maxGeoErrorDeg: Math.max(vertError, horizError),
      pathologyDetected,
      pathologiesDiscovered,
      overall: score.overallScore,
      grade: score.grade,
    };
  }, [scenario, generatedImage, radioprotection, angulation, centering, startTime, preClinicalData, exposureAttempts]);
  
  // Guardar analytics a l'store
  useEffect(() => {
    if (computedAnalytics && !analytics) {
      setAnalytics({
        sessionId: `session_${Date.now()}`,
        studentId: 'student_demo',
        timestamp: new Date(),
        radioprotection: {
          leadApronPlaced: computedAnalytics.radioprotection.leadApron,
          thyroidCollarPlaced: computedAnalytics.radioprotection.thyroidCollar,
          operatorInSafeZone: computedAnalytics.radioprotection.operatorSafe,
          criticalErrors: 0,
          score: computedAnalytics.radioprotection.score,
          achieved: computedAnalytics.radioprotection.score >= 80,
        },
        geometricAccuracy: {
          verticalAngulation: {
            actual: computedAnalytics.geometricAccuracy.vertical.actual,
            optimal: computedAnalytics.geometricAccuracy.vertical.optimal,
            error: computedAnalytics.geometricAccuracy.vertical.error,
            score: Math.round(computedAnalytics.geometricAccuracy.vertical.score),
          },
          horizontalAngulation: {
            actual: computedAnalytics.geometricAccuracy.horizontal.actual,
            optimal: computedAnalytics.geometricAccuracy.horizontal.optimal,
            error: computedAnalytics.geometricAccuracy.horizontal.error,
            score: Math.round(computedAnalytics.geometricAccuracy.horizontal.score),
          },
          centering: {
            deviation_mm: computedAnalytics.geometricAccuracy.centering.deviation,
            tolerance: 3,
            score: Math.round(computedAnalytics.geometricAccuracy.centering.score),
          },
          overallScore: computedAnalytics.geometricAccuracy.score,
        },
        imageQuality: {
          apexVisibility: computedAnalytics.imageQuality.apexVisibility,
          crownVisibility: computedAnalytics.imageQuality.crownVisibility,
          interproximalClarity: computedAnalytics.imageQuality.interproximalClarity,
          contrastAdequacy: computedAnalytics.imageQuality.contrastAdequacy,
          diagnosticAdequacy: computedAnalytics.imageQuality.diagnosticAdequacy,
          pathologiesDiscovered: computedAnalytics.pathologiesDiscovered,
          score: computedAnalytics.imageQuality.score,
        },
        efficiency: {
          timeToComplete: computedAnalytics.efficiency.timeSpent,
          attemptsCount: computedAnalytics.efficiency.attempts,
          protocolAdherence: computedAnalytics.overall,
        },
      });
    }
  }, [computedAnalytics, analytics, setAnalytics]);

  // ============================================
  // PERSISTÈNCIA REAL (OdontoSimDB: analytics + progress)
  // ============================================
  const savedSessionRef = useRef<string | null>(null);
  useEffect(() => {
    if (!computedAnalytics || !scenario || !studentName) return;
    const sessionId = currentSessionId || `session_${Date.now()}`;
    if (savedSessionRef.current === sessionId) return;
    savedSessionRef.current = sessionId;

    void saveCompletedSession({
      id: sessionId,
      studentId: studentName,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      missionTier: scenario.difficulty,
      timestamp: new Date().toISOString(),
      overallScore: computedAnalytics.overall,
      preClinicalCompleted: computedAnalytics.preClinical.completed,
      preClinicalScore: computedAnalytics.preClinical.score,
      ra4Score: computedAnalytics.preClinical.ra4,
      ra56Score: computedAnalytics.preClinical.ra56,
      ra61Score: computedAnalytics.preClinical.ra61,
      ra62Score: computedAnalytics.preClinical.ra62,
      simulationScore: computedAnalytics.scoring.simulationScore,
      ra5Score: computedAnalytics.geometricAccuracy.score,
      ra6Score: computedAnalytics.radioprotection.score,
      imageQuality: computedAnalytics.imageQuality.score,
      maxGeoErrorDeg: computedAnalytics.maxGeoErrorDeg,
      pathologyDetected: computedAnalytics.pathologyDetected,
      pathologiesDiscovered: computedAnalytics.pathologiesDiscovered,
      passed: computedAnalytics.scoring.passed,
      inSafeZone: computedAnalytics.radioprotection.operatorSafe,
      attempts: computedAnalytics.efficiency.attempts,
    }).catch((error) => {
      console.warn("[ODONTO-SIM] No s'ha pogut desar la sessió a IndexedDB:", error);
    });
  }, [computedAnalytics, scenario, studentName, currentSessionId]);
  
  // So d'assoliment
  useEffect(() => {
    if (computedAnalytics && computedAnalytics.overall >= 80) {
      clinicalAudio.playAchievement();
    }
  }, [computedAnalytics]);
  
  // ============================================
  // HANDLERS
  // ============================================
  const handleBackToDashboard = () => {
    resetSimulation();
    navigate('/');
  };
  
  const handleRepeat = () => {
    if (!scenario) {
      resetSimulation();
      navigate('/');
      return;
    }

    const hadPreClinical = Boolean(preClinicalData);
    const clonedScenario = {
      ...scenario,
      clinicalRequest: { ...scenario.clinicalRequest },
      optimalSettings: {
        ...scenario.optimalSettings,
        angulation: { ...scenario.optimalSettings.angulation },
        exposure: { ...scenario.optimalSettings.exposure },
      },
      patient: { ...scenario.patient },
      xrayUnit: { ...scenario.xrayUnit },
      hiddenFindings: [...scenario.hiddenFindings],
    };

    resetSimulation();
    startSession(clonedScenario);
    clinicalAudio.play('panel-button');
    navigate(hadPreClinical ? '/preclinical' : '/simulation');
  };
  
  // Opcions d'exportació (RGPD): pseudonimitzat per defecte (codi/àlies) + reflexió metacognitiva
  const [anonymized, setAnonymized] = useState(true);
  const [reflection, setReflection] = useState('');
  const [exportNotice, setExportNotice] = useState<{ tone: NoticeTone; text: string } | null>(null);
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  const handleExportPDF = () => {
    if (!computedAnalytics || !scenario || !generatedImage) {
      setExportNotice({ tone: 'warning', text: 'No hi ha dades suficients per generar l\'informe PDF.' });
      return;
    }

    setIsExportingPDF(true);
    setExportNotice(null);
    try {
      const fileName = exportDebriefingPDF({
        studentName: studentName || 'ESTUDIANT',
        anonymized,
        scenario,
        generatedImage,
        analytics: {
          overall: computedAnalytics.overall,
          grade: computedAnalytics.grade,
          passed: computedAnalytics.scoring.passed,
          preClinicalCompleted: computedAnalytics.preClinical.completed,
          preClinicalScore: computedAnalytics.preClinical.score,
          simulationScore: computedAnalytics.scoring.simulationScore,
          radioprotection: computedAnalytics.radioprotection,
          geometricAccuracy: {
            score: computedAnalytics.geometricAccuracy.score,
            vertical: computedAnalytics.geometricAccuracy.vertical,
            horizontal: computedAnalytics.geometricAccuracy.horizontal,
            centering: computedAnalytics.geometricAccuracy.centering,
          },
          imageQuality: computedAnalytics.imageQuality,
          efficiency: computedAnalytics.efficiency,
        },
        reflection,
      });
      clinicalAudio.play('success');
      setExportNotice({ tone: 'success', text: `Informe PDF descarregat: ${fileName}` });
    } catch (error) {
      console.error('Error exportant PDF:', error);
      setExportNotice({ tone: 'error', text: "No s'ha pogut generar l'informe PDF. Torna-ho a provar." });
    } finally {
      setIsExportingPDF(false);
    }
  };
  
  const handleExportJSON = () => {
    if (!analytics || !scenario) {
      setExportNotice({ tone: 'warning', text: 'No hi ha dades per exportar.' });
      return;
    }
    if (!studentName) {
      setExportNotice({ tone: 'error', text: "Error: no s'ha identificat l'estudiant." });
      return;
    }
    
    try {
      downloadMetricsJSON(analytics, scenario, studentName, startTime, preClinicalData ?? undefined, undefined, {
        anonymized,
        reflection,
      });
      clinicalAudio.play('success');
      setExportNotice({ tone: 'success', text: 'Fitxer JSON de mètriques descarregat correctament.' });
    } catch (error) {
      console.error('Error exportant JSON:', error);
      setExportNotice({ tone: 'error', text: "Error durant l'exportació JSON. Torna-ho a provar." });
    }
  };
  
  // ============================================
  // RENDER
  // ============================================
  // Si no hi ha dades suficients (ex: accés directe des del DevPanel sense
  // haver completat la simulació), mostrar pantalla d'error en lloc de
  // quedar-se carregant infinitament.
  if (!scenario || !generatedImage) {
    return (
      <div className="min-h-screen bg-[#0D1526] flex items-center justify-center px-6">
        <div className="max-w-md bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
          <AlertTriangle className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">
            No hi ha dades de simulació
          </h2>
          <p className="text-sm text-slate-400 mb-6">
            {!scenario 
              ? 'No s\'ha carregat cap escenari clínic. Has de completar una missió abans de veure l\'avaluació.'
              : 'No s\'ha generat cap imatge radiogràfica. Has de completar l\'exposició al gabinet abans de veure l\'avaluació.'}
          </p>
          <div className="space-y-3">
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 px-4 bg-clinical-blue hover:bg-blue-500 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Tornar al Dashboard
            </button>
            <button
              onClick={() => navigate('/simulation')}
              className="w-full py-3 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
            >
              Anar a la Simulació 3D
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-4">
            💡 Consell: Utilitza el panell DEV per carregar un escenari i fer una exposició ràpida.
          </p>
        </div>
      </div>
    );
  }
  
  if (!computedAnalytics) {
    return (
      <div className="min-h-screen bg-[#0D1526] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-clinical-blue border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-slate-400 text-sm">Calculant avaluació...</p>
        </div>
      </div>
    );
  }
  
  const overallGrade = computedAnalytics.grade;
  
  const gradeColor = computedAnalytics.overall >= 90 ? 'text-green-400'
    : computedAnalytics.overall >= 75 ? 'text-blue-400'
    : computedAnalytics.overall >= 50 ? 'text-yellow-400'
    : 'text-red-400';
  
  return (
    <div className="min-h-screen bg-[#0D1526] text-slate-100 overflow-y-auto">
      <header className="border-b border-slate-800 bg-[#0D1526]/95 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBackToDashboard}
              aria-label="Tornar a l'inici"
              className="p-2 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-slate-300" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold text-white truncate">Avaluació final</h1>
              <p className="text-xs text-slate-400 truncate">{scenario.title}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1.5 bg-[#2E5F7A] hover:bg-[#234A60] px-4 py-2 rounded-lg transition-colors text-xs text-white font-semibold whitespace-nowrap cursor-pointer"
              title="Exporta les mètriques en JSON per al Taulell Docent"
            >
              <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exportar JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportPDF}
              disabled={isExportingPDF}
              className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 px-3 py-2 rounded-lg transition-colors text-xs text-slate-200 font-medium whitespace-nowrap cursor-pointer"
              title="Exportar informe PDF"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isExportingPDF ? 'Generant...' : 'PDF'}</span>
            </button>
          </div>
        </div>
      </header>
      
      <main className="max-w-6xl mx-auto px-6 py-8 pb-16">
        {exportNotice && (
          <InlineNotice
            tone={exportNotice.tone}
            message={exportNotice.text}
            onDismiss={() => setExportNotice(null)}
            className="mb-6"
          />
        )}
        
        <section className="mb-8">
          <div className="bg-[#111A2B] border border-slate-800 rounded-2xl p-8 text-center">
            <div className="inline-flex items-center gap-2 mb-3 text-xs font-medium text-slate-400">
              <TrendingUp className="w-4 h-4 text-[#3C7A9C]" aria-hidden="true" />
              <span>Resultat global de la sessió</span>
              {computedAnalytics.overall >= 80 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-teal-400 font-medium">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    Assoliment desbloquejat
                  </span>
                </>
              )}
            </div>
            
            <div className={`font-mono text-6xl font-semibold tabular-nums mb-1 ${gradeColor}`}>
              {computedAnalytics.overall}%
            </div>
            
            <div className={`font-display text-xl font-semibold mb-4 ${gradeColor}`}>
              {overallGrade}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 mb-6 text-xs text-slate-300">
              {computedAnalytics.preClinical.completed ? (
                <>
                  <span className="tabular-nums">
                    Pre-clínica (45%): <strong className="text-white font-mono">{computedAnalytics.preClinical.score}%</strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="tabular-nums">
                    Simulació (55%): <strong className="text-white font-mono">{computedAnalytics.scoring.simulationScore}%</strong>
                  </span>
                </>
              ) : (
                <span className="px-3 py-1.5 rounded-lg bg-amber-950/50 border border-amber-800/70 text-amber-200">
                  Nota calculada només amb la simulació (fase pre-clínica omesa: descompta el 45% de RA4/RA5.6/RA6.1/RA6.2).
                </span>
              )}
              {!computedAnalytics.scoring.passed && computedAnalytics.overall >= 50 && (
                <span className="px-3 py-1.5 rounded-lg bg-red-950/50 border border-red-800/70 text-red-200">
                  No aprovat: l&apos;operador no era a la zona segura durant l&apos;exposició.
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
                <MiniStat 
                  label="RA6 · Radioprotecció"
                  value={computedAnalytics.radioprotection.score}
                  icon={<Shield className="w-5 h-5" />}
                />
                <MiniStat 
                  label="RA5 · Geometria"
                  value={computedAnalytics.geometricAccuracy.score}
                  icon={<Target className="w-5 h-5" />}
                />
                <MiniStat 
                  label="Qualitat Imatge"
                  value={computedAnalytics.imageQuality.score}
                  icon={<Zap className="w-5 h-5" />}
                />
              </div>
              
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {computedAnalytics.efficiency.timeSpent}s
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{computedAnalytics.efficiency.attempts} intent(s)</span>
                <span aria-hidden="true">·</span>
                <span>Pacient: {scenario.patient.name}</span>
                <span aria-hidden="true">·</span>
                <span>{scenario.clinicalRequest.indication}</span>
              </div>
          </div>
        </section>
        
        {/* ============================================ */}
        {/* DETALL PER RA */}
        {/* ============================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* RA6 - RADIOPROTECCIÓ */}
          <section className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-radioprotection-green" />
                <h3 className="text-lg font-semibold text-white">
                  RA6 · Radioprotecció
                </h3>
              </div>
              <ScoreBadge score={computedAnalytics.radioprotection.score} />
            </div>
            
            <div className="space-y-2">
              <CheckItem 
                label="Armilla de plom col·locada"
                passed={computedAnalytics.radioprotection.leadApron}
                criterion="6.4"
              />
              <CheckItem 
                label="Collar tiroidal col·locat"
                passed={computedAnalytics.radioprotection.thyroidCollar}
                criterion="6.4"
              />
              <CheckItem 
                label="Operador a zona segura"
                passed={computedAnalytics.radioprotection.operatorSafe}
                criterion="6.5"
                critical
              />
            </div>
            
            {!computedAnalytics.radioprotection.operatorSafe && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400">
                <strong>Error Crític:</strong> L'operador no estava a la zona segura durant l'exposició. 
                Això constitueix una infracció greu del RD 601/2019 (optimització) i del RD 1085/2009 (protecció de l'operador).
              </div>
            )}
          </section>
          
          {/* RA5 - PRECISIÓ GEOMÈTRICA */}
          <section className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-clinical-blue" />
                <h3 className="text-lg font-semibold text-white">
                  RA5 · Precisió Geomètrica
                </h3>
              </div>
              <ScoreBadge score={computedAnalytics.geometricAccuracy.score} />
            </div>
            
            <div className="space-y-3">
              <MetricRow 
                label="Angulació Vertical"
                actual={`${computedAnalytics.geometricAccuracy.vertical.actual}°`}
                optimal={`${computedAnalytics.geometricAccuracy.vertical.optimal}°`}
                error={computedAnalytics.geometricAccuracy.vertical.error}
                tolerance={5}
              />
              <MetricRow 
                label="Angulació Horitzontal"
                actual={`${computedAnalytics.geometricAccuracy.horizontal.actual}°`}
                optimal={`${computedAnalytics.geometricAccuracy.horizontal.optimal}°`}
                error={computedAnalytics.geometricAccuracy.horizontal.error}
                tolerance={3}
              />
              <MetricRow 
                label="Centrat del Feix"
                actual={`${computedAnalytics.geometricAccuracy.centering.deviation.toFixed(1)}mm`}
                optimal="0mm"
                error={computedAnalytics.geometricAccuracy.centering.deviation}
                tolerance={3}
              />
            </div>
          </section>
        </div>
        
        {/* ============================================ */}
        {/* QUALITAT D'IMATGE */}
        {/* ============================================ */}
        <section className="bg-[#111A2B] border border-slate-800 rounded-2xl p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-white">
                Qualitat diagnòstica de la imatge
              </h3>
            </div>
            <ScoreBadge score={computedAnalytics.imageQuality.score} />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-4 bg-black rounded-xl border border-slate-800 p-2 flex items-center justify-center">
              <RadiographPreview image={generatedImage} />
            </div>
            <div className="md:col-span-8 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <QualityCheck label="Àpexs visibles" passed={computedAnalytics.imageQuality.apexVisibility} />
                <QualityCheck label="Corones completes" passed={computedAnalytics.imageQuality.crownVisibility} />
                <QualityCheck label="Espais interprox." passed={computedAnalytics.imageQuality.interproximalClarity} />
                <QualityCheck label="Contrast adequat" passed={computedAnalytics.imageQuality.contrastAdequacy} />
              </div>
              
              <div className={`p-3 rounded-lg border text-sm ${
                computedAnalytics.imageQuality.diagnosticAdequacy === 'apt'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : computedAnalytics.imageQuality.diagnosticAdequacy === 'limited'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}>
                <strong>Diagnòstic:</strong>{' '}
                {computedAnalytics.imageQuality.diagnosticAdequacy === 'apt' 
                  ? 'APTE — la imatge permet un diagnòstic clínic vàlid.'
                  : computedAnalytics.imageQuality.diagnosticAdequacy === 'limited'
                    ? 'LIMITAT — considera repetir amb paràmetres optimitzats.'
                    : 'NO APTE — cal repetir la presa radiogràfica.'
                }
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-400 tabular-nums">
                <span>{generatedImage.metadata.exposure.kV} kV</span>
                <span aria-hidden="true">·</span>
                <span>{generatedImage.metadata.exposure.mA} mA</span>
                <span aria-hidden="true">·</span>
                <span>{generatedImage.metadata.exposure.time.toFixed(2)} s</span>
                <span aria-hidden="true">·</span>
                <span>Dosi est. {generatedImage.metadata.exposure.calculatedDose.toFixed(3)} mGy</span>
              </div>
            </div>
          </div>
        </section>
        
        {/* ============================================ */}
        {/* RECOMANACIONS */}
        {/* ============================================ */}
        <section className="bg-gradient-to-br from-clinical-blue/10 to-blue-900/10 border border-clinical-blue/30 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-clinical-blue" />
            <h3 className="text-lg font-semibold text-white">
              Recomanacions Personalitzades
            </h3>
          </div>
          
          <div className="space-y-2">
            {computedAnalytics.radioprotection.score < 100 && (
              <Recommendation 
                text="Revisa el protocol de radioprotecció abans de cada exposició. L'armilla i el collar tiroidal són obligatoris."
              />
            )}
            {computedAnalytics.geometricAccuracy.vertical.error > 5 && (
              <Recommendation 
                text={`Practica la tècnica de la bisectriu. L'angulació vertical òptima per a aquesta dent era ${computedAnalytics.geometricAccuracy.vertical.optimal}°, i has utilitzat ${computedAnalytics.geometricAccuracy.vertical.actual}°.`}
              />
            )}
            {computedAnalytics.geometricAccuracy.horizontal.error > 3 && (
              <Recommendation 
                text="Revisa l'angulació horitzontal per evitar superposicions interproximals. El raig ha de passar tangent als punts de contacte."
              />
            )}
            {computedAnalytics.geometricAccuracy.centering.deviation > 3 && (
              <Recommendation 
                text="Assegura't de centrar el con sobre el receptor per evitar el 'cone cut' (tall de con)."
              />
            )}
            {computedAnalytics.overall >= 80 && (
              <Recommendation 
                text="Excel·lent treball! Prova amb missions de nivell superior per continuar millorant."
                positive
              />
            )}
          </div>
        </section>
        
        {/* ============================================ */}
        {/* EXPORTACIÓ JSON (PRINCIPAL) */}
        {/* ============================================ */}
        <section className="bg-gradient-to-br from-clinical-blue/10 to-blue-900/10 border border-clinical-blue/30 rounded-xl p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-clinical-blue/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <FileJson className="w-6 h-6 text-clinical-blue" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-white mb-1">
                Exportar Mètriques per al Docent
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Descarrega un fitxer JSON amb les teves mètriques d'avui (RA5, RA6, qualitat d'imatge, temps). 
                El teu docent podrà importar-lo al <strong>Taulell de Comandament Docent</strong> per calcular la nota final.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <button
                  onClick={handleExportJSON}
                  className="flex items-center gap-2 bg-gradient-to-r from-clinical-blue to-blue-600 hover:from-blue-500 hover:to-blue-500 px-5 py-2.5 rounded-lg text-white font-medium shadow-lg shadow-clinical-blue/30 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Descarregar JSON
                </button>
                {studentName && (
                  <span className="text-xs text-slate-400">
                    Codi: <strong className="text-slate-300">{studentName}</strong>
                  </span>
                )}
              </div>

              {/* Opcions RGPD de l'exportació */}
              <div className="mt-4 p-4 rounded-lg bg-slate-900/60 border border-slate-700 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={anonymized}
                    onChange={(e) => setAnonymized(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-clinical-blue"
                  />
                  <span className="text-xs text-slate-300">
                    <strong className="text-white">Exportar pseudonimitzat (només codi d'alumne)</strong>
                    <span className="block text-slate-400">
                      Recomanat i actiu per defecte: el JSON surt pseudonimitzat (només el codi o
                      àlies d'alumne i el nom genèric «Pacient simulat»), sense cap nom ni cognoms.
                      Desactiva-ho només si el docent et demana explícitament el nom.
                    </span>
                  </span>
                </label>

                <div>
                  <label htmlFor="debriefing-reflection" className="block text-xs font-medium text-slate-300 mb-1">
                    Reflexió de procés (opcional): què has après o què cal millorar?
                  </label>
                  <textarea
                    id="debriefing-reflection"
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value.slice(0, MAX_REFLECTION_LENGTH))}
                    rows={3}
                    maxLength={MAX_REFLECTION_LENGTH}
                    placeholder="Ex.: he millorat l'angulació vertical; m'ha costat centrar el feix…"
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-600 text-sm text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-clinical-blue focus:border-transparent"
                  />
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] text-amber-400/90">
                      No hi escriguis dades personals (noms, DNI, telèfons…).
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {reflection.length}/{MAX_REFLECTION_LENGTH}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 mt-3 flex flex-wrap items-center gap-1.5">
                <FileJson className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                <span>Nom del fitxer:</span>
                <code className="bg-slate-800 px-1.5 py-0.5 rounded font-mono text-slate-300">
                  metrics_[codi]_[data]_[hora].json
                </code>
                <span>
                  {anonymized ? '· pseudonimitzat (sense nom de l\'alumne)' : '· amb nom de l\'alumne'}
                </span>
              </p>
            </div>
          </div>
        </section>
        
        {/* ============================================ */}
        {/* ACCIONS */}
        {/* ============================================ */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleRepeat}
            className="flex-1 py-3 px-4 bg-[#2E5F7A] hover:bg-[#234A60] text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Repetir aquesta missió
          </button>
          <button
            type="button"
            onClick={handleBackToDashboard}
            className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            Tornar al Dashboard
          </button>
        </div>
      </main>
      
      {/* ============================================ */}
      {/* BANNER DE SEGURETAT RADIOLÒGICA (Alumne) */}
      {/* ============================================ */}
      <div className="pb-8">
        <SafetyBanner />
      </div>
    </div>
  );
};

// ============================================
// SUBCOMPONENTS
// ============================================

const RadiographPreview: React.FC<{ image: RadiographicImage }> = ({ image }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderRadiographicImage(canvasRef.current, image, {
      windowLevel: 132,
      windowWidth: 236,
      showAnnotations: false,
      showRulers: false,
      sharpen: 0.25,
    });
  }, [image]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Previsualització de la radiografia obtinguda"
      className="max-w-full max-h-[210px] w-auto h-auto rounded-lg object-contain"
    />
  );
};

const MiniStat: React.FC<{ label: string; value: number; icon: React.ReactNode }> = ({ label, value, icon }) => {
  const color = value >= 80 ? 'text-emerald-400' : value >= 50 ? 'text-amber-400' : 'text-red-400';
  return (
    <div className="bg-slate-800/50 rounded-lg p-3">
      <div className={`flex items-center justify-center gap-1.5 mb-1 ${color}`}>
        {icon}
        <span className="font-mono text-2xl font-bold tabular-nums">{value}%</span>
      </div>
      <div className="text-[11px] text-slate-400">{label}</div>
    </div>
  );
};

const ScoreBadge: React.FC<{ score: number }> = ({ score }) => {
  const color = score >= 80 ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' 
    : score >= 50 ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' 
    : 'bg-red-500/15 text-red-300 border-red-500/30';
  return (
    <span className={`px-2.5 py-1 rounded-lg border font-mono text-sm font-bold tabular-nums ${color}`}>
      {score}%
    </span>
  );
};

const CheckItem: React.FC<{
  label: string;
  passed: boolean;
  criterion?: string;
  critical?: boolean;
}> = ({ label, passed, criterion, critical }) => (
  <div className={`flex items-center justify-between py-2 px-3 rounded-lg ${
    passed ? 'bg-green-500/10' : critical ? 'bg-red-500/10' : 'bg-yellow-500/10'
  }`}>
    <div className="flex items-center gap-2">
      {passed 
        ? <CheckCircle2 className="w-4 h-4 text-green-400" />
        : critical 
          ? <XCircle className="w-4 h-4 text-red-400" />
          : <AlertTriangle className="w-4 h-4 text-yellow-400" />
      }
      <span className="text-sm text-slate-300">{label}</span>
    </div>
    {criterion && (
      <span className="text-[10px] text-slate-500 font-mono">
        Criteri {criterion}
      </span>
    )}
  </div>
);

const MetricRow: React.FC<{
  label: string;
  actual: string;
  optimal: string;
  error: number;
  tolerance: number;
}> = ({ label, actual, optimal, error, tolerance }) => {
  const color = error <= tolerance ? 'text-green-400' : error <= tolerance * 2 ? 'text-yellow-400' : 'text-red-400';
  return (
    <div className="flex items-center justify-between py-2 px-3 bg-slate-700/30 rounded-lg">
      <span className="text-sm text-slate-400">{label}</span>
      <div className="flex items-center gap-3 text-sm">
        <span className={color}>
          {actual} <span className="text-slate-500">/ òptim: {optimal}</span>
        </span>
        <span className={`font-mono text-xs ${color}`}>
          ±{error.toFixed(1)}
        </span>
      </div>
    </div>
  );
};

const QualityCheck: React.FC<{ label: string; passed: boolean }> = ({ label, passed }) => (
  <div className={`p-3 rounded-lg text-center ${
    passed ? 'bg-green-500/10' : 'bg-red-500/10'
  }`}>
    {passed 
      ? <CheckCircle2 className="w-5 h-5 text-green-400 mx-auto mb-1" />
      : <XCircle className="w-5 h-5 text-red-400 mx-auto mb-1" />
    }
    <span className="text-xs text-slate-300">{label}</span>
  </div>
);

const Recommendation: React.FC<{ text: string; positive?: boolean }> = ({ text, positive }) => (
  <div className={`p-3 rounded-lg border ${
    positive 
      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
      : 'bg-slate-900/50 border-slate-700 text-slate-300'
  }`}>
    <div className="flex items-start gap-2.5">
      {positive ? (
        <Award className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <Lightbulb className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <span className="text-xs leading-relaxed">{text}</span>
    </div>
  </div>
);
