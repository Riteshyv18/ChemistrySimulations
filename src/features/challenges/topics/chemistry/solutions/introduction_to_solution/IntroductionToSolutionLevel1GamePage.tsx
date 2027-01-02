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
  Layers,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';

import { exitSimulation } from '@/lib/mobileBridge';
import EthanolWaterChamber3D from './EthanolWaterChamber3D';

type ComponentChoice = 'A' | 'B';

interface BinaryMixture {
  id: 'etoh80' | 'brass' | 'air' | 'sugar' | 'amalgam' | 'acid';
  shortLabel: string;
  title: string;
  stateLabel: string;
  compA: {
    name: string;
    pct: number;
    color: string;
  };
  compB: {
    name: string;
    pct: number;
    color: string;
  };
  solvent: ComponentChoice;
  reason: string;
}

const SOLUTE_SOLVENT_MIXTURES: BinaryMixture[] = [
  {
    id: 'etoh80',
    shortLabel: '80% EtOH',
    title: '80% Ethanol + 20% Water',
    stateLabel: 'Liquid Solution',
    compA: { name: 'Ethanol', pct: 80, color: '#8b5cf6' },
    compB: { name: 'Water', pct: 20, color: '#0284C7' },
    solvent: 'A',
    reason: 'Ethanol is 80% (larger quantity), so Ethanol is the Solvent and Water (20%) is the Solute!',
  },
  {
    id: 'brass',
    shortLabel: 'Brass',
    title: 'Brass (70% Cu + 30% Zn)',
    stateLabel: 'Solid Solution',
    compA: { name: 'Copper', pct: 70, color: '#d97706' },
    compB: { name: 'Zinc', pct: 30, color: '#64748b' },
    solvent: 'A',
    reason: 'In Brass, Copper (70%) is present in larger quantity, so Copper is the Solvent and Zinc (30%) is the Solute!',
  },
  {
    id: 'air',
    shortLabel: 'Air',
    title: 'Air (78% N₂ + 22% O₂)',
    stateLabel: 'Gaseous Solution',
    compA: { name: 'Nitrogen', pct: 78, color: '#2563eb' },
    compB: { name: 'Oxygen', pct: 22, color: '#ef4444' },
    solvent: 'A',
    reason: 'Nitrogen (78%) makes up the majority of Air, so Nitrogen is the Solvent and Oxygen (22%) is the Solute!',
  },
  {
    id: 'sugar',
    shortLabel: 'Sugar Aq.',
    title: '10% Sugar + 90% Water',
    stateLabel: 'Liquid Solution',
    compA: { name: 'Sugar', pct: 10, color: '#f59e0b' },
    compB: { name: 'Water', pct: 90, color: '#0284C7' },
    solvent: 'B',
    reason: 'Water (90%) is in much larger quantity and determines the liquid state, so Water is the Solvent!',
  },
  {
    id: 'amalgam',
    shortLabel: 'Na–Hg',
    title: 'Sodium Amalgam (30% Na + 70% Hg)',
    stateLabel: 'Solid in Liquid',
    compA: { name: 'Sodium', pct: 30, color: '#8b5cf6' },
    compB: { name: 'Mercury', pct: 70, color: '#64748b' },
    solvent: 'B',
    reason: 'Liquid Mercury (70%) is in larger quantity and sets the liquid state, so Mercury is the Solvent!',
  },
  {
    id: 'acid',
    shortLabel: 'Dil. Acid',
    title: '15% H₂SO₄ + 85% Water',
    stateLabel: 'Liquid Solution',
    compA: { name: 'H₂SO₄', pct: 15, color: '#e11d48' },
    compB: { name: 'Water', pct: 85, color: '#0284C7' },
    solvent: 'B',
    reason: 'Water (85%) is the major component in this dilute aqueous solution, so Water is the Solvent!',
  },
];

const TOTAL_SPHERES = 24;

