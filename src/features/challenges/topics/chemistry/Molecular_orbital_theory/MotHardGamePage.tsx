"use client";

import React, { useState, useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Html, Cylinder, Torus, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  ArrowLeft,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  X,
  Trophy,
  ChevronRight,
  ChevronLeft,
  Play,
  Magnet,
  Power,
  Sparkles,
} from 'lucide-react';

import { exitSimulation } from '@/lib/mobileBridge';

type MagneticType = 'paramagnetic' | 'diamagnetic';

interface MagneticSpecies {
  id: 'O2' | 'B2' | 'C2' | 'N2_plus' | 'O2_2minus' | 'NO';
  formula: string;
  totalElectrons: number;
  homoConfig: string;
  unpairedCount: number;
  type: MagneticType;
  forcePerTesla: number; // + for attraction (mN/T), - for repulsion (mN/T)
  reason: string;
  atomA: { symbol: string; color: string };
  atomB: { symbol: string; color: string };
  charge?: string;
  bondLines: number;
}

const MOT_MAGNETIC_SPECIES: MagneticSpecies[] = [
  {
    id: 'O2',
    formula: 'O₂',
    totalElectrons: 16,
    homoConfig: 'π*2pₓ¹ π*2pᵧ¹',
    unpairedCount: 2,
    type: 'paramagnetic',
    forcePerTesla: 0.85,
    reason: 'O₂ (16 e⁻) has 2 unpaired electrons in antibonding π*2p orbitals (↑ ↑) → Attracted!',
    atomA: { symbol: 'O', color: '#ef4444' },
    atomB: { symbol: 'O', color: '#ef4444' },
    bondLines: 2,
  },
  {
    id: 'B2',
    formula: 'B₂',
    totalElectrons: 10,
    homoConfig: 'π2pₓ¹ π2pᵧ¹',
    unpairedCount: 2,
    type: 'paramagnetic',
    forcePerTesla: 0.8,
    reason: 'B₂ (10 e⁻): 2s–2p mixing puts π2p below σ2p, leaving 2 unpaired e⁻ (↑ ↑) → Attracted!',
    atomA: { symbol: 'B', color: '#f59e0b' },
    atomB: { symbol: 'B', color: '#f59e0b' },
    bondLines: 1,
  },
  {
    id: 'C2',
    formula: 'C₂',
    totalElectrons: 12,
    homoConfig: 'π2pₓ² π2pᵧ²',
    unpairedCount: 0,
    type: 'diamagnetic',
    forcePerTesla: -0.18,
    reason: 'C₂ (12 e⁻): Both π2p orbitals are completely paired (↑↓ ↑↓) → 0 unpaired e⁻, Repelled!',
    atomA: { symbol: 'C', color: '#475569' },
    atomB: { symbol: 'C', color: '#475569' },
    bondLines: 2,
  },
  {
    id: 'N2_plus',
    formula: 'N₂⁺',
    totalElectrons: 13,
    homoConfig: 'σ2p_z¹',
    unpairedCount: 1,
    type: 'paramagnetic',
    forcePerTesla: 0.45,
    reason: 'N₂⁺ (13 e⁻): Losing 1 e⁻ from N₂ leaves 1 unpaired e⁻ in σ2p_z (↑) → Attracted!',
    atomA: { symbol: 'N', color: '#2563eb' },
    atomB: { symbol: 'N', color: '#2563eb' },
    charge: '+',
    bondLines: 3,
  },
  {
    id: 'O2_2minus',
    formula: 'O₂²⁻',
    totalElectrons: 18,
    homoConfig: 'π*2pₓ² π*2pᵧ²',
    unpairedCount: 0,
    type: 'diamagnetic',
    forcePerTesla: -0.2,
    reason: 'O₂²⁻ (18 e⁻): 2 extra electrons pair up all π*2p orbitals (↑↓ ↑↓) → 0 unpaired e⁻, Repelled!',
    atomA: { symbol: 'O', color: '#ef4444' },
    atomB: { symbol: 'O', color: '#ef4444' },
    charge: '2–',
    bondLines: 1,
  },
  {
    id: 'NO',
    formula: 'NO',
    totalElectrons: 15,
    homoConfig: 'π*2p¹',
    unpairedCount: 1,
    type: 'paramagnetic',
    forcePerTesla: 0.48,
    reason: 'NO (15 e⁻): Odd-electron molecule with 1 unpaired e⁻ in π*2p (↑) → Attracted!',
    atomA: { symbol: 'N', color: '#2563eb' },
    atomB: { symbol: 'O', color: '#ef4444' },
    bondLines: 2,
  },
];

