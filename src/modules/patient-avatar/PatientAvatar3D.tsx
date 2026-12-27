/**
 * Fantoma clínic 3D del pacient (v4.0 — arbre únic, zero peces flotants)
 *
 * Jerarquia: patientRoot → torsoGroup → neckGroup → headGroup.
 * - El cap és una peça coherent (cranium + cara + mandíbula encastada) amb la
 *   cavitat oral al terç inferior de la cara, amb arcades superior i inferior
 *   a dins.
 * - Ulls, celles, orelles, nas i cabell van ancorats a la superfície del cap.
 * - Torso, braços i cames es recolzen sobre el seient, el respatller i els
 *   reposabraços de la butaca (coordenades de sceneLayout.ts).
 * - Armilla de plom i collar tiroidal ajustats al pit i al coll.
 * - Animacions: respiració, parpelleig, tremolor per incomoditat, obertura de
 *   mandíbula en col·locar el receptor i reflex de nàusea (gagReflex).
 * - Prop `translucent`: vista anatòmica (pell translúcida + arrels dentals).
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

export interface PatientAvatar3DProps {
  /** Vista anatòmica: pell translúcida per veure arrels i el feix */
  translucent?: boolean;
}

// Colors de teixits
const SKIN_COLOR = '#E8BE9B';
const SKIN_SHADE = '#D9A87F';
const LIP_COLOR = '#C1696B';
const GUM_COLOR = '#D98A8C';
const TOOTH_COLOR = '#FFFBF2';
const TOOTH_RESTORATION = '#B9BDC4';
const TONGUE_COLOR = '#C76566';
const HAIR_COLOR = '#3B2A20';
const EYE_WHITE = '#FAFAFA';
const IRIS_COLOR = '#4E6E58';
const PUPIL_COLOR = '#0E0E0E';
const CAVITY_COLOR = '#3D1A1E';
const GOWN_COLOR = '#9FB8D1';
const GOWN_SHADE = '#8AA6C2';