interface ParticleSpec {
  id: number;
  isCompA: boolean;
  mixedPos: [number, number, number];
  ratioPos: [number, number, number];
}

// ── 3D Particle Sphere with Smooth Position Lerp ──────────────────────────────
const ParticleSphere3D = ({
  spec,
  color,
  showRatio,
  isSolvent,
}: {
  spec: ParticleSpec;
  color: string;
  showRatio: boolean;
  isSolvent: boolean;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const target = showRatio ? spec.ratioPos : spec.mixedPos;
    meshRef.current.position.x = THREE.MathUtils.lerp(
      meshRef.current.position.x,
      target[0],
      Math.min(1, delta * 5)
    );
    meshRef.current.position.y = THREE.MathUtils.lerp(
      meshRef.current.position.y,
      target[1],
      Math.min(1, delta * 5)
    );
    meshRef.current.position.z = THREE.MathUtils.lerp(
      meshRef.current.position.z,
      target[2],
      Math.min(1, delta * 5)
    );
  });

  return (
    <Sphere ref={meshRef} args={[0.145, 20, 20]} position={spec.mixedPos}>
      <meshStandardMaterial
        color={color}
        roughness={0.22}
        metalness={0.18}
        emissive={showRatio && isSolvent ? color : '#000000'}
        emissiveIntensity={showRatio && isSolvent ? 0.22 : 0}
      />
    </Sphere>
  );
};

// ── 3D Glass Mixing Vessel + Proportional Particles ───────────────────────────
const RatioVessel3D = ({
  mixture,
  showRatio,
  isVerified,
  stageIndex,
  showLabels,
}: {
  mixture: BinaryMixture;
  showRatio: boolean;
  isVerified: boolean;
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
  }, [stageIndex, mixture.id]);

  useFrame((_, delta) => {
    if (vesselRef.current) {
      vesselRef.current.rotation.y += delta * 0.45;
    }
    if (slideGroupRef.current) {
      slideX.current = THREE.MathUtils.lerp(slideX.current, 0, Math.min(1, delta * 6.5));
      slideGroupRef.current.position.x = slideX.current;
    }
  });

  const particles = useMemo<ParticleSpec[]>(() => {
    const countA = Math.max(2, Math.round((mixture.compA.pct / 100) * TOTAL_SPHERES));
    const list: ParticleSpec[] = [];

    for (let i = 0; i < TOTAL_SPHERES; i++) {
      const isCompA = i < countA;
      const isSolvent =
        (mixture.solvent === 'A' && isCompA) || (mixture.solvent === 'B' && !isCompA);

      // Deterministic golden-angle spiral inside cylinder (r <= 0.92, y in [-0.95, 0.95])
      const angle = i * 2.39996;
      const radius = 0.25 + ((i * 7) % 10) * 0.068;
      const mixedY = -0.88 + (i / (TOTAL_SPHERES - 1)) * 1.76;
      const mixedPos: [number, number, number] = [
        Math.cos(angle) * radius,
        mixedY,
        Math.sin(angle) * radius,
      ];

      // Separated vertical zones when Highlight 3D Ratio is active
      const ratioY = isSolvent
        ? -0.92 + ((i % 12) / 11) * 0.92 // Lower zone for majority Solvent
        : 0.35 + ((i % 8) / 7) * 0.65; // Upper zone for minority Solute
      const ratioPos: [number, number, number] = [
        Math.cos(angle + 0.6) * (isSolvent ? radius : radius * 0.78),
        ratioY,
        Math.sin(angle + 0.6) * (isSolvent ? radius : radius * 0.78),
      ];

      list.push({ id: i, isCompA, mixedPos, ratioPos });
    }
    return list;
  }, [mixture]);

  const topComponent = mixture.solvent === 'A' ? mixture.compB : mixture.compA;
  const bottomComponent = mixture.solvent === 'A' ? mixture.compA : mixture.compB;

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

        {/* Translucent Glass Vessel Cylinder */}
        <Cylinder args={[1.32, 1.32, 2.42, 36, 1, true]}>
          <meshStandardMaterial
            color="#e0f2fe"
            transparent
            opacity={0.24}
            roughness={0.1}
            side={THREE.DoubleSide}
          />
        </Cylinder>

        {/* Proportional 3D Spheres */}
        {particles.map((p) => {
          const color = p.isCompA ? mixture.compA.color : mixture.compB.color;
          const isSolvent =
            (mixture.solvent === 'A' && p.isCompA) || (mixture.solvent === 'B' && !p.isCompA);
          return (
            <ParticleSphere3D
              key={`${mixture.id}-${p.id}`}
              spec={p}
              color={color}
              showRatio={showRatio}
              isSolvent={isSolvent}
            />
          );
        })}
      </group>

      {/* Component Percentages Pill right at the bottom of the 3D glass */}
      {showLabels && (
        <Html position={[0, -1.62, 0]} center>
          <div className="px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md flex items-center gap-2.5 text-xs font-extrabold text-slate-700 whitespace-nowrap pointer-events-none">
            <span className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full ring-1 ring-black/10 shrink-0"
                style={{ backgroundColor: mixture.compA.color }}
              />
              <span>
                {mixture.compA.name} ({mixture.compA.pct}%)
              </span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full ring-1 ring-black/10 shrink-0"
                style={{ backgroundColor: mixture.compB.color }}
              />
              <span>
                {mixture.compB.name} ({mixture.compB.pct}%)
              </span>
            </span>
          </div>
        </Html>
      )}

      {/* Top Solute Badge when separated */}
      {showLabels && showRatio && (
        <Html position={[0, 1.55, 0]} center>
          <div className="px-2.5 py-0.5 rounded-full bg-white/95 border border-slate-300 shadow-md text-[11px] font-mono font-black text-slate-800 whitespace-nowrap pointer-events-none">
            {topComponent.name}: {topComponent.pct}%{isVerified ? ' (Solute)' : ''}
          </div>
        </Html>
      )}
    </group>
  );
};

