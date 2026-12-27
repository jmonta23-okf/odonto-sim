/**
 * Fantoma clínic 3D del pacient (v6.0 — estil maniquí de radiologia)
 *
 * Jerarquia única: patientRoot → torsoGroup → neckGroup → headGroup → jawGroup.
 * - Coll curt i ample (0,058 m de radi, ~0,06 m visible): proporció humana.
 * - Cap d'un sol perfil suau (LatheGeometry): de mentó a coroneta, sense
 *   costures ni boletes de mentó.
 * - Trets minimalistes i simètrics sobre la superfície real del cap (estil
 *   maniquí mèdic): ulls en relleu suau, celles fines, pont nasal suau i
 *   orelles encastades. El cabell només és al cim i al clatell.
 * - Boca: obertura ovalada neta (cavitat fosca + vora fina) amb arcades
 *   superior i inferior nítides a dins i dent objectiu FDI destacada.
 * - Espatlles amb càpsula iugular i corretges de l'armilla recolzades a les
 *   espatlles; armilla de plom en dos panells fins.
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
  HEAD_PROFILE,
  HEAD_X_SCALE,
  HAIR,
} from '@/modules/patient-avatar/patientGeometry';

export interface PatientAvatar3DProps {
  /** Vista anatòmica: pell translúcida per veure arrels i el feix */
  translucent?: boolean;
}

// Colors (ivori satinat de maniquí + detalls clínics)
const SKIN_COLOR = '#E9D9C6';
const SKIN_SHADE = '#D9C3AA';
const LIP_COLOR = '#C08A84';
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
    const z = Math.cos(angle) * radius * 0.62 + 0.058;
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

