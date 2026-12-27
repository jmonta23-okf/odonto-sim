/**
 * Fantoma clínic 3D del pacient (v5.0 — anatomia neta: coll, cara i boca)
 *
 * Jerarquia única: patientRoot → torsoGroup → neckGroup → headGroup → jawGroup.
 * - Coll cilíndric visible (~0,10 m) entre les espatlles i el mentó.
 * - Crani llis amb el cabell només al cim i al clatell (casquet 1,04× el crani,
 *   inclinat enrere: mai no tapa el front ni els ulls).
 * - Cara simètrica: ulls amb parpella, celles, nas integrat i orelles.
 * - Boca ampla i horitzontal (sense torus): cavitat fosca, llavis en càpsula,
 *   arcades nítides dins l'obertura i dent objectiu FDI destacada.
 * - Espatlles amb càpsula iugular, braços recolzats als reposabraços, cames i
 *   peus al reposapeus.
 * - Collar tiroidal fi a la base del coll i armilla de plom en dos panells fins.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { PATIENT_ROOT } from '@/modules/environment/sceneLayout';
import {
  PATIENT_GEOMETRY as G,
  HEAD_RADIUS,
  HEAD_SCALE,
  CRANIUM_OFFSET,
  HAIR,
} from '@/modules/patient-avatar/patientGeometry';

export interface PatientAvatar3DProps {
  /** Vista anatòmica: pell translúcida per veure arrels i el feix */
  translucent?: boolean;
}

// Colors de teixits
const SKIN_COLOR = '#E8BE9B';
const SKIN_SHADE = '#D9A87F';
const LIP_COLOR = '#CC8078';
const GUM_COLOR = '#D98C88';
const TOOTH_COLOR = '#F3F0E8';
const TOOTH_RESTORATION = '#B9BDC4';
const TONGUE_COLOR = '#C76566';
const HAIR_COLOR = '#3B2A20';
const EYE_WHITE = '#FAFAFA';
const IRIS_COLOR = '#4E6E58';
const CAVITY_COLOR = '#3B1D24';
const GOWN_COLOR = '#9FB8D1';
const GOWN_SHADE = '#8AA6C2';
const LEAD_COLOR = '#475569';

// Dimensions dentals (8 peces per arcada: incisiva central → molar)
const TOOTH_SIZES: Array<{ w: number; h: number; d: number }> = [
  { w: 0.0155, h: 0.017, d: 0.0105 },
  { w: 0.0125, h: 0.015, d: 0.0100 },
  { w: 0.0132, h: 0.018, d: 0.0105 },
  { w: 0.0132, h: 0.0145, d: 0.0120 },
  { w: 0.0132, h: 0.0145, d: 0.0120 },
  { w: 0.0155, h: 0.0135, d: 0.0140 },
  { w: 0.0155, h: 0.0135, d: 0.0140 },
  { w: 0.0140, h: 0.0125, d: 0.0135 },
];

interface ToothSpec {
  pos: [number, number, number];
  rotY: number;
  w: number;
  h: number;
  d: number;
  color: string;
  index: number;
}

/** Arcada de 8 peces en semicercle, encaixada dins la cavitat oral */
function buildArch(
  y: number,
  radius: number,
  factor: number,
  teeth: Array<{ restoration?: unknown }> | undefined,
  offset: number
): ToothSpec[] {
  const out: ToothSpec[] = [];
  for (let i = 0; i < 8; i++) {
    const size = TOOTH_SIZES[i < 4 ? i : 7 - (i - 4)];
    const angle = ((i - 3.5) / 4) * (Math.PI * 0.5);
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius * 0.62 + 0.046;
    const data = teeth?.[i + offset];
    out.push({
      pos: [x, y, z],
      rotY: -angle,
      w: size.w * factor,
      h: size.h * factor,
      d: size.d * factor,
      color: data?.restoration ? TOOTH_RESTORATION : TOOTH_COLOR,
      index: i + offset,
    });
  }
  return out;
}

