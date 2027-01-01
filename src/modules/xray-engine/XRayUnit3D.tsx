/**
 * Equip de raigs X dental mòbil amb braç articulat (v4.0)
 *
 * - Columna mòbil sobre 4 rodes amb pantalla LCD procedural (kV/mA/s) i cable espiral.
 * - Braç pantògraf articulat amb doble barra superior, casquets metàl·lics a l'espatlla
 *   i al colze, cinemàtica inversa de 2 trams i cable flexible corbat (`TubeGeometry`)
 *   que acompanya en temps real el moviment de l'espatlla al capçal.
 * - Capçal cilíndric detallat amb anells de ventilació, nanses laterals, goniòmetre
 *   procedural (-30° a +60°) amb agulla viva, i con col·limador PID esglaonat.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { OPTIMAL_ANGULATIONS } from '@/modules/xray-engine/XRayEngine';
import {
  ORAL_TARGET,
  XRAY_MOUNT,
  XRAY_SHOULDER,
  XRAY_ARM_LENGTH,
  XRAY_HEAD_DISTANCE,
  XRAY_FORK_OFFSET,
} from '@/modules/environment/sceneLayout';
import {
  createGoniometerTexture,
  createXRayControlScreenTexture,
} from '@/modules/environment/clinicalTextures';

interface XRayUnit3DProps {
  showIdealBeam?: boolean;
  onHoverHint?: (hint: string | null) => void;
  onDragChange?: (dragging: boolean) => void;
}

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, -1, 0);

/** Longitud del con col·limador des del centre del capçal fins a la punta */
const CONE_TIP_Y = -0.27;
/** Longitud del feix des de la punta del con fins al punt d'impacte */
const BEAM_LENGTH = XRAY_HEAD_DISTANCE + CONE_TIP_Y;

/** Col·loca un cilindre unitari entre dos punts (a → b) */
function placeSegment(
  mesh: THREE.Mesh | null,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  tmpDir: THREE.Vector3
) {
  if (!mesh) return;
  tmpDir.subVectors(b, a);
  const len = tmpDir.length();
  if (len < 1e-5) return;
  mesh.position.copy(a).addScaledVector(tmpDir, 0.5);
  mesh.scale.set(radius, len, radius);
  mesh.quaternion.setFromUnitVectors(UP, tmpDir.normalize());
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
  outDir.set(Math.cos(v) * Math.cos(h), Math.sin(v), Math.cos(v) * Math.sin(h)).normalize();
  outPos.copy(aim).addScaledVector(outDir, XRAY_HEAD_DISTANCE);
}

