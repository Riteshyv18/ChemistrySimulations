"use client";

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Html, Cylinder, Torus } from '@react-three/drei';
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
  Sparkles,
} from 'lucide-react';

import { exitSimulation } from '@/lib/mobileBridge';

type SolutionType = 'solid' | 'liquid' | 'gaseous';

interface SolutionExample {
  id: 'camphor_n2' | 'h2_pd' | 'hg_na' | 'chcl3_n2' | 'o2_h2o' | 'cu_au';
  title: string;
  solute: { name: string; state: string; color: string };
  solvent: { name: string; state: string; color: string };
  type: SolutionType;
  statePair: string;
  reason: string;
}

const SOLUTION_TYPE_EXAMPLES: SolutionExample[] = [
  {
    id: 'camphor_n2',
    title: 'Camphor in N₂ Gas',
    solute: { name: 'Camphor', state: 'Solid', color: '#f59e0b' },
    solvent: { name: 'N₂ Gas', state: 'Gas', color: '#38bdf8' },
    type: 'gaseous',
    statePair: 'Solid in Gas',
    reason: 'Camphor (Solid) sublimes into N₂ (Gas). Since the solvent is a Gas, it is a Gaseous Solution (Solid in Gas)!',
  },
  {
    id: 'h2_pd',
    title: 'H₂ in Palladium (Pd)',
    solute: { name: 'H₂ Gas', state: 'Gas', color: '#ef4444' },
    solvent: { name: 'Palladium', state: 'Solid', color: '#64748b' },
    type: 'solid',
    statePair: 'Gas in Solid',
    reason: 'H₂ (Gas) occupies voids in Palladium (Solid). Since the solvent is a Solid, it is a Solid Solution (Gas in Solid)!',
  },
  {
    id: 'hg_na',
    title: 'Hg with Na (Amalgam)',
    solute: { name: 'Mercury (Hg)', state: 'Liquid', color: '#06b6d4' },
    solvent: { name: 'Sodium (Na)', state: 'Solid', color: '#8b5cf6' },
    type: 'solid',
    statePair: 'Liquid in Solid',
    reason: 'Mercury (Liquid) is dispersed in Sodium (Solid). Since the host matrix is Solid, it is a Solid Solution (Liquid in Solid)!',
  },
  {
    id: 'chcl3_n2',
    title: 'Chloroform in N₂ Gas',
    solute: { name: 'Chloroform', state: 'Liquid', color: '#10b981' },
    solvent: { name: 'N₂ Gas', state: 'Gas', color: '#38bdf8' },
    type: 'gaseous',
    statePair: 'Liquid in Gas',
    reason: 'Chloroform (Liquid) evaporates into N₂ (Gas). Since the solvent is a Gas, it is a Gaseous Solution (Liquid in Gas)!',
  },
  {
    id: 'o2_h2o',
    title: 'O₂ in Water',
    solute: { name: 'O₂ Gas', state: 'Gas', color: '#ef4444' },
    solvent: { name: 'Water', state: 'Liquid', color: '#0284C7' },
    type: 'liquid',
    statePair: 'Gas in Liquid',
    reason: 'O₂ (Gas) is dissolved in Water (Liquid). Since the solvent is a Liquid, it is a Liquid Solution (Gas in Liquid)!',
  },
  {
    id: 'cu_au',
    title: 'Copper in Gold',
    solute: { name: 'Copper', state: 'Solid', color: '#d97706' },
    solvent: { name: 'Gold', state: 'Solid', color: '#eab308' },
    type: 'solid',
    statePair: 'Solid in Solid',
    reason: 'Copper (Solid) is mixed with Gold (Solid) to form an alloy. Both are solids, so it is a Solid Solution (Solid in Solid)!',
  },
];