// Dimensions dentals (semàntica: 8 peces per arcada, d'incisiva a molar)
const TOOTH_SIZES: Array<{ w: number; h: number; d: number }> = [
  { w: 0.0165, h: 0.019, d: 0.0115 },
  { w: 0.0130, h: 0.017, d: 0.0105 },
  { w: 0.0140, h: 0.021, d: 0.0115 },
  { w: 0.0140, h: 0.016, d: 0.0130 },
  { w: 0.0140, h: 0.016, d: 0.0130 },
  { w: 0.0170, h: 0.014, d: 0.0160 },
  { w: 0.0170, h: 0.014, d: 0.0160 },
  { w: 0.0150, h: 0.013, d: 0.0150 },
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

/** Construeix una arcada de 8 peces en arc semicircular dins la cavitat oral */
function buildArch(y: number, radius: number, factor: number, teeth: Array<{ restoration?: unknown }> | undefined, offset: number): ToothSpec[] {
  const out: ToothSpec[] = [];
  for (let i = 0; i < 8; i++) {
    const size = TOOTH_SIZES[i < 4 ? i : 7 - (i - 4)];
    const angle = ((i - 3.5) / 4) * (Math.PI * 0.5);
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius * 0.62 + 0.048;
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

  // Materials compartits (es refan en canviar la vista translúcida)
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
      lip: new THREE.MeshStandardMaterial({ color: LIP_COLOR, roughness: 0.6 }),
      gum: new THREE.MeshStandardMaterial({ color: GUM_COLOR, roughness: 0.7 }),
      tooth: new THREE.MeshStandardMaterial({ color: TOOTH_COLOR, roughness: 0.35, metalness: 0.05 }),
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
      eyeWhite: new THREE.MeshStandardMaterial({ color: EYE_WHITE, roughness: 0.3 }),
      iris: new THREE.MeshStandardMaterial({ color: IRIS_COLOR, roughness: 0.35 }),
      pupil: new THREE.MeshStandardMaterial({ color: PUPIL_COLOR, roughness: 0.4 }),
      lead: new THREE.MeshStandardMaterial({ color: '#2E3A47', roughness: 0.95, metalness: 0.12 }),
      leadTrim: new THREE.MeshStandardMaterial({ color: '#3F4C5B', roughness: 0.9 }),
      receptor: new THREE.MeshStandardMaterial({
        color: '#1F2937',
        metalness: 0.5,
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

    // Respiració suau
    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(time * 0.9) * 0.003;
    }

    // Parpelleig
    if (eyeLRef.current && eyeRRef.current) {
      const blink = Math.sin(time * 0.35) > 0.985 ? 0.1 : 1;
      eyeLRef.current.scale.y = blink;
      eyeRRef.current.scale.y = blink;
    }

    // Tremolor d'incomoditat + reflex de nàusea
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
          shakeY = Math.sin(gagRef.current.time * 15) * 0.012;
          tiltZ = Math.sin(gagRef.current.time * 10) * 0.05;
        } else {
          gagRef.current.triggered = false;
          gagRef.current.time = 0;
        }
      }

      headRef.current.position.x = THREE.MathUtils.lerp(headRef.current.position.x, shakeX, 0.25);
      headRef.current.position.y = THREE.MathUtils.lerp(headRef.current.position.y, shakeY, 0.25);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, tiltZ, 0.2);
    }

    // Obertura de mandíbula (boca oberta quan hi ha receptor)
    if (jawRef.current) {
      const targetAngle = receptorPlaced ? -0.24 : -0.02;
      jawRef.current.rotation.x = THREE.MathUtils.lerp(jawRef.current.rotation.x, targetAngle, 0.08);
    }

    // Pols de la dent objectiu
    if (targetRef.current) {
      const pulse = 1 + Math.sin(time * 3.5) * 0.12;
      targetRef.current.scale.setScalar(pulse);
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
      upperTeeth: buildArch(0.004, 0.036, 1, patient?.teeth, 0),
      lowerTeeth: buildArch(-0.006, 0.034, 0.93, patient?.teeth, 8),
    }),
    [patient]
  );

  if (!patient) return null;

  const { leadApronPlaced, thyroidCollarPlaced } = radioprotection.patientProtection;
  const { arch: targetArch, index: targetIndex } = fdiSlot(scenario?.clinicalRequest?.tooth);
  const showTarget = Boolean(scenario) && (currentPhase === 'positioning' || showIdealBeam);
  const receptorWidth = receptorSize === 0 ? 0.028 : receptorSize === 1 ? 0.034 : 0.04;
  const receptorHeight = receptorSize === 0 ? 0.038 : receptorSize === 1 ? 0.046 : 0.054;
  const isChild = patient.type === 'child';

  return (
    <group name="patientRoot" position={PATIENT_ROOT}>
      {/* ============================================ */}
      {/* TORSO, BRAÇOS I CAMES */}
      {/* ============================================ */}
      <group ref={torsoRef} name="torsoGroup">
        {/* Pelvis recolzat sobre el seient (seient a 0,61 m) */}
        <RoundedBox args={[0.34, 0.14, 0.26]} radius={0.06} smoothness={3} position={[0, 0.055, 0]} castShadow material={mats.gown} />

        {/* Tronc (bata clínica) */}
        <RoundedBox
          args={[isChild ? 0.3 : 0.35, isChild ? 0.4 : 0.46, 0.21]}
          radius={0.09}
          smoothness={4}
          position={[0, 0.3, -0.012]}
          rotation={[-0.06, 0, 0]}
          castShadow
          material={mats.gown}
        />

        {/* Espatlles */}
        <mesh position={[-0.158, 0.465, -0.015]} scale={[1, 0.9, 0.95]} castShadow material={mats.gown}>
          <sphereGeometry args={[0.075, 20, 16]} />
        </mesh>
        <mesh position={[0.158, 0.465, -0.015]} scale={[1, 0.9, 0.95]} castShadow material={mats.gown}>
          <sphereGeometry args={[0.075, 20, 16]} />
        </mesh>

        {/* Braços: braç superior, avantbraç recolzat al reposabraç i mà */}
        {[-1, 1].map((side) => (
          <group key={`arm-${side}`}>
            <mesh
              position={[side * 0.196, 0.315, 0.005]}
              rotation={[0.12, 0, side * 0.08]}
              castShadow
              material={mats.skin}
            >
              <capsuleGeometry args={[0.037, 0.24, 8, 16]} />
            </mesh>
            <mesh
              position={[side * 0.206, 0.185, 0.185]}
              rotation={[1.32, 0, 0]}
              castShadow
              material={mats.skin}
            >
              <capsuleGeometry args={[0.033, 0.22, 8, 16]} />
            </mesh>
            <mesh position={[side * 0.205, 0.165, 0.315]} scale={[0.85, 0.55, 1.15]} castShadow material={mats.skin}>
              <sphereGeometry args={[0.042, 16, 12]} />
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
        {/* COLL I CAP (neckGroup → headGroup) */}
        {/* ============================================ */}
        <group name="neckGroup" position={[0, 0.55, 0.0]}>
          {/* Coll */}
          <mesh position={[0, 0.055, 0]} castShadow material={mats.skin}>
            <cylinderGeometry args={[0.048, 0.056, 0.16, 20]} />
          </mesh>

          {/* Collar tiroidal (sobre el coll, tancat al davant) */}
          {thyroidCollarPlaced && (
            <group position={[0, 0.06, 0.004]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={mats.lead}>
                <torusGeometry args={[0.062, 0.021, 12, 24]} />
              </mesh>
              <mesh position={[0.052, 0, 0.03]} rotation={[0, 0, 0.5]} material={mats.leadTrim}>
                <boxGeometry args={[0.02, 0.016, 0.024]} />
              </mesh>
              <mesh position={[0, -0.03, 0.062]}>
                <circleGeometry args={[0.011, 16]} />
                <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.4} />
              </mesh>
            </group>
          )}

          {/* ============================================ */}
          {/* HEAD GROUP: cranium, cara, ulls, nas, orelles, cabell */}
          {/* ============================================ */}
          <group ref={headRef} name="headGroup" position={[0, 0.105, -0.005]}>
            {/* Cranium */}
            <mesh scale={[0.94, 1.06, 1.0]} position={[0, 0.022, -0.004]} castShadow material={mats.skin}>
              <sphereGeometry args={[0.098, 32, 24]} />
            </mesh>

            {/* Cara / galtes (encastada al cranium) */}
            <mesh scale={[0.9, 0.86, 0.92]} position={[0, -0.03, 0.012]} castShadow material={mats.skin}>
              <sphereGeometry args={[0.082, 28, 20]} />
            </mesh>

            {/* Cabell: casquet arrapat al crani (tapat a la cara) */}
            <mesh position={[0, 0.03, -0.008]} rotation={[0.32, 0, 0]} castShadow material={mats.hair}>
              <sphereGeometry args={[0.105, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            </mesh>
            {/* Floc posterior (darrere del crani) */}
            <mesh position={[0, 0.0, -0.03]} scale={[0.95, 1.0, 0.7]} castShadow material={mats.hair}>
              <sphereGeometry args={[0.098, 24, 16]} />
            </mesh>

            {/* Orelles */}
            {[-1, 1].map((side) => (
              <mesh
                key={`ear-${side}`}
                position={[side * 0.093, 0.008, 0.0]}
                scale={[0.32, 1.0, 0.72]}
                castShadow
                material={mats.skin}
              >
                <sphereGeometry args={[0.026, 16, 12]} />
              </mesh>
            ))}

            {/* Ulls (escleròtica, iris i pupil) */}
            {[-1, 1].map((side) => (
              <group key={`eye-${side}`} position={[side * 0.037, 0.03, 0.074]}>
                <mesh ref={side < 0 ? eyeLRef : eyeRRef} material={mats.eyeWhite}>
                  <sphereGeometry args={[0.0135, 20, 16]} />
                </mesh>
                <mesh position={[0, 0, 0.0085]} material={mats.iris}>
                  <sphereGeometry args={[0.0075, 16, 12]} />
                </mesh>
                <mesh position={[0, 0, 0.0115]} material={mats.pupil}>
                  <sphereGeometry args={[0.0038, 12, 10]} />
                </mesh>
                {/* Celles */}
                <RoundedBox
                  args={[0.03, 0.006, 0.008]}
                  radius={0.0025}
                  smoothness={2}
                  position={[0, 0.024, 0.006]}
                  rotation={[0, 0, side * 0.12]}
                  material={mats.hair}
                />
              </group>
            ))}

            {/* Nas */}
            <RoundedBox
              args={[0.022, 0.05, 0.03]}
              radius={0.009}
              smoothness={3}
              position={[0, -0.002, 0.083]}
              rotation={[-0.16, 0, 0]}
              castShadow
              material={mats.skinShade}
            />
            <mesh position={[0, -0.024, 0.094]} scale={[0.95, 0.9, 1.05]} castShadow material={mats.skinShade}>
              <sphereGeometry args={[0.017, 16, 12]} />
            </mesh>

            {/* Cavitat oral (terç inferior de la cara) */}
            <mesh position={[0, -0.046, 0.05]} scale={[1.18, 0.62, 0.7]} material={mats.cavity}>
              <sphereGeometry args={[0.043, 24, 16]} />
            </mesh>

            {/* Llavis (obertura ovalada) */}
            <mesh position={[0, -0.046, 0.077]} scale={[1.16, 0.62, 1]}>
              <torusGeometry args={[0.036, 0.011, 12, 28]} />
              <primitive object={mats.lip} attach="material" />
            </mesh>

            {/* Geniva superior */}
            <mesh position={[0, -0.019, 0.05]} scale={[1.05, 0.42, 0.62]} material={mats.gum}>
              <sphereGeometry args={[0.038, 20, 14]} />
            </mesh>

            {/* Arcada superior */}
            {upperTeeth.map((tooth) => {
              const isTarget = targetArch === 'upper' && targetIndex === tooth.index;
              return (
                <group key={`upper-${tooth.index}`} position={tooth.pos} rotation={[0, tooth.rotY, 0]}>
                  <mesh castShadow material={tooth.color === TOOTH_COLOR ? mats.tooth : mats.restoration}>
                    <boxGeometry args={[tooth.w, tooth.h, tooth.d]} />
                  </mesh>
                  {translucent && (
                    <mesh position={[0, tooth.h / 2 + 0.012, 0]} material={isTarget ? mats.rootTarget : mats.root}>
                      <coneGeometry args={[0.0042, 0.024, 8]} />
                    </mesh>
                  )}
                  {showTarget && isTarget && (
                    <group ref={targetRef}>
                      <mesh rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[tooth.w * 0.95, 0.0018, 8, 20]} />
                        <meshBasicMaterial color={showIdealBeam ? '#34D399' : '#38BDF8'} transparent opacity={0.95} />
                      </mesh>
                    </group>
                  )}
                </group>
              );
            })}

            {/* ============================================ */}
            {/* MANDÍBULA (jawRef) amb mentó, llengua i arcada inferior */}
            {/* ============================================ */}
            <group ref={jawRef} name="jawGroup" position={[0, -0.052, -0.012]}>
              {/* Mentó i mandíbula encastats a la cara */}
              <mesh position={[0, -0.026, 0.04]} scale={[0.84, 0.66, 0.78]} castShadow material={mats.skin}>
                <sphereGeometry args={[0.058, 24, 18]} />
              </mesh>
              {/* Geniva inferior */}
              <mesh position={[0, 0.04, 0.058]} scale={[1.0, 0.4, 0.6]} material={mats.gum}>
                <sphereGeometry args={[0.036, 20, 14]} />
              </mesh>

              {lowerTeeth.map((tooth) => {
                const isTarget = targetArch === 'lower' && targetIndex === tooth.index;
                return (
                  <group key={`lower-${tooth.index}`} position={[tooth.pos[0], tooth.pos[1] + 0.046, tooth.pos[2] + 0.008]} rotation={[0, tooth.rotY, 0]}>
                    <mesh castShadow material={tooth.color === TOOTH_COLOR ? mats.tooth : mats.restoration}>
                      <boxGeometry args={[tooth.w, tooth.h, tooth.d]} />
                    </mesh>
                    {translucent && (
                      <mesh position={[0, -tooth.h / 2 - 0.011, 0]} rotation={[Math.PI, 0, 0]} material={isTarget ? mats.rootTarget : mats.root}>
                        <coneGeometry args={[0.004, 0.022, 8]} />
                      </mesh>
                    )}
                    {showTarget && isTarget && (
                      <group ref={targetRef}>
                        <mesh rotation={[Math.PI / 2, 0, 0]}>
                          <torusGeometry args={[tooth.w * 0.95, 0.0018, 8, 20]} />
                          <meshBasicMaterial color={showIdealBeam ? '#34D399' : '#38BDF8'} transparent opacity={0.95} />
                        </mesh>
                      </group>
                    )}
                  </group>
                );
              })}

              {/* Llengua (visible amb la boca oberta) */}
              {receptorPlaced && (
                <mesh position={[0, 0.028, 0.068]} scale={[1.1, 0.4, 1.2]} material={mats.tongue}>
                  <sphereGeometry args={[0.028, 16, 12]} />
                </mesh>
              )}

              {/* Receptor intraoral */}
              {receptorPlaced && (
                <group position={[0, 0.058, 0.086]}>
                  <mesh castShadow material={mats.receptor}>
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
              <mesh position={[0, -0.046, 0.095]} rotation={[0, 0, 0]}>
                <ringGeometry args={[0.045, 0.06, 20]} />
                <meshBasicMaterial color="#DC2626" transparent opacity={0.45} side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* Plans de referència (mode tutoria) */}
            {showIdealBeam && (
              <group>
                <mesh position={[0, 0.03, 0.09]}>
                  <planeGeometry args={[0.3, 0.0025]} />
                  <meshBasicMaterial color="#22C55E" transparent opacity={0.45} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, -0.046, 0.092]}>
                  <planeGeometry args={[0.26, 0.0025]} />
                  <meshBasicMaterial color="#F59E0B" transparent opacity={0.5} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* ============================================ */}
        {/* ARMilla DE PLOM (ajustada al pit) */}
        {/* ============================================ */}
        {leadApronPlaced && (
          <group position={[0, 0.29, 0.005]}>
            <RoundedBox
              args={[0.37, 0.36, 0.055]}
              radius={0.05}
              smoothness={4}
              position={[0, 0.0, 0.1]}
              rotation={[-0.06, 0, 0]}
              castShadow
              material={mats.lead}
            />
            {/* Coll de l'armilla */}
            <mesh position={[0, 0.19, 0.03]} rotation={[Math.PI / 2, 0, 0]} material={mats.leadTrim}>
              <torusGeometry args={[0.085, 0.02, 10, 20]} />
            </mesh>
            {/* Corretja del coll */}
            <mesh position={[0, 0.215, -0.07]} rotation={[0.4, 0, 0]} material={mats.leadTrim}>
              <boxGeometry args={[0.035, 0.14, 0.012]} />
            </mesh>
            {/* Etiqueta de plom */}
            <mesh position={[0, 0.04, 0.13]} rotation={[-0.06, 0, 0]}>
              <planeGeometry args={[0.09, 0.035]} />
              <meshBasicMaterial color="#F8FAFC" transparent opacity={0.85} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};

export default PatientAvatar3D;