/** Mapatge aproximat FDI (p. ex. "1.6") → arcada i posició a l'arc de 8 peces */
function fdiSlot(tooth?: string): { arch: 'upper' | 'lower'; index: number } {
  const match = /^(\d)\.(\d)$/.exec(tooth ?? '');
  if (!match) return { arch: 'upper', index: 5 };
  const quadrant = Number(match[1]);
  const n = Number(match[2]);
  const positions: Record<number, number> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5, 6: 6, 7: 7, 8: 7 };
  const base = positions[n] ?? 5;
  const rightSide = quadrant === 1 || quadrant === 4;
  return { arch: quadrant <= 4 ? 'upper' : 'lower', index: rightSide ? base : 7 - base };
}

export const PatientAvatar3D: React.FC<PatientAvatar3DProps> = ({ translucent = false }) => {
  const {
    patient,
    patientComfort,
    receptorPlaced,
    receptorSize,
    radioprotection,
    scenario,
    currentPhase,
    showIdealBeam,
  } = useSimulationStore();

  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const jawRef = useRef<THREE.Group>(null);
  const eyeLRef = useRef<THREE.Mesh>(null);
  const eyeRRef = useRef<THREE.Mesh>(null);
  const targetRef = useRef<THREE.Group>(null);
  const gagRef = useRef<{ triggered: boolean; time: number }>({ triggered: false, time: 0 });

  const mats = useMemo(() => {
    const skinOpts = {
      color: SKIN_COLOR,
      roughness: 0.72,
      metalness: 0.02,
      transparent: translucent,
      opacity: translucent ? 0.3 : 1,
      depthWrite: !translucent,
    };
    return {
      skin: new THREE.MeshStandardMaterial(skinOpts),
      skinShade: new THREE.MeshStandardMaterial({ ...skinOpts, color: SKIN_SHADE }),
      gown: new THREE.MeshStandardMaterial({
        color: GOWN_COLOR,
        roughness: 0.85,
        transparent: translucent,
        opacity: translucent ? 0.28 : 1,
        depthWrite: !translucent,
      }),
      gownShade: new THREE.MeshStandardMaterial({ color: GOWN_SHADE, roughness: 0.85 }),
      hair: new THREE.MeshStandardMaterial({ color: HAIR_COLOR, roughness: 0.9 }),
      lip: new THREE.MeshStandardMaterial({ color: LIP_COLOR, roughness: 0.55 }),
      gum: new THREE.MeshStandardMaterial({ color: GUM_COLOR, roughness: 0.7 }),
      tooth: new THREE.MeshStandardMaterial({ color: TOOTH_COLOR, roughness: 0.3, metalness: 0.04 }),
      restoration: new THREE.MeshStandardMaterial({ color: TOOTH_RESTORATION, roughness: 0.4, metalness: 0.3 }),
      root: new THREE.MeshStandardMaterial({ color: '#E7D2A8', roughness: 0.8 }),
      rootTarget: new THREE.MeshStandardMaterial({
        color: '#34D399',
        emissive: '#10B981',
        emissiveIntensity: 0.6,
        roughness: 0.5,
      }),
      cavity: new THREE.MeshStandardMaterial({ color: CAVITY_COLOR, roughness: 0.95 }),
      tongue: new THREE.MeshStandardMaterial({ color: TONGUE_COLOR, roughness: 0.8 }),
      eyeWhite: new THREE.MeshStandardMaterial({ color: EYE_WHITE, roughness: 0.25 }),
      iris: new THREE.MeshStandardMaterial({ color: IRIS_COLOR, roughness: 0.3 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#0E0E0E', roughness: 0.35 }),
      lead: new THREE.MeshStandardMaterial({ color: LEAD_COLOR, roughness: 0.9, metalness: 0.15 }),
      leadTrim: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 }),
      receptor: new THREE.MeshStandardMaterial({
        color: '#1F2937',
        metalness: 0.45,
        roughness: 0.35,
        emissive: '#0066CC',
        emissiveIntensity: 0.35,
      }),
    };
  }, [translucent]);

  useEffect(() => () => {
    Object.values(mats).forEach((m) => m.dispose());
  }, [mats]);

  // ============================================
  // ANIMACIONS
  // ============================================
  useFrame((state) => {
    const time = state.clock.elapsedTime;

    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(time * 0.9) * 0.003;
    }

    if (eyeLRef.current && eyeRRef.current) {
      const blink = Math.sin(time * 0.35) > 0.985 ? 0.12 : 1;
      eyeLRef.current.scale.y = blink;
      eyeRRef.current.scale.y = blink;
    }

    if (headRef.current) {
      let shakeX = 0;
      let shakeY = 0;
      let tiltZ = 0;

      if (patientComfort < 50) {
        const intensity = (1 - patientComfort / 100) * 0.006;
        shakeX = Math.sin(time * 10) * intensity;
        tiltZ = Math.sin(time * 7) * intensity * 2;
      }

      if (gagRef.current.triggered) {
        gagRef.current.time += 0.016;
        if (gagRef.current.time < 2.0) {
          shakeY = Math.sin(gagRef.current.time * 15) * 0.01;
          tiltZ = Math.sin(gagRef.current.time * 10) * 0.045;
        } else {
          gagRef.current.triggered = false;
          gagRef.current.time = 0;
        }
      }

      headRef.current.position.x = THREE.MathUtils.lerp(headRef.current.position.x, shakeX, 0.25);
      headRef.current.position.y = THREE.MathUtils.lerp(
        headRef.current.position.y,
        G.HEAD_LOCAL_Y - G.NECK_BASE_Y + shakeY,
        0.25
      );
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, tiltZ, 0.2);
    }

    if (jawRef.current) {
      const targetAngle = receptorPlaced ? -0.24 : -0.02;
      jawRef.current.rotation.x = THREE.MathUtils.lerp(jawRef.current.rotation.x, targetAngle, 0.08);
    }

    if (targetRef.current) {
      targetRef.current.scale.setScalar(1 + Math.sin(time * 3.5) * 0.12);
    }
  });

  useEffect(() => {
    if (receptorPlaced && receptorSize === 2 && patientComfort < 30 && !gagRef.current.triggered) {
      gagRef.current.triggered = true;
      gagRef.current.time = 0;
      clinicalAudio.play('patient-gag');
    }
  }, [receptorPlaced, receptorSize, patientComfort]);

  const { upperTeeth, lowerTeeth } = useMemo(
    () => ({
      upperTeeth: buildArch(-0.029, 0.036, 1, patient?.teeth, 0),
      lowerTeeth: buildArch(0.003, 0.034, 0.94, patient?.teeth, 8),
    }),
    [patient]
  );

  if (!patient) return null;

  const { leadApronPlaced, thyroidCollarPlaced } = radioprotection.patientProtection;
  const { arch: targetArch, index: targetIndex } = fdiSlot(scenario?.clinicalRequest?.tooth);
  const showTarget = Boolean(scenario) && (currentPhase === 'positioning' || showIdealBeam);
  const receptorWidth = receptorSize === 0 ? 0.026 : receptorSize === 1 ? 0.032 : 0.038;
  const receptorHeight = receptorSize === 0 ? 0.036 : receptorSize === 1 ? 0.044 : 0.052;
  const isChild = patient.type === 'child';
  const headRelY = G.HEAD_LOCAL_Y - G.NECK_BASE_Y;

  return (
    <group name="patientRoot" position={PATIENT_ROOT}>
      <group ref={torsoRef} name="torsoGroup">
        {/* Pelvis recolzat sobre el seient (seient a 0,61 m) */}
        <RoundedBox args={[0.33, 0.14, 0.26]} radius={0.06} smoothness={3} position={[0, 0.055, 0]} castShadow material={mats.gown} />

        {/* Tronc (bata clínica) */}
        <RoundedBox
          args={[isChild ? 0.3 : 0.34, G.CHEST_HEIGHT, 0.21]}
          radius={0.09}
          smoothness={4}
          position={[0, G.CHEST_CENTER_Y, -0.012]}
          castShadow
          material={mats.gown}
        />

        {/* Espatlles: càpsula iugular que uneix coll i braços (sense esferes) */}
        <mesh
          position={[0, G.SHOULDER_YOKE_Y, -0.014]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          material={mats.gown}
        >
          <capsuleGeometry args={[G.SHOULDER_YOKE_RADIUS, G.SHOULDER_YOKE_LENGTH, 10, 20]} />
        </mesh>

        {/* Braços: braç superior, avantbraç al reposabraç i mà */}
        {[-1, 1].map((side) => (
          <group key={`arm-${side}`}>
            <mesh position={[side * 0.186, 0.33, 0.0]} rotation={[0.1, 0, side * 0.05]} castShadow material={mats.gown}>
              <capsuleGeometry args={[0.034, 0.2, 8, 16]} />
            </mesh>
            <mesh position={[side * 0.2, 0.185, 0.185]} rotation={[1.32, 0, 0]} castShadow material={mats.skin}>
              <capsuleGeometry args={[0.031, 0.2, 8, 16]} />
            </mesh>
            <mesh position={[side * 0.2, 0.165, 0.305]} scale={[0.85, 0.55, 1.15]} castShadow material={mats.skin}>
              <sphereGeometry args={[0.04, 16, 12]} />
            </mesh>
          </group>
        ))}

        {/* Cames: cuixa, cama i peu recolzats al reposapeus */}
        {[-1, 1].map((side) => (
          <group key={`leg-${side}`}>
            <mesh position={[side * 0.092, 0.085, 0.255]} rotation={[1.5, 0, 0]} castShadow material={mats.gownShade}>
              <capsuleGeometry args={[0.055, 0.3, 8, 16]} />
            </mesh>
            <mesh position={[side * 0.098, -0.1, 0.495]} rotation={[0.34, 0, 0]} castShadow material={mats.gownShade}>
              <capsuleGeometry args={[0.041, 0.32, 8, 16]} />
            </mesh>
            <RoundedBox
              args={[0.1, 0.075, 0.22]}
              radius={0.032}
              smoothness={3}
              position={[side * 0.098, -0.295, 0.545]}
              castShadow
              material={mats.skinShade}
            />
          </group>
        ))}

        {/* ============================================ */}
        {/* COLL (neckGroup) → CAP (headGroup) → MANDÍBULA */}
        {/* ============================================ */}
        <group name="neckGroup" position={[0, G.NECK_BASE_Y, 0]}>
          {/* Coll cilíndric: de dins del tors fins dins del crani */}
          <mesh
            position={[0, (G.NECK_TOP_Y - G.NECK_BASE_Y) / 2, 0]}
            castShadow
            material={mats.skin}
          >
            <cylinderGeometry args={[G.NECK_RADIUS * 0.96, G.NECK_RADIUS * 1.08, G.NECK_TOP_Y - G.NECK_BASE_Y, 24]} />
          </mesh>

          {/* Collar tiroidal: banda fina a la base del coll */}
          {thyroidCollarPlaced && (
            <group position={[0, G.COLLAR_Y - G.NECK_BASE_Y, 0.002]}>
              <mesh castShadow material={mats.lead}>
                <cylinderGeometry args={[G.COLLAR_RADIUS, G.COLLAR_RADIUS + 0.003, G.COLLAR_HEIGHT, 28, 1, true]} />
              </mesh>
              <mesh position={[0, 0, G.COLLAR_RADIUS]}>
                <circleGeometry args={[0.009, 14]} />
                <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.4} />
              </mesh>
            </group>
          )}

          {/* ============================================ */}
          {/* CAP */}
          {/* ============================================ */}
          <group ref={headRef} name="headGroup" position={[0, headRelY, 0]} rotation={[-0.05, 0, 0]}>
            {/* Crani net i llis */}
            <group position={CRANIUM_OFFSET} scale={HEAD_SCALE}>
              <mesh castShadow material={mats.skin}>
                <sphereGeometry args={[HEAD_RADIUS, 36, 28]} />
              </mesh>
            </group>

            {/* Cabell: casquet al cim (inclinat enrere) + floc del clatell */}
            <group position={HAIR.center} scale={[HEAD_SCALE[0] * HAIR.scaleFactor, HEAD_SCALE[1] * HAIR.scaleFactor, HEAD_SCALE[2] * HAIR.scaleFactor]}>
              <mesh rotation={[HAIR.tiltX, 0, 0]} castShadow material={mats.hair}>
                <sphereGeometry args={[HEAD_RADIUS, 36, 20, 0, Math.PI * 2, 0, HAIR.thetaLength]} />
              </mesh>
              <mesh rotation={[0.08, 0, 0]} castShadow material={mats.hair}>
                <sphereGeometry
                  args={[
                    HEAD_RADIUS,
                    28,
                    16,
                    Math.PI,
                    Math.PI,
                    HAIR.nape.thetaStart,
                    HAIR.nape.thetaLength,
                  ]}
                />
              </mesh>
            </group>

            {/* Cara / galtes */}
            <mesh position={[0, -0.026, 0.016]} scale={[0.88, 0.82, 0.9]} castShadow material={mats.skin}>
              <sphereGeometry args={[0.082, 30, 22]} />
            </mesh>

            {/* Orelles encastades */}
            {[-1, 1].map((side) => (
              <group key={`ear-${side}`} position={[side * G.EAR.x, G.EAR.y, G.EAR.z]}>
                <mesh scale={[0.3, 1, 0.72]} castShadow material={mats.skin}>
                  <sphereGeometry args={[G.EAR.radius, 18, 14]} />
                </mesh>
                <mesh position={[side * 0.004, 0, 0.004]} scale={[0.22, 0.62, 0.5]} material={mats.skinShade}>
                  <sphereGeometry args={[G.EAR.radius, 14, 10]} />
                </mesh>
              </group>
            ))}

            {/* Ulls: escleròtica, iris, pupil·la, reflex i parpella superior */}
            {[-1, 1].map((side) => (
              <group key={`eye-${side}`} position={[side * G.EYE.x, G.EYE.y, G.EYE.z]}>
                <mesh ref={side < 0 ? eyeLRef : eyeRRef} material={mats.eyeWhite}>
                  <sphereGeometry args={[G.EYE.radius, 22, 16]} />
                </mesh>
                <mesh position={[0, 0, 0.0082]} material={mats.iris}>
                  <sphereGeometry args={[0.0068, 16, 12]} />
                </mesh>
                <mesh position={[0, 0, 0.0108]} material={mats.pupil}>
                  <sphereGeometry args={[0.0035, 12, 10]} />
                </mesh>
                <mesh position={[side * 0.0026, 0.0026, 0.0122]}>
                  <sphereGeometry args={[0.0016, 8, 8]} />
                  <meshBasicMaterial color="#FFFFFF" />
                </mesh>
                {/* Parpella superior */}
                <mesh position={[0, 0.0072, 0.0018]} scale={[1.06, 0.5, 0.72]} material={mats.skinShade}>
                  <sphereGeometry args={[G.EYE.radius, 18, 12]} />
                </mesh>
              </group>
            ))}

            {/* Celles (terç mig, per sota de la línia del cabell) */}
            {[-1, 1].map((side) => (
              <RoundedBox
                key={`brow-${side}`}
                args={[G.BROW.width, G.BROW.height, 0.008]}
                radius={0.0024}
                smoothness={2}
                position={[side * G.BROW.x, G.BROW.y, G.BROW.z]}
                rotation={[0, 0, side * 0.12]}
                material={mats.hair}
              />
            ))}

            {/* Nas: pont integrat + punta + aletes */}
            <RoundedBox
              args={[0.019, 0.05, 0.026]}
              radius={0.008}
              smoothness={3}
              position={[0, 0.0, 0.076]}
              rotation={[-0.18, 0, 0]}
              castShadow
              material={mats.skinShade}
            />
            <mesh position={[0, -0.023, 0.088]} scale={[0.95, 0.9, 1.05]} castShadow material={mats.skinShade}>
              <sphereGeometry args={[0.0145, 16, 12]} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={`nostril-${side}`} position={[side * 0.012, -0.027, 0.082]} scale={[1, 0.85, 1]} material={mats.skinShade}>
                <sphereGeometry args={[0.0085, 14, 10]} />
              </mesh>
            ))}

            {/* ============================================ */}
            {/* BOCA: cavitat ampla, llavis en càpsula i arcades */}
            {/* ============================================ */}
            {/* Cavitat oral fosca */}
            <mesh position={[0, G.MOUTH.y, 0.048]} scale={[1.25, 0.62, 0.62]} material={mats.cavity}>
              <sphereGeometry args={[0.04, 24, 18]} />
            </mesh>

            {/* Llavi superior: càpsula horitzontal ampla */}
            <mesh position={[0, -0.0275, 0.079]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.lip}>
              <capsuleGeometry args={[0.0095, 0.05, 8, 16]} />
            </mesh>
            {/* Cantonades de la boca */}
            {[-1, 1].map((side) => (
              <mesh key={`corner-${side}`} position={[side * 0.037, -0.038, 0.072]} material={mats.lip}>
                <sphereGeometry args={[0.008, 12, 10]} />
              </mesh>
            ))}

            {/* Geniva superior */}
            <mesh position={[0, -0.021, 0.05]} scale={[1.08, 0.4, 0.6]} material={mats.gum}>
              <sphereGeometry args={[0.036, 20, 14]} />
            </mesh>

            {/* Arcada superior */}
            {upperTeeth.map((tooth) => {
              const isTarget = targetArch === 'upper' && targetIndex === tooth.index;
              return (
                <group key={`upper-${tooth.index}`} position={tooth.pos} rotation={[0, tooth.rotY, 0]}>
                  <mesh material={tooth.color === TOOTH_COLOR ? mats.tooth : mats.restoration}>
                    <boxGeometry args={[tooth.w, tooth.h, tooth.d]} />
                  </mesh>
                  {translucent && (
                    <mesh position={[0, tooth.h / 2 + 0.011, 0]} material={isTarget ? mats.rootTarget : mats.root}>
                      <coneGeometry args={[0.004, 0.022, 8]} />
                    </mesh>
                  )}
                  {showTarget && isTarget && (
                    <group ref={targetRef}>
                      <mesh rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[tooth.w * 0.95, 0.0016, 8, 20]} />
                        <meshBasicMaterial color={showIdealBeam ? '#34D399' : '#38BDF8'} transparent opacity={0.95} />
                      </mesh>
                    </group>
                  )}
                </group>
              );
            })}

            {/* ============================================ */}
            {/* MANDÍBULA (jawRef): mentó, llavi inferior, arcada */}
            {/* ============================================ */}
            <group ref={jawRef} name="jawGroup" position={G.JAW_PIVOT}>
              {/* Mentó i mandíbula encastats a la cara */}
              <mesh position={[0, -0.023, 0.04]} scale={[0.82, 0.7, 0.8]} castShadow material={mats.skin}>
                <sphereGeometry args={[0.058, 26, 20]} />
              </mesh>

              {/* Llavi inferior (mou amb la mandíbula) */}
              <mesh position={[0, -0.0075, 0.0875]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.lip}>
                <capsuleGeometry args={[0.0115, 0.048, 8, 16]} />
              </mesh>

              {/* Geniva inferior */}
              <mesh position={[0, 0.011, 0.05]} scale={[1.02, 0.38, 0.58]} material={mats.gum}>
                <sphereGeometry args={[0.034, 20, 14]} />
              </mesh>

              {lowerTeeth.map((tooth) => {
                const isTarget = targetArch === 'lower' && targetIndex === tooth.index;
                return (
                  <group key={`lower-${tooth.index}`} position={tooth.pos} rotation={[0, tooth.rotY, 0]}>
                    <mesh material={tooth.color === TOOTH_COLOR ? mats.tooth : mats.restoration}>
                      <boxGeometry args={[tooth.w, tooth.h, tooth.d]} />
                    </mesh>
                    {translucent && (
                      <mesh position={[0, -tooth.h / 2 - 0.01, 0]} rotation={[Math.PI, 0, 0]} material={isTarget ? mats.rootTarget : mats.root}>
                        <coneGeometry args={[0.0038, 0.02, 8]} />
                      </mesh>
                    )}
                    {showTarget && isTarget && (
                      <group ref={targetRef}>
                        <mesh rotation={[Math.PI / 2, 0, 0]}>
                          <torusGeometry args={[tooth.w * 0.95, 0.0016, 8, 20]} />
                          <meshBasicMaterial color={showIdealBeam ? '#34D399' : '#38BDF8'} transparent opacity={0.95} />
                        </mesh>
                      </group>
                    )}
                  </group>
                );
              })}

              {/* Llengua (visible amb la boca oberta) */}
              {receptorPlaced && (
                <mesh position={[0, 0.016, 0.062]} scale={[1.05, 0.38, 1.15]} material={mats.tongue}>
                  <sphereGeometry args={[0.026, 16, 12]} />
                </mesh>
              )}

              {/* Receptor intraoral */}
              {receptorPlaced && (
                <group position={[0, 0.016, 0.082]}>
                  <mesh material={mats.receptor}>
                    <boxGeometry args={[receptorWidth, receptorHeight, 0.005]} />
                  </mesh>
                  <mesh position={[0, 0, 0.003]}>
                    <planeGeometry args={[0.012, 0.012]} />
                    <meshBasicMaterial color="#22C55E" transparent opacity={0.9} />
                  </mesh>
                </group>
              )}
            </group>

            {/* Reflex de nàusea: halo vermell sobre la boca */}
            {gagRef.current.triggered && (
              <mesh position={[0, G.MOUTH.y, 0.096]}>
                <ringGeometry args={[0.048, 0.062, 22]} />
                <meshBasicMaterial color="#DC2626" transparent opacity={0.45} side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* Plans de referència (mode tutoria) */}
            {showIdealBeam && (
              <group>
                <mesh position={[0, G.EYE.y, 0.092]}>
                  <planeGeometry args={[0.3, 0.0025]} />
                  <meshBasicMaterial color="#22C55E" transparent opacity={0.45} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, G.MOUTH.y, 0.094]}>
                  <planeGeometry args={[0.26, 0.0025]} />
                  <meshBasicMaterial color="#F59E0B" transparent opacity={0.5} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* ============================================ */}
        {/* ARMilla DE PLOM: dos panells fins contornejats */}
        {/* ============================================ */}
        {leadApronPlaced && (
          <group>
            {/* Panell del pit */}
            <RoundedBox
              args={[0.33, 0.3, 0.028]}
              radius={0.03}
              smoothness={4}
              position={[0, 0.3, 0.104]}
              rotation={[-0.07, 0, 0]}
              castShadow
              material={mats.lead}
            />
            {/* Panell de la falda (sobre les cuixes) */}
            <RoundedBox
              args={[0.34, 0.026, 0.3]}
              radius={0.03}
              smoothness={4}
              position={[0, 0.158, 0.3]}
              rotation={[0.02, 0, 0]}
              castShadow
              material={mats.lead}
            />
            {/* Corretges del coll */}
            {[-1, 1].map((side) => (
              <mesh
                key={`apron-strap-${side}`}
                position={[side * 0.08, 0.455, 0.055]}
                rotation={[0.5, 0, 0]}
                material={mats.leadTrim}
              >
                <boxGeometry args={[0.03, 0.1, 0.01]} />
              </mesh>
            ))}
            {/* Etiqueta de plom */}
            <mesh position={[0, 0.36, 0.118]} rotation={[-0.07, 0, 0]}>
              <planeGeometry args={[0.085, 0.03]} />
              <meshBasicMaterial color="#F8FAFC" transparent opacity={0.85} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};

export default PatientAvatar3D;