// ── Animated Fluid / Gas Particle ─────────────────────────────────────────────
const MovingPhaseParticle = ({
  basePos,
  radius,
  color,
  mode,
  seed,
}: {
  basePos: [number, number, number];
  radius: number;
  color: string;
  mode: 'liquid' | 'gas';
  seed: number;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    if (mode === 'gas') {
      // Fast-moving 3D gas motion confined inside cylinder
      meshRef.current.position.x =
        basePos[0] * 0.55 + Math.sin(t * 2.4 + seed * 1.7) * 0.52;
      meshRef.current.position.y =
        basePos[1] * 0.65 + Math.cos(t * 2.1 + seed * 2.3) * 0.42;
      meshRef.current.position.z =
        basePos[2] * 0.55 + Math.sin(t * 2.7 + seed * 1.1) * 0.52;
    } else {
      // Gentle fluid bobbing motion
      meshRef.current.position.x =
        basePos[0] + Math.sin(t * 1.1 + seed) * 0.08;
      meshRef.current.position.y =
        basePos[1] + Math.sin(t * 1.4 + seed * 1.3) * 0.1;
      meshRef.current.position.z =
        basePos[2] + Math.cos(t * 1.0 + seed) * 0.08;
    }
  });

  return (
    <Sphere ref={meshRef} args={[radius, 18, 18]} position={basePos}>
      <meshStandardMaterial color={color} roughness={0.22} metalness={0.18} />
    </Sphere>
  );
};

