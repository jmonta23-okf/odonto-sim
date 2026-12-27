/**
 * Avatar 3D del Pacient amb Anatomia Dental Realista (v3.0)
 * 
 * Millores respecte a v2.0:
 * - Escala general augmentada per a millor visibilitat
 * - Braços posicionats correctament sobre reposabraços (davant del cos)
 * - Elements facials molt més grans i recognoscibles
 * - Dents grans i visibles amb anatomia millorada
 * - Ulls més grans i expressius
 * - Nas més prominent i visible
 * - Boca més gran amb llavis gruixuts
 * - Reposacaps integrat
 * - Millor il·luminació facial
 * - Animacions millorades
 */
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';

// Colors de teixits per a PBR realista
const SKIN_COLOR = '#F0C8A0';
const SKIN_COLOR_DARK = '#D4A574';
const SKIN_COLOR_SHADOW = '#C08060';
const LIP_COLOR = '#D06868';
const LIP_COLOR_DARK = '#B05555';
const GUM_COLOR = '#E08080';
const GUM_COLOR_DARK = '#C06868';
const TOOTH_COLOR = '#FFFBF0';
const TOOTH_COLOR_DARK = '#F5ECD0';
const TOOTH_RESTORATION = '#B8B8B8';
const TONGUE_COLOR = '#D06060';
const HAIR_COLOR = '#3D2B1F';
const EYE_WHITE = '#FAFAFA';
const IRIS_COLOR = '#5A7A51';
const PUPIL_COLOR = '#101010';