export const XRayUnit3D: React.FC<XRayUnit3DProps> = ({
  showIdealBeam = false,
  onHoverHint,
  onDragChange,
}) => {
  const { gl } = useThree();
  const {
    angulation,
    scenario,
    isFiring,
    centering,
    currentPhase,
    setVerticalAngulation,
    setHorizontalAngulation,
  } = useSimulationStore();
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startV: number;
    startH: number;
  }>({ active: false, startX: 0, startY: 0, startV: 0, startH: 0 });

  const arm1aRef = useRef<THREE.Mesh>(null);
  const arm1bRef = useRef<THREE.Mesh>(null);
  const arm2Ref = useRef<THREE.Mesh>(null);
  const elbowRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const gonioNeedleRef = useRef<THREE.Group>(null);
  const gonioNeedleBackRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const guideBeamRef = useRef<THREE.Mesh>(null);
  const laserDotRef = useRef<THREE.Group>(null);
  const idealRef = useRef<THREE.Group>(null);
  const idealBeamRef = useRef<THREE.Mesh>(null);
  const ledRef = useRef<THREE.Mesh>(null);
  const cableMeshRef = useRef<THREE.Mesh>(null);

  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy?.() || 4), [gl]);

  const textures = useMemo(
    () => ({
      goniometer: createGoniometerTexture(maxAniso),
      screen: createXRayControlScreenTexture(maxAniso),
    }),
    [maxAniso]
  );

  useEffect(() => {
    return () => {
      textures.goniometer.dispose();
      textures.screen.dispose();
    };
  }, [textures]);

  // Cable espiral estàtic de la columna fins a la base
  const coiledCableGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 12;
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const y = 1.24 - u * 0.92;
      const ang = u * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(-0.07 + Math.cos(ang) * 0.022, y, -0.075 + Math.sin(ang) * 0.022));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 128, 0.0065, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      coiledCableGeo.dispose();
    };
  }, [coiledCableGeo]);

  // Neteja del cable flexible dinàmic en desmuntar
  useEffect(() => {
    const mesh = cableMeshRef.current;
    return () => {
      if (mesh && mesh.geometry) {
        mesh.geometry.dispose();
      }
    };
  }, []);

  const target = useMemo(() => new THREE.Vector3(...ORAL_TARGET), []);
  const shoulder = useMemo(() => new THREE.Vector3(...XRAY_SHOULDER), []);

  // Estat interpolat + vectors reutilitzats (sense allocations per frame)
  const smooth = useRef({ v: 0, h: 0, lastCableV: 999, lastCableH: 999, lastCableCx: 999, lastCableCy: 999 });
  const tmp = useMemo(
    () => ({
      aim: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      negDir: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      fork: new THREE.Vector3(),
      endPoint: new THREE.Vector3(),
      toEnd: new THREE.Vector3(),
      u: new THREE.Vector3(),
      v1: new THREE.Vector3(),
      elbow: new THREE.Vector3(),
      segDir: new THREE.Vector3(),
      offsetA: new THREE.Vector3(),
      offsetB: new THREE.Vector3(),
      shoulderA: new THREE.Vector3(),
      shoulderB: new THREE.Vector3(),
      elbowA: new THREE.Vector3(),
      elbowB: new THREE.Vector3(),
      cableS: new THREE.Vector3(),
      cableMid1: new THREE.Vector3(),
      cableE: new THREE.Vector3(),
      cableMid2: new THREE.Vector3(),
      cableF: new THREE.Vector3(),
      idealAim: new THREE.Vector3(...ORAL_TARGET),
      idealDir: new THREE.Vector3(),
      idealNegDir: new THREE.Vector3(),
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

  // Arrossegament 3D directe del capçal per ajustar l'angulació vertical i horitzontal
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      // Arrossegar dreta/esquerra -> horitzontal; amunt/avall -> vertical
      const nextH = Math.max(-45, Math.min(45, Math.round(dragRef.current.startH + dx * 0.28)));
      const nextV = Math.max(-30, Math.min(60, Math.round(dragRef.current.startV - dy * 0.28)));
      setHorizontalAngulation(nextH);
      setVerticalAngulation(nextV);
    };

    const handlePointerUp = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setIsDragging(false);
      onDragChange?.(false);
      document.body.style.cursor = 'auto';
      onHoverHint?.(null);
      clinicalAudio.play('panel-button');
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      if (dragRef.current.active) {
        dragRef.current.active = false;
        onDragChange?.(false);
        document.body.style.cursor = 'auto';
      }
    };
  }, [onDragChange, onHoverHint, setHorizontalAngulation, setVerticalAngulation]);

  const handleHeadPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (isFiring) return;
    e.stopPropagation();
    dragRef.current = {
      active: true,
      startX: e.nativeEvent.clientX,
      startY: e.nativeEvent.clientY,
      startV: angulation.vertical,
      startH: angulation.horizontal,
    };
    setIsDragging(true);
    onDragChange?.(true);
    document.body.style.cursor = 'grabbing';
    onHoverHint?.(
      `Arrossegant capçal · V: ${Math.round(angulation.vertical)}° · H: ${Math.round(angulation.horizontal)}°`
    );
  };

  useEffect(() => {
    if (!isDragging) return;
    onHoverHint?.(
      `Ajustant angulació · V: ${Math.round(angulation.vertical)}° · H: ${Math.round(angulation.horizontal)}°`
    );
  }, [isDragging, angulation.vertical, angulation.horizontal, onHoverHint]);

  const handleHeadPointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (isFiring) return;
    e.stopPropagation();
    setIsHovered(true);
    if (!dragRef.current.active) {
      document.body.style.cursor = 'grab';
      onHoverHint?.('Arrossega el capçal o el con per ajustar les angulacions (V/H)');
    }
  };

  const handleHeadPointerOut = () => {
    setIsHovered(false);
    if (!dragRef.current.active) {
      document.body.style.cursor = 'auto';
      onHoverHint?.(null);
    }
  };

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const s = smooth.current;
    const alpha = Math.min(1, delta * 6);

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
      tmp.negDir.copy(tmp.dir).negate();
      headRef.current.quaternion.setFromUnitVectors(FORWARD, tmp.negDir);
    }

    // Rotació viva de les agulles del goniòmetre (-30° a +60°)
    const needleRad = THREE.MathUtils.degToRad(s.v);
    if (gonioNeedleRef.current) gonioNeedleRef.current.rotation.z = needleRad;
    if (gonioNeedleBackRef.current) gonioNeedleBackRef.current.rotation.z = -needleRad;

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

    tmp.v1.copy(UP).addScaledVector(tmp.u, -UP.dot(tmp.u));
    if (tmp.v1.lengthSq() < 1e-4) tmp.v1.set(1, 0, 0);
    tmp.v1.normalize();
    tmp.elbow
      .copy(shoulder)
      .addScaledVector(tmp.u, l1 * Math.cos(bend))
      .addScaledVector(tmp.v1, l1 * Math.sin(bend));

    tmp.endPoint.copy(shoulder).add(tmp.toEnd);

    // Doble barra paral·lela per al tram pantògraf 1
    tmp.offsetA.copy(tmp.v1).multiplyScalar(0.024);
    tmp.offsetB.copy(tmp.v1).multiplyScalar(-0.024);
    tmp.shoulderA.copy(shoulder).add(tmp.offsetA);
    tmp.elbowA.copy(tmp.elbow).add(tmp.offsetA);
    tmp.shoulderB.copy(shoulder).add(tmp.offsetB);
    tmp.elbowB.copy(tmp.elbow).add(tmp.offsetB);

    placeSegment(arm1aRef.current, tmp.shoulderA, tmp.elbowA, 0.015, tmp.segDir);
    placeSegment(arm1bRef.current, tmp.shoulderB, tmp.elbowB, 0.015, tmp.segDir);
    placeSegment(arm2Ref.current, tmp.elbow, tmp.endPoint, 0.022, tmp.segDir);
    if (elbowRef.current) elbowRef.current.position.copy(tmp.elbow);

    // Actualitzar el cable flexible només quan el braç es mou apreciablement
    const changed =
      Math.abs(s.v - s.lastCableV) > 0.18 ||
      Math.abs(s.h - s.lastCableH) > 0.18 ||
      Math.abs(centering.deviationX - s.lastCableCx) > 0.25 ||
      Math.abs(centering.deviationY - s.lastCableCy) > 0.25;

    if (cableMeshRef.current && changed) {
      s.lastCableV = s.v;
      s.lastCableH = s.h;
      s.lastCableCx = centering.deviationX;
      s.lastCableCy = centering.deviationY;

      tmp.cableS.copy(shoulder).addScaledVector(UP, -0.06);
      tmp.cableMid1.lerpVectors(shoulder, tmp.elbow, 0.52).addScaledVector(UP, -0.14);
      tmp.cableE.copy(tmp.elbow).addScaledVector(UP, -0.075);
      tmp.cableMid2.lerpVectors(tmp.elbow, tmp.endPoint, 0.55).addScaledVector(UP, -0.13);
      tmp.cableF.copy(tmp.endPoint).addScaledVector(UP, -0.02);

      const curve = new THREE.CatmullRomCurve3([
        tmp.cableS.clone(),
        tmp.cableMid1.clone(),
        tmp.cableE.clone(),
        tmp.cableMid2.clone(),
        tmp.cableF.clone(),
      ]);
      const nextGeo = new THREE.TubeGeometry(curve, 36, 0.0085, 8, false);
      const prevGeo = cableMeshRef.current.geometry;
      cableMeshRef.current.geometry = nextGeo;
      if (prevGeo) prevGeo.dispose();
    }

    // Feix actual: guia suau en posicionament/exposició, vermell en disparar
    const showGuide = currentPhase === 'positioning' || currentPhase === 'exposure';
    if (guideBeamRef.current) {
      guideBeamRef.current.visible = showGuide && !isFiring;
      const mat = guideBeamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isDragging ? 0.2 : 0.1 + Math.sin(time * 2) * 0.02;
    }
    if (laserDotRef.current) {
      laserDotRef.current.visible = showGuide && !isFiring;
      const pulse = 1 + Math.sin(time * 5) * 0.08;
      laserDotRef.current.scale.setScalar(isDragging ? pulse * 1.18 : pulse);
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

    // Feix ideal (verd)
    if (idealRef.current && idealBeamRef.current) {
      idealRef.current.visible = showIdealBeam;
      if (showIdealBeam) {
        headPose(tmp.idealAim, optimal.vertical, optimal.horizontal, tmp.idealPos, tmp.idealDir);
        idealRef.current.position.copy(tmp.idealPos);
        tmp.idealNegDir.copy(tmp.idealDir).negate();
        idealRef.current.quaternion.setFromUnitVectors(FORWARD, tmp.idealNegDir);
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
        {/* Rodes pivotants */}
        {[0, 1, 2, 3].map((i) => {
          const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <group
              key={`caster-${i}`}
              position={[Math.cos(angle) * 0.21, 0.055, Math.sin(angle) * 0.21]}
            >
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.055, 0.055, 0.045, 16]} />
                <meshStandardMaterial color="#1F2937" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.045, 0]} material={undefined}>
                <cylinderGeometry args={[0.018, 0.022, 0.05, 10]} />
                <meshStandardMaterial color="#64748B" roughness={0.4} metalness={0.65} />
              </mesh>
            </group>
          );
        })}

        {/* Base esglaonada */}
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.27, 0.09, 28]} />
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.16, 0.06, 24]} />
          <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.55} />
        </mesh>

        {/* Columna */}
        <mesh position={[0, 0.99, 0]} castShadow>
          <cylinderGeometry args={[0.044, 0.054, 1.66, 24]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.32} metalness={0.6} />
        </mesh>

        {/* Anell estructural mig */}
        <mesh position={[0, 1.12, 0]}>
          <cylinderGeometry args={[0.062, 0.062, 0.05, 20]} />
          <meshStandardMaterial color="#475569" roughness={0.42} metalness={0.62} />
        </mesh>

        {/* Mànec d'empenta ergonòmic */}
        <mesh position={[-0.095, 1.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.2, 12]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.42} metalness={0.55} />
        </mesh>

        {/* Cable espiral posterior */}
        <mesh geometry={coiledCableGeo} castShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.78} metalness={0.1} />
        </mesh>

        {/* Panell de control amb pantalla LCD procedural */}
        <group position={[0, 1.32, 0.105]} rotation={[-0.25, 0, 0]}>
          <RoundedBox args={[0.24, 0.32, 0.09]} radius={0.02} smoothness={3} castShadow>
            <meshStandardMaterial color="#F1F5F9" roughness={0.48} metalness={0.15} />
          </RoundedBox>
          <mesh position={[0, 0.058, 0.048]}>
            <planeGeometry args={[0.185, 0.12]} />
            <meshStandardMaterial
              map={textures.screen}
              emissiveMap={textures.screen}
              emissive="#FFFFFF"
              emissiveIntensity={isFiring ? 0.95 : 0.45}
              roughness={0.28}
            />
          </mesh>
          {/* Botó de preparat / dispar */}
          <mesh position={[0, -0.08, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.032, 0.018, 20]} />
            <meshStandardMaterial
              color={isFiring ? '#DC2626' : '#16A34A'}
              emissive={isFiring ? '#DC2626' : '#16A34A'}
              emissiveIntensity={isFiring ? 1 : 0.45}
            />
          </mesh>
        </group>

        {/* Espatlla (casquet mecanitzat) */}
        <group position={[0, XRAY_SHOULDER[1] - XRAY_MOUNT[1], 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.068, 0.068, 0.1, 24]} />
            <meshStandardMaterial color="#334155" roughness={0.42} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0.055, 0]} castShadow>
            <sphereGeometry args={[0.052, 20, 16]} />
            <meshStandardMaterial color="#475569" roughness={0.38} metalness={0.65} />
          </mesh>
        </group>
      </group>

      {/* ============================================ */}
      {/* BRAÇ PANTÒGRAF ARTICULAT (doble barra + cable flexible) */}
      {/* ============================================ */}
      <mesh ref={arm1aRef} castShadow>
        <cylinderGeometry args={[1, 1, 1, 14]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.32} metalness={0.55} />
      </mesh>
      <mesh ref={arm1bRef} castShadow>
        <cylinderGeometry args={[1, 1, 1, 14]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.34} metalness={0.55} />
      </mesh>

      {/* Colze mecanitzat */}
      <group ref={elbowRef}>
        <mesh castShadow>
          <sphereGeometry args={[0.054, 20, 16]} />
          <meshStandardMaterial color="#475569" roughness={0.38} metalness={0.68} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.115, 18]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.128, 16]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.28} metalness={0.85} />
        </mesh>
      </group>

      {/* Braç anterior */}
      <mesh ref={arm2Ref} castShadow>
        <cylinderGeometry args={[1, 1, 1, 16]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.32} metalness={0.55} />
      </mesh>

      {/* Cable flexible dinàmic (TubeGeometry actualitzat només en moure el braç) */}
      <mesh ref={cableMeshRef} castShadow>
        <bufferGeometry />
        <meshStandardMaterial color="#1E293B" roughness={0.78} metalness={0.12} />
      </mesh>

      {/* ============================================ */}
      {/* CAPÇAL + GONIÒMETRE + CON COL·LIMADOR PID */}
      {/* ============================================ */}
      <group
        ref={headRef}
        onPointerDown={handleHeadPointerDown}
        onPointerOver={handleHeadPointerOver}
        onPointerOut={handleHeadPointerOut}
      >
        {/* Forquilla amb dos braços */}
        <RoundedBox args={[0.075, 0.14, 0.155]} radius={0.02} smoothness={3} position={[0, 0.155, 0]} castShadow>
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.62} />
        </RoundedBox>
        {/* Anell guia de selecció / arrossegament */}
        {(isHovered || isDragging) && (
          <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.106, 0.0045, 10, 36]} />
            <meshBasicMaterial
              color={isDragging ? '#38BDF8' : '#7DD3FC'}
              transparent
              opacity={isDragging ? 0.95 : 0.6}
            />
          </mesh>
        )}
        {/* Eix cromat del goniòmetre */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.24, 18]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.25} metalness={0.85} />
        </mesh>

        {/* Carcasa principal del tub */}
        <mesh castShadow>
          <cylinderGeometry args={[0.082, 0.082, 0.225, 28]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.32} metalness={0.22} />
        </mesh>

        {/* Costelles de ventilació / dissipació tèrmica */}
        {[0.085, 0.055, -0.055, -0.085].map((y, idx) => (
          <mesh key={`rib-${idx}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.083, 0.0055, 10, 28]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.38} metalness={0.58} />
          </mesh>
        ))}

        {/* Nanses ergonòmiques laterals per al posicionament manual */}
        {[-1, 1].map((side) => (
          <group key={`grip-${side}`} position={[side * 0.102, -0.01, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.011, 0.011, 0.045, 12]} />
              <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.5} />
            </mesh>
            <mesh position={[side * 0.024, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.085, 14]} />
              <meshStandardMaterial color="#0F172A" roughness={0.78} metalness={0.1} />
            </mesh>
          </group>
        ))}

        {/* Goniòmetre procedural frontal (+Z) amb agulla viva */}
        <group position={[0, 0.01, 0.086]}>
          <mesh>
            <circleGeometry args={[0.056, 32]} />
            <meshStandardMaterial map={textures.goniometer} roughness={0.4} metalness={0.25} />
          </mesh>
          <group ref={gonioNeedleRef} position={[0, 0, 0.004]}>
            <mesh position={[0.022, 0, 0]}>
              <boxGeometry args={[0.046, 0.0045, 0.003]} />
              <meshBasicMaterial color="#EF4444" />
            </mesh>
            <mesh>
              <circleGeometry args={[0.006, 12]} />
              <meshBasicMaterial color="#F8FAFC" />
            </mesh>
          </group>
        </group>

        {/* Goniòmetre procedural posterior (-Z) amb agulla viva */}
        <group position={[0, 0.01, -0.086]} rotation={[0, Math.PI, 0]}>
          <mesh>
            <circleGeometry args={[0.056, 32]} />
            <meshStandardMaterial map={textures.goniometer} roughness={0.4} metalness={0.25} />
          </mesh>
          <group ref={gonioNeedleBackRef} position={[0, 0, 0.004]}>
            <mesh position={[0.022, 0, 0]}>
              <boxGeometry args={[0.046, 0.0045, 0.003]} />
              <meshBasicMaterial color="#EF4444" />
            </mesh>
            <mesh>
              <circleGeometry args={[0.006, 12]} />
              <meshBasicMaterial color="#F8FAFC" />
            </mesh>
          </group>
        </group>

        {/* LED d'estat */}
        <mesh ref={ledRef} position={[0.052, 0.125, 0.032]}>
          <sphereGeometry args={[0.011, 12, 10]} />
          <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={0.6} />
        </mesh>

        {/* Coll base del col·limador PID */}
        <mesh position={[0, -0.125, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.062, 0.036, 28]} />
          <meshStandardMaterial color="#475569" roughness={0.38} metalness={0.62} />
        </mesh>

        {/* Con col·limador PID esglaonat */}
        <mesh position={[0, -0.195, 0]} castShadow>
          <cylinderGeometry args={[0.054, 0.031, 0.15, 28]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.32} />
        </mesh>

        {/* Marques/anells de referència al col·limador */}
        {[-0.16, -0.21, -0.245].map((y, idx) => (
          <mesh key={`pid-ring-${idx}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.054 - idx * 0.0085, 0.0028, 8, 28]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.35} metalness={0.7} />
          </mesh>
        ))}

        {/* Bisell metàl·lic i anell lluminós de sortida */}
        <mesh position={[0, CONE_TIP_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.03, 0.005, 12, 28]} />
          <meshStandardMaterial
            color={isFiring ? '#DC2626' : '#0EA5E9'}
            emissive={isFiring ? '#DC2626' : '#0EA5E9'}
            emissiveIntensity={isFiring ? 1 : 0.45}
            roughness={0.35}
          />
        </mesh>

        {/* Feix guia suau (posicionament / exposició) */}
        <mesh ref={guideBeamRef} position={[0, CONE_TIP_Y - BEAM_LENGTH / 2, 0]} visible={false}>
          <coneGeometry args={[0.05, BEAM_LENGTH, 24, 1, true]} />
          <meshBasicMaterial
            color={isDragging ? '#38BDF8' : '#BAE6FD'}
            transparent
            opacity={0.1}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Punt làser òptic d'alineació al final del feix guia */}
        <group ref={laserDotRef} position={[0, -XRAY_HEAD_DISTANCE + 0.032, 0]} visible={false}>
          <mesh>
            <sphereGeometry args={[0.0045, 12, 10]} />
            <meshBasicMaterial color="#0EA5E9" transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.011, 0.0135, 24]} />
            <meshBasicMaterial
              color="#38BDF8"
              transparent
              opacity={isDragging ? 0.85 : 0.45}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.032, 0.0014]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, Math.PI / 2]}>
            <planeGeometry args={[0.032, 0.0014]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>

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