// ── 3D Physical-State Phase Chamber ───────────────────────────────────────────
const PhaseVessel3D = ({
  example,
  stageIndex,
  showLabels,
}: {
  example: SolutionExample;
  stageIndex: number;
  showLabels: boolean;
}) => {
  const slideGroupRef = useRef<THREE.Group>(null);
  const vesselRef = useRef<THREE.Group>(null);
  const slideX = useRef(0);

  useEffect(() => {
    if (stageIndex > 0) {
      slideX.current = stageIndex % 2 === 1 ? 6.5 : -6.5;
    } else {
      slideX.current = 0;
    }
  }, [stageIndex, example.id]);

  useFrame((_, delta) => {
    if (vesselRef.current) {
      vesselRef.current.rotation.y += delta * 0.45;
    }
    if (slideGroupRef.current) {
      slideX.current = THREE.MathUtils.lerp(slideX.current, 0, Math.min(1, delta * 6.5));
      slideGroupRef.current.position.x = slideX.current;
    }
  });

  // Solid 3D crystal lattice coordinates (3x3x2) + interstitial/substitutional guest sites
  const solidLattice = useMemo(() => {
    const hosts: [number, number, number][] = [];
    const guests: [number, number, number][] = [];
    const xs = [-0.62, 0, 0.62];
    const ys = [-0.58, 0.02, 0.62];
    const zs = [-0.36, 0.36];

    xs.forEach((x) => {
      ys.forEach((y) => {
        zs.forEach((z) => {
          hosts.push([x, y, z]);
        });
      });
    });

    // Interstitial / guest positions between host atoms
    guests.push([-0.31, -0.28, 0], [0.31, -0.28, 0], [-0.31, 0.32, 0], [0.31, 0.32, 0], [0, 0.02, 0]);
    return { hosts, guests };
  }, []);

  // Liquid / Gas particle base positions
  const fluidParticles = useMemo(() => {
    const solvents: [number, number, number][] = [];
    const solutes: [number, number, number][] = [];
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.39996;
      const r = 0.28 + ((i * 5) % 9) * 0.075;
      const y = -0.82 + (i / 17) * 1.64;
      solvents.push([Math.cos(angle) * r, y, Math.sin(angle) * r]);
    }
    for (let i = 0; i < 6; i++) {
      const angle = i * 1.05 + 0.5;
      const r = 0.35 + (i % 3) * 0.2;
      const y = -0.6 + (i / 5) * 1.2;
      solutes.push([Math.cos(angle) * r, y, Math.sin(angle) * r]);
    }
    return { solvents, solutes };
  }, []);

  return (
    <group ref={slideGroupRef} position={[0, 0.35, 0]}>
      <group ref={vesselRef}>
        {/* Base Disc */}
        <Cylinder args={[1.38, 1.42, 0.14, 36]} position={[0, -1.22, 0]}>
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} />
        </Cylinder>

        {/* Top Metallic Rim */}
        <Torus args={[1.32, 0.045, 16, 48]} position={[0, 1.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.25} />
        </Torus>

        {/* Translucent Glass Vessel */}
        <Cylinder args={[1.32, 1.32, 2.42, 36, 1, true]}>
          <meshStandardMaterial
            color="#e0f2fe"
            transparent
            opacity={0.22}
            roughness={0.1}
            side={THREE.DoubleSide}
          />
        </Cylinder>

        {/* SOLID SOLUTION: Ordered 3D Crystal Lattice + Guest Atoms */}
        {example.type === 'solid' && (
          <group>
            {solidLattice.hosts.map((pos, idx) => (
              <Sphere key={`host-${idx}`} args={[0.17, 20, 20]} position={pos}>
                <meshStandardMaterial
                  color={example.solvent.color}
                  roughness={0.22}
                  metalness={0.45}
                />
              </Sphere>
            ))}
            {solidLattice.guests.map((pos, idx) => (
              <Sphere
                key={`guest-${idx}`}
                args={[example.id === 'h2_pd' ? 0.1 : 0.14, 18, 18]}
                position={pos}
              >
                <meshStandardMaterial
                  color={example.solute.color}
                  roughness={0.18}
                  metalness={0.25}
                />
              </Sphere>
            ))}
          </group>
        )}

        {/* LIQUID / GASEOUS SOLUTION: Flowing Liquid or Fast-Moving Gas */}
        {example.type !== 'solid' && (
          <group>
            {fluidParticles.solvents.map((pos, idx) => (
              <MovingPhaseParticle
                key={`solv-${example.id}-${idx}`}
                basePos={pos}
                radius={example.type === 'gaseous' ? 0.11 : 0.15}
                color={example.solvent.color}
                mode={example.type === 'gaseous' ? 'gas' : 'liquid'}
                seed={idx + 1}
              />
            ))}
            {fluidParticles.solutes.map((pos, idx) => (
              <MovingPhaseParticle
                key={`solu-${example.id}-${idx}`}
                basePos={pos}
                radius={0.125}
                color={example.solute.color}
                mode={example.type === 'gaseous' ? 'gas' : 'liquid'}
                seed={idx + 30}
              />
            ))}
          </group>
        )}
      </group>

      {/* Component Legend Pill right at the bottom of the 3D glass */}
      {showLabels && (
        <Html position={[0, -1.62, 0]} center>
          <div className="px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md flex items-center gap-2.5 text-xs font-extrabold text-slate-700 whitespace-nowrap pointer-events-none">
            <span className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full ring-1 ring-black/10 shrink-0"
                style={{ backgroundColor: example.solute.color }}
              />
              <span>{example.solute.name}</span>
            </span>
            <span className="text-slate-300">in</span>
            <span className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full ring-1 ring-black/10 shrink-0"
                style={{ backgroundColor: example.solvent.color }}
              />
              <span>{example.solvent.name}</span>
            </span>
          </div>
        </Html>
      )}
    </group>
  );
};

