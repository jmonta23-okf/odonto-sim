/**
 * Equip de raigs X dental mòbil amb braç articulat (v3.0)
 *
 * - Columna mòbil sobre 4 rodes amb panell de control → espatlla → braç 1 →
 *   colze → braç 2 → forquilla → capçal cilíndric → con col·limador.
 *   Cap peça no flota: el braç es resol amb cinemàtica inversa de 2 trams cada
 *   frame entre l'espatlla i la forquilla del capçal.
 * - El capçal i el con apunten contínuament al punt de la cavitat oral
 *   (ORAL_TARGET) segons `angulation.vertical`, `angulation.horizontal` i el
 *   desplaçament de `centering` (mm → m).
 * - Feix guia semitransparent suau en posicionament/exposició, feix vermell
 *   durant el dispar i feix ideal verd quan el tutor està actiu.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { OPTIMAL_ANGULATIONS } from '@/modules/xray-engine/XRayEngine';
import {
  ORAL_TARGET,
  XRAY_MOUNT,
  XRAY_SHOULDER,
  XRAY_ARM_LENGTH,
  XRAY_HEAD_DISTANCE,
  XRAY_FORK_OFFSET,
} from '@/modules/environment/sceneLayout';

interface XRayUnit3DProps {
  showIdealBeam?: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, -1, 0);

/** Longitud del con col·limador des del centre del capçal fins a la punta */
const CONE_TIP_Y = -0.27;
/** Longitud del feix des de la punta del con fins al punt d'impacte */
const BEAM_LENGTH = XRAY_HEAD_DISTANCE + CONE_TIP_Y;

/** Col·loca un cilindre unitari entre dos punts (a → b) */
function placeSegment(mesh: THREE.Mesh | null, a: THREE.Vector3, b: THREE.Vector3, radius: number) {
  if (!mesh) return;
  const dir = b.clone().sub(a);
  const len = dir.length();
  if (len < 1e-5) return;
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.scale.set(radius, len, radius);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
}

/** Posició i orientació del capçal per a uns angles donats (graus) */
function headPose(
  aim: THREE.Vector3,
  verticalDeg: number,
  horizontalDeg: number,
  outPos: THREE.Vector3,
  outDir: THREE.Vector3
) {
  const v = THREE.MathUtils.degToRad(verticalDeg);
  const h = THREE.MathUtils.degToRad(horizontalDeg);
  // Vector del punt d'impacte cap al capçal (+X = costat bucal, ample)
  outDir.set(Math.cos(v) * Math.cos(h), Math.sin(v), Math.cos(v) * Math.sin(h)).normalize();
  outPos.copy(aim).addScaledVector(outDir, XRAY_HEAD_DISTANCE);
}

