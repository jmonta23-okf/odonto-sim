/**
 * Equip de Raigs X 3D amb braç articulat, capçal i con emissor (v2.0)
 * 
 * Millorat respecte a v1.0:
 * - Braç articulat amb moviment realista
 * - Con emissor que rota segons angulacions vertical i horitzontal
 * - Animació suau amb interpolació
 * - Feix de raigs X visible durant l'exposició
 * - Feix ideal superposat (mode tutoria/anàlisi)
 * - Indicadors visuals d'angle
 * - Línia de referència central
 */
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { OPTIMAL_ANGULATIONS } from '@/modules/xray-engine/XRayEngine';

interface XRayUnit3DProps {
  showIdealBeam?: boolean;
}

export const XRayUnit3D: React.FC<XRayUnit3DProps> = ({ showIdealBeam = false }) => {
  const { angulation, scenario, isFiring, centering } = useSimulationStore();
  
  // Refs per a les parts mòbils
  const armPivotRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const coneRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const idealBeamRef = useRef<THREE.Group>(null);
  const angleIndicatorRef = useRef<THREE.Group>(null);
  
  // Objectius d'animació (per a interpolació suau)
  const targetRotation = useRef({ vertical: 0, horizontal: 0 });
  const currentRotation = useRef({ vertical: 0, horizontal: 0 });
  
  // Calcular angle òptim per al feix ideal
  const optimalAngulation = useMemo(() => {
    if (!scenario) return { vertical: 28, horizontal: 0 };
    const tooth = scenario.clinicalRequest.tooth || '1.6';
    return OPTIMAL_ANGULATIONS[tooth] || { vertical: 28, horizontal: 0 };
  }, [scenario]);
  
  // Actualitzar objectius quan canvien les angulacions
  useEffect(() => {
    targetRotation.current.vertical = angulation.vertical;
    targetRotation.current.horizontal = angulation.horizontal;
  }, [angulation.vertical, angulation.horizontal]);
  
  // ============================================
  // ANIMACIÓ EN TEMPS REAL
  // ============================================
  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const lerpFactor = 0.08; // Velocitat d'interpolació
    
    // Interpolar rotacions per a moviment suau
    currentRotation.current.vertical = THREE.MathUtils.lerp(
      currentRotation.current.vertical,
      targetRotation.current.vertical,
      lerpFactor
    );
    currentRotation.current.horizontal = THREE.MathUtils.lerp(
      currentRotation.current.horizontal,
      targetRotation.current.horizontal,
      lerpFactor
    );
    
    // Aplicar rotació al grup del capçal
    if (headGroupRef.current) {
      // Rotació vertical (inclinació cap amunt/avall)
      headGroupRef.current.rotation.x = THREE.MathUtils.degToRad(currentRotation.current.vertical);
      // Rotació horitzontal (gir esquerra/dreta)
      headGroupRef.current.rotation.y = THREE.MathUtils.degToRad(currentRotation.current.horizontal);
    }
    
    // Aplicar desplaçament de centrat al con
    if (coneRef.current) {
      coneRef.current.position.x = centering.deviationX * 0.001; // Convertir mm a metres
      coneRef.current.position.y = centering.deviationY * 0.001;
    }
    
    // Animació del feix durant l'exposició
    if (beamRef.current) {
      if (isFiring) {
        beamRef.current.visible = true;
        const pulse = Math.sin(time * 12) * 0.15 + 0.55;
        (beamRef.current.material as THREE.MeshBasicMaterial).opacity = pulse;
        beamRef.current.rotation.z = time * 2; // Rotació lleugera per efecte
      } else {
        beamRef.current.visible = false;
      }
    }
    
    // Animació del feix ideal (sempre visible en mode anàlisi)
    if (idealBeamRef.current && showIdealBeam) {
      // El feix ideal mostra la diferència entre l'angle actual i l'òptim
      const diffVertical = optimalAngulation.vertical - currentRotation.current.vertical;
      const diffHorizontal = optimalAngulation.horizontal - currentRotation.current.horizontal;
      
      idealBeamRef.current.rotation.x = THREE.MathUtils.degToRad(diffVertical);
      idealBeamRef.current.rotation.y = THREE.MathUtils.degToRad(diffHorizontal);
      
      // Pulsació suau per destacar-lo
      const glow = Math.sin(time * 2) * 0.1 + 0.3;
      idealBeamRef.current.children.forEach(child => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
          child.material.opacity = glow;
        }
      });
    }
    
    // Animació de l'indicador d'angle
    if (angleIndicatorRef.current) {
      angleIndicatorRef.current.rotation.x = THREE.MathUtils.degToRad(currentRotation.current.vertical);
      angleIndicatorRef.current.rotation.y = THREE.MathUtils.degToRad(currentRotation.current.horizontal);
    }
  });

  return (
    <group position={[0.8, 2.2, -1.5]}>
      {/* ============================================ */}
      {/* BASE DE PARET (suport fix) */}
      {/* ============================================ */}
      <mesh position={[0, 0.8, -0.3]} castShadow>
        <boxGeometry args={[0.15, 0.15, 0.08]} />
        <meshStandardMaterial color="#4A5568" metalness={0.5} roughness={0.5} />
      </mesh>
      
      {/* ============================================ */}
      {/* COLUMNA VERTICAL (braç fix) */}
      {/* ============================================ */}
      <mesh position={[0, 0.3, -0.25]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 1.2, 12]} />
        <meshStandardMaterial color="#718096" metalness={0.6} roughness={0.4} />
      </mesh>
      
      {/* ============================================ */}
      {/* BRAÇ ARTICULAT HORIZONTAL */}
      {/* ============================================ */}
      <group ref={armPivotRef} position={[0, 0.85, -0.2]}>
        {/* Articulació esfèrica */}
        <mesh castShadow>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshStandardMaterial color="#2D3748" metalness={0.7} roughness={0.3} />
        </mesh>
        
        {/* Braç horitzontal extensible */}
        <mesh position={[0, 0, 0.6]} castShadow>
          <boxGeometry args={[0.06, 0.06, 1.2]} />
          <meshStandardMaterial color="#4A5568" metalness={0.5} roughness={0.5} />
        </mesh>
        
        {/* Segona articulació */}
        <mesh position={[0, 0, 1.2]} castShadow>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#2D3748" metalness={0.7} roughness={0.3} />
        </mesh>
        
        {/* ============================================ */}
        {/* CAPÇAL DEL TUB DE RAIGS X (ROTATIU) */}
        {/* ============================================ */}
        <group ref={headGroupRef} position={[0, 0, 1.2]}>
          
          {/* Cos principal del capçal (carcasa) */}
          <mesh position={[0, -0.12, 0.15]} castShadow>
            <boxGeometry args={[0.18, 0.22, 0.28]} />
            <meshStandardMaterial color="#1A202C" metalness={0.4} roughness={0.6} />
          </mesh>
          
          {/* Detalls del capçal */}
          {/* Panell frontal amb indicador */}
          <mesh position={[0, -0.12, 0.3]}>
            <boxGeometry args={[0.12, 0.15, 0.01]} />
            <meshStandardMaterial color="#2D3748" metalness={0.3} roughness={0.7} />
          </mesh>
          
          {/* LED d'estat */}
          <mesh position={[0.04, -0.05, 0.305]}>
            <sphereGeometry args={[0.008, 8, 8]} />
            <meshStandardMaterial 
              color={isFiring ? '#DC2626' : '#16A34A'} 
              emissive={isFiring ? '#DC2626' : '#16A34A'}
              emissiveIntensity={isFiring ? 1.0 : 0.5}
            />
          </mesh>
          
          {/* Ventilació lateral */}
          <mesh position={[0.095, -0.12, 0.15]}>
            <boxGeometry args={[0.01, 0.15, 0.2]} />
            <meshStandardMaterial color="#0D1117" roughness={0.9} />
          </mesh>
          
          {/* Cable d'alimentació */}
          <mesh position={[0, 0.05, 0.05]}>
            <cylinderGeometry args={[0.015, 0.015, 0.3, 8]} />
            <meshStandardMaterial color="#0D1117" roughness={0.9} />
          </mesh>
          
          {/* ============================================ */}
          {/* CON EMISSOR (PID - Position Indicating Device) */}
          {/* ============================================ */}
          <group ref={coneRef} position={[0, -0.28, 0.15]}>
            {/* Cos del con (cilindre troncocònic) */}
            <mesh castShadow>
              <cylinderGeometry args={[0.035, 0.05, 0.35, 20]} />
              <meshStandardMaterial color="#0D1117" metalness={0.3} roughness={0.7} />
            </mesh>
            
            {/* Anell indicador a la sortida del con */}
            <mesh position={[0, -0.18, 0]}>
              <torusGeometry args={[0.045, 0.006, 8, 20]} />
              <meshStandardMaterial 
                color={isFiring ? '#DC2626' : '#0066CC'} 
                emissive={isFiring ? '#DC2626' : '#0066CC'}
                emissiveIntensity={isFiring ? 1.0 : 0.3}
              />
            </mesh>
            
            {/* Segon anell (decoratiu) */}
            <mesh position={[0, -0.05, 0]}>
              <torusGeometry args={[0.042, 0.004, 8, 20]} />
              <meshStandardMaterial color="#4A5568" metalness={0.6} roughness={0.4} />
            </mesh>
            
            {/* Marca de centrat (creu) */}
            <mesh position={[0, -0.19, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <boxGeometry args={[0.002, 0.002, 0.08]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.5} />
            </mesh>
            <mesh position={[0, -0.19, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
              <boxGeometry args={[0.002, 0.002, 0.08]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.5} />
            </mesh>
            
            {/* ============================================ */}
            {/* FEIX DE RAIGS X ACTUAL (visible durant exposició) */}
            {/* ============================================ */}
            <mesh ref={beamRef} position={[0, -0.45, 0]} visible={false}>
              <coneGeometry args={[0.12, 0.6, 20, 1, true]} />
              <meshBasicMaterial 
                color="#DC2626"
                transparent
                opacity={0.4}
                side={THREE.DoubleSide}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
            
            {/* Línia central del feix (guia visual) */}
            {isFiring && (
              <mesh position={[0, -0.45, 0]}>
                <cylinderGeometry args={[0.002, 0.002, 0.6, 4]} />
                <meshBasicMaterial color="#DC2626" transparent opacity={0.8} />
              </mesh>
            )}
            
            {/* ============================================ */}
            {/* FEIX IDEAL (mode tutoria/anàlisi) */}
            {/* ============================================ */}
            {showIdealBeam && (
              <group ref={idealBeamRef}>
                {/* Con del feix ideal */}
                <mesh position={[0, -0.45, 0]}>
                  <coneGeometry args={[0.12, 0.6, 20, 1, true]} />
                  <meshBasicMaterial 
                    color="#16A34A"
                    transparent
                    opacity={0.25}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                  />
                </mesh>
                
                {/* Línia central del feix ideal */}
                <mesh position={[0, -0.45, 0]}>
                  <cylinderGeometry args={[0.003, 0.003, 0.6, 4]} />
                  <meshBasicMaterial color="#16A34A" transparent opacity={0.7} />
                </mesh>
                
                {/* Punt d'impacte ideal (al final del feix) */}
                <mesh position={[0, -0.75, 0]}>
                  <sphereGeometry args={[0.015, 12, 12]} />
                  <meshBasicMaterial color="#16A34A" transparent opacity={0.6} />
                </mesh>
              </group>
            )}
          </group>
          
          {/* ============================================ */}
          {/* INDICADORS D'ANGLE (visibles en mode tutoria) */}
          {/* ============================================ */}
          {showIdealBeam && (
            <group ref={angleIndicatorRef}>
              {/* Arc indicador d'angle vertical */}
              <mesh position={[0.15, -0.12, 0.15]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.08, 0.003, 8, 24, Math.PI / 2]} />
                <meshBasicMaterial color="#00AAFF" transparent opacity={0.5} />
              </mesh>
              
              {/* Arc indicador d'angle horitzontal */}
              <mesh position={[0, -0.12, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.08, 0.003, 8, 24, Math.PI / 2]} />
                <meshBasicMaterial color="#FF8800" transparent opacity={0.5} />
              </mesh>
              
              {/* Fletxa indicadora */}
              <mesh position={[0, -0.22, 0.22]}>
                <coneGeometry args={[0.01, 0.03, 6]} />
                <meshBasicMaterial color="#FFFFFF" transparent opacity={0.7} />
              </mesh>
            </group>
          )}
        </group>
      </group>
      
      {/* ============================================ */}
      {/* ETIQUETA IDENTIFICATIVA */}
      {/* ============================================ */}
      <mesh position={[0, 0.15, -0.25]}>
        <planeGeometry args={[0.12, 0.04]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.8} />
      </mesh>
      
      {/* ============================================ */}
      {/* LLUM D'ESTAT (projectada a terra) */}
      {/* ============================================ */}
      {isFiring && (
        <pointLight 
          position={[0.8, 1.5, 0]} 
          intensity={0.5} 
          color="#DC2626" 
          distance={3}
          decay={2}
        />
      )}
    </group>
  );
};