export const PatientAvatar3D: React.FC = () => {
  const { 
    patient, 
    patientComfort, 
    receptorPlaced, 
    radioprotection,
    receptorSize,
    showIdealBeam 
  } = useSimulationStore();
  
  const headRef = useRef<THREE.Group>(null);
  const jawRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const eyeLRef = useRef<THREE.Mesh>(null);
  const eyeRRef = useRef<THREE.Mesh>(null);
  const gagRef = useRef<{ triggered: boolean; time: number }>({ triggered: false, time: 0 });
  
  // ============================================
  // ANIMACIONS EN TEMPS REAL
  // ============================================
  useFrame((state) => {
    const time = state.clock.elapsedTime;
    
    // Respiració suau
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(time * 0.5) * 0.004;
    }
    
    // Parpelleig natural
    if (eyeLRef.current && eyeRRef.current) {
      const blinkCycle = Math.sin(time * 0.3) > 0.97 ? 0.08 : 1;
      eyeLRef.current.scale.y = blinkCycle;
      eyeRRef.current.scale.y = blinkCycle;
    }
    
    // Tremolor d'incomoditat
    if (headRef.current) {
      if (patientComfort < 50) {
        const shakeIntensity = (1 - patientComfort / 100) * 0.008;
        const shake = Math.sin(time * 10) * shakeIntensity;
        headRef.current.position.x = shake;
        headRef.current.position.z = shake * 0.3;
      } else {
        headRef.current.position.x = THREE.MathUtils.lerp(headRef.current.position.x, 0, 0.1);
        headRef.current.position.z = THREE.MathUtils.lerp(headRef.current.position.z, 0, 0.1);
      }
    }
    
    // Mandíbula (més oberta si hi ha receptor)
    if (jawRef.current) {
      const targetAngle = receptorPlaced ? -0.45 : -0.05;
      jawRef.current.rotation.x = THREE.MathUtils.lerp(
        jawRef.current.rotation.x,
        targetAngle,
        0.08
      );
    }
    
    // Animació de reflex de nàusea
    if (gagRef.current.triggered) {
      gagRef.current.time += 0.016;
      if (headRef.current && gagRef.current.time < 2.0) {
        const gagShake = Math.sin(gagRef.current.time * 15) * 0.015;
        headRef.current.position.y = gagShake;
        headRef.current.rotation.z = Math.sin(gagRef.current.time * 10) * 0.05;
      } else {
        gagRef.current.triggered = false;
        gagRef.current.time = 0;
      }
    }
  });
  
  useEffect(() => {
    if (receptorPlaced && receptorSize === 2) {
      if (patientComfort < 30 && !gagRef.current.triggered) {
        gagRef.current.triggered = true;
        gagRef.current.time = 0;
        clinicalAudio.play('patient-gag');
      }
    }
  }, [receptorPlaced, receptorSize, patientComfort]);
  
  // ============================================
  // GENERAR DENTS AMB FORMA ANATÒMICA (ESCALA AUGMENTADA)
  // ============================================
  const { upperTeeth, lowerTeeth } = useMemo(() => {
    if (!patient) return { upperTeeth: [], lowerTeeth: [] };
    
    // Dents amb mides augmentades per a millor visibilitat
    const toothTypes = [
      { name: 'central_incisor', width: 0.028, height: 0.032, depth: 0.018 },
      { name: 'lateral_incisor', width: 0.022, height: 0.028, depth: 0.016 },
      { name: 'canine', width: 0.024, height: 0.035, depth: 0.018 },
      { name: 'first_premolar', width: 0.024, height: 0.026, depth: 0.022 },
      { name: 'second_premolar', width: 0.024, height: 0.026, depth: 0.022 },
      { name: 'first_molar', width: 0.030, height: 0.024, depth: 0.028 },
      { name: 'second_molar', width: 0.030, height: 0.024, depth: 0.028 },
      { name: 'third_molar', width: 0.026, height: 0.022, depth: 0.026 },
    ];
    
    const upper: Array<{
      pos: [number, number, number];
      rot: [number, number, number];
      size: [number, number, number];
      color: string;
      hasRestoration: boolean;
      toothIndex: number;
      name: string;
    }> = [];
    
    const lower: Array<{
      pos: [number, number, number];
      rot: [number, number, number];
      size: [number, number, number];
      color: string;
      hasRestoration: boolean;
      toothIndex: number;
      name: string;
    }> = [];
    
    // Arc dental superior
    for (let i = 0; i < 8; i++) {
      const toothType = toothTypes[i < 4 ? i : 7 - (i - 4)];
      const angle = ((i - 3.5) / 4) * (Math.PI * 0.5);
      const radius = 0.09;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius * 0.55 + 0.04;
      
      const toothData = patient.teeth[i];
      const color = toothData?.restoration ? TOOTH_RESTORATION : TOOTH_COLOR;
      
      upper.push({
        pos: [x, 0, z],
        rot: [0, -angle, 0],
        size: [toothType.width, toothType.height, toothType.depth],
        color,
        hasRestoration: !!toothData?.restoration,
        toothIndex: i,
        name: toothType.name,
      });
    }
    
    // Arc dental inferior
    for (let i = 0; i < 8; i++) {
      const toothType = toothTypes[i < 4 ? i : 7 - (i - 4)];
      const angle = ((i - 3.5) / 4) * (Math.PI * 0.48);
      const radius = 0.085;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius * 0.55 + 0.04;
      
      const toothData = patient.teeth[i + 8];
      const color = toothData?.restoration ? TOOTH_RESTORATION : TOOTH_COLOR;
      
      lower.push({
        pos: [x, 0, z],
        rot: [0, -angle, 0],
        size: [toothType.width * 0.92, toothType.height * 0.88, toothType.depth * 0.92],
        color,
        hasRestoration: !!toothData?.restoration,
        toothIndex: i + 8,
        name: toothType.name,
      });
    }
    
    return { upperTeeth: upper, lowerTeeth: lower };
  }, [patient]);
  
  if (!patient) return null;
  
  const { leadApronPlaced, thyroidCollarPlaced } = radioprotection.patientProtection;
  
  return (
    <group position={[0, 0.95, -0.2]}>
      {/* ============================================ */}
      {/* REPOSACAPS DE LA BUTACA */}
      {/* ============================================ */}
      <group position={[0, 0.45, -0.18]}>
        {/* Suport vertical */}
        <mesh castShadow>
          <cylinderGeometry args={[0.02, 0.025, 0.35, 12]} />
          <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Coixí del reposacaps */}
        <mesh castShadow position={[0, 0.2, 0.03]}>
          <boxGeometry args={[0.22, 0.18, 0.08]} />
          <meshStandardMaterial color="#1a1a2e" roughness={0.85} />
        </mesh>
        {/* Funda de tela */}
        <mesh position={[0, 0.2, 0.075]}>
          <boxGeometry args={[0.2, 0.16, 0.005]} />
          <meshStandardMaterial color="#4A90E2" roughness={0.95} />
        </mesh>
      </group>
      
      {/* ============================================ */}
      {/* CAP DEL PACIENT (ESCALA AUGMENTADA) */}
      {/* ============================================ */}
      <group ref={headRef} position={[0, 0.55, 0]}>
        
        {/* Crani principal (esferoide gran) */}
        <mesh castShadow position={[0, 0.15, -0.05]}>
          <sphereGeometry args={[0.18, 32, 24]} />
          <meshStandardMaterial 
            color={SKIN_COLOR} 
            roughness={0.7}
            metalness={0.02}
          />
        </mesh>
        
        {/* Part posterior del crani (occipital) */}
        <mesh castShadow position={[0, 0.2, -0.15]}>
          <sphereGeometry args={[0.14, 24, 16]} />
          <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
        </mesh>
        
        {/* Cabell (part superior) */}
        <mesh position={[0, 0.28, -0.08]}>
          <sphereGeometry args={[0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
          <meshStandardMaterial color={HAIR_COLOR} roughness={0.95} />
        </mesh>
        
        {/* Front (gran i visible) */}
        <mesh castShadow position={[0, 0.22, 0.08]}>
          <sphereGeometry args={[0.12, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color={SKIN_COLOR} roughness={0.65} />
        </mesh>
        
        {/* Celles (grans i visibles) */}
        <mesh position={[-0.07, 0.18, 0.15]} rotation={[0.2, 0.1, 0.1]}>
          <boxGeometry args={[0.06, 0.012, 0.02]} />
          <meshStandardMaterial color={HAIR_COLOR} roughness={0.95} />
        </mesh>
        <mesh position={[0.07, 0.18, 0.15]} rotation={[0.2, -0.1, -0.1]}>
          <boxGeometry args={[0.06, 0.012, 0.02]} />
          <meshStandardMaterial color={HAIR_COLOR} roughness={0.95} />
        </mesh>
        
        {/* Pòmuls */}
        <mesh position={[-0.12, 0.08, 0.1]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial color={SKIN_COLOR_DARK} roughness={0.8} />
        </mesh>
        <mesh position={[0.12, 0.08, 0.1]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial color={SKIN_COLOR_DARK} roughness={0.8} />
        </mesh>
        
        {/* Orelles (grans) */}
        <group position={[-0.175, 0.1, -0.02]}>
          <mesh castShadow>
            <sphereGeometry args={[0.035, 12, 8]} />
            <meshStandardMaterial color={SKIN_COLOR_DARK} roughness={0.8} />
          </mesh>
          <mesh position={[-0.01, 0, 0.01]}>
            <torusGeometry args={[0.02, 0.006, 8, 12, Math.PI * 1.5]} />
            <meshStandardMaterial color={SKIN_COLOR_SHADOW} roughness={0.85} />
          </mesh>
        </group>
        <group position={[0.175, 0.1, -0.02]}>
          <mesh castShadow>
            <sphereGeometry args={[0.035, 12, 8]} />
            <meshStandardMaterial color={SKIN_COLOR_DARK} roughness={0.8} />
          </mesh>
          <mesh position={[0.01, 0, 0.01]}>
            <torusGeometry args={[0.02, 0.006, 8, 12, Math.PI * 1.5]} />
            <meshStandardMaterial color={SKIN_COLOR_SHADOW} roughness={0.85} />
          </mesh>
        </group>
        
        {/* ============================================ */}
        {/* NAS (gran i prominent) */}
        {/* ============================================ */}
        <group position={[0, 0.1, 0.18]}>
          {/* Pont nasal */}
          <mesh position={[0, 0.04, -0.01]}>
            <boxGeometry args={[0.025, 0.07, 0.025]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.65} />
          </mesh>
          {/* Cos del nas */}
          <mesh position={[0, 0, 0.01]} castShadow>
            <boxGeometry args={[0.035, 0.04, 0.03]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
          {/* Punta del nas (gran) */}
          <mesh position={[0, -0.02, 0.025]} castShadow>
            <sphereGeometry args={[0.025, 12, 12]} />
            <meshStandardMaterial color={SKIN_COLOR_DARK} roughness={0.7} />
          </mesh>
          {/* Aletes nasals */}
          <mesh position={[-0.018, -0.025, 0.015]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshStandardMaterial color={SKIN_COLOR_DARK} roughness={0.75} />
          </mesh>
          <mesh position={[0.018, -0.025, 0.015]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshStandardMaterial color={SKIN_COLOR_DARK} roughness={0.75} />
          </mesh>
          {/* Fosses nasals (fosques i visibles) */}
          <mesh position={[-0.012, -0.03, 0.035]}>
            <sphereGeometry args={[0.008, 8, 8]} />
            <meshStandardMaterial color="#1A1A1A" roughness={0.9} />
          </mesh>
          <mesh position={[0.012, -0.03, 0.035]}>
            <sphereGeometry args={[0.008, 8, 8]} />
            <meshStandardMaterial color="#1A1A1A" roughness={0.9} />
          </mesh>
        </group>
        
        {/* ============================================ */}
        {/* ULLS (GRANS i expressius) */}
        {/* ============================================ */}
        {/* Ull esquerre */}
        <group position={[-0.07, 0.13, 0.14]}>
          {/* Conca ocular */}
          <mesh>
            <sphereGeometry args={[0.032, 16, 12]} />
            <meshStandardMaterial color={SKIN_COLOR_SHADOW} roughness={0.9} />
          </mesh>
          {/* Globus ocular (gran) */}
          <mesh position={[0, 0, 0.012]}>
            <sphereGeometry args={[0.022, 20, 20]} />
            <meshStandardMaterial color={EYE_WHITE} roughness={0.15} metalness={0.1} />
          </mesh>
          {/* Iris (gran i visible) */}
          <mesh position={[0, 0, 0.03]}>
            <circleGeometry args={[0.012, 20]} />
            <meshStandardMaterial color={IRIS_COLOR} roughness={0.3} metalness={0.1} />
          </mesh>
          {/* Pupil·la */}
          <mesh position={[0, 0, 0.031]}>
            <circleGeometry args={[0.006, 16]} />
            <meshStandardMaterial color={PUPIL_COLOR} roughness={0.9} />
          </mesh>
          {/* Bril de l'ull */}
          <mesh position={[0.004, 0.004, 0.032]}>
            <circleGeometry args={[0.002, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {/* Parpella superior (animada) */}
          <mesh ref={eyeLRef} position={[0, 0.015, 0.02]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.045, 0.008, 0.02]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.75} />
          </mesh>
          {/* Parpella inferior */}
          <mesh position={[0, -0.015, 0.02]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[0.042, 0.005, 0.015]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.75} />
          </mesh>
        </group>
        
        {/* Ull dret */}
        <group position={[0.07, 0.13, 0.14]}>
          <mesh>
            <sphereGeometry args={[0.032, 16, 12]} />
            <meshStandardMaterial color={SKIN_COLOR_SHADOW} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <sphereGeometry args={[0.022, 20, 20]} />
            <meshStandardMaterial color={EYE_WHITE} roughness={0.15} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <circleGeometry args={[0.012, 20]} />
            <meshStandardMaterial color={IRIS_COLOR} roughness={0.3} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0, 0.031]}>
            <circleGeometry args={[0.006, 16]} />
            <meshStandardMaterial color={PUPIL_COLOR} roughness={0.9} />
          </mesh>
          <mesh position={[-0.004, 0.004, 0.032]}>
            <circleGeometry args={[0.002, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh ref={eyeRRef} position={[0, 0.015, 0.02]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.045, 0.008, 0.02]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.015, 0.02]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[0.042, 0.005, 0.015]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.75} />
          </mesh>
        </group>
        
        {/* ============================================ */}
        {/* BOCA I LLAVIS (GRANS i visibles) */}
        {/* ============================================ */}
        <group position={[0, -0.04, 0.16]}>
          {/* Solc nasolabial */}
          <mesh position={[0, 0.04, -0.01]}>
            <boxGeometry args={[0.012, 0.03, 0.008]} />
            <meshStandardMaterial color={SKIN_COLOR_SHADOW} roughness={0.85} />
          </mesh>
          {/* Llavi superior (gran i gruixut) */}
          <mesh castShadow>
            <torusGeometry args={[0.035, 0.01, 12, 20, Math.PI]} />
            <meshStandardMaterial color={LIP_COLOR} roughness={0.4} metalness={0.05} />
          </mesh>
          {/* Arc de Cupido (detall del llavi superior) */}
          <mesh position={[0, 0.005, 0.005]}>
            <sphereGeometry args={[0.008, 8, 8]} />
            <meshStandardMaterial color={LIP_COLOR_DARK} roughness={0.4} />
          </mesh>
        </group>
        
        {/* ============================================ */}
        {/* MAXIL·LAR SUPERIOR (FIX) AMB GENIVA I DENTS */}
        {/* ============================================ */}
        <group position={[0, -0.06, 0.12]}>
          {/* Paladar (sostre de la boca) */}
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.015, 0.08]} />
            <meshStandardMaterial color={GUM_COLOR_DARK} roughness={0.95} />
          </mesh>
          
          {/* Geniva superior (arc gran) */}
          <mesh position={[0, -0.015, 0.025]} rotation={[Math.PI, 0, 0]}>
            <torusGeometry args={[0.075, 0.018, 12, 28, Math.PI]} />
            <meshStandardMaterial color={GUM_COLOR} roughness={0.85} />
          </mesh>
          
          {/* Dents superiors (GRANS i visibles) */}
          {upperTeeth.map((tooth, i) => (
            <group key={`upper-${i}`} position={tooth.pos} rotation={tooth.rot}>
              {/* Corona de la dent */}
              <mesh castShadow position={[0, -0.025, 0]}>
                <boxGeometry args={tooth.size} />
                <meshStandardMaterial 
                  color={tooth.color} 
                  roughness={0.2}
                  metalness={tooth.hasRestoration ? 0.6 : 0.02}
                  emissive={tooth.hasRestoration ? '#AAAAAA' : '#000000'}
                  emissiveIntensity={tooth.hasRestoration ? 0.2 : 0}
                />
              </mesh>
              {/* Arrel de la dent */}
              <mesh position={[0, 0.015, 0]}>
                <coneGeometry args={[tooth.size[0] * 0.35, 0.03, 8]} />
                <meshStandardMaterial color={TOOTH_COLOR_DARK} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
        
        {/* ============================================ */}
        {/* MANDÍBULA (MÒBIL) AMB GENIVA I DENTS */}
        {/* ============================================ */}
        <group ref={jawRef} position={[0, -0.12, 0.12]}>
          {/* Cos de la mandíbula */}
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.04, 0.1]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
          
          {/* Mentó (gran i visible) */}
          <mesh position={[0, -0.01, 0.06]} castShadow>
            <sphereGeometry args={[0.035, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
          
          {/* Geniva inferior (arc gran) */}
          <mesh position={[0, 0.015, 0.02]}>
            <torusGeometry args={[0.07, 0.014, 12, 28, Math.PI]} />
            <meshStandardMaterial color={GUM_COLOR} roughness={0.85} />
          </mesh>
          
          {/* Llavi inferior (gran i gruixut) */}
          <mesh position={[0, -0.03, 0.06]} rotation={[Math.PI, 0, 0]}>
            <torusGeometry args={[0.03, 0.012, 12, 20, Math.PI]} />
            <meshStandardMaterial color={LIP_COLOR} roughness={0.4} metalness={0.05} />
          </mesh>
          
          {/* Dents inferiors (GRANS i visibles) */}
          {lowerTeeth.map((tooth, i) => (
            <group key={`lower-${i}`} position={tooth.pos} rotation={tooth.rot}>
              <mesh castShadow position={[0, 0.02, 0]}>
                <boxGeometry args={tooth.size} />
                <meshStandardMaterial 
                  color={tooth.color} 
                  roughness={0.2}
                  metalness={tooth.hasRestoration ? 0.6 : 0.02}
                  emissive={tooth.hasRestoration ? '#AAAAAA' : '#000000'}
                  emissiveIntensity={tooth.hasRestoration ? 0.2 : 0}
                />
              </mesh>
              <mesh position={[0, -0.012, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[tooth.size[0] * 0.35, 0.025, 8]} />
                <meshStandardMaterial color={TOOTH_COLOR_DARK} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
        
        {/* Llengua (visible quan la boca és oberta) */}
        {receptorPlaced && (
          <mesh position={[0, -0.1, 0.14]} rotation={[-0.3, 0, 0]}>
            <sphereGeometry args={[0.04, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color={TONGUE_COLOR} roughness={0.85} metalness={0.05} />
          </mesh>
        )}
        
        {/* ============================================ */}
        {/* RECEPTOR INTRAORAL (si col·locat) - MÉS GRAN */}
        {/* ============================================ */}
        {receptorPlaced && (
          <group position={[0, -0.08, 0.15]}>
            <mesh castShadow>
              <boxGeometry args={[
                receptorSize === 0 ? 0.04 : receptorSize === 1 ? 0.05 : 0.06,
                receptorSize === 0 ? 0.06 : receptorSize === 1 ? 0.08 : 0.1,
                0.008
              ]} />
              <meshStandardMaterial 
                color="#1A202C" 
                metalness={0.5} 
                roughness={0.3}
                emissive="#0066CC"
                emissiveIntensity={0.4}
              />
            </mesh>
            <mesh position={[0, 0, 0.005]}>
              <planeGeometry args={[0.015, 0.015]} />
              <meshBasicMaterial color="#00FF00" transparent opacity={0.9} />
            </mesh>
          </group>
        )}
        
        {/* ============================================ */}
        {/* COLL */}
        {/* ============================================ */}
        <mesh position={[0, -0.2, -0.02]} castShadow>
          <cylinderGeometry args={[0.065, 0.08, 0.18, 16]} />
          <meshStandardMaterial color={SKIN_COLOR} roughness={0.65} />
        </mesh>
        
        {/* ============================================ */}
        {/* COLLAR TIROIDAL (si col·locat) */}
        {/* ============================================ */}
        {thyroidCollarPlaced && (
          <group position={[0, -0.18, 0.02]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.09, 0.1, 0.08, 16, 1, false, 0, Math.PI * 1.6]} />
              <meshStandardMaterial 
                color="#2D3748" 
                roughness={0.95}
                metalness={0.15}
              />
            </mesh>
            <mesh position={[0.08, 0, 0.03]}>
              <boxGeometry args={[0.025, 0.06, 0.008]} />
              <meshStandardMaterial color="#4A5568" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0, 0.1]}>
              <planeGeometry args={[0.04, 0.015]} />
              <meshBasicMaterial color="#F59E0B" />
            </mesh>
          </group>
        )}
        
        {/* ============================================ */}
        {/* PLANS DE REFERÈNCIA FACIALS (mode tutoria) */}
        {/* ============================================ */}
        {showIdealBeam && (
          <>
            <mesh position={[0, 0.1, 0.08]}>
              <planeGeometry args={[0.4, 0.003]} />
              <meshBasicMaterial color="#00FF88" transparent opacity={0.5} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.02, 0.1]} rotation={[0.3, 0, 0]}>
              <planeGeometry args={[0.35, 0.003]} />
              <meshBasicMaterial color="#FF8800" transparent opacity={0.5} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.1, 0.2]}>
              <boxGeometry args={[0.002, 0.4, 0.002]} />
              <meshBasicMaterial color="#00AAFF" transparent opacity={0.6} />
            </mesh>
          </>
        )}
      </group>
      
      {/* ============================================ */}
      {/* COS (TORS) - ESCALA AUGMENTADA */}
      {/* ============================================ */}
      <group ref={bodyRef}>
        {/* Tors principal */}
        <mesh position={[0, -0.05, -0.05]} castShadow>
          <boxGeometry args={[0.45, 0.65, 0.28]} />
          <meshStandardMaterial 
            color={patient.type === 'child' ? '#63B3ED' : '#4A90E2'} 
            roughness={0.85}
          />
        </mesh>
        
        {/* Espatlles (grans) */}
        <mesh position={[-0.26, 0.18, -0.02]} castShadow>
          <sphereGeometry args={[0.075, 16, 12]} />
          <meshStandardMaterial color={patient.type === 'child' ? '#63B3ED' : '#4A90E2'} roughness={0.85} />
        </mesh>
        <mesh position={[0.26, 0.18, -0.02]} castShadow>
          <sphereGeometry args={[0.075, 16, 12]} />
          <meshStandardMaterial color={patient.type === 'child' ? '#63B3ED' : '#4A90E2'} roughness={0.85} />
        </mesh>
        
        {/* ============================================ */}
        {/* BRAÇOS - POSICIONATS SOBRE REPOSABRAÇOS */}
        {/* ============================================ */}
        {/* Braç esquerre - 3 segments */}
        <group position={[-0.26, 0.12, 0]}>
          {/* Braç superior (del muscle al colze) */}
          <mesh position={[-0.05, -0.12, 0.02]} rotation={[0.15, 0, 0.25]} castShadow>
            <capsuleGeometry args={[0.04, 0.2, 8, 12]} />
            <meshStandardMaterial color={patient.type === 'child' ? '#63B3ED' : '#4A90E2'} roughness={0.85} />
          </mesh>
          {/* Avantbraç (del colze a la mà, reposant sobre el reposabraços) */}
          <mesh position={[-0.12, -0.25, 0.15]} rotation={[1.2, 0.2, 0.4]} castShadow>
            <capsuleGeometry args={[0.035, 0.22, 8, 12]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
          {/* Mà (al final del reposabraços) */}
          <mesh position={[-0.18, -0.28, 0.32]} castShadow>
            <sphereGeometry args={[0.04, 12, 8]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
          {/* Dits simplificats */}
          <mesh position={[-0.18, -0.29, 0.37]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.06, 0.015, 0.04]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
        </group>
        
        {/* Braç dret - 3 segments (mirall) */}
        <group position={[0.26, 0.12, 0]}>
          <mesh position={[0.05, -0.12, 0.02]} rotation={[0.15, 0, -0.25]} castShadow>
            <capsuleGeometry args={[0.04, 0.2, 8, 12]} />
            <meshStandardMaterial color={patient.type === 'child' ? '#63B3ED' : '#4A90E2'} roughness={0.85} />
          </mesh>
          <mesh position={[0.12, -0.25, 0.15]} rotation={[1.2, -0.2, -0.4]} castShadow>
            <capsuleGeometry args={[0.035, 0.22, 8, 12]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
          <mesh position={[0.18, -0.28, 0.32]} castShadow>
            <sphereGeometry args={[0.04, 12, 8]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
          <mesh position={[0.18, -0.29, 0.37]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.06, 0.015, 0.04]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.7} />
          </mesh>
        </group>
        
        {/* ============================================ */}
        {/* REPOSABRAÇOS DE LA BUTACA */}
        {/* ============================================ */}
        {/* Reposabraços esquerre */}
        <group position={[-0.35, -0.22, 0.18]}>
          <mesh castShadow>
            <boxGeometry args={[0.08, 0.04, 0.3]} />
            <meshStandardMaterial color="#2D2D2D" roughness={0.8} metalness={0.1} />
          </mesh>
          {/* Coixí del reposabraços */}
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[0.07, 0.02, 0.28]} />
            <meshStandardMaterial color="#1a1a2e" roughness={0.9} />
          </mesh>
        </group>
        {/* Reposabraços dret */}
        <group position={[0.35, -0.22, 0.18]}>
          <mesh castShadow>
            <boxGeometry args={[0.08, 0.04, 0.3]} />
            <meshStandardMaterial color="#2D2D2D" roughness={0.8} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[0.07, 0.02, 0.28]} />
            <meshStandardMaterial color="#1a1a2e" roughness={0.9} />
          </mesh>
        </group>
        
        {/* Cames (assegut) */}
        <mesh position={[-0.1, -0.55, 0.1]} rotation={[1.3, 0, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.4, 8, 12]} />
          <meshStandardMaterial color="#2D3748" roughness={0.9} />
        </mesh>
        <mesh position={[0.1, -0.55, 0.1]} rotation={[1.3, 0, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.4, 8, 12]} />
          <meshStandardMaterial color="#2D3748" roughness={0.9} />
        </mesh>
        
        {/* Cames inferiors (penjant) */}
        <mesh position={[-0.1, -0.7, 0.45]} rotation={[0.3, 0, 0]} castShadow>
          <capsuleGeometry args={[0.045, 0.35, 8, 12]} />
          <meshStandardMaterial color="#2D3748" roughness={0.9} />
        </mesh>
        <mesh position={[0.1, -0.7, 0.45]} rotation={[0.3, 0, 0]} castShadow>
          <capsuleGeometry args={[0.045, 0.35, 8, 12]} />
          <meshStandardMaterial color="#2D3748" roughness={0.9} />
        </mesh>
        
        {/* Peus */}
        <mesh position={[-0.1, -0.88, 0.6]} castShadow>
          <boxGeometry args={[0.06, 0.04, 0.12]} />
          <meshStandardMaterial color="#1A1A2E" roughness={0.9} />
        </mesh>
        <mesh position={[0.1, -0.88, 0.6]} castShadow>
          <boxGeometry args={[0.06, 0.04, 0.12]} />
          <meshStandardMaterial color="#1A1A2E" roughness={0.9} />
        </mesh>
        
        {/* ============================================ */}
        {/* ARMILLA DE PLOM (si col·locada) - MÉS GRAN */}
        {/* ============================================ */}
        {leadApronPlaced && (
          <group>
            <mesh position={[0, -0.05, 0.1]} castShadow>
              <boxGeometry args={[0.48, 0.68, 0.04]} />
              <meshStandardMaterial 
                color="#1A202C" 
                roughness={0.95}
                metalness={0.12}
              />
            </mesh>
            <mesh position={[0, 0.28, 0.12]} castShadow>
              <boxGeometry args={[0.16, 0.1, 0.03]} />
              <meshStandardMaterial color="#1A202C" roughness={0.95} />
            </mesh>
            <mesh position={[-0.18, 0.22, 0.08]} rotation={[0, 0, 0.3]}>
              <boxGeometry args={[0.06, 0.12, 0.025]} />
              <meshStandardMaterial color="#2D3748" roughness={0.9} />
            </mesh>
            <mesh position={[0.18, 0.22, 0.08]} rotation={[0, 0, -0.3]}>
              <boxGeometry args={[0.06, 0.12, 0.025]} />
              <meshStandardMaterial color="#2D3748" roughness={0.9} />
            </mesh>
            <mesh position={[0.12, -0.15, 0.125]}>
              <planeGeometry args={[0.06, 0.02]} />
              <meshBasicMaterial color="#F59E0B" />
            </mesh>
            <mesh position={[-0.12, -0.15, 0.125]}>
              <circleGeometry args={[0.015, 16]} />
              <meshBasicMaterial color="#F59E0B" />
            </mesh>
          </group>
        )}
      </group>
      
      {/* ============================================ */}
      {/* INDICADOR DE CONFORT (Flotant, més visible) */}
      {/* ============================================ */}
      <group position={[0.35, 0.85, 0.1]}>
        <mesh>
          <boxGeometry args={[0.006, 0.15, 0.006]} />
          <meshStandardMaterial color="#2D3748" />
        </mesh>
        <mesh position={[0, (patientComfort / 100) * 0.15 - 0.075, 0]}>
          <sphereGeometry args={[0.012, 12, 12]} />
          <meshStandardMaterial 
            color={patientComfort > 70 ? '#16A34A' : patientComfort > 40 ? '#F59E0B' : '#DC2626'}
            emissive={patientComfort > 70 ? '#16A34A' : patientComfort > 40 ? '#F59E0B' : '#DC2626'}
            emissiveIntensity={0.8}
          />
        </mesh>
        <mesh position={[0, 0.095, 0]}>
          <circleGeometry args={[0.015, 16]} />
          <meshBasicMaterial 
            color={patientComfort > 70 ? '#16A34A' : patientComfort > 40 ? '#F59E0B' : '#DC2626'}
          />
        </mesh>
      </group>
      
      {/* ============================================ */}
      {/* EFECTE VISUAL DE REFLEX DE NÀUSEA */}
      {/* ============================================ */}
      {gagRef.current.triggered && (
        <group position={[0, 0.45, 0.25]}>
          <mesh>
            <sphereGeometry args={[0.035, 12, 12]} />
            <meshStandardMaterial 
              color="#DC2626" 
              emissive="#DC2626" 
              emissiveIntensity={0.8}
              transparent
              opacity={0.5}
            />
          </mesh>
          <mesh>
            <ringGeometry args={[0.04, 0.05, 16]} />
            <meshBasicMaterial color="#DC2626" transparent opacity={0.3} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
};