export const XRayUnit3D: React.FC<XRayUnit3DProps> = ({ showIdealBeam = false }) => {
  const { angulation, scenario, isFiring, centering, currentPhase } = useSimulationStore();

  const arm1Ref = useRef<THREE.Mesh>(null);
  const arm2Ref = useRef<THREE.Mesh>(null);
  const elbowRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const guideBeamRef = useRef<THREE.Mesh>(null);
  const idealRef = useRef<THREE.Group>(null);
  const idealBeamRef = useRef<THREE.Mesh>(null);
  const ledRef = useRef<THREE.Mesh>(null);

  const target = useMemo(() => new THREE.Vector3(...ORAL_TARGET), []);
  const shoulder = useMemo(() => new THREE.Vector3(...XRAY_SHOULDER), []);

  // Estat interpolat + vectors reutilitzats (sense allocations per frame)
  const smooth = useRef({ v: 0, h: 0 });
  const tmp = useMemo(
    () => ({
      aim: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      fork: new THREE.Vector3(),
      toEnd: new THREE.Vector3(),
      u: new THREE.Vector3(),
      v1: new THREE.Vector3(),
      elbow: new THREE.Vector3(),
      idealAim: new THREE.Vector3(...ORAL_TARGET),
      idealDir: new THREE.Vector3(),
      idealPos: new THREE.Vector3(),
    }),
    []
  );

  // Angle òptim per al feix ideal (segons la dent demanada)
  const optimal = useMemo(() => {
    const tooth = scenario?.clinicalRequest?.tooth ?? '1.6';
    return OPTIMAL_ANGULATIONS[tooth] ?? { vertical: 28, horizontal: 0 };
  }, [scenario]);

  useEffect(() => {
    if (!scenario) {
      smooth.current.v = angulation.vertical;
      smooth.current.h = angulation.horizontal;
    }
  }, [scenario, angulation.vertical, angulation.horizontal]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const s = smooth.current;
    const alpha = Math.min(1, delta * 6);

    // Interpolació suau cap als angles reals
    s.v = THREE.MathUtils.lerp(s.v, angulation.vertical, alpha);
    s.h = THREE.MathUtils.lerp(s.h, angulation.horizontal, alpha);

    // Punt d'impacte amb el desplaçament de centratge (mm → m)
    tmp.aim.copy(target);
    tmp.aim.z += centering.deviationX * 0.001;
    tmp.aim.y += centering.deviationY * 0.001;

    // Capçal apuntant sempre al punt d'impacte
    headPose(tmp.aim, s.v, s.h, tmp.pos, tmp.dir);
    if (headRef.current) {
      headRef.current.position.copy(tmp.pos);
      headRef.current.quaternion.setFromUnitVectors(FORWARD, tmp.dir.clone().negate());
    }

    // Forquilla = punt on acaba el braç 2 (darrere del capçal)
    tmp.fork.copy(tmp.pos).addScaledVector(tmp.dir, XRAY_FORK_OFFSET);

    // Cinemàtica inversa de 2 trams: espatlla → colze → forquilla
    tmp.toEnd.copy(tmp.fork).sub(shoulder);
    let d = tmp.toEnd.length();
    const maxReach = XRAY_ARM_LENGTH * 2 - 0.02;
    const minReach = Math.abs(XRAY_ARM_LENGTH - 0.62) + 0.05;
    if (d > maxReach) {
      tmp.toEnd.multiplyScalar(maxReach / d);
      d = maxReach;
    } else if (d < minReach) {
      tmp.toEnd.multiplyScalar(minReach / Math.max(d, 1e-4));
      d = minReach;
    }
    tmp.u.copy(tmp.toEnd).normalize();

    const l1 = XRAY_ARM_LENGTH;
    const l2 = XRAY_ARM_LENGTH;
    const cosA = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const bend = Math.acos(cosA);

    // Pla de flexió cap amunt
    tmp.v1.copy(UP).addScaledVector(tmp.u, -UP.dot(tmp.u));
    if (tmp.v1.lengthSq() < 1e-4) tmp.v1.set(1, 0, 0);
    tmp.v1.normalize();
    tmp.elbow
      .copy(shoulder)
      .addScaledVector(tmp.u, l1 * Math.cos(bend))
      .addScaledVector(tmp.v1, l1 * Math.sin(bend));

    const endPoint = shoulder.clone().add(tmp.toEnd);
    placeSegment(arm1Ref.current, shoulder, tmp.elbow, 0.026);
    placeSegment(arm2Ref.current, tmp.elbow, endPoint, 0.022);
    if (elbowRef.current) elbowRef.current.position.copy(tmp.elbow);

    // Feix actual: guia suau en posicionament/exposició, vermell en disparar
    const showGuide = currentPhase === 'positioning' || currentPhase === 'exposure';
    if (guideBeamRef.current) {
      guideBeamRef.current.visible = showGuide && !isFiring;
      const mat = guideBeamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.1 + Math.sin(time * 2) * 0.02;
    }
    if (beamRef.current) {
      beamRef.current.visible = isFiring;
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.42 + Math.sin(time * 14) * 0.12;
    }

    // LED del capçal
    if (ledRef.current) {
      const mat = ledRef.current.material as THREE.MeshStandardMaterial;
      mat.color.setHex(isFiring ? 0xdc2626 : 0x16a34a);
      mat.emissive.setHex(isFiring ? 0xdc2626 : 0x16a34a);
      mat.emissiveIntensity = isFiring ? 1.2 : 0.6;
    }

    // Feix ideal (verd) apuntant al punt teòric (sense desviació de centratge)
    if (idealRef.current && idealBeamRef.current) {
      idealRef.current.visible = showIdealBeam;
      if (showIdealBeam) {
        headPose(tmp.idealAim, optimal.vertical, optimal.horizontal, tmp.idealPos, tmp.idealDir);
        idealRef.current.position.copy(tmp.idealPos);
        idealRef.current.quaternion.setFromUnitVectors(FORWARD, tmp.idealDir.clone().negate());
        const mat = idealBeamRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.26 + Math.sin(time * 2.4) * 0.06;
      }
    }
  });

  return (
    <group name="xray-unit">
      {/* ============================================ */}
      {/* COLUMNA MÒBIL (fixa, recolzada a terra) */}
      {/* ============================================ */}
      <group position={XRAY_MOUNT}>
        {/* Rodes */}
        {[0, 1, 2, 3].map((i) => {
          const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <mesh
              key={`caster-${i}`}
              position={[Math.cos(angle) * 0.2, 0.055, Math.sin(angle) * 0.2]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.055, 0.055, 0.045, 14]} />
              <meshStandardMaterial color="#1F2937" roughness={0.9} />
            </mesh>
          );
        })}

        {/* Base */}
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.26, 0.09, 24]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.35} />
        </mesh>

        {/* Columna */}
        <mesh position={[0, 0.98, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.052, 1.68, 20]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.55} />
        </mesh>

        {/* Mànec d'empenta */}
        <mesh position={[-0.09, 1.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.2, 12]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.5} metalness={0.5} />
        </mesh>

        {/* Panell de control amb pantalla */}
        <group position={[0, 1.32, 0.1]} rotation={[-0.25, 0, 0]}>
          <RoundedBox args={[0.22, 0.3, 0.09]} radius={0.02} smoothness={3} material={undefined} castShadow>
            <meshStandardMaterial color="#F1F5F9" roughness={0.55} metalness={0.15} />
          </RoundedBox>
          <mesh position={[0, 0.055, 0.048]}>
            <planeGeometry args={[0.15, 0.1]} />
            <meshStandardMaterial
              color="#0B2440"
              emissive="#0EA5E9"
              emissiveIntensity={isFiring ? 0.9 : 0.35}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, -0.07, 0.05]}>
            <circleGeometry args={[0.026, 20]} />
            <meshStandardMaterial
              color={isFiring ? '#DC2626' : '#16A34A'}
              emissive={isFiring ? '#DC2626' : '#16A34A'}
              emissiveIntensity={isFiring ? 1 : 0.4}
            />
          </mesh>
        </group>

        {/* Espatlla (articulació) */}
        <mesh position={[0, XRAY_SHOULDER[1] - XRAY_MOUNT[1], 0]} castShadow>
          <sphereGeometry args={[0.062, 20, 16]} />
          <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.6} />
        </mesh>
      </group>

      {/* ============================================ */}
      {/* BRAÇ ARTICULAT (cinemàtica inversa, sense forats) */}
      {/* ============================================ */}
      <mesh ref={arm1Ref} castShadow>
        <cylinderGeometry args={[1, 1, 1, 14]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh ref={elbowRef} castShadow>
        <sphereGeometry args={[0.052, 20, 16]} />
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh ref={arm2Ref} castShadow>
        <cylinderGeometry args={[1, 1, 1, 14]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.5} />
      </mesh>

      {/* ============================================ */}
      {/* CAPÇAL + CON COL·LIMADOR */}
      {/* ============================================ */}
      <group ref={headRef}>
        {/* Forquilla (uneix el braç amb el tub) */}
        <RoundedBox args={[0.075, 0.14, 0.12]} radius={0.02} smoothness={3} position={[0, 0.16, 0]} castShadow>
          <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.55} />
        </RoundedBox>

        {/* Carcasa del tub */}
        <mesh castShadow>
          <cylinderGeometry args={[0.078, 0.078, 0.22, 24]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.35} metalness={0.25} />
        </mesh>
        {/* Anells de la carcasa */}
        <mesh position={[0, 0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.079, 0.007, 10, 24]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, -0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.079, 0.007, 10, 24]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.4} metalness={0.5} />
        </mesh>

        {/* LED d'estat */}
        <mesh ref={ledRef} position={[0.05, 0.12, 0.03]}>
          <sphereGeometry args={[0.011, 12, 10]} />
          <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={0.6} />
        </mesh>

        {/* Con col·limador (estret a la punta, ample a la base del tub) */}
        <mesh position={[0, -0.19, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.028, 0.16, 24]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.3} />
        </mesh>
        {/* Anell de sortida */}
        <mesh position={[0, CONE_TIP_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.028, 0.005, 10, 24]} />
          <meshStandardMaterial
            color={isFiring ? '#DC2626' : '#0EA5E9'}
            emissive={isFiring ? '#DC2626' : '#0EA5E9'}
            emissiveIntensity={isFiring ? 1 : 0.4}
            roughness={0.4}
          />
        </mesh>

        {/* Feix guia suau (posicionament / exposició) */}
        <mesh ref={guideBeamRef} position={[0, CONE_TIP_Y - BEAM_LENGTH / 2, 0]} visible={false}>
          <coneGeometry args={[0.05, BEAM_LENGTH, 24, 1, true]} />
          <meshBasicMaterial
            color="#BAE6FD"
            transparent
            opacity={0.1}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Feix vermell de l'exposició */}
        <mesh ref={beamRef} position={[0, CONE_TIP_Y - BEAM_LENGTH / 2, 0]} visible={false}>
          <coneGeometry args={[0.05, BEAM_LENGTH, 24, 1, true]} />
          <meshBasicMaterial
            color="#F87171"
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* ============================================ */}
      {/* FEIX IDEAL (verd, tutor) */}
      {/* ============================================ */}
      <group ref={idealRef} visible={false}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.12, 16]} />
          <meshBasicMaterial color="#22C55E" transparent opacity={0.18} wireframe />
        </mesh>
        <mesh ref={idealBeamRef} position={[0, CONE_TIP_Y - BEAM_LENGTH / 2, 0]}>
          <coneGeometry args={[0.05, BEAM_LENGTH, 24, 1, true]} />
          <meshBasicMaterial
            color="#22C55E"
            transparent
            opacity={0.26}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0, -XRAY_HEAD_DISTANCE, 0]}>
          <sphereGeometry args={[0.016, 16, 12]} />
          <meshBasicMaterial color="#22C55E" transparent opacity={0.75} />
        </mesh>
      </group>

      {/* Llum d'estat durant l'exposició */}
      {isFiring && (
        <pointLight position={[0.8, 1.4, 0.2]} intensity={0.6} color="#F87171" distance={3.5} decay={2} />
      )}
    </group>
  );
};

export default XRayUnit3D;
