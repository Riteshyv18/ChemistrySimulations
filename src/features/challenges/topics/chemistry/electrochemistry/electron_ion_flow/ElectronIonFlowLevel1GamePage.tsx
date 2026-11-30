'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  BookOpen,
  X,
  CheckCircle2,
} from 'lucide-react';
import { exitSimulation } from '@/lib/mobileBridge';

// ── RESPONSIVE CAMERA WITH DYNAMIC STAGE FOCUS ────────────────────────────────
function DynamicCellCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 1.2) {
      // Portrait / square: Elevated high-angle view
      camera.position.set(0, 5.8, 11.2);
    } else if (size.height < 500) {
      // Mobile landscape (short height): High overhead angle (~35-40 deg), pulled back
      camera.position.set(0, 5.6, 9.6);
    } else {
      // Desktop / tablet: High overhead studio angle, pulled back
      camera.position.set(0, 5.4, 8.8);
    }
    camera.lookAt(0, 0.65, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

// ── 3D GLASS BEAKER WITH AQUEOUS SOLUTION ────────────────────────────────────
function Beaker3D({
  position,
  liquidColor,
  liquidOpacity = 0.55,
  solutionFormula,
  concentrationM,
  highlight = false,
}: {
  position: [number, number, number];
  liquidColor: string;
  liquidOpacity?: number;
  solutionFormula: string;
  concentrationM?: number;
  highlight?: boolean;
}) {
  return (
    <group position={position}>
      {/* Outer Glass Cylinder */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.2, 1.18, 1.7, 36]} />
        <meshPhysicalMaterial
          color={highlight ? '#60A5FA' : '#E2E8F0'}
          transparent
          opacity={highlight ? 0.45 : 0.35}
          roughness={0.05}
          metalness={0.05}
          transmission={0.92}
          thickness={0.4}
          depthWrite={false}
        />
      </mesh>

      {/* Internal Solution Fluid Volume */}
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[1.16, 1.14, 1.4, 36]} />
        <meshStandardMaterial
          color={liquidColor}
          roughness={0.25}
          metalness={0.1}
          transparent
          opacity={liquidOpacity}
        />
      </mesh>

      {/* Solution Top Surface Meniscus */}
      <mesh position={[0, 1.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.14, 36]} />
        <meshStandardMaterial
          color={liquidColor}
          roughness={0.12}
          metalness={0.12}
          transparent
          opacity={Math.min(0.95, liquidOpacity + 0.12)}
        />
      </mesh>

      {/* Beaker Graduation Ticks */}
      {[-0.3, 0.0, 0.3, 0.6].map((yOff, idx) => (
        <mesh key={idx} position={[1.18, 0.8 + yOff, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.01, 0.18, 8]} />
          <meshBasicMaterial color="#94A3B8" />
        </mesh>
      ))}

      {/* Clean Subtle Pill on Glass Front */}
      <Html position={[0, 0.55, 1.25]} center distanceFactor={6.5} zIndexRange={[10, 0]}>
        <div className="px-2.5 py-0.5 rounded-full border border-slate-300/80 bg-white/95 text-slate-800 shadow-xs font-mono text-[9px] font-extrabold whitespace-nowrap flex items-center gap-1 tracking-wide pointer-events-none">
          <span
            className="w-1.5 h-1.5 rounded-full border border-slate-300"
            style={{ backgroundColor: liquidColor }}
          />
          <span>{solutionFormula}</span>
          {concentrationM !== undefined && (
            <span className="text-[8.5px] text-sky-700 font-bold">
              ({concentrationM.toFixed(2)} M)
            </span>
          )}
        </div>
      </Html>
    </group>
  );
}

// ── 3D ZINC ANODE ELECTRODE STRIP ────────────────────────────────────────────
function ZincElectrode3D({
  assignedRole,
  highlight = false,
}: {
  assignedRole?: string;
  highlight?: boolean;
}) {
  return (
    <group position={[-2.4, 0.95, 0]} rotation={[0.1, 0.05, 0.25]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.9, 0.08]} />
        <meshStandardMaterial
          color={highlight ? '#E2E8F0' : '#D1D5DB'}
          emissive={highlight ? '#38BDF8' : '#000000'}
          emissiveIntensity={highlight ? 0.35 : 0}
          metalness={0.88}
          roughness={0.22}
          envMapIntensity={1.2}
        />
      </mesh>

      <Html position={[-0.65, 1.15, 0]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
        <div
          className={`bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1 ${highlight ? 'border-sky-500 ring-2 ring-sky-300 text-sky-900' : 'border-slate-300 text-slate-800'
            }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          <span>{assignedRole || 'Anode (Zn)'}</span>
        </div>
      </Html>

      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.18, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.3} />
      </mesh>

      <mesh position={[0, 1.02, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.14, 0.14, 0.1]} />
        <meshStandardMaterial color="#0F172A" roughness={0.4} />
      </mesh>
    </group>
  );
}

// ── 3D COPPER CATHODE ELECTRODE STRIP ─────────────────────────────────────────
function CopperElectrode3D({
  assignedRole,
  highlight = false,
}: {
  assignedRole?: string;
  highlight?: boolean;
}) {
  return (
    <group position={[2.4, 0.95, 0]} rotation={[-0.1, -0.05, -0.25]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.9, 0.08]} />
        <meshStandardMaterial
          color="#EA580C"
          emissive={highlight ? '#F59E0B' : '#000000'}
          emissiveIntensity={highlight ? 0.35 : 0}
          metalness={0.92}
          roughness={0.18}
          envMapIntensity={1.4}
        />
      </mesh>

      <Html position={[0.65, 1.15, 0]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
        <div
          className={`bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1 ${highlight ? 'border-amber-500 ring-2 ring-amber-300 text-amber-950' : 'border-orange-200 text-amber-900'
            }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
          <span>{assignedRole || 'Cathode (Cu)'}</span>
        </div>
      </Html>

      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.18, 16]} />
        <meshStandardMaterial color="#B45309" metalness={0.8} roughness={0.3} />
      </mesh>

      <mesh position={[0, 1.02, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.14, 0.14, 0.1]} />
        <meshStandardMaterial color="#DC2626" roughness={0.3} />
      </mesh>
    </group>
  );
}

