/**
 * Gabinet Dental 3D - Escenari complet amb zones calenta i segura
 * 
 * Inclou:
 * - Sala amb parets, terra i sostre
 * - Butaca dental amb múltiples parts
 * - Equip de Raigs X articulat (referència visual)
 * - Safata d'instruments
 * - Mampara plomada amb vidre de plom
 * - Panell de control a la zona segura
 * - Armari de radioprotecció (armilles, collars)
 * - Senyalització de radiació
 * - Zones calenta/segura amb triggers visuals
 * - Il·luminació realista PBR
 */
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';

export const DentalOffice: React.FC = () => {
  const { radioprotection, isFiring, currentPhase } = useSimulationStore();
  const hotZoneRef = useRef<THREE.Mesh>(null);
  const safeZoneRef = useRef<THREE.Mesh>(null);
  const xraySignRef = useRef<THREE.Mesh>(null);
  const lampRef = useRef<THREE.PointLight>(null);
  
  // ============================================
  // ANIMACIONS EN TEMPS REAL
  // ============================================
  useFrame((state) => {
    const time = state.clock.elapsedTime;
    
    // Zona calenta: pulsant vermell si l'operador hi és durant l'exposició
    if (hotZoneRef.current) {
      const material = hotZoneRef.current.material as THREE.MeshBasicMaterial;
      if (!radioprotection.operatorProtection.inSafeZone && currentPhase === 'exposure') {
        const pulse = Math.sin(time * 4) * 0.15 + 0.25;
        material.opacity = pulse;
        material.color.setHex(0xDC2626);
      } else if (!radioprotection.operatorProtection.inSafeZone) {
        material.opacity = 0.1;
        material.color.setHex(0xF59E0B);
      } else {
        material.opacity = 0.05;
        material.color.setHex(0x16A34A);
      }
    }
    
    // Zona segura: verd si l'operador hi és
    if (safeZoneRef.current) {
      const material = safeZoneRef.current.material as THREE.MeshBasicMaterial;
      if (radioprotection.operatorProtection.inSafeZone) {
        const pulse = Math.sin(time * 2) * 0.05 + 0.15;
        material.opacity = pulse;
        material.color.setHex(0x16A34A);
      } else {
        material.opacity = 0.05;
        material.color.setHex(0x718096);
      }
    }
    
    // Senyal de Raigs X: parpelleja durant l'exposició
    if (xraySignRef.current) {
      const material = xraySignRef.current.material as THREE.MeshStandardMaterial;
      if (isFiring) {
        material.emissiveIntensity = Math.sin(time * 8) * 0.5 + 0.5;
        material.emissive.setHex(0xDC2626);
      } else {
        material.emissiveIntensity = 0.2;
        material.emissive.setHex(0xF59E0B);
      }
    }
    
    // Làmpada dental: lleugera oscil·lació
    if (lampRef.current) {
      lampRef.current.intensity = 1.0 + Math.sin(time * 0.3) * 0.05;
    }
  });
  
  // ============================================
  // MEMOITZAR GEOMETRIES (optimització)
  // ============================================
  const roomMaterials = useMemo(() => ({
    floor: new THREE.MeshStandardMaterial({ 
      color: '#2D3748', 
      roughness: 0.7, 
      metalness: 0.1 
    }),
    wall: new THREE.MeshStandardMaterial({ 
      color: '#E2E8F0', 
      roughness: 0.9 
    }),
    ceiling: new THREE.MeshStandardMaterial({ 
      color: '#F7FAFC',
      roughness: 0.95
    }),
    baseboard: new THREE.MeshStandardMaterial({
      color: '#4A5568',
      roughness: 0.6,
      metalness: 0.2,
    }),
  }), []);
  
  return (
    <group>
      {/* ============================================ */}
      {/* HABITACIÓ */}
      {/* ============================================ */}
      
      {/* Terra */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={roomMaterials.floor}>
        <planeGeometry args={[12, 10]} />
      </mesh>
      
      {/* Paret del fons */}
      <mesh position={[0, 2, -5]} receiveShadow material={roomMaterials.wall}>
        <boxGeometry args={[12, 4, 0.2]} />
      </mesh>
      
      {/* Paret esquerra */}
      <mesh position={[-6, 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={roomMaterials.wall}>
        <boxGeometry args={[10, 4, 0.2]} />
      </mesh>
      
      {/* Paret dreta */}
      <mesh position={[6, 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={roomMaterials.wall}>
        <boxGeometry args={[10, 4, 0.2]} />
      </mesh>
      
      {/* Sostre */}
      <mesh position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]} material={roomMaterials.ceiling}>
        <planeGeometry args={[12, 10]} />
      </mesh>
      
      {/* Sòcols */}
      <mesh position={[0, 0.05, -4.9]} material={roomMaterials.baseboard}>
        <boxGeometry args={[12, 0.1, 0.02]} />
      </mesh>
      <mesh position={[-5.9, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} material={roomMaterials.baseboard}>
        <boxGeometry args={[10, 0.1, 0.02]} />
      </mesh>
      <mesh position={[5.9, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} material={roomMaterials.baseboard}>
        <boxGeometry args={[10, 0.1, 0.02]} />
      </mesh>
      
      {/* ============================================ */}
      {/* IL·LUMINACIÓ */}
      {/* ============================================ */}
      
      {/* Làmpada del sostre (general) */}
      <group position={[0, 3.9, 0]}>
        <mesh>
          <boxGeometry args={[0.8, 0.05, 0.4]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.3} />
        </mesh>
        <pointLight position={[0, -0.1, 0]} intensity={0.5} color="#FFF8E7" distance={8} />
      </group>
      
      {/* Làmpada dental (sobre la butaca) */}
      <group position={[0.5, 3, 0.5]}>
        {/* Braç articulat */}
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.8, 8]} />
          <meshStandardMaterial color="#718096" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Capçal */}
        <mesh position={[0, -0.1, 0.2]} rotation={[-0.5, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.06, 0.15, 12]} />
          <meshStandardMaterial color="#2D3748" metalness={0.4} roughness={0.5} />
        </mesh>
        {/* Llum */}
        <mesh position={[0, -0.2, 0.3]} rotation={[-0.5, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.02, 16]} />
          <meshStandardMaterial 
            color="#FFF8E7" 
            emissive="#FFF8E7" 
            emissiveIntensity={0.8}
          />
        </mesh>
        <pointLight 
          ref={lampRef}
          position={[0, -0.3, 0.4]} 
          intensity={1.0} 
          color="#FFF8E7" 
          distance={3}
          castShadow
        />
      </group>
      
      {/* ============================================ */}
      {/* BUTACA DENTAL */}
      {/* ============================================ */}
      <group position={[0, 0, 0]}>
        {/* Base hidràulica */}
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.4, 0.3, 16]} />
          <meshStandardMaterial color="#1A365D" metalness={0.4} roughness={0.6} />
        </mesh>
        
        {/* Columna central */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.5, 12]} />
          <meshStandardMaterial color="#2B6CB0" metalness={0.5} roughness={0.5} />
        </mesh>
        
        {/* Seient */}
        <mesh position={[0, 0.85, 0.1]} castShadow>
          <boxGeometry args={[0.5, 0.1, 1.2]} />
          <meshStandardMaterial color="#2B6CB0" roughness={0.7} />
        </mesh>
        {/* Coixí del seient */}
        <mesh position={[0, 0.92, 0.1]} castShadow>
          <boxGeometry args={[0.45, 0.05, 1.15]} />
          <meshStandardMaterial color="#4A90E2" roughness={0.8} />
        </mesh>
        
        {/* Respatller */}
        <mesh position={[0, 1.2, -0.45]} rotation={[-0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.5, 0.7, 0.1]} />
          <meshStandardMaterial color="#2B6CB0" roughness={0.7} />
        </mesh>
        
        {/* Reposacaps */}
        <mesh position={[0, 1.65, -0.6]} castShadow>
          <boxGeometry args={[0.25, 0.2, 0.1]} />
          <meshStandardMaterial color="#1A365D" roughness={0.7} />
        </mesh>
        
        {/* Reposabraços */}
        <mesh position={[-0.3, 1.0, 0]} castShadow>
          <boxGeometry args={[0.08, 0.05, 0.6]} />
          <meshStandardMaterial color="#2B6CB0" roughness={0.7} />
        </mesh>
        <mesh position={[0.3, 1.0, 0]} castShadow>
          <boxGeometry args={[0.08, 0.05, 0.6]} />
          <meshStandardMaterial color="#2B6CB0" roughness={0.7} />
        </mesh>
        
        {/* Reposapeus */}
        <mesh position={[0, 0.7, 0.7]} castShadow>
          <boxGeometry args={[0.4, 0.08, 0.3]} />
          <meshStandardMaterial color="#2B6CB0" roughness={0.7} />
        </mesh>
      </group>
      
      {/* ============================================ */}
      {/* SAFATA D'INSTRUMENTS */}
      {/* ============================================ */}
      <group position={[1.3, 0, 0.3]}>
        {/* Columna */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 1.0, 8]} />
          <meshStandardMaterial color="#718096" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Base */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.04, 12]} />
          <meshStandardMaterial color="#4A5568" metalness={0.4} roughness={0.5} />
        </mesh>
        {/* Safata */}
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[0.35, 0.03, 0.25]} />
          <meshStandardMaterial color="#A0AEC0" metalness={0.5} roughness={0.3} />
        </mesh>
        
        {/* Instruments sobre la safata */}
        {/* Mirall dental */}
        <mesh position={[-0.1, 1.025, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.15, 6]} />
          <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Explorador */}
        <mesh position={[0, 1.025, 0]} rotation={[Math.PI / 2, 0, 0.3]}>
          <cylinderGeometry args={[0.003, 0.003, 0.15, 6]} />
          <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Sonda periodontal */}
        <mesh position={[0.1, 1.025, 0]} rotation={[Math.PI / 2, 0, -0.2]}>
          <cylinderGeometry args={[0.003, 0.003, 0.15, 6]} />
          <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      
      {/* ============================================ */}
      {/* ARMARI DE RADIOPROTECCIÓ */}
      {/* ============================================ */}
      <group position={[-4, 0, -4]}>
        {/* Cos de l'armari */}
        <mesh position={[0, 1, 0]} castShadow>
          <boxGeometry args={[1.2, 2, 0.5]} />
          <meshStandardMaterial color="#4A5568" roughness={0.8} />
        </mesh>
        
        {/* Portes */}
        <mesh position={[-0.3, 1, 0.26]}>
          <boxGeometry args={[0.58, 1.95, 0.02]} />
          <meshStandardMaterial color="#2D3748" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh position={[0.3, 1, 0.26]}>
          <boxGeometry args={[0.58, 1.95, 0.02]} />
          <meshStandardMaterial color="#2D3748" roughness={0.7} metalness={0.2} />
        </mesh>
        
        {/* Nanses */}
        <mesh position={[-0.05, 1, 0.28]}>
          <boxGeometry args={[0.03, 0.15, 0.02]} />
          <meshStandardMaterial color="#A0AEC0" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.05, 1, 0.28]}>
          <boxGeometry args={[0.03, 0.15, 0.02]} />
          <meshStandardMaterial color="#A0AEC0" metalness={0.7} roughness={0.3} />
        </mesh>
        
        {/* Indicador verd (disponible) */}
        <mesh position={[0, 1.8, 0.27]}>
          <boxGeometry args={[0.8, 0.15, 0.02]} />
          <meshStandardMaterial 
            color="#16A34A" 
            emissive="#16A34A" 
            emissiveIntensity={0.4} 
          />
        </mesh>
        
        {/* Etiqueta "PROTECCIÓ RADIOLÒGICA" */}
        {/* Etiqueta "PROTECCIÓ RADIOLÒGICA" (pla visual) */}
        <mesh position={[0, 0.6, 0.27]}>
          <planeGeometry args={[0.9, 0.1]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.8} />
        </mesh>
      </group>
      
      {/* ============================================ */}
      {/* MAMPARA PLOMADA (ZONA SEGURA) */}
      {/* ============================================ */}
      <group position={[3.5, 0, 0]}>
        {/* Marc de la mampara */}
        <mesh position={[0, 1.5, -1.5]} castShadow>
          <boxGeometry args={[0.15, 3, 0.15]} />
          <meshStandardMaterial color="#4A5568" metalness={0.4} roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, 1.5]} castShadow>
          <boxGeometry args={[0.15, 3, 0.15]} />
          <meshStandardMaterial color="#4A5568" metalness={0.4} roughness={0.6} />
        </mesh>
        <mesh position={[0, 3, 0]} castShadow>
          <boxGeometry args={[0.15, 0.15, 3.15]} />
          <meshStandardMaterial color="#4A5568" metalness={0.4} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.075, 0]} castShadow>
          <boxGeometry args={[0.15, 0.15, 3.15]} />
          <meshStandardMaterial color="#4A5568" metalness={0.4} roughness={0.6} />
        </mesh>
        
        {/* Part inferior opaca */}
        <mesh position={[0, 0.75, 0]} castShadow>
          <boxGeometry args={[0.1, 1.35, 2.85]} />
          <meshStandardMaterial color="#2D3748" roughness={0.9} />
        </mesh>
        
        {/* Vidre de plom (finestra) */}
        <mesh position={[0, 2.0, 0]}>
          <boxGeometry args={[0.08, 1.2, 2.5]} />
          <meshStandardMaterial 
            color="#81B4D8" 
            transparent 
            opacity={0.35}
            metalness={0.2}
            roughness={0.1}
          />
        </mesh>
        
        {/* Etiqueta "ZONA SEGURA" */}
        <mesh position={[0.06, 2.7, 0]}>
          <boxGeometry args={[0.02, 0.15, 1.2]} />
          <meshStandardMaterial 
            color="#16A34A" 
            emissive="#16A34A" 
            emissiveIntensity={0.5} 
          />
        </mesh>
      </group>
      
      {/* ============================================ */}
      {/* PANELL DE CONTROL (ZONA SEGURA) */}
      {/* ============================================ */}
      <group position={[5.0, 0, 0]}>
        {/* Taula del panell */}
        <mesh position={[0, 0.75, 0]} castShadow>
          <boxGeometry args={[1.2, 0.05, 0.8]} />
          <meshStandardMaterial color="#4A5568" roughness={0.7} metalness={0.2} />
        </mesh>
        {/* Potes */}
        <mesh position={[-0.5, 0.375, -0.35]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.75, 8]} />
          <meshStandardMaterial color="#2D3748" metalness={0.5} />
        </mesh>
        <mesh position={[0.5, 0.375, -0.35]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.75, 8]} />
          <meshStandardMaterial color="#2D3748" metalness={0.5} />
        </mesh>
        <mesh position={[-0.5, 0.375, 0.35]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.75, 8]} />
          <meshStandardMaterial color="#2D3748" metalness={0.5} />
        </mesh>
        <mesh position={[0.5, 0.375, 0.35]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.75, 8]} />
          <meshStandardMaterial color="#2D3748" metalness={0.5} />
        </mesh>
        
        {/* Consola de control */}
        <mesh position={[0, 1.0, -0.1]} rotation={[-0.3, 0, 0]} castShadow>
          <boxGeometry args={[0.9, 0.5, 0.15]} />
          <meshStandardMaterial color="#1A202C" metalness={0.3} roughness={0.7} />
        </mesh>
        
        {/* Pantalla digital */}
        <mesh position={[0, 1.05, -0.02]} rotation={[-0.3, 0, 0]}>
          <boxGeometry args={[0.7, 0.3, 0.02]} />
          <meshStandardMaterial 
            color="#0066CC" 
            emissive="#0066CC" 
            emissiveIntensity={0.5} 
          />
        </mesh>
        
        {/* Botó de dispar */}
        <mesh position={[0, 0.8, 0.1]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.03, 16]} />
          <meshStandardMaterial 
            color="#DC2626" 
            emissive="#DC2626" 
            emissiveIntensity={isFiring ? 0.8 : 0.2}
          />
        </mesh>
        
        {/* Dials analògics */}
        <mesh position={[-0.3, 0.8, 0.1]}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
          <meshStandardMaterial color="#A0AEC0" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.3, 0.8, 0.1]}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
          <meshStandardMaterial color="#A0AEC0" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      
      {/* ============================================ */}
      {/* SENYALITZACIÓ */}
      {/* ============================================ */}
      
      {/* Senyal de radiació (a la porta) */}
      <mesh ref={xraySignRef} position={[-5.89, 2.5, -2]}>
        <boxGeometry args={[0.02, 0.5, 0.5]} />
        <meshStandardMaterial 
          color="#F59E0B" 
          emissive="#F59E0B" 
          emissiveIntensity={0.3} 
        />
      </mesh>
      
      {/* Senyal "RAIGS X" (pla visual) */}
      <mesh position={[-5.88, 2.5, -2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.4, 0.1]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.8} />
      </mesh>
      
      {/* ============================================ */}
      {/* ZONES (TRIGGERS VISUALS) */}
      {/* ============================================ */}
      
      {/* Zona calenta (al voltant de la butaca) */}
      <mesh
        ref={hotZoneRef}
        position={[0, 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[1.5, 2.0, 32]} />
        <meshBasicMaterial 
          color="#DC2626" 
          transparent 
          opacity={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      {/* Zona segura (darrere la mampara) */}
      <mesh
        ref={safeZoneRef}
        position={[4.5, 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[2, 3]} />
        <meshBasicMaterial 
          color="#16A34A" 
          transparent 
          opacity={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      {/* ============================================ */}
      {/* MOBILIARI ADDICIONAL */}
      {/* ============================================ */}
      
      {/* Paperera */}
      <group position={[-3, 0, 3]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.12, 0.5, 12]} />
          <meshStandardMaterial color="#718096" roughness={0.8} />
        </mesh>
      </group>
      
      {/* Pòster informatiu a la paret */}
      <mesh position={[-5.89, 2.0, 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.8, 1.0]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      
      {/* Rellotge de paret */}
      <group position={[-5.89, 3.0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <circleGeometry args={[0.2, 24]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <ringGeometry args={[0.18, 0.2, 24]} />
          <meshStandardMaterial color="#2D3748" />
        </mesh>
      </group>
      
      {/* Ordinador del panell */}
      <group position={[5.3, 0.78, 0.2]}>
        {/* Monitor */}
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[0.5, 0.35, 0.03]} />
          <meshStandardMaterial color="#1A202C" metalness={0.3} roughness={0.7} />
        </mesh>
        {/* Pantalla */}
        <mesh position={[0, 0.3, 0.016]}>
          <boxGeometry args={[0.45, 0.3, 0.002]} />
          <meshStandardMaterial 
            color="#1A365D" 
            emissive="#0066CC" 
            emissiveIntensity={0.3} 
          />
        </mesh>
        {/* Suport */}
        <mesh position={[0, 0.1, 0]} castShadow>
          <boxGeometry args={[0.05, 0.2, 0.05]} />
          <meshStandardMaterial color="#2D3748" metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
};
