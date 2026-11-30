'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  BookOpen,
  X,
  CheckCircle2,
  Plus,
  Minus,
} from 'lucide-react';
import { exitSimulation } from '@/lib/mobileBridge';

// ── RESPONSIVE CAMERA FOR MOBILE LANDSCAPE & DESKTOP ─────────────────────────
function DaniellCellCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 1.2) {
      // Portrait / square
      camera.position.set(0, 4.2, 11.2);
    } else if (size.height < 500) {
      // Mobile landscape (short height)
      camera.position.set(0, 3.6, 9.6);
    } else {
      // Desktop / tablet
      camera.position.set(0, 3.8, 8.8);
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
}: {
  position: [number, number, number];
  liquidColor: string;
  liquidOpacity?: number;
  solutionFormula: string;
  concentrationM?: number;
}) {
  return (
    <group position={position}>
      {/* Outer Glass Beaker Cylinder */}
      <mesh position={[0, 0.9, 0]} renderOrder={2}>
        <cylinderGeometry args={[1.2, 1.18, 1.8, 36, 1, true]} />
        <meshPhysicalMaterial
          color="#FFFFFF"
          transparent
          opacity={0.24}
          roughness={0.05}
          metalness={0.05}
          transmission={0.92}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Beaker Glass Base */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.18, 36]} />
        <meshStandardMaterial color="#CBD5E1" transparent opacity={0.55} roughness={0.1} />
      </mesh>

      {/* Glass Rim Top Ring */}
      <mesh position={[0, 1.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.2, 0.035, 16, 40]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.1} />
      </mesh>

      {/* Aqueous Electrolyte Solution Volume */}
      <mesh position={[0, 0.75, 0]} renderOrder={1}>
        <cylinderGeometry args={[1.16, 1.15, 1.45, 36]} />
        <meshStandardMaterial
          color={liquidColor}
          roughness={0.18}
          metalness={0.08}
          transparent
          opacity={liquidOpacity}
        />
      </mesh>

      {/* Solution Meniscus */}
      <mesh position={[0, 1.47, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <circleGeometry args={[1.15, 36]} />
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

      {/* Liquid Name & Concentration Pill on Glass Front */}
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
function ZincElectrode3D() {
  return (
    <group position={[-2.4, 0.95, 0]} rotation={[0.1, 0.05, 0.25]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.9, 0.08]} />
        <meshStandardMaterial
          color="#D1D5DB"
          metalness={0.88}
          roughness={0.22}
          envMapIntensity={1.2}
        />
      </mesh>

      <Html position={[-0.65, 1.15, 0]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
        <div className="bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border border-slate-300 text-slate-800 font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          <span>Anode (Zn)</span>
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
function CopperElectrode3D() {
  return (
    <group position={[2.4, 0.95, 0]} rotation={[-0.1, -0.05, -0.25]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.9, 0.08]} />
        <meshStandardMaterial
          color="#EA580C"
          metalness={0.92}
          roughness={0.18}
          envMapIntensity={1.4}
        />
      </mesh>

      <Html position={[0.65, 1.15, 0]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
        <div className="bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border border-orange-200 text-orange-800 font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
          <span>Cathode (Cu)</span>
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

// ── 3D U-SHAPED GLASS SALT BRIDGE ────────────────────────────────────────────
function SaltBridge3D() {
  return (
    <group position={[0, 1.9, 0]}>
      <mesh position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.14, 3.8, 24]} />
        <meshPhysicalMaterial color="#8B5CF6" transparent opacity={0.55} roughness={0.1} />
      </mesh>

      <mesh position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, 3.75, 16]} />
        <meshStandardMaterial color="#7C3AED" transparent opacity={0.9} roughness={0.15} metalness={0.15} />
      </mesh>

      <mesh position={[-1.9, -0.2, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 1.3, 24]} />
        <meshPhysicalMaterial color="#8B5CF6" transparent opacity={0.78} roughness={0.1} depthWrite={false} />
      </mesh>
      <mesh position={[-1.9, -0.85, 0]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.8} />
      </mesh>

      <mesh position={[1.9, -0.2, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 1.3, 24]} />
        <meshPhysicalMaterial color="#8B5CF6" transparent opacity={0.78} roughness={0.1} depthWrite={false} />
      </mesh>
      <mesh position={[1.9, -0.85, 0]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.8} />
      </mesh>

      <Html position={[0, 0.25, 0.22]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
        <div className="bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border border-purple-200 text-purple-800 font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
          <span>KCl Salt Bridge</span>
        </div>
      </Html>

      <mesh position={[-1.9, 0.45, 0]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshPhysicalMaterial color="#7C3AED" transparent opacity={0.75} />
      </mesh>
      <mesh position={[1.9, 0.45, 0]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshPhysicalMaterial color="#7C3AED" transparent opacity={0.75} />
      </mesh>
    </group>
  );
}

// ── 3D DIGITAL MULTIMETER / VOLTMETER ────────────────────────────────────────
function Voltmeter3D({ voltage }: { voltage: number }) {
  return (
    <group position={[0, 0.52, 1.45]} rotation={[-0.45, 0, 0]} scale={[0.82, 0.82, 0.82]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.5, 2.0, 0.45]} />
        <meshStandardMaterial color="#EAB308" roughness={0.3} metalness={0.1} />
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

// ── 3D WIRES & MOVING ELECTRON PARTICLES ──────────────────────────────────────
function ConnectingWires3D({ voltage }: { voltage: number }) {
  const pointsLeft = useMemo(
    () => [
      new THREE.Vector3(-2.4, 1.85, 0),
      new THREE.Vector3(-2.0, 2.3, 0.5),
      new THREE.Vector3(-1.1, 1.6, 1.2),
      new THREE.Vector3(-0.32, 0.35, 1.4),
    ],
    []
  );

  // Right wire routes through the Light Bulb Load at [3.55, 0.35, 0.85]
  const pointsRight = useMemo(
    () => [
      new THREE.Vector3(2.4, 1.85, 0),
      new THREE.Vector3(2.9, 1.8, 0.4),
      new THREE.Vector3(3.55, 0.25, 0.85), // Bulb terminal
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

  // Speed scales with voltage
  const speed = Math.max(0.25, 0.35 + (voltage - 1.0) * 1.4);

  useFrame((state) => {
    if (!electronInstRef.current) return;
    const time = state.clock.getElapsedTime();

    for (let i = 0; i < electronCount; i++) {
      const progress = (time * speed + i / electronCount) % 1;
      let pos: THREE.Vector3;

      if (progress < 0.45) {
        const t = progress / 0.45;
        pos = curveLeft.getPointAt(t);
      } else {
        const t = 1 - (progress - 0.45) / 0.55;
        pos = curveRight.getPointAt(Math.max(0, Math.min(1, t)));
      }

      dummy.position.copy(pos);
      dummy.scale.setScalar(0.062 + Math.sin(time * 8 + i) * 0.014);
      dummy.updateMatrix();
      electronInstRef.current.setMatrixAt(i, dummy.matrix);
    }
    electronInstRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={tubeGeoLeft}>
        <meshStandardMaterial color="#0F172A" roughness={0.3} metalness={0.1} />
      </mesh>

      <mesh geometry={tubeGeoRight}>
        <meshStandardMaterial color="#DC2626" roughness={0.3} metalness={0.1} />
      </mesh>

      <instancedMesh ref={electronInstRef} args={[undefined, undefined, electronCount]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color="#38BDF8" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

// ── 3D LIGHT BULB INDICATOR ──────────────────────────────────────────────────
function LightBulb3D({
  position,
  voltage,
}: {
  position: [number, number, number];
  voltage: number;
}) {
  // Scale glow intensity with voltage
  const intensity = Math.max(0.6, Math.min(2.6, 0.8 + (voltage - 1.04) * 14));

  return (
    <group position={position}>
      <Html position={[0.15, 0.62, 0]} center distanceFactor={6.8} zIndexRange={[10, 0]}>
        <div className="bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border border-amber-200 text-amber-800 font-mono text-[8.5px] font-bold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span>Bulb Load</span>
        </div>
      </Html>

      {/* Ceramic Socket Base */}
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.24, 0.28, 0.35, 20]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Glass Bulb Dome */}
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

      <pointLight color="#F59E0B" intensity={intensity * 2.2} distance={5} />
      <mesh position={[0, 0.12, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
    </group>
  );
}

// ── STAGES CONFIGURATION ──────────────────────────────────────────────────────
interface StageConfig {
  id: number;
  question: string;
  lockedSpecies: 'zn' | 'cu';
  lockedConcentration: number;
  targetVoltage: number;
  correctConcentration: number;
  adjustableSpecies: 'zn' | 'cu';
  sliderLabel: string;
  minVal: number;
  maxVal: number;
  stepVal: number;
  initialVal: number;
  unit: string;
  tolerance: number;
}

const STAGES: StageConfig[] = [
  {
    id: 1,
    question:
      'If [Zn²⁺] is fixed at 1.00 M, what concentration of [Cu²⁺] gives a standard cell potential of 1.10 V?',
    lockedSpecies: 'zn',
    lockedConcentration: 1.00,
    targetVoltage: 1.10,
    correctConcentration: 1.00,
    adjustableSpecies: 'cu',
    sliderLabel: 'Copper Conc [Cu²⁺]',
    minVal: 0.10,
    maxVal: 2.00,
    stepVal: 0.05,
    initialVal: 0.20,
    unit: 'M',
    tolerance: 0.05,
  },
  {
    id: 2,
    question:
      'If [Cu²⁺] is fixed at 1.00 M, adjust [Zn²⁺] to boost the cell potential to 1.13 V.',
    lockedSpecies: 'cu',
    lockedConcentration: 1.00,
    targetVoltage: 1.13,
    correctConcentration: 0.10,
    adjustableSpecies: 'zn',
    sliderLabel: 'Zinc Conc [Zn²⁺]',
    minVal: 0.01,
    maxVal: 2.00,
    stepVal: 0.01,
    initialVal: 1.00,
    unit: 'M',
    tolerance: 0.01,
  },
];

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function GalvanicCellLevel1GamePage({
  onExit,
}: {
  difficulty?: string;
  onExit?: () => void;
}) {
  // Screens: 'mission' | 'instructions' | 'playing'
  const [introStep, setIntroStep] = useState<'mission' | 'instructions' | 'playing'>('mission');
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const currentStage = STAGES[currentStageIdx];

  const [sliderValue, setSliderValue] = useState(currentStage.initialVal);

  const znConc =
    currentStage.adjustableSpecies === 'zn' ? sliderValue : currentStage.lockedConcentration;
  const cuConc =
    currentStage.adjustableSpecies === 'cu' ? sliderValue : currentStage.lockedConcentration;

  // Nernst Equation: E_cell = 1.10 - (0.0591 / 2) * log10([Zn2+] / [Cu2+])
  const calculatedVoltage = useMemo(() => {
    if (znConc <= 0 || cuConc <= 0) return 1.10;
    const ratio = znConc / cuConc;
    const val = 1.10 - (0.0591 / 2) * Math.log10(ratio);
    return Number(val.toFixed(2));
  }, [znConc, cuConc]);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    isCorrect: boolean;
    voltage: number;
    message: string;
  } | null>(null);

  const handleStageSelect = (idx: number) => {
    setCurrentStageIdx(idx);
    setSliderValue(STAGES[idx].initialVal);
    setShowSuccessModal(false);
    setSubmitResult(null);
  };

  const handleSubmit = () => {
    const isVoltageTargetReached =
      Math.abs(calculatedVoltage - currentStage.targetVoltage) < 0.005;
    const isConcentrationCorrect =
      Math.abs(sliderValue - currentStage.correctConcentration) <= currentStage.tolerance;
    const isCorrect = isVoltageTargetReached && isConcentrationCorrect;

    if (isCorrect) {
      setSubmitResult({
        isCorrect: true,
        voltage: calculatedVoltage,
        message: `Cell potential reached ${calculatedVoltage.toFixed(2)} V with correct concentration!`,
      });
      setShowSuccessModal(true);
    } else {
      let hint = '';
      if (sliderValue < currentStage.correctConcentration) {
        hint =
          currentStage.adjustableSpecies === 'cu'
            ? 'Increase [Cu²⁺] to reach the required potential!'
            : 'Concentration [Zn²⁺] is too low. Adjust closer to 0.10 M!';
      } else {
        hint =
          currentStage.adjustableSpecies === 'cu'
            ? 'Concentration [Cu²⁺] is too high. The standard Daniell cell requires 1.00 M.'
            : 'Decrease [Zn²⁺] to boost the potential to 1.13 V!';
      }

      setSubmitResult({
        isCorrect: false,
        voltage: calculatedVoltage,
        message: `Current voltage is ${calculatedVoltage.toFixed(2)} V. ${hint}`,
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

  // Dynamic CuSO4 opacity proportional to [Cu2+]
  const cuLiquidOpacity = 0.35 + Math.min(0.55, cuConc * 0.28);

  return (
    <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans flex flex-col">
      {/* ══════════════════════════════════════════════════════════════════
          SCREEN 1: MISSION SCREEN (Question Included on Mission Page)
          ══════════════════════════════════════════════════════════════════ */}
      {introStep === 'mission' && (
        <div className="absolute inset-0 z-50 flex flex-col justify-between p-4 sm:p-5 bg-white/98 backdrop-blur-md overflow-y-auto">
          {/* Top Exit */}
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

          {/* Center Mission & Question */}
          <div className="max-w-2xl mx-auto my-auto text-center space-y-4 z-10 px-2 sm:px-4 py-2 animate-in fade-in duration-200">
            <div className="text-[#2563EB] text-[10px] sm:text-xs font-mono font-bold tracking-[0.25em] uppercase">
              MODULE 4 &bull; ELECTROCHEMISTRY &bull; STAGE {currentStage.id}/2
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
          {/* Top Exit */}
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
            <div className="text-center pt-0.5 pb-2">
              <h2 className="text-[#1E293B] text-sm sm:text-base md:text-lg font-black tracking-wide uppercase">
                INSTRUCTIONS TO PLAY
              </h2>
              <p className="text-slate-500 font-medium text-xs mt-0.5">
                Follow these 3 simple steps to solve the challenge:
              </p>
            </div>

            {/* 3 Step Cards Side-by-Side in Landscape Grid (Module 11 Style) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 landscape:grid-cols-3 gap-2.5 sm:gap-3.5 w-full mx-auto my-auto items-stretch">
              {/* Card 1 */}
              <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-3.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      1
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Check Target
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Read the fixed ion concentration and target voltage in the top bar.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-2 mt-2.5 font-mono text-[11px] font-bold text-sky-700">
                  Target: {currentStage.targetVoltage.toFixed(2)} V
                </div>
              </div>

              {/* Card 2 */}
              <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-3.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      2
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Adjust Slider
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Use the concentration slider (+ / &minus;) to tune the electrolyte molarity.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-sky-50/70 border border-sky-200/80 flex flex-col justify-center px-3 mt-2.5 gap-1.5">
                  <div className="flex justify-between text-[10px] font-mono font-bold text-sky-800">
                    <span>Conc (M)</span>
                    <span>1.00 M</span>
                  </div>
                  <div className="w-full h-2 bg-sky-200 rounded-full overflow-hidden">
                    <div className="h-full bg-sky-600 w-1/2 rounded-full" />
                  </div>
                </div>
              </div>

              {/* Card 3 */}
              <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-3.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      3
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Click Submit
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Watch the voltmeter update live, then click Submit to verify!
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center px-4 mt-2.5">
                  <div className="w-full py-1.5 rounded-full bg-[#0284C7] text-white font-extrabold text-xs text-center shadow-xs uppercase tracking-wider">
                    Submit
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Navigation Buttons */}
            <div className="pt-2 pb-0.5 flex items-center justify-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIntroStep('mission')}
                className="px-6 sm:px-8 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-900 text-white border border-slate-700 shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              >
                <ChevronLeft className="w-4 h-4 text-slate-300 shrink-0" />
                <span>BACK</span>
              </button>
              <button
                type="button"
                onClick={() => setIntroStep('playing')}
                className="px-7 sm:px-9 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 cursor-pointer transition-all transform hover:scale-105 active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-white text-white shrink-0" />
                <span>PLAY</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          SCREEN 3: INTERACTIVE 3D LAB GAMEPLAY (Module 11 Clean Studio)
          ══════════════════════════════════════════════════════════════════ */}
      <div className="w-full h-full relative z-10 overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0]">
        {/* 3D Canvas */}
        <div className="absolute inset-0 w-full h-full z-0">
          <Canvas
            shadows
            camera={{ position: [0, 3.8, 8.8], fov: 38 }}
            className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
          >
            <color attach="background" args={['#F8FAFC']} />
            <DaniellCellCamera />
            <ambientLight intensity={1.4} />
            <directionalLight position={[6, 9, 6]} intensity={1.4} castShadow />
            <directionalLight position={[-6, -4, -4]} intensity={0.45} />

            {/* Clean Studio Bench */}
            <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[24, 14]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.4} metalness={0.05} />
            </mesh>
            <gridHelper args={[20, 40, '#E2E8F0', '#F1F5F9']} position={[0, -0.04, 0]} />

            {/* Left Beaker: Clear ZnSO4(aq) */}
            <Beaker3D
              position={[-2.2, 0, 0]}
              liquidColor="#E0F2FE"
              liquidOpacity={0.38}
              solutionFormula="ZnSO₄(aq)"
              concentrationM={znConc}
            />

            {/* Right Beaker: Dynamic Azure CuSO4(aq) */}
            <Beaker3D
              position={[2.2, 0, 0]}
              liquidColor="#0284C7"
              liquidOpacity={cuLiquidOpacity}
              solutionFormula="CuSO₄(aq)"
              concentrationM={cuConc}
            />

            <ZincElectrode3D />
            <CopperElectrode3D />
            <SaltBridge3D />
            <Voltmeter3D voltage={calculatedVoltage} />
            <ConnectingWires3D voltage={calculatedVoltage} />
            <LightBulb3D position={[3.55, 0.35, 0.85]} voltage={calculatedVoltage} />

            <OrbitControls
              makeDefault
              target={[0, 0.65, 0]}
              enableZoom={false}
              enablePan={false}
              minDistance={5}
              maxDistance={12}
              maxPolarAngle={Math.PI / 2.05}
              minPolarAngle={Math.PI / 4.5}
            />
          </Canvas>
        </div>

        {/* Floating Top Header Bar (Module 11 Style) */}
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
              STAGE {currentStage.id}/2
            </span>
            <span className="text-slate-600 font-bold">
              Fixed: [{currentStage.lockedSpecies === 'zn' ? 'Zn²⁺' : 'Cu²⁺'}] ={' '}
              {currentStage.lockedConcentration.toFixed(2)} M
            </span>
            <span className="text-slate-300">&bull;</span>
            <span className="text-slate-600">
              Target:{' '}
              <span className="font-bold text-emerald-700">
                {currentStage.targetVoltage.toFixed(2)} V
              </span>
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

        {/* Bottom Minimalist Floating Dock - Slim Low-Profile Pill */}
        <footer className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto w-[92%] max-w-lg flex flex-col gap-1.5">
          {submitResult && !submitResult.isCorrect && (
            <div className="bg-rose-600 text-white font-bold text-[11px] px-3.5 py-1 rounded-full shadow-lg border border-rose-400 flex items-center justify-center gap-1.5 animate-bounce mx-auto">
              <span>⚠️</span>
              <span>{submitResult.message}</span>
            </div>
          )}

          <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-lg rounded-full px-3 sm:px-4 py-1.5 flex flex-row items-center justify-between gap-2.5 sm:gap-3.5">
            {/* Label and Value inline */}
            <span className="font-mono text-[10px] font-bold text-sky-800 uppercase tracking-wide shrink-0">
              {currentStage.adjustableSpecies === 'cu' ? '[Cu²⁺]' : '[Zn²⁺]'}
            </span>

            {/* Minus Button */}
            <button
              type="button"
              onClick={() =>
                setSliderValue((v) =>
                  Math.max(currentStage.minVal, Number((v - currentStage.stepVal).toFixed(2)))
                )
              }
              className="w-6 h-6 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Decrease concentration"
            >
              <Minus className="w-3 h-3" />
            </button>

            {/* Range Slider */}
            <input
              type="range"
              min={currentStage.minVal}
              max={currentStage.maxVal}
              step={currentStage.stepVal}
              value={sliderValue}
              onChange={(e) => {
                setSliderValue(parseFloat(e.target.value));
                setSubmitResult(null);
              }}
              className="flex-1 h-1.5 bg-sky-100 accent-sky-600 rounded-lg appearance-none cursor-pointer"
            />

            {/* Plus Button */}
            <button
              type="button"
              onClick={() =>
                setSliderValue((v) =>
                  Math.min(currentStage.maxVal, Number((v + currentStage.stepVal).toFixed(2)))
                )
              }
              className="w-6 h-6 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Increase concentration"
            >
              <Plus className="w-3 h-3" />
            </button>

            {/* Live Value Pill */}
            <span className="text-[11px] font-mono font-bold text-sky-900 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full shrink-0 w-14 text-center">
              {sliderValue.toFixed(2)} M
            </span>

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
                Target Voltage {currentStage.targetVoltage.toFixed(2)} V Achieved!
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm mt-1 leading-relaxed">
                {submitResult?.message}
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 text-left font-mono text-xs space-y-1">
              <div className="text-slate-500 font-bold uppercase text-[10px]">Net Cell Reaction</div>
              <div className="font-extrabold text-slate-900">
                Zn(s) + Cu²⁺(aq) &rarr; Zn²⁺(aq) + Cu(s)
              </div>
              <div className="text-emerald-700 font-bold pt-1">
                E_cell = 1.10 - (0.0591/2) &times; log10([{znConc.toFixed(2)}] / [
                {cuConc.toFixed(2)}]) = {calculatedVoltage.toFixed(2)} V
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

      {/* ── FULL-SCREEN EXPLANATION MODAL (Clean Step-by-Step Light Theme) ───────── */}
      {showExplanationModal && (
        <div className="absolute inset-0 z-50 flex flex-col justify-between bg-white overflow-hidden animate-in fade-in duration-200">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white/95 backdrop-blur-md shrink-0">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Galvanic Cells &amp; Daniell Cell (Zn-Cu)
              </h2>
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

          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-4xl mx-auto w-full text-left">
            {/* 1. How Does the Daniell Cell Work? */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                  1
                </span>
                <span>How Does the Daniell Cell Generate Electricity?</span>
              </h3>
              <p className="text-slate-600">
                A <strong>Galvanic Cell</strong> (or Voltaic Cell) transforms chemical energy from a spontaneous redox reaction into electrical energy. In the classic <strong>Daniell Cell</strong>, two half-cells are connected:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {/* Anode Half-Cell */}
                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-slate-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block"></span>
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
                    Zinc metal dissolves into the solution as Zn²⁺ ions, releasing electrons onto the zinc rod.
                  </p>
                </div>

                {/* Cathode Half-Cell */}
                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-amber-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block"></span>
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
                    Copper ions in the blue solution accept incoming electrons and deposit as solid copper on the rod.
                  </p>
                </div>
              </div>

              {/* Net Reaction & Flow */}
              <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-xl space-y-1.5 text-xs text-sky-950">
                <div className="font-extrabold flex items-center justify-between">
                  <span>Net Overall Reaction:</span>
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

            {/* 2. Why is the Salt Bridge Critical? */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-xs">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                  2
                </span>
                <span>Why Do We Need the Salt Bridge (KCl)?</span>
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm">
                Without the salt bridge, positive Zn²⁺ ions would quickly accumulate around the anode and negative SO₄²⁻ ions would accumulate around the cathode, halting electron flow within milliseconds.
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
                    K⁺ and Cl⁻ have nearly identical ionic mobilities, minimizing liquid junction voltage.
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
                <span>Calculating Standard Cell EMF (E°cell)</span>
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm">
                Standard reduction potentials ($E^\circ$) are measured at 298 K (25 °C), 1 bar pressure, and 1.00 M ion concentrations relative to the Standard Hydrogen Electrode (SHE = 0.00 V).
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
                    EMF Formula &amp; Result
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

            {/* 4. The Nernst Equation & Stage Calculations */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                  4
                </span>
                <span>The Nernst Equation &amp; Concentration Effects</span>
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm">
                When ion concentrations deviate from 1.00 M, cell potential is governed by the <strong>Nernst Equation</strong> ($n = 2$ electrons exchanged):
              </p>

              <div className="bg-white p-3 rounded-xl border border-slate-200 text-center space-y-1 font-mono text-xs sm:text-sm font-black text-slate-900">
                <div>E_cell = E°cell &minus; (0.0591 / n) &times; log₁₀(Q)</div>
                <div className="text-xs text-slate-600 font-normal">
                  where Q = [Zn²⁺] / [Cu²⁺] (Reaction Quotient, pure solids omitted)
                </div>
                <div className="text-xs text-sky-800 font-extrabold pt-0.5">
                  E_cell = 1.10 &minus; 0.02955 &times; log₁₀([Zn²⁺] / [Cu²⁺])
                </div>
              </div>

              {/* Stage Specific Walkthrough */}
              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Detailed Solution for Stage {currentStage.id}:
                </div>

                {currentStage.id === 1 ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2 text-xs text-emerald-950 font-mono">
                    <div className="font-bold text-slate-900 font-sans">
                      Question: [Zn²⁺] = 1.00 M. Find [Cu²⁺] that yields E_cell = 1.10 V.
                    </div>
                    <div className="space-y-1 pl-1">
                      <div>1. Substitute target: 1.10 = 1.10 &minus; 0.02955 &times; log₁₀(1.00 / [Cu²⁺])</div>
                      <div>2. 0 = &minus;0.02955 &times; log₁₀(1.00 / [Cu²⁺])</div>
                      <div>3. log₁₀(1.00 / [Cu²⁺]) = 0  &rArr;  1.00 / [Cu²⁺] = 10⁰ = 1</div>
                      <div className="font-extrabold text-emerald-800 text-sm pt-1 font-sans">
                        &rArr; [Cu²⁺] = 1.00 M (Standard State Concentration)
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2 text-xs text-emerald-950 font-mono">
                    <div className="font-bold text-slate-900 font-sans">
                      Question: [Cu²⁺] = 1.00 M. Find [Zn²⁺] that boosts E_cell to 1.13 V.
                    </div>
                    <div className="space-y-1 pl-1">
                      <div>1. Substitute target: 1.13 = 1.10 &minus; 0.02955 &times; log₁₀([Zn²⁺] / 1.00)</div>
                      <div>2. 1.13 &minus; 1.10 = &minus;0.02955 &times; log₁₀([Zn²⁺])</div>
                      <div>3. +0.030 = &minus;0.02955 &times; log₁₀([Zn²⁺])</div>
                      <div>4. log₁₀([Zn²⁺]) &approx; &minus;0.030 / 0.02955 &approx; &minus;1.00</div>
                      <div>5. [Zn²⁺] = 10⁻¹ = 0.10 M</div>
                      <div className="font-extrabold text-emerald-800 text-sm pt-1 font-sans">
                        &rArr; [Zn²⁺] = 0.10 M (Diluting product ions boosts voltage!)
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 5. Memory Hook & Summary for Exams */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-2 text-xs text-amber-950 shadow-xs">
              <h4 className="font-black text-amber-900 text-sm uppercase tracking-wide flex items-center gap-1.5">
                <span>💡</span>
                <span>Key Exam Mnemonics &amp; Rules</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] leading-relaxed pt-1">
                <div>
                  <strong>• AN OX:</strong> <strong>An</strong>ode is always <strong>Ox</strong>idation.
                </div>
                <div>
                  <strong>• RED CAT:</strong> <strong>Red</strong>uction is always <strong>Cat</strong>hode.
                </div>
                <div>
                  <strong>• LOAN:</strong> <strong>L</strong>eft, <strong>O</strong>xidation, <strong>A</strong>node, <strong>N</strong>egative.
                </div>
                <div>
                  <strong>• IUPAC Cell Notation:</strong> Anode | Anode Soln || Cathode Soln | Cathode &rarr; <code className="font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200">Zn(s) | Zn²⁺(aq) || Cu²⁺(aq) | Cu(s)</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