interface StageEntry {
  id: BinaryMixture['id'];
  askComp: ComponentChoice;
}

function buildRandomizedStages(): StageEntry[] {
  const ids = SOLUTE_SOLVENT_MIXTURES.map((m) => m.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const comps: ComponentChoice[] = ['A', 'B', 'A', 'B', 'A', 'B'];
  for (let i = comps.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [comps[i], comps[j]] = [comps[j], comps[i]];
  }
  return ids.map((id, idx) => ({ id, askComp: comps[idx] }));
}

export default function IntroductionToSolutionLevel1GamePage({
  difficulty = 'level1',
  onExit,
}: {
  difficulty?: string;
  onExit?: () => void;
}) {
  const isAutoplay = difficulty === 'autoplay' || difficulty === 'auto';
  const [ethanolPct, setEthanolPct] = useState<number>(20);

  const [gameStarted, setGameStarted] = useState(isAutoplay);
  const [introStep, setIntroStep] = useState<'mission' | 'instructions'>('mission');

  const [stages, setStages] = useState<StageEntry[]>(() =>
    SOLUTE_SOLVENT_MIXTURES.map((m, i) => ({
      id: m.id,
      askComp: i % 2 === 0 ? 'A' : 'B',
    }))
  );
  const [stageIndex, setStageIndex] = useState(0);
  const [showRatio, setShowRatio] = useState(false);

  const [verifiedIds, setVerifiedIds] = useState<BinaryMixture['id'][]>([]);
  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(null);
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setStages(buildRandomizedStages());
  }, []);

  const currentStage = stages[stageIndex] || stages[0];
  const waterPct = 100 - ethanolPct;
  const autoMixture: BinaryMixture = {
    id: 'etoh80',
    shortLabel: `${ethanolPct}% EtOH`,
    title: `${ethanolPct}% Ethanol + ${waterPct}% Water`,
    stateLabel: 'Homogeneous Liquid Solution',
    compA: { name: 'Ethanol', pct: ethanolPct, color: '#8b5cf6' },
    compB: { name: 'Water', pct: waterPct, color: '#0284C7' },
    solvent: ethanolPct >= 50 ? 'A' : 'B',
    reason:
      ethanolPct > 50
        ? `Ethanol (${ethanolPct}%) is in larger quantity, so Ethanol is the Solvent and Water (${waterPct}%) is the Solute!`
        : ethanolPct < 50
        ? `Water (${waterPct}%) is in larger quantity, so Water is the Solvent and Ethanol (${ethanolPct}%) is the Solute!`
        : 'Equal 50%–50% mixture: neither component is in excess!',
  };
  const activeMixture = isAutoplay
    ? autoMixture
    : SOLUTE_SOLVENT_MIXTURES.find((m) => m.id === currentStage.id) || SOLUTE_SOLVENT_MIXTURES[0];
  const targetComp =
    currentStage.askComp === 'A' ? activeMixture.compA : activeMixture.compB;
  const expectedRole: 'solvent' | 'solute' =
    currentStage.askComp === activeMixture.solvent ? 'solvent' : 'solute';
  const isVerified = verifiedIds.includes(activeMixture.id);
  const isCompleted = verifiedIds.length === SOLUTE_SOLVENT_MIXTURES.length;

  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const handlePredict = (guessRole: 'solvent' | 'solute') => {
    clearAutoAdvance();
    if (expectedRole !== guessRole) {
      setCorrectBadge(null);
      setErrorFeedback({ reason: activeMixture.reason });
      return;
    }

    const roleLabel = expectedRole === 'solvent' ? 'Solvent' : 'Solute';
    setErrorFeedback(null);
    setShowRatio(true);
    setCorrectBadge(`Correct! ${targetComp.name} (${targetComp.pct}%) is ${roleLabel}`);

    const nextVerified = verifiedIds.includes(activeMixture.id)
      ? verifiedIds
      : [...verifiedIds, activeMixture.id];
    setVerifiedIds(nextVerified);

    if (stageIndex >= stages.length - 1 || nextVerified.length === SOLUTE_SOLVENT_MIXTURES.length) {
      autoAdvanceTimerRef.current = setTimeout(() => {
        setShowCompletionModal(true);
      }, 1200);
    } else {
      autoAdvanceTimerRef.current = setTimeout(() => {
        setStageIndex((prev) => prev + 1);
        setShowRatio(false);
        setCorrectBadge(null);
      }, 1500);
    }
  };

  const handleResetGame = () => {
    clearAutoAdvance();
    setStages(buildRandomizedStages());
    setStageIndex(0);
    setVerifiedIds([]);
    setShowRatio(false);
    setCorrectBadge(null);
    setErrorFeedback(null);
    setShowCompletionModal(false);
  };

  return (
    <div
      className={`w-full bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans flex flex-col ${
        isAutoplay
          ? 'min-h-[690px] h-full'
          : 'h-full min-h-0 rounded-3xl border border-slate-200 shadow-xl'
      }`}
    >
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        {isAutoplay ? (
          <EthanolWaterChamber3D ethanolPct={ethanolPct} />
        ) : (
          <Canvas camera={{ position: [0, 0.5, 9.5], fov: 44 }}>
            <color attach="background" args={['#F8FAFC']} />
            <ambientLight intensity={0.85} />
            <directionalLight position={[5, 8, 6]} intensity={1.15} />
            <directionalLight position={[-5, 4, -4]} intensity={0.45} />
            <pointLight position={[0, 1.5, 3]} intensity={0.45} color="#38bdf8" />

            <RatioVessel3D
              mixture={activeMixture}
              showRatio={showRatio}
              isVerified={isVerified}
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
        )}
      </div>

      {/* ── SCREEN 1: INTRO MISSION & INSTRUCTIONS OVERLAY ───────────────────── */}
      {!isAutoplay && !gameStarted && (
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
                INTRODUCTION TO SOLUTION
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.25rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Identify the Solvent and Solute in each mixture by inspecting its 3D particle ratio!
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
                        Check Target &amp; Percentages
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Look at the Target component at the top and check both percentages in the mixture.
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[220px]">
                      <span className="text-[10px] font-black text-[#0284C7] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
                        Target: Copper → Solute or Solvent?
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-700">
                        Copper (70%) + Zinc (30%)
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
                        Choose Solute or Solvent
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Tap Solute or Solvent at the bottom for the Target component!
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex items-center justify-center gap-2 w-full max-w-[220px]">
                      <span className="flex-1 py-1.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold text-center">
                        Solute
                      </span>
                      <span className="flex-1 py-1.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold text-center">
                        Solvent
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
      {gameStarted && isAutoplay && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          {/* Top Live Role-Flipper Badges */}
          <div className="w-full max-w-md mx-auto pointer-events-auto space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div
                className={`rounded-2xl px-3 py-2 border shadow-sm transition-all ${
                  ethanolPct > 50
                    ? 'bg-violet-600 text-white border-violet-500 shadow-violet-600/20'
                    : ethanolPct === 50
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-white/95 text-slate-800 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-violet-400 ring-1 ring-black/15" />
                    Ethanol
                  </span>
                  <span className="text-xs font-mono font-black">{ethanolPct}%</span>
                </div>
                <div className="mt-1 text-[10px] font-black uppercase tracking-wider">
                  {ethanolPct > 50
                    ? 'Solvent (Larger %)'
                    : ethanolPct < 50
                    ? 'Solute (Smaller %)'
                    : 'Equal (50%)'}
                </div>
              </div>

              <div
                className={`rounded-2xl px-3 py-2 border shadow-sm transition-all ${
                  waterPct > 50
                    ? 'bg-[#0284C7] text-white border-sky-500 shadow-sky-600/20'
                    : waterPct === 50
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-white/95 text-slate-800 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-300 ring-1 ring-black/15" />
                    Water
                  </span>
                  <span className="text-xs font-mono font-black">{waterPct}%</span>
                </div>
                <div className="mt-1 text-[10px] font-black uppercase tracking-wider">
                  {waterPct > 50
                    ? 'Solvent (Larger %)'
                    : waterPct < 50
                    ? 'Solute (Smaller %)'
                    : 'Equal (50%)'}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Ethanol-Water Ratio Slider */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl rounded-3xl px-4 py-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-violet-700">
                  Ethanol Ratio
                </span>
                <span className="text-xs font-mono font-black text-slate-800 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-md">
                  {ethanolPct}% EtOH : {waterPct}% H₂O
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="90"
                step="5"
                value={ethanolPct}
                onChange={(e) => setEthanolPct(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-violet-100 accent-violet-600 rounded-lg appearance-none cursor-pointer"
              />
              <div className="text-[11px] font-semibold text-slate-600 text-center">
                {ethanolPct === 50
                  ? '50%–50% equal ratio — slide past 50% to flip Solvent & Solute!'
                  : ethanolPct > 50
                  ? 'Ethanol > 50%, so Ethanol is the Solvent and Water is the Solute!'
                  : 'Water > 50%, so Water is the Solvent and Ethanol is the Solute!'}
              </div>
            </div>
          </div>
        </div>
      )}

      {gameStarted && !isAutoplay && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-3.5">
          {/* Top Toolbar + Correct Badge */}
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

            {/* Compact Single-Line Target Prompt on top of the 3D Glass */}
            <div className="flex flex-col items-center gap-1.5 pt-0.5">
              <div className="px-3 py-1 rounded-full bg-sky-50/95 border border-sky-200 text-slate-800 shadow-xs flex items-center gap-1.5 whitespace-nowrap select-none">
                <span className="text-[11px] sm:text-xs font-black text-[#0284C7]">Target:</span>
                <span
                  className="w-3 h-3 rounded-full shadow-inner ring-1 ring-black/10 shrink-0"
                  style={{ backgroundColor: targetComp.color }}
                />
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-900">
                  {targetComp.name} — Solute or Solvent?
                </span>
                <span className="text-[10px] font-mono font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full">
                  {verifiedIds.length + (isVerified ? 0 : 1)}/{SOLUTE_SOLVENT_MIXTURES.length}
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

          {/* Bottom Solute / Solvent Buttons */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handlePredict('solute')}
                  className={`py-2.5 px-3 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                    isVerified && expectedRole === 'solute'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200'
                  }`}
                >
                  <span>Solute</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePredict('solvent')}
                  className={`py-2.5 px-3 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                    isVerified && expectedRole === 'solvent'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  <span>Solvent</span>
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
                You identified the Solvent and Solute in all 6 binary mixtures.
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
                Introduction To Solution: Solvent vs. Solute
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Binary Solutions, Majority Rule &amp; Key Exceptions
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
                What is a Solution?
              </h3>
              <p className="text-slate-700">
                A <strong>solution</strong> is a <strong>homogeneous (uniform)</strong> mixture of two or more chemically non-reacting substances. Every part of a solution has the exact same composition and properties.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-sky-700">Tiny Particle Size:</strong> Solute particles are smaller than <strong>1 nm</strong> (10⁻⁹ m), so they cannot be seen with the naked eye or separated by ordinary filter paper.
                </li>
                <li>
                  <strong className="text-indigo-700">Single Phase:</strong> Unlike sand in water, a true solution forms one clear, uniform phase that does not settle on standing.
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  2
                </span>
                Solvent vs. Solute (Binary Solutions)
              </h3>
              <p className="text-slate-700">
                A solution made of two components is called a <strong>binary solution</strong>:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-[#0284C7]">Solvent:</strong> The component present in the <strong>larger quantity</strong>. It usually decides the physical state (solid, liquid, or gas) of the final solution.
                </li>
                <li>
                  <strong className="text-indigo-700">Solute:</strong> The component present in the <strong>smaller quantity</strong> that dissolves into the solvent.
                </li>
              </ul>
              <div className="pt-2">
                <img
                  src="/images/solutions/introduction_to_solution/solute-solvent.webp"
                  alt="Solute and Solvent forming a Homogeneous Solution"
                  className="w-full max-w-md mx-auto rounded-xl border border-slate-200 shadow-xs bg-white"
                />
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  3
                </span>
                Types of Solutions &amp; Key Exceptions
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-amber-700">Water isn&apos;t always the Solvent:</strong> In <strong>80% Ethanol + 20% Water</strong>, Ethanol is in larger quantity, so <strong>Ethanol is the Solvent</strong> and Water is the Solute!
                </li>
                <li>
                  <strong className="text-emerald-700">Liquid Solutions:</strong> Solid in liquid (<strong>10% Sugar + 90% Water</strong>, <strong>30% Na + 70% Hg Amalgam</strong>) or liquid in liquid (<strong>15% H₂SO₄ + 85% Water</strong>).
                </li>
                <li>
                  <strong className="text-violet-700">Solid &amp; Gas Solutions:</strong> Alloys like <strong>Brass</strong> (70% Cu + 30% Zn) are solid solutions; <strong>Air</strong> (78% N₂ + 22% O₂) is a gas solution.
                </li>
              </ul>
              <div className="pt-2">
                <img
                  src="/images/solutions/introduction_to_solution/tricky-mixtures.webp"
                  alt="Tricky Mixtures: 80% Ethanol + 20% Water and Brass Alloy"
                  className="w-full max-w-md mx-auto rounded-xl border border-slate-200 shadow-xs bg-white"
                />
              </div>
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
                Check the mixture shown at the top of the 3D glass, use <strong>Highlight 3D Ratio</strong> to see the particle split, and tap which component is the <strong>Solvent</strong>!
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