// ── 3D U-Shaped Electromagnet + Animated Field Lines ──────────────────────────
const Electromagnet3D = ({
  magnetOn,
  fieldStrength,
}: {
  magnetOn: boolean;
  fieldStrength: number;
}) => {
  const fluxGroupRef = useRef<THREE.Group>(null);
  const intensity = magnetOn ? fieldStrength / 5 : 0;

  useFrame(({ clock }) => {
    if (!fluxGroupRef.current) return;
    const t = clock.getElapsedTime();
    fluxGroupRef.current.children.forEach((child, idx) => {
      if (child.name === 'fluxDot') {
        const speed = 1.2 + intensity * 2.8;
        const phase = (t * speed + idx * 0.25) % 1;
        child.position.x = THREE.MathUtils.lerp(-0.95, 0.95, phase);
      }
    });
  });

  const fieldOffsets: [number, number][] = [
    [0, 0],
    [0.2, 0.12],
    [-0.2, 0.12],
    [0.2, -0.12],
    [-0.2, -0.12],
  ];

  return (
    <group position={[0, 0.05, 0]}>
      {/* Top Support Hook & Frame (positioned cleanly below telemetry pill) */}
      <Cylinder args={[0.035, 0.035, 0.25, 12]} position={[0, 1.95, 0]}>
        <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
      </Cylinder>
      <RoundedBox args={[0.5, 0.08, 0.2]} radius={0.03} position={[0, 2.08, 0]}>
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
      </RoundedBox>

      {/* Bottom Metallic Yoke */}
      <RoundedBox args={[3.4, 0.36, 0.78]} radius={0.08} position={[0, -1.05, 0]}>
        <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} />
      </RoundedBox>

      {/* Left Arm (Red North Pole) */}
      <RoundedBox args={[0.68, 1.32, 0.72]} radius={0.08} position={[-1.35, -0.22, 0]}>
        <meshStandardMaterial color="#dc2626" metalness={0.35} roughness={0.35} />
      </RoundedBox>
      {/* Left Pole Tip */}
      <RoundedBox args={[0.42, 0.56, 0.7]} radius={0.06} position={[-1.08, 0.14, 0]}>
        <meshStandardMaterial color="#ef4444" metalness={0.4} roughness={0.3} />
      </RoundedBox>
      {/* Copper Coil Rings Left */}
      {[-0.68, -0.48, -0.28].map((yPos, i) => (
        <Torus
          key={`coil-l-${i}`}
          args={[0.46, 0.055, 12, 28]}
          position={[-1.35, yPos, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.22} />
        </Torus>
      ))}
      <Html position={[-1.35, 0.16, 0.42]} center>
        <div className="w-7 h-7 rounded-full bg-red-600 border-2 border-white text-white font-black text-xs flex items-center justify-center shadow-md pointer-events-none">
          N
        </div>
      </Html>

      {/* Right Arm (Blue South Pole) */}
      <RoundedBox args={[0.68, 1.32, 0.72]} radius={0.08} position={[1.35, -0.22, 0]}>
        <meshStandardMaterial color="#2563eb" metalness={0.35} roughness={0.35} />
      </RoundedBox>
      {/* Right Pole Tip */}
      <RoundedBox args={[0.42, 0.56, 0.7]} radius={0.06} position={[1.08, 0.14, 0]}>
        <meshStandardMaterial color="#3b82f6" metalness={0.4} roughness={0.3} />
      </RoundedBox>
      {/* Copper Coil Rings Right */}
      {[-0.68, -0.48, -0.28].map((yPos, i) => (
        <Torus
          key={`coil-r-${i}`}
          args={[0.46, 0.055, 12, 28]}
          position={[1.35, yPos, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.22} />
        </Torus>
      ))}
      <Html position={[1.35, 0.16, 0.42]} center>
        <div className="w-7 h-7 rounded-full bg-blue-600 border-2 border-white text-white font-black text-xs flex items-center justify-center shadow-md pointer-events-none">
          S
        </div>
      </Html>

      {/* Glowing 3D Magnetic Field Lines (N -> S) */}
      <group position={[0, 0.14, 0]}>
        {fieldOffsets.map(([dy, dz], idx) => (
          <Cylinder
            key={`field-line-${idx}`}
            args={[0.012 + intensity * 0.012, 0.012 + intensity * 0.012, 1.85, 8]}
            position={[0, dy, dz]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <meshBasicMaterial
              color={magnetOn ? '#38bdf8' : '#94a3b8'}
              transparent
              opacity={magnetOn ? 0.25 + intensity * 0.6 : 0.32}
            />
          </Cylinder>
        ))}

        {/* Animated Flux Dots */}
        <group ref={fluxGroupRef}>
          {magnetOn &&
            fieldStrength > 0 &&
            fieldOffsets.map(([dy, dz], idx) => (
              <Sphere
                key={`flux-dot-${idx}`}
                name="fluxDot"
                args={[0.04, 10, 10]}
                position={[-0.9, dy, dz]}
              >
                <meshBasicMaterial color="#0284c7" transparent opacity={0.5 + intensity * 0.5} />
              </Sphere>
            ))}
        </group>
      </group>
    </group>
  );
};

// ── 3D Suspended Molecule with Live Magnetic Physics ──────────────────────────
const SuspendedMolecule3D = ({
  species,
  magnetOn,
  fieldStrength,
  showSpinBadge,
}: {
  species: MagneticSpecies;
  magnetOn: boolean;
  fieldStrength: number;
  showSpinBadge: boolean;
}) => {
  const moleculeRef = useRef<THREE.Group>(null);
  const filamentRef = useRef<THREE.Mesh>(null);
  const currentY = useRef(0.85);

  const normalizedField = magnetOn ? fieldStrength / 5 : 0;

  useFrame(({ clock }, delta) => {
    if (!moleculeRef.current) return;
    const t = clock.getElapsedTime();
    const idleFloat = Math.sin(t * 2.2) * 0.03;

    let targetY = 0.85 + idleFloat;
    let targetRotZ = Math.sin(t * 1.1) * 0.06;

    if (normalizedField > 0) {
      if (species.type === 'paramagnetic') {
        // Pull downward into strong N-S field gap (y ~ 0.19)!
        const pullDepth = (0.38 + 0.16 * species.unpairedCount) * normalizedField;
        targetY = 0.85 - pullDepth + idleFloat * 0.35;
        targetRotZ = 0; // Aligns cleanly with the field
      } else {
        // Diamagnetic: push upward/away from strong field gap!
        targetY = 0.85 + 0.38 * normalizedField + idleFloat * 0.4;
        targetRotZ = Math.sin(t * 3.0) * 0.1 * normalizedField;
      }
    }

    currentY.current = THREE.MathUtils.lerp(currentY.current, targetY, Math.min(1, delta * 5.5));
    moleculeRef.current.position.y = currentY.current;
    moleculeRef.current.rotation.z = THREE.MathUtils.lerp(
      moleculeRef.current.rotation.z,
      targetRotZ,
      Math.min(1, delta * 5.5)
    );

    // Stretch/contract vertical suspension filament from top hook (y=2.0) down to molecule
    if (filamentRef.current) {
      const topHookY = 2.0;
      const length = Math.max(0.2, topHookY - currentY.current);
      filamentRef.current.position.y = currentY.current + length / 2;
      filamentRef.current.scale.y = length;
    }
  });

  const bondOffsets = useMemo(() => {
    if (species.bondLines === 1) return [0];
    if (species.bondLines === 2) return [-0.07, 0.07];
    return [-0.09, 0, 0.09];
  }, [species.bondLines]);

  return (
    <group>
      {/* Thin Vertical Quartz Filament */}
      <mesh ref={filamentRef} position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1, 8]} />
        <meshStandardMaterial color="#94a3b8" transparent opacity={0.75} />
      </mesh>

      {/* Suspended Diatomic Molecule */}
      <group ref={moleculeRef} position={[0, 0.55, 0]}>
        {/* Translucent MO Cloud Envelope */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.38, 0.72, 12, 24]} />
          <meshStandardMaterial
            color={
              normalizedField > 0
                ? species.type === 'paramagnetic'
                  ? '#6366f1'
                  : '#10b981'
                : '#38bdf8'
            }
            transparent
            opacity={0.16 + normalizedField * 0.14}
            roughness={0.2}
          />
        </mesh>

        {/* Left Atom */}
        <Sphere args={[0.28, 28, 28]} position={[-0.38, 0, 0]}>
          <meshStandardMaterial color={species.atomA.color} roughness={0.22} metalness={0.15} />
        </Sphere>
        <Html position={[-0.38, 0, 0.3]} center>
          <span className="text-sm sm:text-base font-black text-white drop-shadow-md pointer-events-none select-none">
            {species.atomA.symbol}
          </span>
        </Html>

        {/* Covalent Bond Cylinders */}
        {bondOffsets.map((dy, idx) => (
          <Cylinder
            key={`bond-${idx}`}
            args={[0.032, 0.032, 0.76, 10]}
            position={[0, dy, 0]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.3} />
          </Cylinder>
        ))}

        {/* Right Atom */}
        <Sphere args={[0.28, 28, 28]} position={[0.38, 0, 0]}>
          <meshStandardMaterial color={species.atomB.color} roughness={0.22} metalness={0.15} />
        </Sphere>
        <Html position={[0.38, 0, 0.3]} center>
          <span className="text-sm sm:text-base font-black text-white drop-shadow-md pointer-events-none select-none">
            {species.atomB.symbol}
          </span>
        </Html>

        {/* Charge Badge */}
        {species.charge && (
          <Html position={[0.66, 0.3, 0.1]} center>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black shadow-sm pointer-events-none ${
                species.charge === '+'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-cyan-400 text-slate-950'
              }`}
            >
              {species.charge}
            </span>
          </Html>
        )}

        {/* Spin / Magnetic State Badge above molecule */}
        {(showSpinBadge || normalizedField > 0) && (
          <Html position={[0, 0.62, 0]} center>
            <div
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black whitespace-nowrap shadow-md border pointer-events-none ${
                species.type === 'paramagnetic'
                  ? 'bg-indigo-600 text-white border-indigo-300'
                  : 'bg-emerald-600 text-white border-emerald-300'
              }`}
            >
              {species.type === 'paramagnetic'
                ? `${Array(species.unpairedCount).fill('↑').join(' ')} (${species.unpairedCount} unpaired)`
                : '↑↓ (0 unpaired)'}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
};

export default function MotHardGamePage({
  difficulty = 'level3',
  onExit,
}: {
  difficulty?: string;
  onExit?: () => void;
}) {
  const [gameStarted, setGameStarted] = useState(false);
  const [introStep, setIntroStep] = useState<'mission' | 'instructions'>('mission');

  // Active molecule & magnet lab state
  const [activeSpeciesId, setActiveSpeciesId] = useState<MagneticSpecies['id']>('O2');
  const [magnetOn, setMagnetOn] = useState(false);
  const [fieldStrength, setFieldStrength] = useState(3.5);

  // Verified species tracking
  const [verifiedIds, setVerifiedIds] = useState<MagneticSpecies['id'][]>([]);
  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(null);
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeSpecies =
    MOT_MAGNETIC_SPECIES.find((s) => s.id === activeSpeciesId) || MOT_MAGNETIC_SPECIES[0];
  const isVerified = verifiedIds.includes(activeSpecies.id);
  const isCompleted = verifiedIds.length === MOT_MAGNETIC_SPECIES.length;

  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const handleSelectSpecies = (id: MagneticSpecies['id']) => {
    clearAutoAdvance();
    setActiveSpeciesId(id);
    setErrorFeedback(null);
    setCorrectBadge(null);
    // Reset magnet when switching to an untested species so student predicts first
    if (!verifiedIds.includes(id)) {
      setMagnetOn(false);
    }
  };

  const handlePredict = (guess: MagneticType) => {
    clearAutoAdvance();
    if (activeSpecies.type !== guess) {
      setCorrectBadge(null);
      setErrorFeedback({ reason: activeSpecies.reason });
      return;
    }

    // Correct prediction! Energize the 3D magnet and show green badge
    setErrorFeedback(null);
    setFieldStrength(3.5);
    setMagnetOn(true);
    setCorrectBadge(
      `Correct! ${activeSpecies.formula} is ${
        activeSpecies.type === 'paramagnetic' ? 'Paramagnetic' : 'Diamagnetic'
      }`
    );

    const nextVerified = verifiedIds.includes(activeSpecies.id)
      ? verifiedIds
      : [...verifiedIds, activeSpecies.id];
    setVerifiedIds(nextVerified);

    if (nextVerified.length === MOT_MAGNETIC_SPECIES.length) {
      autoAdvanceTimerRef.current = setTimeout(() => {
        setShowCompletionModal(true);
      }, 1100);
    } else {
      const currentIdx = MOT_MAGNETIC_SPECIES.findIndex((s) => s.id === activeSpecies.id);
      const ordered = [
        ...MOT_MAGNETIC_SPECIES.slice(currentIdx + 1),
        ...MOT_MAGNETIC_SPECIES.slice(0, currentIdx),
      ];
      const nextUnverified = ordered.find((s) => !nextVerified.includes(s.id));
      if (nextUnverified) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          setActiveSpeciesId(nextUnverified.id);
          setMagnetOn(false);
          setCorrectBadge(null);
        }, 1400);
      }
    }
  };

  const handleResetGame = () => {
    clearAutoAdvance();
    setVerifiedIds([]);
    setActiveSpeciesId('O2');
    setMagnetOn(false);
    setFieldStrength(3.5);
    setCorrectBadge(null);
    setErrorFeedback(null);
    setShowCompletionModal(false);
  };

  return (
    <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans rounded-3xl border border-slate-200 shadow-xl flex flex-col">
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        <Canvas camera={{ position: [0, 0.35, 11.4], fov: 42 }}>
          <color attach="background" args={['#F8FAFC']} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[5, 8, 6]} intensity={1.15} />
          <directionalLight position={[-5, 4, -4]} intensity={0.45} />
          <pointLight position={[0, 1.5, 3]} intensity={0.5} color="#38bdf8" />

          <group position={[0, 0.25, 0]}>
            <Electromagnet3D magnetOn={magnetOn} fieldStrength={fieldStrength} />
            <SuspendedMolecule3D
              species={activeSpecies}
              magnetOn={magnetOn}
              fieldStrength={fieldStrength}
              showSpinBadge={isVerified}
            />
          </group>

          <OrbitControls
            enablePan={false}
            minDistance={7}
            maxDistance={15}
            enableDamping
            dampingFactor={0.07}
          />
        </Canvas>
      </div>

      {/* ── SCREEN 1: INTRO MISSION & INSTRUCTIONS OVERLAY ───────────────────── */}
      {!gameStarted && (
        <div className="absolute inset-0 z-40 flex flex-col justify-between p-2 sm:p-4 bg-white/95 backdrop-blur-md overflow-y-auto">
          <div className="w-full flex items-center justify-between z-10 shrink-0">
            <button
              type="button"
              onClick={() => (onExit ? onExit() : exitSimulation())}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer"
              title="Exit Simulation (Back to App)"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>EXIT</span>
            </button>
          </div>

          {introStep === 'mission' && (
            <div className="max-w-3xl mx-auto my-auto text-center space-y-3 sm:space-y-5 z-10 px-2 sm:px-4 py-2 animate-in fade-in duration-200">
              <div className="text-[#2563EB] text-[10px] sm:text-sm font-mono font-bold tracking-[0.25em] uppercase">
                MOLECULAR ORBITAL THEORY
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.25rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Predict each molecule&apos;s magnetic nature and watch how it reacts in the 3D magnetic field!
              </h1>

              <div className="pt-2 sm:pt-4">
                <button
                  type="button"
                  onClick={() => setIntroStep('instructions')}
                  className="px-6 sm:px-8 py-2 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 mx-auto cursor-pointer transition-all transform hover:scale-105 active:scale-95"
                >
                  <span>NEXT</span>
                  <ChevronRight className="w-4 h-4 text-sky-200" />
                </button>
              </div>
            </div>
          )}

          {introStep === 'instructions' && (
            <div className="max-w-4xl mx-auto my-auto flex flex-col justify-between z-10 px-2 sm:px-4 py-1 animate-in fade-in duration-200 w-full flex-1">
              <div className="text-center pt-1 pb-2 sm:pb-3">
                <h2 className="text-[#1E293B] text-base sm:text-lg md:text-xl font-black tracking-wide uppercase">
                  INSTRUCTIONS TO PLAY
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-2 gap-3.5 sm:gap-5 w-full mx-auto my-auto items-stretch">
                {/* Card 1 */}
                <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        1
                      </div>
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-800 leading-tight">
                        Pick Molecule &amp; Predict
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Select a molecule and predict whether it is Paramagnetic or Diamagnetic.
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[220px]">
                      <div className="flex items-center gap-1.5">
                        {['O₂', 'B₂', 'C₂', 'NO'].map((m, idx) => (
                          <span
                            key={m}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-black border ${
                              idx === 0
                                ? 'bg-[#0284C7] text-white border-[#0284C7]'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 w-full">
                        <span className="py-1 rounded-full bg-indigo-600 text-white text-[9.5px] font-bold text-center">
                          Paramagnetic
                        </span>
                        <span className="py-1 rounded-full bg-emerald-600 text-white text-[9.5px] font-bold text-center">
                          Diamagnetic
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 2 */}
                <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        2
                      </div>
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-800 leading-tight">
                        Test in 3D Magnet Lab
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Turn Magnet Power ON to watch the 3D molecule pull toward or push away from the poles!
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2.5 w-full max-w-[220px]">
                      <div className="flex items-center justify-between w-full px-2">
                        <span className="w-6 h-6 rounded bg-red-600 text-white font-black text-xs flex items-center justify-center">
                          N
                        </span>
                        <Magnet className="w-5 h-5 text-[#0284C7]" />
                        <span className="w-6 h-6 rounded bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                          S
                        </span>
                      </div>
                      <span className="px-4 py-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold uppercase">
                        Magnet ON
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 sm:pt-4 pb-1 flex items-center justify-center gap-3 sm:gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => setIntroStep('mission')}
                  className="px-6 sm:px-8 py-2 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                  <span>BACK</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGameStarted(true)}
                  className="px-7 sm:px-9 py-2 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 cursor-pointer transition-all transform hover:scale-105 active:scale-95"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>PLAY</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SCREEN 2: ACTIVE 3D SIMULATION HUD OVERLAY ──────────────────────── */}
      {gameStarted && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-3.5">
          {/* Top Toolbar + Live Telemetry */}
          <div className="space-y-2 pointer-events-auto">
            <header className="w-full flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => (onExit ? onExit() : exitSimulation())}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer shrink-0"
                title="Exit Simulation (Back to App)"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>EXIT</span>
              </button>

              <div className="flex-1" />

              <button
                type="button"
                onClick={() => setShowConceptsModal(true)}
                className="px-4 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition active:scale-95 shadow-md shadow-sky-600/25 cursor-pointer flex items-center gap-1.5 shrink-0"
                title="View Theory & Explanation"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Explanation</span>
              </button>
            </header>

            {correctBadge && !isCompleted && (
              <div className="flex justify-center pt-1">
                <div className="bg-emerald-600/95 border border-emerald-400 text-white px-3.5 py-1 rounded-full shadow-md flex items-center gap-1.5 select-none whitespace-nowrap animate-in fade-in zoom-in-95 duration-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="text-xs font-bold tracking-wide">
                    {correctBadge}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Real 3D Simulation Control Dock */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl space-y-2.5">
              {/* Row 1: 6 JEE Species Selector */}
              <div className="grid grid-cols-6 gap-1.5">
                {MOT_MAGNETIC_SPECIES.map((sp) => {
                  const active = sp.id === activeSpeciesId;
                  const done = verifiedIds.includes(sp.id);

                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => handleSelectSpecies(sp.id)}
                      className={`py-1.5 px-1 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-0.5 border ${
                        active
                          ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-md scale-[1.03]'
                          : done
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50'
                      }`}
                    >
                      <span>{sp.formula}</span>
                      {done && !active && (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Predict Paramagnetic vs Diamagnetic */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePredict('paramagnetic')}
                  className={`py-2 px-2 rounded-full font-bold text-[11px] sm:text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                    isVerified && activeSpecies.type === 'paramagnetic'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200'
                  }`}
                >
                  <Magnet className="w-3.5 h-3.5 shrink-0" />
                  <span>Paramagnetic</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePredict('diamagnetic')}
                  className={`py-2 px-2 rounded-full font-bold text-[11px] sm:text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                    isVerified && activeSpecies.type === 'diamagnetic'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  <Magnet className="w-3.5 h-3.5 rotate-180 shrink-0" />
                  <span>Diamagnetic</span>
                </button>
              </div>

              {/* Row 3: Magnet Power Toggle */}
              <div className="flex items-center justify-center pt-0.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMagnetOn((prev) => !prev)}
                  className={`w-full py-2 rounded-full font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                    magnetOn
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/25'
                      : 'bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-sm shadow-sky-600/25'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{magnetOn ? 'Turn Magnet OFF' : 'Turn Magnet ON'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Wrong Prediction Modal */}
          {errorFeedback && (
            <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 pointer-events-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-4 sm:p-5 max-w-sm w-full shadow-2xl space-y-3 text-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span className="text-[11px] font-black font-mono uppercase tracking-wider bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full border border-rose-200">
                      Try Again
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorFeedback(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs sm:text-sm font-bold text-rose-900 text-center leading-snug">
                  {errorFeedback.reason}
                </div>

                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setErrorFeedback(null)}
                    className="px-8 py-2 bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-full shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SCREEN 3: COMPLETION MODAL ───────────────────────────────────────── */}
      {showCompletionModal && (
        <div className="fixed inset-0 z-[99999] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border-2 border-emerald-500 rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 mx-auto bg-emerald-100 rounded-2xl border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Trophy className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                Target Completed!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                You verified all 6 JEE species in the 3D Magnetic Field Lab.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 grid grid-cols-2 gap-2 text-xs">
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2">
                <div className="font-black text-indigo-800">4 Paramagnetic</div>
                <div className="text-[11px] text-indigo-600 font-mono mt-0.5">O₂, B₂, N₂⁺, NO</div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                <div className="font-black text-emerald-800">2 Diamagnetic</div>
                <div className="text-[11px] text-emerald-600 font-mono mt-0.5">C₂, O₂²⁻</div>
              </div>
            </div>

            <div className="text-xs font-mono font-bold text-[#2563EB] flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>6 / 6 Verified</span>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleResetGame}
                className="flex-1 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs uppercase tracking-wider transition cursor-pointer active:scale-95"
              >
                Replay
              </button>
              <button
                type="button"
                onClick={() => (onExit ? onExit() : exitSimulation())}
                className="flex-1 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-mono font-bold text-xs uppercase tracking-wider transition cursor-pointer active:scale-95"
              >
                Finish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SCREEN 4: EXPLANATION MODAL ──────────────────────────────────────── */}
      {showConceptsModal && (
        <div className="absolute inset-0 z-50 bg-white flex flex-col overflow-hidden text-black animate-in fade-in duration-200 select-text">
          <div className="flex items-center justify-between px-4 sm:px-8 py-3 border-b border-neutral-300 bg-white shrink-0">
            <div>
              <h2 className="text-base sm:text-xl font-bold text-black tracking-tight">
                MOT Level 3 Guide: Paramagnetic vs. Diamagnetic
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Unpaired Electrons, JEE Traps &amp; 3D Magnet Physics
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowConceptsModal(false)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black font-semibold text-xs transition-all cursor-pointer border border-neutral-300 active:scale-95"
            >
              <X className="w-4 h-4 text-black" />
              <span>Close</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5 text-slate-700 text-sm sm:text-base leading-relaxed w-full">
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  1
                </span>
                Paramagnetic vs. Diamagnetic Rule
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-indigo-700">Paramagnetic (Attracted):</strong> Has <strong>1 or more unpaired electrons (↑)</strong>. Pulls into the magnetic field!
                </li>
                <li>
                  <strong className="text-emerald-700">Diamagnetic (Repelled):</strong> <strong>All electrons are paired (↑↓)</strong>. Weakly pushed away from the magnet!
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  2
                </span>
                Famous JEE Traps to Remember
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-amber-700">B₂ (10 e⁻) is Paramagnetic:</strong> Because of 2s–2p mixing, π2p sits below σ2p, leaving 2 unpaired electrons (π2pₓ¹ π2pᵧ¹).
                </li>
                <li>
                  <strong className="text-rose-700">O₂ (16 e⁻) is Paramagnetic:</strong> Has 2 unpaired electrons in antibonding π*2p orbitals (π*2pₓ¹ π*2pᵧ¹).
                </li>
                <li>
                  <strong className="text-emerald-700">C₂ (12 e⁻) &amp; O₂²⁻ (18 e⁻) are Diamagnetic:</strong> Their highest orbitals are completely paired (↑↓ ↑↓).
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  3
                </span>
                Quick Reference Cheat Sheet
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                <li>
                  <strong className="text-indigo-700">Paramagnetic:</strong> O₂ (2 ↑), B₂ (2 ↑), N₂⁺ (1 ↑), NO (1 ↑)
                </li>
                <li>
                  <strong className="text-emerald-700">Diamagnetic:</strong> C₂ (0 ↑), O₂²⁻ (0 ↑)
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-1.5">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  4
                </span>
                How to Play
              </h3>
              <p className="text-slate-700">
                Select a molecule, predict <strong>Attracted</strong> or <strong>Repelled</strong>, and use <strong>Magnet ON/OFF</strong> + the <strong>Field Strength (0–5 T)</strong> slider to watch the 3D physics!
              </p>
            </div>
          </div>

          <div className="p-3.5 border-t border-neutral-300 bg-white shrink-0 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setShowConceptsModal(false)}
              className="px-8 py-2.5 rounded-full font-black text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer transform hover:scale-105 active:scale-95"
            >
              RESUME CHALLENGE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