/** Corretja plana orientada entre dos punts (recolzada, sense flotar) */
const Strap: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  material: THREE.Material;
  width?: number;
}> = ({ from, to, material, width = 0.03 }) => {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { position: a.clone().addScaledVector(dir, 0.5), quaternion: q, length: len };
  }, [from, to]);

  return (
    <mesh position={position} quaternion={quaternion} castShadow material={material}>
      <boxGeometry args={[width, length, 0.008]} />
    </mesh>
  );
};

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

  // Perfil del cap (un sol contorn suau de mentó a coroneta)
  const headGeometry = useMemo(() => {
    const pts = HEAD_PROFILE.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    return new THREE.LatheGeometry(pts, 56);
  }, []);
  useEffect(() => () => headGeometry.dispose(), [headGeometry]);

  const mats = useMemo(() => {
    const skinOpts = {
      color: SKIN_COLOR,
      roughness: 0.62,
      metalness: 0.02,
      transparent: translucent,
      opacity: translucent ? 0.3 : 1,
      depthWrite: !translucent,
      side: THREE.DoubleSide,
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
  const headRelY = G.HEAD_LOCAL_Y - G.NECK_BASE_Y;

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
      headRef.current.position.y = THREE.MathUtils.lerp(headRef.current.position.y, headRelY + shakeY, 0.25);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, tiltZ, 0.2);
    }

    if (jawRef.current) {
      const targetAngle = receptorPlaced ? -0.26 : -0.02;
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
      upperTeeth: buildArch(-0.033, 0.036, 1, patient?.teeth, 0),
      lowerTeeth: buildArch(-0.005, 0.034, 0.94, patient?.teeth, 8),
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

  return (
    <group name="patientRoot" position={PATIENT_ROOT}>
      <group ref={torsoRef} name="torsoGroup">
        {/* Pelvis recolzat sobre el seient */}
        <RoundedBox args={[0.33, 0.14, 0.26]} radius={0.06} smoothness={3} position={[0, 0.055, 0]} castShadow material={mats.gown} />

        {/* Tronc */}
        <RoundedBox
          args={[isChild ? 0.3 : 0.34, G.CHEST_HEIGHT, 0.21]}
          radius={0.09}
          smoothness={4}
          position={[0, G.CHEST_CENTER_Y, -0.012]}
          castShadow
          material={mats.gown}
        />

        {/* Espatlles: càpsula iugular (uneix coll i braços sense costures) */}
        <mesh position={[0, G.SHOULDER_YOKE_Y, -0.014]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.gown}>
          <capsuleGeometry args={[G.SHOULDER_YOKE_RADIUS, G.SHOULDER_YOKE_LENGTH, 10, 20]} />
        </mesh>

        {/* Braços */}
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

        {/* Cames i peus */}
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
        {/* COLL CURT I AMPLE */}
        {/* ============================================ */}
        <group name="neckGroup" position={[0, G.NECK_BASE_Y, 0]}>
          <mesh position={[0, (G.NECK_TOP_Y - G.NECK_BASE_Y) / 2, 0]} castShadow material={mats.skin}>
            <cylinderGeometry args={[G.NECK_RADIUS * 0.96, G.NECK_RADIUS * 1.06, G.NECK_TOP_Y - G.NECK_BASE_Y, 28]} />
          </mesh>

          {/* Collar tiroidal fi a la base del coll */}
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
          {/* CAP (perfil únic estil maniquí) */}
          {/* ============================================ */}
          <group ref={headRef} name="headGroup" position={[0, headRelY, 0]} rotation={[-0.05, 0, 0]}>
            <mesh geometry={headGeometry} scale={[HEAD_X_SCALE, 1, 1]} castShadow material={mats.skin} />

            {/* Cabell: casquet al cim (inclinat enrere) + floc del clatell */}
            <group
              position={HAIR.center}
              scale={[0.94 * HAIR.scaleFactor, 1.05 * HAIR.scaleFactor, 1.0 * HAIR.scaleFactor]}
            >
              <mesh rotation={[HAIR.tiltX, 0, 0]} castShadow material={mats.hair}>
                <sphereGeometry args={[0.098, 36, 20, 0, Math.PI * 2, 0, HAIR.thetaLength]} />
              </mesh>
              <mesh rotation={[0.08, 0, 0]} castShadow material={mats.hair}>
                <sphereGeometry args={[0.098, 28, 16, Math.PI, Math.PI, HAIR.nape.thetaStart, HAIR.nape.thetaLength]} />
              </mesh>
            </group>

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

            {/* Ulls: relleu suau + iris + pupil·la + parpella subtil */}
            {[-1, 1].map((side) => (
              <group key={`eye-${side}`} position={[side * G.EYE.x, G.EYE.y, G.EYE.z]}>
                <mesh ref={side < 0 ? eyeLRef : eyeRRef} material={mats.eyeWhite}>
                  <sphereGeometry args={[G.EYE.radius, 22, 16]} />
                </mesh>
                <mesh position={[0, 0, 0.0072]} material={mats.iris}>
                  <sphereGeometry args={[0.0062, 16, 12]} />
                </mesh>
                <mesh position={[0, 0, 0.0098]} material={mats.pupil}>
                  <sphereGeometry args={[0.0032, 12, 10]} />
                </mesh>
                <mesh position={[0, 0.0068, 0.0012]} scale={[1.05, 0.5, 0.72]} material={mats.skinShade}>
                  <sphereGeometry args={[G.EYE.radius, 18, 12]} />
                </mesh>
              </group>
            ))}

            {/* Celles fines */}
            {[-1, 1].map((side) => (
              <RoundedBox
                key={`brow-${side}`}
                args={[G.BROW.width, G.BROW.height, 0.008]}
                radius={0.0022}
                smoothness={2}
                position={[side * G.BROW.x, G.BROW.y, G.BROW.z]}
                rotation={[0, 0, side * 0.12]}
                material={mats.hair}
              />
            ))}

            {/* Nas: pont suau + punta integrada */}
            <RoundedBox
              args={[0.017, 0.046, 0.02]}
              radius={0.008}
              smoothness={3}
              position={[0, 0.0, 0.086]}
              rotation={[-0.14, 0, 0]}
              castShadow
              material={mats.skin}
            />
            <mesh position={[0, -0.024, 0.0945]} scale={[0.95, 0.9, 1.05]} castShadow material={mats.skin}>
              <sphereGeometry args={[0.013, 16, 12]} />
            </mesh>

            {/* ============================================ */}
            {/* BOCA: obertura ovalada neta + arcades */}
            {/* ============================================ */}
            <mesh position={[0, G.MOUTH.y, 0.0745]} scale={[1.35, 0.64, 0.3]} material={mats.cavity}>
              <sphereGeometry args={[0.034, 24, 18]} />
            </mesh>
            {/* Vora fina de la boca (ovalada, no circular) */}
            <mesh position={[0, G.MOUTH.y, 0.0825]} scale={[1.45, 0.68, 1]} material={mats.lip}>
              <torusGeometry args={[0.03, 0.0034, 8, 32]} />
            </mesh>

            {/* Geniva superior */}
            <mesh position={[0, -0.025, 0.07]} scale={[1.05, 0.36, 0.55]} material={mats.gum}>
              <sphereGeometry args={[0.034, 20, 14]} />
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
            {/* MANDÍBULA MÒBIL (arcada inferior) */}
            {/* ============================================ */}
            <group ref={jawRef} name="jawGroup" position={G.JAW_PIVOT}>
              <mesh position={[0, 0.004, 0.068]} scale={[1.0, 0.34, 0.52]} material={mats.gum}>
                <sphereGeometry args={[0.032, 20, 14]} />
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

              {receptorPlaced && (
                <mesh position={[0, -0.004, 0.07]} scale={[1.05, 0.38, 1.15]} material={mats.tongue}>
                  <sphereGeometry args={[0.024, 16, 12]} />
                </mesh>
              )}

              {receptorPlaced && (
                <group position={[0, 0.0, 0.08]}>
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

            {/* Reflex de nàusea */}
            {gagRef.current.triggered && (
              <mesh position={[0, G.MOUTH.y, 0.094]}>
                <ringGeometry args={[0.046, 0.06, 22]} />
                <meshBasicMaterial color="#DC2626" transparent opacity={0.45} side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* Plans de referència (mode tutoria) */}
            {showIdealBeam && (
              <group>
                <mesh position={[0, G.EYE.y, 0.096]}>
                  <planeGeometry args={[0.3, 0.0025]} />
                  <meshBasicMaterial color="#22C55E" transparent opacity={0.45} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, G.MOUTH.y, 0.092]}>
                  <planeGeometry args={[0.26, 0.0025]} />
                  <meshBasicMaterial color="#F59E0B" transparent opacity={0.5} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* ============================================ */}
        {/* ARMila DE PLOM: dos panells fins + corretges recolzades */}
        {/* ============================================ */}
        {leadApronPlaced && (
          <group>
            <RoundedBox
              args={[0.33, 0.3, 0.028]}
              radius={0.03}
              smoothness={4}
              position={[0, 0.3, 0.104]}
              rotation={[-0.07, 0, 0]}
              castShadow
              material={mats.lead}
            />
            <RoundedBox
              args={[0.34, 0.026, 0.3]}
              radius={0.03}
              smoothness={4}
              position={[0, 0.158, 0.3]}
              rotation={[0.02, 0, 0]}
              castShadow
              material={mats.lead}
            />
            {/* Corretges: recolzades sobre l'espatlla (davant → dalt → darrere) */}
            {[-1, 1].map((side) => (
              <React.Fragment key={`apron-strap-${side}`}>
                <Strap
                  from={[side * 0.085, 0.442, 0.102]}
                  to={[side * 0.09, 0.521, 0.012]}
                  material={mats.leadTrim}
                />
                <Strap
                  from={[side * 0.09, 0.521, 0.012]}
                  to={[side * 0.085, 0.462, -0.098]}
                  material={mats.leadTrim}
                />
              </React.Fragment>
            ))}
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