function buildRandomizedExamples(): SolutionExample[] {
  const arr = [...SOLUTION_TYPE_EXAMPLES];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function TypesOfSolutionsLevel1GamePage({
  difficulty = 'level1',
  onExit,
}: {
  difficulty?: string;
  onExit?: () => void;
}) {
  const [gameStarted, setGameStarted] = useState(false);
  const [introStep, setIntroStep] = useState<'mission' | 'instructions'>('mission');

  const [stages, setStages] = useState<SolutionExample[]>(SOLUTION_TYPE_EXAMPLES);
  const [stageIndex, setStageIndex] = useState(0);

  const [verifiedIds, setVerifiedIds] = useState<SolutionExample['id'][]>([]);
  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(null);
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setStages(buildRandomizedExamples());
  }, []);

  const activeExample = stages[stageIndex] || stages[0];
  const isVerified = verifiedIds.includes(activeExample.id);
  const isCompleted = verifiedIds.length === stages.length;

  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const handlePredict = (guess: SolutionType) => {
    clearAutoAdvance();
    if (activeExample.type !== guess) {
      setCorrectBadge(null);
      setErrorFeedback({ reason: activeExample.reason });
      return;
    }

    const typeTitle =
      activeExample.type === 'solid'
        ? 'Solid Solution'
        : activeExample.type === 'liquid'
        ? 'Liquid Solution'
        : 'Gaseous Solution';

    setErrorFeedback(null);
    setCorrectBadge(`Correct! ${typeTitle} (${activeExample.statePair})`);

    const nextVerified = verifiedIds.includes(activeExample.id)
      ? verifiedIds
      : [...verifiedIds, activeExample.id];
    setVerifiedIds(nextVerified);

    if (stageIndex >= stages.length - 1 || nextVerified.length === stages.length) {
      autoAdvanceTimerRef.current = setTimeout(() => {
        setShowCompletionModal(true);
      }, 1200);
    } else {
      autoAdvanceTimerRef.current = setTimeout(() => {
        setStageIndex((prev) => prev + 1);
        setCorrectBadge(null);
      }, 1500);
    }
  };

  const handleResetGame = () => {
    clearAutoAdvance();
    setStages(buildRandomizedExamples());
    setStageIndex(0);
    setVerifiedIds([]);
    setCorrectBadge(null);
    setErrorFeedback(null);
    setShowCompletionModal(false);
  };

  return (
    <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans rounded-3xl border border-slate-200 shadow-xl flex flex-col">
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        <Canvas camera={{ position: [0, 0.5, 9.5], fov: 44 }}>
          <color attach="background" args={['#F8FAFC']} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[5, 8, 6]} intensity={1.15} />
          <directionalLight position={[-5, 4, -4]} intensity={0.45} />
          <pointLight position={[0, 1.5, 3]} intensity={0.45} color="#38bdf8" />

          <PhaseVessel3D
            example={activeExample}
            stageIndex={stageIndex}
            showLabels={gameStarted}
          />

          <OrbitControls
            enablePan={false}
            minDistance={6}
            maxDistance={13}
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
                TYPES OF SOLUTIONS
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.25rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Observe the 3D phase chamber and classify each solution as Solid, Liquid, or Gaseous!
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
                        Inspect the 3D Phase Chamber
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Rotate the 3D chamber to see whether the particles form a lattice, liquid, or gas.
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[220px]">
                      <span className="text-[10px] font-black text-[#0284C7] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
                        Target: Camphor in N₂ Gas
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-600">
                        3D Particle Motion
                      </span>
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
                        Choose Solution Type
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Tap Solid, Liquid, or Gaseous at the bottom to classify the solution!
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md grid grid-cols-3 gap-1.5 w-full max-w-[230px]">
                      <span className="py-1.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold text-center">
                        Solid
                      </span>
                      <span className="py-1.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-bold text-center">
                        Liquid
                      </span>
                      <span className="py-1.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold text-center">
                        Gaseous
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
          {/* Top Toolbar + Compact Target Pill */}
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

            {/* Compact Single-Line Target Pill */}
            <div className="flex flex-col items-center gap-1.5 pt-0.5">
              <div className="px-3 py-1 rounded-full bg-sky-50/95 border border-sky-200 text-slate-800 shadow-xs flex items-center gap-1.5 whitespace-nowrap select-none">
                <span className="text-[11px] sm:text-xs font-black text-[#0284C7]">Target:</span>
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-900">
                  {activeExample.title}
                </span>
                <span className="text-[10px] font-mono font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full">
                  {verifiedIds.length + (isVerified ? 0 : 1)}/{stages.length}
                </span>
              </div>

              {correctBadge && !isCompleted && (
                <div className="bg-emerald-600/95 border border-emerald-400 text-white px-3.5 py-1 rounded-full shadow-md flex items-center gap-1.5 select-none whitespace-nowrap animate-in fade-in zoom-in-95 duration-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="text-xs font-bold tracking-wide">{correctBadge}</span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom 3-Button Solution Type Dock */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handlePredict('solid')}
                  className={`py-2.5 px-2 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                    isVerified && activeExample.type === 'solid'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                  }`}
                >
                  <span>Solid</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePredict('liquid')}
                  className={`py-2.5 px-2 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                    isVerified && activeExample.type === 'liquid'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200'
                  }`}
                >
                  <span>Liquid</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePredict('gaseous')}
                  className={`py-2.5 px-2 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                    isVerified && activeExample.type === 'gaseous'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200'
                  }`}
                >
                  <span>Gaseous</span>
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

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setErrorFeedback(null)}
                    className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-full shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setErrorFeedback(null);
                      setShowConceptsModal(true);
                    }}
                    className="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-full shadow-md shadow-sky-600/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Explanation</span>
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
                You classified all 6 types of solutions in 3D!
              </p>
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
                Types of Solutions Guide
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Solid, Liquid &amp; Gaseous Solutions by Physical State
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
                How Solutions Are Classified
              </h3>
              <p className="text-slate-700">
                Solutions are grouped into <strong>3 main types</strong> based on the <strong>physical state of the solvent</strong> (the host medium):
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-indigo-700">Gaseous Solutions:</strong> Solvent is a <strong>Gas</strong> (e.g., <strong>Camphor in N₂</strong> = Solid in Gas; <strong>Chloroform in N₂</strong> = Liquid in Gas; <strong>Air</strong> = Gas in Gas).
                </li>
                <li>
                  <strong className="text-[#0284C7]">Liquid Solutions:</strong> Solvent is a <strong>Liquid</strong> (e.g., <strong>O₂ in Water</strong> = Gas in Liquid; <strong>Ethanol in Water</strong> = Liquid in Liquid; <strong>Sugar in Water</strong> = Solid in Liquid).
                </li>
                <li>
                  <strong className="text-amber-700">Solid Solutions:</strong> Solvent is a <strong>Solid</strong> (e.g., <strong>H₂ in Palladium</strong> = Gas in Solid; <strong>Hg in Na Amalgam</strong> = Liquid in Solid; <strong>Copper in Gold</strong> = Solid in Solid).
                </li>
              </ul>
              <div className="pt-2">
                <img
                  src="/images/solutions/types_of_solutions/liquid-solid-solutions.webp"
                  alt="Liquid and Solid Solutions"
                  className="w-full max-w-md mx-auto rounded-xl border border-slate-200 shadow-xs bg-white"
                />
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  2
                </span>
                Common Tricky Examples
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-amber-700">H₂ in Palladium &amp; Hg in Na Amalgam:</strong> Even though H₂ is a gas and Hg is a liquid, the host metal (Pd or Na) is a solid — so both are <strong>Solid Solutions</strong>!
                </li>
                <li>
                  <strong className="text-indigo-700">Camphor in N₂ Gas:</strong> Camphor is a solid that sublimes into N₂ gas, making it a <strong>Gaseous Solution</strong>!
                </li>
              </ul>
              <div className="pt-2">
                <img
                  src="/images/solutions/types_of_solutions/solid-solutions-alloy.webp"
                  alt="Brass Substitutional Alloy vs H2 in Palladium Interstitial"
                  className="w-full max-w-md mx-auto rounded-xl border border-slate-200 shadow-xs bg-white"
                />
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-1.5">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  3
                </span>
                How to Play
              </h3>
              <p className="text-slate-700">
                Observe the 3D particle arrangement inside the glass, then tap <strong>Solid</strong>, <strong>Liquid</strong>, or <strong>Gaseous</strong>!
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