// ── 3D U-SHAPED GLASS SALT BRIDGE WITH ION PARTICLES ─────────────────────────
function SaltBridge3D({
  ionFlow,
  isActive,
  highlight = false,
}: {
  ionFlow: 'cl_to_zn' | 'k_to_zn';
  isActive: boolean;
  highlight?: boolean;
}) {
  const curve = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.9, 0.45, 0),
        new THREE.Vector3(-1.9, 1.9, 0),
        new THREE.Vector3(-1.4, 1.9, 0),
        new THREE.Vector3(0, 1.9, 0),
        new THREE.Vector3(1.4, 1.9, 0),
        new THREE.Vector3(1.9, 1.9, 0),
        new THREE.Vector3(1.9, 0.45, 0),
      ],
      false,
      'catmullrom',
      0.2
    );
  }, []);

  const ionCount = 10;
  const cationRef = useMemo(() => new THREE.Object3D(), []);
  const anionRef = useMemo(() => new THREE.Object3D(), []);
  const cationInstRef = useRef<THREE.InstancedMesh>(null);
  const anionInstRef = useRef<THREE.InstancedMesh>(null);

  useFrame(({ clock }) => {
    if (!cationInstRef.current || !anionInstRef.current) return;
    const t = clock.getElapsedTime();
    const speed = isActive ? 0.35 : 0.14;

    for (let i = 0; i < ionCount; i++) {
      const isCorrectFlow = ionFlow === 'cl_to_zn';
      const progress = (t * speed + i / ionCount) % 1;

      // K+ Cations (move toward Cu when correct: 0 -> 1)
      const kProg = isCorrectFlow ? progress : 1 - progress;
      const kPos = curve.getPointAt(kProg);
      cationRef.position.copy(kPos);
      cationRef.scale.setScalar(0.06);
      cationRef.updateMatrix();
      cationInstRef.current.setMatrixAt(i, cationRef.matrix);

      // Cl- Anions (move toward Zn when correct: 1 -> 0)
      const clProg = isCorrectFlow ? 1 - progress : progress;
      const clPos = curve.getPointAt(clProg);
      anionRef.position.copy(clPos);
      anionRef.scale.setScalar(0.06);
      anionRef.updateMatrix();
      anionInstRef.current.setMatrixAt(i, anionRef.matrix);
    }
    cationInstRef.current.instanceMatrix.needsUpdate = true;
    anionInstRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Horizontal Bridge Arm */}
        <mesh position={[0, 1.9, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 3.8, 24]} />
          <meshPhysicalMaterial
            color={highlight ? '#A78BFA' : '#8B5CF6'}
            transparent
            opacity={0.55}
            roughness={0.1}
          />
        </mesh>
          <mesh position={[0, 1.9, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.09, 0.09, 3.75, 16]} />
            <meshStandardMaterial
              color={highlight ? '#8B5CF6' : '#7C3AED'}
              transparent
              opacity={0.88}
              roughness={0.15}
              metalness={0.15}
            />
          </mesh>

          {/* Left Vertical Dip */}
            <mesh position={[-1.9, 1.15, 0]}>
              <cylinderGeometry args={[0.14, 0.14, 1.5, 24]} />
              <meshPhysicalMaterial color="#8B5CF6" transparent opacity={0.7} roughness={0.1} depthWrite={false} />
            </mesh>
              <mesh position={[-1.9, 0.45, 0]}>
                <sphereGeometry args={[0.13, 16, 16]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.8} />
              </mesh>

              {/* Right Vertical Dip */}
                <mesh position={[1.9, 1.15, 0]}>
                  <cylinderGeometry args={[0.14, 0.14, 1.5, 24]} />
                  <meshPhysicalMaterial color="#8B5CF6" transparent opacity={0.7} roughness={0.1} depthWrite={false} />
                </mesh>
                  <mesh position={[1.9, 0.45, 0]}>
                    <sphereGeometry args={[0.13, 16, 16]} />
                    <meshStandardMaterial color="#E2E8F0" roughness={0.8} />
                  </mesh>

                  {/* Tag with optional highlight halo */}
                    <Html position={[0, 2.2, 0]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
                      <div
                        className={`bg-white/95 backdrop-blur-xs px-2.5 py-0.5 rounded-full border font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1 ${highlight ? 'border-purple-500 ring-2 ring-purple-300 text-purple-900' : 'border-purple-200 text-purple-800'
                          }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                        <span>KCl Salt Bridge</span>
                      </div>
                    </Html>

                    {/* Moving Ion Particles */}
                    <instancedMesh ref={cationInstRef} args={[undefined, undefined, ionCount]}>
                      <sphereGeometry args={[1, 10, 10]} />
                      <meshStandardMaterial color="#C084FC" emissive="#A855F7" emissiveIntensity={isActive ? 1.0 : 0.4} />
                    </instancedMesh>
                    <instancedMesh ref={anionInstRef} args={[undefined, undefined, ionCount]}>
                      <sphereGeometry args={[1, 10, 10]} />
                      <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={isActive ? 1.0 : 0.4} />
                    </instancedMesh>
                  </group>
                  );
}

                  // ── 3D VOLTMETER ──────────────────────────────────────────────────────────────
                  function Voltmeter3D({
                    voltage,
                    highlight = false,
}: {
                    voltage: number;
                  highlight?: boolean;
}) {
  return (
                  <group position={[0, 0.52, 1.45]} rotation={[-0.45, 0, 0]} scale={[0.82, 0.82, 0.82]}>
                    <mesh castShadow receiveShadow>
                      <boxGeometry args={[1.5, 2.0, 0.45]} />
                      <meshStandardMaterial
                        color={highlight ? '#FCD34D' : '#EAB308'}
                        roughness={0.3}
                        metalness={0.1}
                      />
                    </mesh>

                    <mesh position={[0, 0.55, 0.23]}>
                      <boxGeometry args={[1.2, 0.65, 0.05]} />
                      <meshStandardMaterial color="#0F172A" roughness={0.2} />
                    </mesh>

                    <mesh position={[0, 0.55, 0.26]}>
                      <planeGeometry args={[1.1, 0.55]} />
                      <meshBasicMaterial color="#A3E635" />
                    </mesh>

                    <Html position={[0, 0.55, 0.27]} center distanceFactor={7.5} zIndexRange={[30, 0]}>
                      <div className="font-mono font-black text-slate-950 text-xs sm:text-[13px] tracking-wider bg-lime-400 px-1.5 py-0.5 rounded border border-lime-600 shadow-inner flex items-center gap-0.5 pointer-events-none">
                        <span>{voltage.toFixed(2)}</span>
                        <span className="text-[10px] font-bold text-slate-800">V</span>
                      </div>
                    </Html>

                    <mesh position={[0, -0.22, 0.25]} rotation={[0, 0, -0.4]}>
                      <cylinderGeometry args={[0.3, 0.32, 0.14, 28]} />
                      <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.2} />
                    </mesh>

                    <mesh position={[0, -0.1, 0.33]} rotation={[0, 0, -0.4]}>
                      <boxGeometry args={[0.04, 0.16, 0.02]} />
                      <meshBasicMaterial color="#EF4444" />
                    </mesh>

                    <mesh position={[-0.32, -0.75, 0.25]}>
                      <cylinderGeometry args={[0.07, 0.07, 0.1, 16]} />
                      <meshStandardMaterial color="#0F172A" roughness={0.2} />
                    </mesh>

                    <mesh position={[0.32, -0.75, 0.25]}>
                      <cylinderGeometry args={[0.07, 0.07, 0.1, 16]} />
                      <meshStandardMaterial color="#DC2626" roughness={0.2} />
                    </mesh>
                  </group>
                  );
}

                  // ── 3D WIRES & MOVING ELECTRON PARTICLES ───────────────────────────────────────
                  function ConnectingWires3D({
                    voltage,
                    electronFlow,
                    isActive,
                    highlight = false,
}: {
                    voltage: number;
                  electronFlow: 'zn_to_cu' | 'cu_to_zn';
                  isActive: boolean;
                  highlight?: boolean;
}) {
  const pointsLeft = useMemo(
    () => [
                  new THREE.Vector3(-2.4, 1.85, 0),
                  new THREE.Vector3(-2.0, 2.3, 0.5),
                  new THREE.Vector3(-1.1, 1.6, 1.2),
                  new THREE.Vector3(-0.32, 0.35, 1.4),
                  ],
                  []
                  );

                  const pointsRight = useMemo(
    () => [
                  new THREE.Vector3(2.4, 1.85, 0),
                  new THREE.Vector3(2.9, 1.8, 0.4),
                  new THREE.Vector3(3.55, 0.25, 0.85),
                  new THREE.Vector3(2.0, 0.55, 1.2),
                  new THREE.Vector3(0.32, 0.35, 1.4),
                  ],
                  []
                  );

  const curveLeft = useMemo(() => new THREE.CatmullRomCurve3(pointsLeft), [pointsLeft]);
  const curveRight = useMemo(() => new THREE.CatmullRomCurve3(pointsRight), [pointsRight]);

  const tubeGeoLeft = useMemo(() => new THREE.TubeGeometry(curveLeft, 32, 0.035, 12, false), [curveLeft]);
  const tubeGeoRight = useMemo(() => new THREE.TubeGeometry(curveRight, 40, 0.035, 12, false), [curveRight]);

                  const electronCount = 16;
                  const electronInstRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

                    const speed = isActive ? 0.45 : 0.18;

  useFrame((state) => {
    if (!electronInstRef.current) return;
                    const time = state.clock.getElapsedTime();

                    for (let i = 0; i < electronCount; i++) {
                      let progress = (time * speed + i / electronCount) % 1;
                    if (electronFlow === 'cu_to_zn') {
                      progress = 1 - progress;
      }

                    let pos: THREE.Vector3;
                    if (progress < 0.45) {
        const t = progress / 0.45;
                    pos = curveLeft.getPointAt(t);
      } else {
        const t = 1 - (progress - 0.45) / 0.55;
                    pos = curveRight.getPointAt(Math.max(0, Math.min(1, t)));
      }

                    dummy.position.copy(pos);
                    dummy.scale.setScalar((highlight ? 0.075 : 0.062) + Math.sin(time * 8 + i) * 0.014);
                    dummy.updateMatrix();
                    electronInstRef.current.setMatrixAt(i, dummy.matrix);
    }
                    electronInstRef.current.instanceMatrix.needsUpdate = true;
  });

                    return (
                    <group>
                      <mesh geometry={tubeGeoLeft}>
                        <meshStandardMaterial
                          color="#0F172A"
                          roughness={0.3}
                          metalness={0.1}
                          emissive={highlight ? '#38BDF8' : '#000000'}
                          emissiveIntensity={highlight ? 0.2 : 0}
                        />
                      </mesh>

                      <mesh geometry={tubeGeoRight}>
                        <meshStandardMaterial
                          color="#DC2626"
                          roughness={0.3}
                          metalness={0.1}
                          emissive={highlight ? '#F87171' : '#000000'}
                          emissiveIntensity={highlight ? 0.2 : 0}
                        />
                      </mesh>

                      <instancedMesh ref={electronInstRef} args={[undefined, undefined, electronCount]}>
                        <sphereGeometry args={[1, 12, 12]} />
                        <meshBasicMaterial
                          color={electronFlow === 'zn_to_cu' ? '#38BDF8' : '#EF4444'}
                          toneMapped={false}
                        />
                      </instancedMesh>
                    </group>
                    );
}

                    // ── 3D LIGHT BULB INDICATOR ──────────────────────────────────────────────────
                    function LightBulb3D({
                      position,
                      isActive,
                      highlight = false,
}: {
                      position: [number, number, number];
                    isActive: boolean;
                    highlight?: boolean;
}) {
  const intensity = isActive ? 2.2 : highlight ? 0.7 : 0.25;

                    return (
                    <group position={position}>
                      <Html position={[0.15, 0.62, 0]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
                        <div
                          className={`bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1 ${highlight ? 'border-amber-400 ring-2 ring-amber-300 text-amber-950' : 'border-amber-200 text-amber-800'
                            }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-amber-500 animate-ping' : 'bg-amber-500'}`} />
                          <span>Bulb Load</span>
                        </div>
                      </Html>

                      <mesh position={[0, -0.25, 0]}>
                        <cylinderGeometry args={[0.24, 0.28, 0.35, 20]} />
                        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
                      </mesh>

                      <mesh position={[0, 0.12, 0]}>
                        <sphereGeometry args={[0.34, 24, 24]} />
                        <meshPhysicalMaterial
                          color="#FBBF24"
                          emissive="#D97706"
                          emissiveIntensity={intensity}
                          transparent
                          opacity={0.85}
                          roughness={0.1}
                          transmission={0.75}
                        />
                      </mesh>

                      {isActive && <pointLight color="#F59E0B" intensity={intensity * 2.2} distance={5} />}
                      <mesh position={[0, 0.12, 0]}>
                        <sphereGeometry args={[0.09, 12, 12]} />
                        <meshBasicMaterial color={isActive ? '#FEF08A' : '#94A3B8'} />
                      </mesh>
                    </group>
                    );
}

                    // ── 3 DISTINCT PROGRESSIVE STAGES ─────────────────────────────────────────────
                    interface StageConfig {
                      id: number;
                    question: string;
                    stageTopic: string;
                    objective: string;
                    options: {
                      id: string;
                    label: string;
                    isCorrect: boolean;
  }[];
}

                    const STAGES: StageConfig[] = [
                    {
                      id: 1,
                    question: 'Assign the electrode roles and choose the external wire electron flow:',
                    stageTopic: 'Electrodes & Wire',
                    objective: 'Anode & Cathode e⁻ Flow',
                    options: [
                    {id: 'opt1', label: 'Zn Anode (-) → Cu Cathode (+)', isCorrect: true },
                    {id: 'opt2', label: 'Cu Anode (-) → Zn Cathode (+)', isCorrect: false },
                    ],
  },
                    {
                      id: 2,
                    question: 'Direct the counter-ion migration through the salt bridge to prevent charge choke:',
                    stageTopic: 'Salt Bridge',
                    objective: 'Internal Ion Migration',
                    options: [
                    {id: 'opt1', label: 'Cl⁻ → Zn²⁺ | K⁺ → Cu²⁺', isCorrect: true },
                    {id: 'opt2', label: 'K⁺ → Zn²⁺ | Cl⁻ → Cu²⁺', isCorrect: false },
                    ],
  },
                    {
                      id: 3,
                    question: 'Connect the complete circuit. Compare electron flow vs. conventional current:',
                    stageTopic: 'Full Circuit Flow',
                    objective: 'Current vs. e⁻ Direction',
                    options: [
                    {id: 'opt1', label: 'Current: Cu → Zn  |  e⁻: Zn → Cu', isCorrect: true },
                    {id: 'opt2', label: 'Current: Zn → Cu  |  e⁻: Cu → Zn', isCorrect: false },
                    ],
  },
];

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function ElectronIonFlowLevel1GamePage({
  difficulty = 'level1',
  onExit,
}: {
  difficulty?: string;
  onExit?: () => void;
}) {
  const [introStep, setIntroStep] = useState<'mission' | 'instructions' | 'playing'>('mission');
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const currentStage = STAGES[currentStageIdx];

  const [selectedOptionId, setSelectedOptionId] = useState<string>(currentStage.options[0].id);
  const [submitResult, setSubmitResult] = useState<{
    isCorrect: boolean;
    message: string;
  } | null>(null);

  const [cellActivated, setCellActivated] = useState(false);
  const [meterVoltage, setMeterVoltage] = useState(1.10);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);

                      // Dynamic particle behavior per stage
                      const electronFlow: 'zn_to_cu' | 'cu_to_zn' =
                      (currentStage.id === 1 && selectedOptionId === 'opt2') ||
                      (currentStage.id === 3 && selectedOptionId === 'opt2')
                      ? 'cu_to_zn'
                      : 'zn_to_cu';

                      const saltBridgeFlow: 'cl_to_zn' | 'k_to_zn' =
                      currentStage.id === 2 && selectedOptionId === 'opt2' ? 'k_to_zn' : 'cl_to_zn';

                      // Dynamic role tags in Stage 1
                      const znRoleLabel =
                      currentStage.id === 1 && selectedOptionId === 'opt2'
                      ? 'Cathode (Zn) ❌'
                      : 'Anode (Zn, -)';

                      const cuRoleLabel =
                      currentStage.id === 1 && selectedOptionId === 'opt2'
                      ? 'Anode (Cu) ❌'
                      : 'Cathode (Cu, +)';

  const handleStageSelect = (idx: number) => {
                        setCurrentStageIdx(idx);
                      setSelectedOptionId(STAGES[idx].options[0].id);
                      setSubmitResult(null);
                      setCellActivated(false);
                      setShowSuccessModal(false);
  };

  const handleSubmit = () => {
    const selected = currentStage.options.find((o) => o.id === selectedOptionId);
                      if (selected?.isCorrect) {
                        setCellActivated(true);
                      setMeterVoltage(1.10);
                      let successMsg = '';
                      if (currentStage.id === 1) {
                        successMsg = 'Correct! Zinc undergoes oxidation (Anode) and pushes electrons toward Copper (Cathode).';
      } else if (currentStage.id === 2) {
                        successMsg = 'Correct! Cl⁻ anions balance Zn²⁺ accumulation at Anode; K⁺ cations replace Cu²⁺ lost at Cathode.';
      } else {
                        successMsg = 'Correct! By definition, conventional current flows from Cathode to Anode, opposite to electrons!';
      }

                      setSubmitResult({
                        isCorrect: true,
                      message: successMsg,
      });
                      setShowSuccessModal(true);
    } else {
                        setCellActivated(false);
                      setMeterVoltage(0.00);
                      let hintMsg = '';
                      if (currentStage.id === 1) {
                        hintMsg = 'Remember AN OX (Anode = Oxidation) and electrons flow Anode → Cathode!';
      } else if (currentStage.id === 2) {
                        hintMsg = 'Remember the rule: Anions to Anode (A to A), Cations to Cathode (C to C)!';
      } else {
                        hintMsg = 'Conventional current was historically defined as the movement of positive charge (opposite to e⁻)!';
      }

                      setSubmitResult({
                        isCorrect: false,
                      message: `Incorrect choice. Hint: ${hintMsg}`,
      });
    }
  };

  const handleExit = () => {
    if (onExit) {
                        onExit();
    } else {
                        exitSimulation();
    }
  };

                      return (
                      <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans flex flex-col">
                        {/* ══════════════════════════════════════════════════════════════════
          SCREEN 1: MISSION SCREEN (Question Stated in Mission Headline)
          ══════════════════════════════════════════════════════════════════ */}
                        {introStep === 'mission' && (
                          <div className="absolute inset-0 z-50 flex flex-col justify-between p-4 sm:p-5 bg-white/98 backdrop-blur-md overflow-y-auto">
                            <div className="w-full flex items-center justify-between z-10 shrink-0">
                              <button
                                type="button"
                                onClick={handleExit}
                                className="flex items-center gap-1 px-4 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-900 text-white border border-slate-700 shadow-md transition-all cursor-pointer active:scale-95"
                                title="Exit Simulation"
                              >
                                <ChevronLeft className="w-4 h-4 text-slate-300 shrink-0" />
                                <span>EXIT</span>
                              </button>
                            </div>

                            <div className="max-w-2xl mx-auto my-auto text-center space-y-4 z-10 px-2 sm:px-4 py-2 animate-in fade-in duration-200">
                              <div className="text-[#2563EB] text-[10px] sm:text-xs font-mono font-bold tracking-[0.25em] uppercase">
                                MODULE 4 &bull; ELECTROCHEMISTRY &bull; STAGE {currentStage.id}/3
                              </div>

                              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1E293B] tracking-tight leading-snug">
                                <span className="text-[#2563EB]">MISSION:</span> {currentStage.question}
                              </h1>

                              <div className="pt-2">
                                <button
                                  type="button"
                                  onClick={() => setIntroStep('instructions')}
                                  className="px-8 py-2.5 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 mx-auto cursor-pointer transition-all transform hover:scale-105 active:scale-95"
                                >
                                  <span>NEXT</span>
                                  <ChevronRight className="w-4 h-4 text-sky-200" />
                                </button>
                              </div>
                            </div>

                            <div className="text-center text-[11px] text-slate-400 font-medium shrink-0">
                              Click NEXT to view instructions
                            </div>
                          </div>
                        )}

                        {/* ══════════════════════════════════════════════════════════════════
          SCREEN 2: INSTRUCTIONS SCREEN (Module 11 3-Card Landscape Grid)
          ══════════════════════════════════════════════════════════════════ */}
                        {introStep === 'instructions' && (
                          <div className="absolute inset-0 z-50 flex flex-col justify-between p-3 sm:p-4 bg-white/98 backdrop-blur-md overflow-y-auto">
                            <div className="w-full flex items-center justify-between z-10 shrink-0">
                              <button
                                type="button"
                                onClick={handleExit}
                                className="flex items-center gap-1 px-4 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-900 text-white border border-slate-700 shadow-md transition-all cursor-pointer active:scale-95"
                                title="Exit Simulation"
                              >
                                <ChevronLeft className="w-4 h-4 text-slate-300 shrink-0" />
                                <span>EXIT</span>
                              </button>
                            </div>

                            <div className="max-w-4xl mx-auto my-auto flex flex-col justify-between z-10 px-2 sm:px-3 py-1 w-full animate-in fade-in duration-200 flex-1">
                              <div className="text-center pt-0.5 pb-1 sm:pb-2">
                                <h2 className="text-[#1E293B] text-xs sm:text-sm md:text-base font-black tracking-wide uppercase">
                                  INSTRUCTIONS TO PLAY
                                </h2>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 landscape:grid-cols-3 gap-2.5 sm:gap-3.5 w-full mx-auto my-auto items-stretch">
                                {/* Card 1 */}
                                <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                                        1
                                      </div>
                                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                                        AN OX Rule
                                      </h3>
                                    </div>
                                    <div className="mt-1">
                                      <span className="inline-block px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold text-[9px] tracking-wide">
                                        Anode &bull; Oxidation
                                      </span>
                                    </div>
                                    <p className="text-slate-600 font-medium text-[10.5px] sm:text-[11px] leading-tight mt-1.5">
                                      <strong>Anode is Oxidation</strong>. Zinc loses electrons and sends them into the wire toward Copper.
                                    </p>
                                  </div>
                                  <div className="mt-2 p-2 rounded-xl bg-slate-50 border border-slate-200 text-center font-mono text-[10px] font-bold text-slate-800">
                                    Zn(s) &rarr; Zn²⁺(aq) + 2e⁻
                                  </div>
                                </div>

                                {/* Card 2 */}
                                <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                                        2
                                      </div>
                                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                                        RED CAT Rule
                                      </h3>
                                    </div>
                                    <div className="mt-1">
                                      <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[9px] tracking-wide">
                                        Cathode &bull; Reduction
                                      </span>
                                    </div>
                                    <p className="text-slate-600 font-medium text-[10.5px] sm:text-[11px] leading-tight mt-1.5">
                                      <strong>Reduction is Cathode</strong>. Cu²⁺ ions in the blue solution accept incoming electrons.
                                    </p>
                                  </div>
                                  <div className="mt-2 p-2 rounded-xl bg-amber-50/70 border border-amber-200 text-center font-mono text-[10px] font-bold text-amber-900">
                                    Cu²⁺(aq) + 2e⁻ &rarr; Cu(s)
                                  </div>
                                </div>

                                {/* Card 3 */}
                                <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                                        3
                                      </div>
                                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                                        A-to-A &amp; C-to-C
                                      </h3>
                                    </div>
                                    <div className="mt-1">
                                      <span className="inline-block px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold text-[9px] tracking-wide">
                                        Salt Bridge Ions
                                      </span>
                                    </div>
                                    <p className="text-slate-600 font-medium text-[10.5px] sm:text-[11px] leading-tight mt-1.5">
                                      <strong>Anions to Anode (Cl⁻ &rarr; Zn)</strong> and <strong>Cations to Cathode (K⁺ &rarr; Cu)</strong> keep solutions neutral.
                                    </p>
                                  </div>
                                  <div className="mt-2 p-2 rounded-xl bg-purple-50/70 border border-purple-200 text-center font-mono text-[10px] font-bold text-purple-900">
                                    Cl⁻ &rarr; Zn²⁺ | K⁺ &rarr; SO₄²⁻
                                  </div>
                                </div>
                              </div>

                              <div className="pt-2 pb-0.5 flex items-center justify-center gap-3 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setIntroStep('mission')}
                                  className="w-28 sm:w-32 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-white shadow-sm transition-all cursor-pointer active:scale-95 text-center flex items-center justify-center gap-1"
                                >
                                  <span>BACK</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setIntroStep('playing')}
                                  className="w-28 sm:w-32 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 transition-all cursor-pointer transform hover:scale-105 active:scale-95 text-center flex items-center justify-center gap-1.5"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  <span>PLAY</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ══════════════════════════════════════════════════════════════════
          SCREEN 3: 3D PLAYGROUND
          ══════════════════════════════════════════════════════════════════ */}
                        <div className="flex-1 w-full h-full relative overflow-hidden flex flex-col">
                          {/* Top Minimal HUD (Clean & Informative without spoiling answer) */}
                          <header className="absolute top-0 left-0 right-0 p-3 sm:p-4 z-20 flex items-center justify-between pointer-events-none gap-2">
                            <button
                              type="button"
                              onClick={handleExit}
                              className="pointer-events-auto flex items-center gap-1 px-4 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-900 text-white border border-slate-700 shadow-md transition-all cursor-pointer active:scale-95"
                              title="Exit Simulation"
                            >
                              <ChevronLeft className="w-4 h-4 text-slate-300 shrink-0" />
                              <span>EXIT</span>
                            </button>

                            {/* Minimal Single-Line Central Target HUD */}
                            <div className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-sm font-mono text-[11px] select-none pointer-events-auto flex items-center gap-2 whitespace-nowrap">
                              <span className="font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200/80">
                                STAGE {currentStage.id}/3
                              </span>
                              <span className="text-slate-600 font-bold">
                                {currentStage.stageTopic}
                              </span>
                              <span className="text-slate-300">&bull;</span>
                              <span className="text-sky-800 font-extrabold">
                                Target: {currentStage.objective}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setShowExplanationModal(true)}
                              className="pointer-events-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer active:scale-95"
                              title="Explanation"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-white shrink-0" />
                              <span>EXPLANATION</span>
                            </button>
                          </header>

                          {/* 3D WebGL Canvas */}
                          <div className="w-full h-full flex-1">
                            <Canvas
                              shadows
                              camera={{ position: [0, 3.8, 8.8], fov: 38 }}
                              gl={{ antialias: true, alpha: false }}
                              className="w-full h-full touch-none"
                            >
                              <color attach="background" args={['#F8FAFC']} />
                              <ambientLight intensity={1.4} />
                              <directionalLight position={[6, 9, 6]} intensity={1.3} castShadow />
                              <directionalLight position={[-6, -4, -4]} intensity={0.4} />

                              {/* Responsive Camera */}
                              <DynamicCellCamera />

                              {/* Bench Surface */}
                              <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                                <planeGeometry args={[22, 12]} />
                                <meshStandardMaterial color="#FFFFFF" roughness={0.3} metalness={0.05} />
                              </mesh>
                              <gridHelper args={[20, 40, '#E2E8F0', '#F1F5F9']} position={[0, -0.04, 0]} />

                              {/* Left Beaker: Zinc Anode Half-Cell */}
                              <Beaker3D
                                position={[-2.2, 0, 0]}
                                liquidColor="#94A3B8"
                                liquidOpacity={0.65}
                                solutionFormula="ZnSO₄(aq)"
                                concentrationM={1.00}
                                highlight={currentStage.id === 1}
                              />
                              <ZincElectrode3D
                                assignedRole={znRoleLabel}
                                highlight={currentStage.id === 1}
                              />

                              {/* Right Beaker: Copper Cathode Half-Cell */}
                              <Beaker3D
                                position={[2.2, 0, 0]}
                                liquidColor="#0284C7"
                                liquidOpacity={0.65}
                                solutionFormula="CuSO₄(aq)"
                                concentrationM={1.00}
                                highlight={currentStage.id === 1}
                              />
                              <CopperElectrode3D
                                assignedRole={cuRoleLabel}
                                highlight={currentStage.id === 1}
                              />

                              {/* Salt Bridge with K+ & Cl- ions (Highlighted in Stage 2) */}
                              <SaltBridge3D
                                ionFlow={saltBridgeFlow}
                                isActive={cellActivated}
                                highlight={currentStage.id === 2}
                              />

                              {/* Voltmeter / Multimeter */}
                              <Voltmeter3D
                                voltage={meterVoltage}
                                highlight={currentStage.id === 3}
                              />

                              {/* Connecting Wires & Moving Electrons (Highlighted in Stage 1 & 3) */}
                              <ConnectingWires3D
                                voltage={meterVoltage}
                                electronFlow={electronFlow}
                                isActive={cellActivated}
                                highlight={currentStage.id === 1 || currentStage.id === 3}
                              />

                              {/* Light Bulb Circuit Load (Highlighted in Stage 3) */}
                              <LightBulb3D
                                position={[3.55, 0.35, 0.85]}
                                isActive={cellActivated}
                                highlight={currentStage.id === 3}
                              />

                              <OrbitControls
                                enablePan={false}
                                minDistance={4.8}
                                maxDistance={12}
                                maxPolarAngle={Math.PI / 2.05}
                                minPolarAngle={Math.PI / 4.5}
                              />
                            </Canvas>
                          </div>

                          {/* Bottom Minimalist Floating Dock - Slim Low-Profile Pill */}
                          <footer className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex flex-col items-center gap-1.5 w-auto max-w-[94vw]">
                            {submitResult && !submitResult.isCorrect && (
                              <div className="bg-rose-600 text-white font-bold text-[11px] px-3.5 py-1 rounded-full shadow-lg border border-rose-400 flex items-center justify-center gap-1.5 animate-bounce mx-auto">
                                <span>⚠️</span>
                                <span>{submitResult.message}</span>
                              </div>
                            )}

                            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-lg rounded-full px-2 sm:px-2.5 py-1.5 flex flex-row items-center gap-1.5 sm:gap-2">
                              {/* Simple Option Pills */}
                              <div className="flex items-center gap-1.5">
                                {currentStage.options.map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedOptionId(opt.id);
                                      setSubmitResult(null);
                                    }}
                                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap border ${selectedOptionId === opt.id
                                        ? 'bg-sky-500 text-white border-sky-600 shadow-xs'
                                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                      }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>

                              {/* Submit Button */}
                              <button
                                type="button"
                                onClick={handleSubmit}
                                className="px-4 py-1.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] active:scale-95 text-white font-extrabold text-[11px] uppercase tracking-wider shadow-sm transition-all cursor-pointer shrink-0"
                              >
                                Submit
                              </button>
                            </div>
                          </footer>
                        </div>

                        {/* ── SUCCESS MODAL POPUP ────────────────────────────────────────────── */}
                        {showSuccessModal && (
                          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in">
                            <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl border border-emerald-200 text-center space-y-4">
                              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                                <CheckCircle2 className="w-7 h-7" />
                              </div>

                              <div>
                                <h3 className="text-lg font-extrabold text-slate-900">
                                  Stage {currentStage.id} Solved!
                                </h3>
                                <p className="text-slate-600 text-xs sm:text-sm mt-1 leading-relaxed">
                                  {submitResult?.message}
                                </p>
                              </div>

                              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 text-left font-mono text-xs space-y-1">
                                <div className="text-slate-500 font-bold uppercase text-[10px]">
                                  {currentStage.id === 1
                                    ? 'Electrode & External Wire Rule'
                                    : currentStage.id === 2
                                      ? 'Salt Bridge Neutrality Rule'
                                      : 'Current vs. Electron Direction Rule'}
                                </div>
                                <div className="font-extrabold text-slate-900">
                                  {currentStage.id === 1
                                    ? 'e⁻ moves from Zn (Anode) → Cu (Cathode)'
                                    : currentStage.id === 2
                                      ? 'Cl⁻ → ZnSO₄ (Anode)  |  K⁺ → CuSO₄ (Cathode)'
                                      : 'Electrons: Zn → Cu  |  Conventional Current: Cu → Zn'}
                                </div>
                                <div className="text-emerald-700 font-bold pt-1">
                                  Standard Potential = 1.10 V &bull; Circuit Fully Active
                                </div>
                              </div>

                              <div className="flex items-center justify-center gap-3 pt-2">
                                {currentStageIdx < STAGES.length - 1 ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleStageSelect(currentStageIdx + 1);
                                    }}
                                    className="flex items-center gap-1.5 px-6 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer active:scale-95"
                                  >
                                    <span>Next Stage &gt;</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleStageSelect(0);
                                    }}
                                    className="flex items-center gap-1.5 px-6 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer active:scale-95"
                                  >
                                    <span>Replay Lab ↺</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowSuccessModal(false);
                                    setShowExplanationModal(true);
                                  }}
                                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer active:scale-95"
                                >
                                  <BookOpen className="w-3.5 h-3.5 text-white" />
                                  <span>Explanation</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ── FULL-SCREEN EXPLANATION MODAL (Topic 1 Clean Light Theme Template) ── */}
                        {showExplanationModal && (
                          <div className="absolute inset-0 z-50 flex flex-col justify-between bg-white overflow-hidden animate-in fade-in duration-200">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white/95 backdrop-blur-md shrink-0">
                              <div>
                                <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                                  Anode, Cathode &amp; Electron/Ion Flow
                                </h2>
                                <p className="text-[11px] text-slate-500 font-medium">
                                  Topic 02: Electrochemistry &bull; Stage {currentStage.id} of 3: {currentStage.stageTopic}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setShowExplanationModal(false)}
                                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs transition-all cursor-pointer active:scale-95 border border-slate-300"
                              >
                                <X className="w-4 h-4 text-slate-600" />
                                <span>Close</span>
                              </button>
                            </div>

                            {/* Modal Body Content */}
                            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-4xl mx-auto w-full text-left">
                              {/* 1. How Does Current Flow Through the Galvanic Cell? */}
                              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
                                <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                                    1
                                  </span>
                                  <span>The Two-Way Nature of Electrochemical Circuits</span>
                                </h3>
                                <p className="text-slate-600">
                                  A battery cannot produce continuous electrical current with wires alone. Electricity requires a <strong>closed circuit</strong> comprising two distinct transport pathways:
                                </p>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                                  {/* Anode Half-Cell */}
                                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="font-black text-slate-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
                                        Left Beaker: Anode (&minus;)
                                      </span>
                                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                        Oxidation
                                      </span>
                                    </div>
                                    <div className="font-mono text-xs font-bold text-slate-900 bg-slate-50 p-2 rounded border border-slate-200">
                                      Zn(s) &rarr; Zn²⁺(aq) + 2e⁻
                                    </div>
                                    <p className="text-[11.5px] text-slate-600 leading-normal">
                                      Zinc atoms shed 2 electrons into the metal strip and dissolve into solution as Zn²⁺ ions. This electron generation makes the Anode <strong>negatively charged</strong>.
                                    </p>
                                  </div>

                                  {/* Cathode Half-Cell */}
                                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="font-black text-amber-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
                                        Right Beaker: Cathode (+)
                                      </span>
                                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                        Reduction
                                      </span>
                                    </div>
                                    <div className="font-mono text-xs font-bold text-amber-900 bg-amber-50/50 p-2 rounded border border-amber-200">
                                      Cu²⁺(aq) + 2e⁻ &rarr; Cu(s)
                                    </div>
                                    <p className="text-[11.5px] text-slate-600 leading-normal">
                                      Copper(II) ions in the blue solution accept incoming electrons from the wire and deposit as reddish solid copper metal on the rod.
                                    </p>
                                  </div>
                                </div>

                                {/* Net Reaction & Flow */}
                                <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-xl space-y-1.5 text-xs text-sky-950">
                                  <div className="font-extrabold flex items-center justify-between">
                                    <span>Net Overall Redox Reaction:</span>
                                    <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-sky-300">
                                      Zn(s) + Cu²⁺(aq) &rarr; Zn²⁺(aq) + Cu(s)
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11.5px]">
                                    <div>
                                      <strong>• Electron Flow:</strong> In the wire, electrons travel from <strong>Zinc (Anode) &rarr; Copper (Cathode)</strong>.
                                    </div>
                                    <div>
                                      <strong>• Conventional Current:</strong> By definition, positive current flows the opposite way: <strong>Cathode &rarr; Anode</strong>.
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* 2. Why Do We Need the Salt Bridge (KCl)? */}
                              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-xs">
                                <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                                    2
                                  </span>
                                  <span>Why Do We Need the Salt Bridge (KCl)?</span>
                                </h3>
                                <p className="text-slate-600 text-xs sm:text-sm">
                                  Without the salt bridge, positive Zn²⁺ ions would quickly accumulate around the anode and negative SO₄²⁻ ions would accumulate around the cathode, creating an opposing electrostatic field (Back-EMF) that halts electron flow within milliseconds.
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                                    <div className="font-bold text-slate-900">1. Completes Circuit</div>
                                    <div className="text-slate-600 text-[11.5px]">
                                      Allows internal ionic conduction between the two half-cells without mixing the bulk solutions.
                                    </div>
                                  </div>
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                                    <div className="font-bold text-purple-900">2. Electrical Neutrality</div>
                                    <div className="text-slate-600 text-[11.5px]">
                                      <strong>Cl⁻ ions</strong> migrate to the Zn beaker, while <strong>K⁺ ions</strong> migrate to the Cu beaker to neutralize charges.
                                    </div>
                                  </div>
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                                    <div className="font-bold text-slate-900">3. Eliminates Junction Potential</div>
                                    <div className="text-slate-600 text-[11.5px]">
                                      K⁺ and Cl⁻ have nearly identical ionic mobilities, eliminating liquid junction voltage.
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* 3. Calculating Standard Cell Potential (E°cell = 1.10 V) */}
                              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
                                <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                                    3
                                  </span>
                                  <span>Calculating Standard Cell Potential (E°cell = 1.10 V)</span>
                                </h3>
                                <p className="text-slate-600 text-xs sm:text-sm">
                                  Standard reduction potentials ($E^\circ$) determine which metal undergoes oxidation and which undergoes reduction.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                                    <span className="font-mono text-[10px] font-bold text-slate-500 uppercase">
                                      Standard Reduction Values
                                    </span>
                                    <div className="font-mono text-xs space-y-1">
                                      <div className="text-amber-800 font-bold">E°(Cu²⁺/Cu) = +0.34 V (Cathode)</div>
                                      <div className="text-slate-700 font-bold">E°(Zn²⁺/Zn) = &minus;0.76 V (Anode)</div>
                                    </div>
                                  </div>

                                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                                    <span className="font-mono text-[10px] font-bold text-slate-500 uppercase">
                                      Cell Potential Formula &amp; Result
                                    </span>
                                    <div className="font-mono text-xs font-black text-slate-900">
                                      E°cell = E°(cathode) &minus; E°(anode)
                                    </div>
                                    <div className="font-mono text-xs font-extrabold text-emerald-700">
                                      E°cell = (+0.34 V) &minus; (&minus;0.76 V) = +1.10 V
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* 4. Detailed Solution for Stage {currentStage.id} */}
                              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
                                <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                                    4
                                  </span>
                                  <span>Detailed Solution for Stage {currentStage.id}: {currentStage.stageTopic}</span>
                                </h3>
                                <p className="text-slate-600 text-xs sm:text-sm">
                                  Target: <strong>{currentStage.objective}</strong> &bull; {currentStage.question}
                                </p>

                                {currentStage.id === 1 && (
                                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 sm:p-4 space-y-2.5 text-xs text-emerald-950 font-sans">
                                    <div className="font-bold text-slate-900 text-xs sm:text-sm flex items-center justify-between">
                                      <span>Stage 1 Challenge: Assigning Electrode Roles &amp; Wire Flow</span>
                                      <span className="font-mono text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                                        Stage 1 of 3
                                      </span>
                                    </div>

                                    <div className="space-y-2 text-slate-700 leading-relaxed font-sans">
                                      <div className="bg-white p-2.5 rounded-lg border border-emerald-200/80 space-y-1">
                                        <strong className="text-slate-900">1. Compare Standard Reduction Potentials:</strong>
                                        <div className="font-mono text-xs text-emerald-900 font-bold">
                                          E°(Zn²⁺/Zn) = &minus;0.76 V &lt; E°(Cu²⁺/Cu) = +0.34 V
                                        </div>
                                        <p className="text-[11.5px] text-slate-600">
                                          The species with the more negative reduction potential oxidizes more readily. Zinc is a stronger reducing agent than copper, so zinc atoms shed electrons: <span className="font-mono font-bold text-slate-800">Zn(s) &rarr; Zn²⁺(aq) + 2e⁻</span>. Zinc must be the <strong>Anode</strong>.
                                        </p>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-lg border border-emerald-200/80 space-y-1">
                                        <strong className="text-slate-900">2. Determine External Wire Flow:</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          Electrons generated at the Zinc anode enter the external wire and travel toward the Copper cathode, where Cu²⁺ cations consume them: <span className="font-mono font-bold text-slate-800">Cu²⁺(aq) + 2e⁻ &rarr; Cu(s)</span>.
                                        </p>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-lg border border-emerald-200/80 space-y-1">
                                        <strong className="text-slate-900">3. Electrode Polarity:</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          Because electrons are produced at the Zinc rod, it has an excess of negative charge &rarr; <strong>Zinc is Negative (&minus;)</strong>. Because electrons are pulled toward Copper, it acts as the <strong>Positive (+) Cathode</strong>.
                                        </p>
                                      </div>

                                      <div className="p-2.5 rounded-lg bg-emerald-100/70 border border-emerald-300 text-emerald-950 font-bold text-xs flex items-center justify-between">
                                        <span>&rArr; Correct Choice:</span>
                                        <span className="font-mono text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
                                          Zn Anode (&minus;) &rarr; Cu Cathode (+)
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {currentStage.id === 2 && (
                                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5 sm:p-4 space-y-2.5 text-xs text-purple-950 font-sans">
                                    <div className="font-bold text-slate-900 text-xs sm:text-sm flex items-center justify-between">
                                      <span>Stage 2 Challenge: Directing Salt Bridge Counter-Ion Migration</span>
                                      <span className="font-mono text-[10px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-bold">
                                        Stage 2 of 3
                                      </span>
                                    </div>

                                    <div className="space-y-2 text-slate-700 leading-relaxed font-sans">
                                      <div className="bg-white p-2.5 rounded-lg border border-purple-200/80 space-y-1">
                                        <strong className="text-slate-900">1. Anode Solution Charge Buildup:</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          Zinc oxidation continuously releases positive Zn²⁺ cations into the left beaker. Without intervention, positive charge builds up and pulls departing electrons backward.
                                        </p>
                                        <div className="font-mono text-xs text-purple-900 font-bold">
                                          Chloride anions (Cl⁻) migrate from the bridge &rarr; Zn²⁺ beaker to neutralize positive excess.
                                        </div>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-lg border border-purple-200/80 space-y-1">
                                        <strong className="text-slate-900">2. Cathode Solution Charge Buildup:</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          Cu²⁺ cations plate onto the cathode, leaving stranded negative sulfate anions (SO₄²⁻) in the right beaker. This negative field would repel incoming electrons.
                                        </p>
                                        <div className="font-mono text-xs text-purple-900 font-bold">
                                          Potassium cations (K⁺) migrate from the bridge &rarr; Cu²⁺ beaker to balance sulfate anions.
                                        </div>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-lg border border-purple-200/80 space-y-1">
                                        <strong className="text-slate-900">3. Universal Rule of Thumb:</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          <strong>A-to-A:</strong> <strong>A</strong>nions always migrate to the <strong>A</strong>node. <br />
                                          <strong>C-to-C:</strong> <strong>C</strong>ations always migrate to the <strong>C</strong>athode.
                                        </p>
                                      </div>

                                      <div className="p-2.5 rounded-lg bg-purple-100/70 border border-purple-300 text-purple-950 font-bold text-xs flex items-center justify-between">
                                        <span>&rArr; Correct Choice:</span>
                                        <span className="font-mono text-purple-900 bg-white px-2 py-0.5 rounded border border-purple-300">
                                          Cl⁻ &rarr; Zn²⁺ | K⁺ &rarr; Cu²⁺
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {currentStage.id === 3 && (
                                  <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 sm:p-4 space-y-2.5 text-xs text-sky-950 font-sans">
                                    <div className="font-bold text-slate-900 text-xs sm:text-sm flex items-center justify-between">
                                      <span>Stage 3 Challenge: Full Circuit &amp; Current Conventions</span>
                                      <span className="font-mono text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-bold">
                                        Stage 3 of 3
                                      </span>
                                    </div>

                                    <div className="space-y-2 text-slate-700 leading-relaxed font-sans">
                                      <div className="bg-white p-2.5 rounded-lg border border-sky-200/80 space-y-1">
                                        <strong className="text-slate-900">1. Electron Drift Direction (Physical Reality):</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          Negatively charged electrons physically flow through the external copper wire from the electron-rich <strong>Zinc Anode (&minus;) &rarr; Copper Cathode (+)</strong>.
                                        </p>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-lg border border-sky-200/80 space-y-1">
                                        <strong className="text-slate-900">2. Conventional Current Direction (Historical Definition):</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          In physics and engineering, conventional current ($I$) was defined before the discovery of electrons as the flow of hypothetical positive charge from positive to negative. Therefore, conventional current flows in the exact opposite direction: <strong>Copper Cathode (+) &rarr; Zinc Anode (&minus;)</strong>.
                                        </p>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-lg border border-sky-200/80 space-y-1">
                                        <strong className="text-slate-900">3. Closed Circuit Continuity:</strong>
                                        <p className="text-[11.5px] text-slate-600">
                                          The cell forms a closed loop: wire conduction carries electrons, while the salt bridge carries counter-ions. This preserves neutrality and sustains a continuous 1.10 V output to power the bulb.
                                        </p>
                                      </div>

                                      <div className="p-2.5 rounded-lg bg-sky-100/70 border border-sky-300 text-sky-950 font-bold text-xs flex items-center justify-between">
                                        <span>&rArr; Correct Choice:</span>
                                        <span className="font-mono text-sky-900 bg-white px-2 py-0.5 rounded border border-sky-300">
                                          Current: Cu &rarr; Zn  |  e⁻: Zn &rarr; Cu
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* 5. Memory Hook & Summary for Exams */}
                              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-2 text-xs text-amber-950 shadow-xs">
                                <h4 className="font-black text-amber-900 text-sm uppercase tracking-wide flex items-center gap-1.5">
                                  <span>💡</span>
                                  <span>Key Exam Mnemonics &amp; Rules</span>
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] leading-relaxed pt-1">
                                  <div>
                                    <strong>&bull; AN OX:</strong> <strong>An</strong>ode is always <strong>Ox</strong>idation.
                                  </div>
                                  <div>
                                    <strong>&bull; RED CAT:</strong> <strong>Red</strong>uction is always <strong>Cat</strong>hode.
                                  </div>
                                  <div>
                                    <strong>&bull; LOAN:</strong> <strong>L</strong>eft, <strong>O</strong>xidation, <strong>A</strong>node, <strong>N</strong>egative.
                                  </div>
                                  <div>
                                    <strong>&bull; A-to-A:</strong> <strong>A</strong>nions migrate to the <strong>A</strong>node.
                                  </div>
                                  <div>
                                    <strong>&bull; C-to-C:</strong> <strong>C</strong>ations migrate to the <strong>C</strong>athode.
                                  </div>
                                  <div>
                                    <strong>&bull; OIL RIG:</strong> <strong>O</strong>xidation <strong>I</strong>s <strong>L</strong>oss, <strong>R</strong>eduction <strong>I</strong>s <strong>G</strong>ain of electrons.
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      );
}
