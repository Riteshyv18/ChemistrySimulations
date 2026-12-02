"use client";

import React, { useState, useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Html, Cylinder, Cone } from '@react-three/drei';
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
  Compass,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';

import { exitSimulation } from '@/lib/mobileBridge';

type PolarityType = 'polar' | 'nonpolar';

interface AtomNode {
  symbol: string;
  position: [number, number, number];
  color: string;
  textColor?: string;
  radius: number;
  bondCount?: number;
  dipoleDir?: [number, number, number]; // Unit direction of bond dipole (delta+ -> delta-)
}

interface DipoleSpecies {
  id: 'CO2' | 'BF3' | 'NH3' | 'NF3' | 'XeF4' | 'SF4';
  formula: string;
  shape: string;
  polarity: PolarityType;
  dipoleValue: string;
  reason: string;
  centralAtom: {
    symbol: string;
    color: string;
    textColor?: string;
    radius: number;
  };
  ligands: AtomNode[];
  lonePairs: [number, number, number][];
  netDipole: [number, number, number] | null;
}

const VSEPR_DIPOLE_SPECIES: DipoleSpecies[] = [
  {
    id: 'CO2',
    formula: 'CO₂',
    shape: 'Linear (180°)',
    polarity: 'nonpolar',
    dipoleValue: 'μ = 0 D',
    reason: 'CO₂ is Linear (180°): the two equal C=O dipoles point in exact opposite directions and cancel out (μ = 0)!',
    centralAtom: { symbol: 'C', color: '#334155', radius: 0.34 },
    ligands: [
      {
        symbol: 'O',
        position: [-1.18, 0, 0],
        color: '#ef4444',
        radius: 0.28,
        bondCount: 2,
        dipoleDir: [-1, 0, 0],
      },
      {
        symbol: 'O',
        position: [1.18, 0, 0],
        color: '#ef4444',
        radius: 0.28,
        bondCount: 2,
        dipoleDir: [1, 0, 0],
      },
    ],
    lonePairs: [],
    netDipole: null,
  },
  {
    id: 'BF3',
    formula: 'BF₃',
    shape: 'Trigonal Planar (120°)',
    polarity: 'nonpolar',
    dipoleValue: 'μ = 0 D',
    reason: 'BF₃ is Trigonal Planar (120°): three equal B–F dipoles at 120° in one plane cancel symmetrically (μ = 0)!',
    centralAtom: { symbol: 'B', color: '#f59e0b', radius: 0.33 },
    ligands: [
      {
        symbol: 'F',
        position: [0, 1.38, 0],
        color: '#10b981',
        radius: 0.26,
        bondCount: 1,
        dipoleDir: [0, 1, 0],
      },
      {
        symbol: 'F',
        position: [-1.195, -0.69, 0],
        color: '#10b981',
        radius: 0.26,
        bondCount: 1,
        dipoleDir: [-0.866, -0.5, 0],
      },
      {
        symbol: 'F',
        position: [1.195, -0.69, 0],
        color: '#10b981',
        radius: 0.26,
        bondCount: 1,
        dipoleDir: [0.866, -0.5, 0],
      },
    ],
    lonePairs: [],
    netDipole: null,
  },
  {
    id: 'NH3',
    formula: 'NH₃',
    shape: 'Trigonal Pyramidal (107°)',
    polarity: 'polar',
    dipoleValue: 'μ ≈ 1.47 D',
    reason: 'NH₃ is Trigonal Pyramidal: all three H→N dipoles and the top lone pair point upward together (μ ≠ 0)!',
    centralAtom: { symbol: 'N', color: '#2563eb', radius: 0.34 },
    ligands: [
      {
        symbol: 'H',
        position: [0, -0.52, 1.08],
        color: '#e2e8f0',
        textColor: '#0f172a',
        radius: 0.21,
        bondCount: 1,
        dipoleDir: [0, 0.43, -0.9], // H -> N (upward/inward)
      },
      {
        symbol: 'H',
        position: [-0.94, -0.52, -0.54],
        color: '#e2e8f0',
        textColor: '#0f172a',
        radius: 0.21,
        bondCount: 1,
        dipoleDir: [0.78, 0.43, 0.45],
      },
      {
        symbol: 'H',
        position: [0.94, -0.52, -0.54],
        color: '#e2e8f0',
        textColor: '#0f172a',
        radius: 0.21,
        bondCount: 1,
        dipoleDir: [-0.78, 0.43, 0.45],
      },
    ],
    lonePairs: [[0, 1.08, 0]],
    netDipole: [0, 1.75, 0],
  },
  {
    id: 'NF3',
    formula: 'NF₃',
    shape: 'Trigonal Pyramidal (102°)',
    polarity: 'polar',
    dipoleValue: 'μ ≈ 0.24 D',
    reason: 'NF₃ is Polar (μ ≈ 0.24 D): N–F dipoles point downward opposing the lone pair, leaving a small non-zero net dipole!',
    centralAtom: { symbol: 'N', color: '#2563eb', radius: 0.34 },
    ligands: [
      {
        symbol: 'F',
        position: [0, -0.62, 1.15],
        color: '#10b981',
        radius: 0.26,
        bondCount: 1,
        dipoleDir: [0, -0.47, 0.88], // N -> F (downward/outward)
      },
      {
        symbol: 'F',
        position: [-1.0, -0.62, -0.58],
        color: '#10b981',
        radius: 0.26,
        bondCount: 1,
        dipoleDir: [-0.76, -0.47, -0.44],
      },
      {
        symbol: 'F',
        position: [1.0, -0.62, -0.58],
        color: '#10b981',
        radius: 0.26,
        bondCount: 1,
        dipoleDir: [0.76, -0.47, -0.44],
      },
    ],
    lonePairs: [[0, 1.08, 0]],
    netDipole: [0, -1.25, 0],
  },
  {
    id: 'XeF4',
    formula: 'XeF₄',
    shape: 'Square Planar (90°)',
    polarity: 'nonpolar',
    dipoleValue: 'μ = 0 D',
    reason: 'XeF₄ is Square Planar: 4 Xe–F dipoles cancel in opposite pairs, and 2 lone pairs sit 180° apart and cancel (μ = 0)!',
    centralAtom: { symbol: 'Xe', color: '#7c3aed', radius: 0.38 },
    ligands: [
      {
        symbol: 'F',
        position: [1.38, 0, 0],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [1, 0, 0],
      },
      {
        symbol: 'F',
        position: [-1.38, 0, 0],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [-1, 0, 0],
      },
      {
        symbol: 'F',
        position: [0, 0, 1.38],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [0, 0, 1],
      },
      {
        symbol: 'F',
        position: [0, 0, -1.38],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [0, 0, -1],
      },
    ],
    lonePairs: [
      [0, 1.15, 0],
      [0, -1.15, 0],
    ],
    netDipole: null,
  },
  {
    id: 'SF4',
    formula: 'SF₄',
    shape: 'See-Saw',
    polarity: 'polar',
    dipoleValue: 'μ ≈ 0.63 D',
    reason: 'SF₄ has an asymmetric See-Saw shape: the equatorial S–F dipoles and lone pair do not cancel out (μ ≠ 0)!',
    centralAtom: { symbol: 'S', color: '#eab308', textColor: '#0f172a', radius: 0.36 },
    ligands: [
      {
        symbol: 'F',
        position: [-1.35, -0.18, 0],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [-0.99, -0.13, 0],
      },
      {
        symbol: 'F',
        position: [1.35, -0.18, 0],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [0.99, -0.13, 0],
      },
      {
        symbol: 'F',
        position: [0, -0.78, 1.06],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [0, -0.59, 0.81],
      },
      {
        symbol: 'F',
        position: [0, -0.78, -1.06],
        color: '#10b981',
        radius: 0.25,
        bondCount: 1,
        dipoleDir: [0, -0.59, -0.81],
      },
    ],
    lonePairs: [[0, 1.12, 0]],
    netDipole: [0, -1.45, 0],
  },
];

// ── 3D Vector Arrow Helper ────────────────────────────────────────────────────
const VectorArrow3D = ({
  start,
  direction,
  length = 1.0,
  color = '#0284C7',
  thickness = 0.032,
  label,
}: {
  start: [number, number, number];
  direction: [number, number, number];
  length?: number;
  color?: string;
  thickness?: number;
  label?: string;
}) => {
  const { midpoint, conePos, labelPos, quaternion } = useMemo(() => {
    const dir = new THREE.Vector3(...direction).normalize();
    const s = new THREE.Vector3(...start);
    const shaftLen = Math.max(0.2, length - 0.22);
    const mid = s.clone().add(dir.clone().multiplyScalar(shaftLen / 2));
    const tip = s.clone().add(dir.clone().multiplyScalar(shaftLen + 0.11));
    const lbl = s.clone().add(dir.clone().multiplyScalar(shaftLen + 0.42));
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    return {
      midpoint: [mid.x, mid.y, mid.z] as [number, number, number],
      conePos: [tip.x, tip.y, tip.z] as [number, number, number],
      labelPos: [lbl.x, lbl.y, lbl.z] as [number, number, number],
      quaternion: quat,
    };
  }, [start, direction, length]);

  const shaftLen = Math.max(0.2, length - 0.22);

  return (
    <group>
      <Cylinder args={[thickness, thickness, shaftLen, 12]} position={midpoint} quaternion={quaternion}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
      </Cylinder>
      <Cone args={[thickness * 2.6, 0.24, 14]} position={conePos} quaternion={quaternion}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} />
      </Cone>
      {label && (
        <Html position={labelPos} center>
          <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-mono font-black whitespace-nowrap shadow-md border border-indigo-300 pointer-events-none">
            {label}
          </span>
        </Html>
      )}
    </group>
  );
};

// ── 3D Covalent Bond Helper ───────────────────────────────────────────────────
const Bond3D = ({
  end,
  bondCount = 1,
}: {
  end: [number, number, number];
  bondCount?: number;
}) => {
  const { mid, len, quat, perp } = useMemo(() => {
    const e = new THREE.Vector3(...end);
    const l = e.length();
    const m = e.clone().multiplyScalar(0.5);
    const dir = e.clone().normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const p = new THREE.Vector3(0, 0, 1).cross(dir);
    if (p.lengthSq() < 0.01) p.set(0, 1, 0);
    p.normalize().multiplyScalar(0.065);
    return {
      mid: m,
      len: l,
      quat: q,
      perp: p,
    };
  }, [end]);

  if (bondCount === 2) {
    return (
      <group>
        <Cylinder
          args={[0.042, 0.042, len, 12]}
          position={[mid.x + perp.x, mid.y + perp.y, mid.z + perp.z]}
          quaternion={quat}
        >
          <meshStandardMaterial color="#94a3b8" metalness={0.45} roughness={0.3} />
        </Cylinder>
        <Cylinder
          args={[0.042, 0.042, len, 12]}
          position={[mid.x - perp.x, mid.y - perp.y, mid.z - perp.z]}
          quaternion={quat}
        >
          <meshStandardMaterial color="#94a3b8" metalness={0.45} roughness={0.3} />
        </Cylinder>
      </group>
    );
  }

  return (
    <Cylinder args={[0.055, 0.055, len, 12]} position={[mid.x, mid.y, mid.z]} quaternion={quat}>
      <meshStandardMaterial color="#94a3b8" metalness={0.45} roughness={0.3} />
    </Cylinder>
  );
};

// ── 3D Molecule + Dipole Vectors Scene ────────────────────────────────────────
const DipoleMolecule3D = ({
  species,
  showVectors,
}: {
  species: DipoleSpecies;
  showVectors: boolean;
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.55;
  });

  return (
    <group position={[0, 0.35, 0]}>
      <group ref={groupRef}>
      {/* Central Atom */}
      <Sphere args={[species.centralAtom.radius, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color={species.centralAtom.color} roughness={0.22} metalness={0.15} />
      </Sphere>
      <Html position={[0, 0, 0]} center zIndexRange={[10, 0]}>
        <span
          className="text-sm sm:text-base font-black drop-shadow pointer-events-none select-none"
          style={{ color: species.centralAtom.textColor || '#ffffff' }}
        >
          {species.centralAtom.symbol}
        </span>
      </Html>

      {/* Ligands + Covalent Bonds + Bond Dipole Arrows */}
      {species.ligands.map((lig, idx) => (
        <group key={`${species.id}-lig-${idx}`}>
          <Bond3D end={lig.position} bondCount={lig.bondCount || 1} />

          <Sphere args={[lig.radius, 28, 28]} position={lig.position}>
            <meshStandardMaterial color={lig.color} roughness={0.22} metalness={0.15} />
          </Sphere>
          <Html position={lig.position} center zIndexRange={[10, 0]}>
            <span
              className="text-xs sm:text-sm font-black drop-shadow pointer-events-none select-none"
              style={{ color: lig.textColor || '#ffffff' }}
            >
              {lig.symbol}
            </span>
          </Html>

          {/* Bond Dipole Vector Arrow */}
          {showVectors && lig.dipoleDir && (() => {
            const p = new THREE.Vector3(...lig.position);
            const d = new THREE.Vector3(...lig.dipoleDir).normalize();
            const isInward = d.dot(p) < 0; // true for H -> N in NH3
            const startScale = isInward ? 0.72 : 0.36;
            const arrowLen = p.length() * 0.36;
            // True perpendicular offset so arrow always sits cleanly beside the bond
            const perp = new THREE.Vector3(0, 1, 0).cross(d);
            if (perp.lengthSq() < 0.05) {
              perp.set(0, 0, 1).cross(d);
            }
            perp.normalize().multiplyScalar(0.22);
            return (
              <VectorArrow3D
                start={[
                  p.x * startScale + perp.x,
                  p.y * startScale + perp.y,
                  p.z * startScale + perp.z,
                ]}
                direction={lig.dipoleDir}
                length={arrowLen}
                color="#0284C7"
                thickness={0.026}
              />
            );
          })()}
        </group>
      ))}

      {/* Lone Pair Lobes */}
      {species.lonePairs.map((lpPos, idx) => (
        <group key={`${species.id}-lp-${idx}`}>
          <Sphere args={[0.26, 20, 20]} position={lpPos} scale={[0.85, 1.2, 0.85]}>
            <meshStandardMaterial
              color="#fbbf24"
              transparent
              opacity={0.48}
              roughness={0.15}
            />
          </Sphere>
          <Html position={lpPos} center>
            <span className="text-[11px] font-black text-amber-900 pointer-events-none select-none">
              ••
            </span>
          </Html>
          {showVectors && (
            <VectorArrow3D
              start={[0, lpPos[1] * 0.2, 0]}
              direction={[lpPos[0], lpPos[1], lpPos[2]]}
              length={0.85}
              color="#d97706"
              thickness={0.024}
            />
          )}
        </group>
      ))}

      </group>

      {/* Net Dipole Resultant (top center when pointing up, bottom center when pointing down) */}
      {showVectors && species.netDipole && (
        <VectorArrow3D
          start={[0, species.netDipole[1] > 0 ? 1.55 : -1.18, 0]}
          direction={species.netDipole}
          length={0.85}
          color="#4f46e5"
          thickness={0.042}
          label={`Net ${species.dipoleValue}`}
        />
      )}
    </group>
  );
};

export default function VseprLevel2GamePage({ onExit }: { onExit?: () => void }) {
  const [gameStarted, setGameStarted] = useState(false);
  const [introStep, setIntroStep] = useState<'mission' | 'instructions'>('mission');

  const [activeSpeciesId, setActiveSpeciesId] = useState<DipoleSpecies['id']>('CO2');
  const [showVectors, setShowVectors] = useState(false);

  const [verifiedIds, setVerifiedIds] = useState<DipoleSpecies['id'][]>([]);
  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(null);
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeSpecies =
    VSEPR_DIPOLE_SPECIES.find((s) => s.id === activeSpeciesId) || VSEPR_DIPOLE_SPECIES[0];
  const isVerified = verifiedIds.includes(activeSpecies.id);
  const isCompleted = verifiedIds.length === VSEPR_DIPOLE_SPECIES.length;

  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const handleSelectSpecies = (id: DipoleSpecies['id']) => {
    clearAutoAdvance();
    setActiveSpeciesId(id);
    setErrorFeedback(null);
    setCorrectBadge(null);
    if (!verifiedIds.includes(id)) {
      setShowVectors(false);
    }
  };

  const handlePredict = (guess: PolarityType) => {
    clearAutoAdvance();
    if (activeSpecies.polarity !== guess) {
      setCorrectBadge(null);
      setErrorFeedback({ reason: activeSpecies.reason });
      return;
    }

    // Correct prediction! Show 3D dipole vectors + green badge and auto-advance
    setErrorFeedback(null);
    setShowVectors(true);
    setCorrectBadge(
      `Correct! ${activeSpecies.formula} is ${
        activeSpecies.polarity === 'polar' ? 'Polar' : 'Non-Polar'
      }`
    );

    const nextVerified = verifiedIds.includes(activeSpecies.id)
      ? verifiedIds
      : [...verifiedIds, activeSpecies.id];
    setVerifiedIds(nextVerified);

    if (nextVerified.length === VSEPR_DIPOLE_SPECIES.length) {
      autoAdvanceTimerRef.current = setTimeout(() => {
        setShowCompletionModal(true);
      }, 1200);
    } else {
      const currentIdx = VSEPR_DIPOLE_SPECIES.findIndex((s) => s.id === activeSpecies.id);
      const ordered = [
        ...VSEPR_DIPOLE_SPECIES.slice(currentIdx + 1),
        ...VSEPR_DIPOLE_SPECIES.slice(0, currentIdx),
      ];
      const nextUnverified = ordered.find((s) => !nextVerified.includes(s.id));
      if (nextUnverified) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          setActiveSpeciesId(nextUnverified.id);
          setShowVectors(false);
          setCorrectBadge(null);
        }, 1500);
      }
    }
  };

  const handleResetGame = () => {
    clearAutoAdvance();
    setVerifiedIds([]);
    setActiveSpeciesId('CO2');
    setShowVectors(false);
    setCorrectBadge(null);
    setErrorFeedback(null);
    setShowCompletionModal(false);
  };

  return (
    <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans rounded-3xl border border-slate-200 shadow-xl flex flex-col">
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        <Canvas camera={{ position: [0, 0.3, 11.2], fov: 45 }}>
          <color attach="background" args={['#F8FAFC']} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[5, 8, 6]} intensity={1.15} />
          <directionalLight position={[-5, 4, -4]} intensity={0.45} />
          <pointLight position={[0, 1.5, 3]} intensity={0.45} color="#38bdf8" />

          <DipoleMolecule3D species={activeSpecies} showVectors={showVectors} />

          <OrbitControls
            enablePan={false}
            minDistance={5.5}
            maxDistance={13.5}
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
                VSEPR &amp; DIPOLE MOMENT
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.25rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Predict each molecule&apos;s polarity and inspect how its 3D dipole vectors cancel or add up!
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
                      Inspect the 3D shape and predict whether the molecule is Polar or Non-Polar.
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[220px]">
                      <div className="flex items-center gap-1.5">
                        {['CO₂', 'BF₃', 'NH₃', 'XeF₄'].map((m, idx) => (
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
                          Polar
                        </span>
                        <span className="py-1 rounded-full bg-emerald-600 text-white text-[9.5px] font-bold text-center">
                          Non-Polar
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
                        Inspect 3D Dipole Vectors
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Toggle Show Dipole Vectors to see 3D bond arrows cancel out or form a net dipole!
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2.5 w-full max-w-[220px]">
                      <div className="flex items-center gap-2 text-[#0284C7] font-black text-xs">
                        <Compass className="w-5 h-5" />
                        <span>δ+ ───▶ δ-</span>
                      </div>
                      <span className="px-4 py-1 rounded-full bg-[#0284C7] text-white text-[10px] font-mono font-bold uppercase">
                        Show Dipole Vectors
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

            {correctBadge && !isCompleted && (
              <div className="flex justify-center pt-1">
                <div className="bg-emerald-600/95 border border-emerald-400 text-white px-3.5 py-1 rounded-full shadow-md flex items-center gap-1.5 select-none whitespace-nowrap animate-in fade-in zoom-in-95 duration-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="text-xs font-bold tracking-wide">{correctBadge}</span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Real 3D Simulation Control Dock */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl space-y-2.5">
              {/* Row 1: 6 JEE Species Selector */}
              <div className="grid grid-cols-6 gap-1.5">
                {VSEPR_DIPOLE_SPECIES.map((sp) => {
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

              {/* Row 2: Predict Polar vs Non-Polar */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePredict('polar')}
                  className={`py-2 px-2 rounded-full font-bold text-[11px] sm:text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                    isVerified && activeSpecies.polarity === 'polar'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200'
                  }`}
                >
                  <span>Polar</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePredict('nonpolar')}
                  className={`py-2 px-2 rounded-full font-bold text-[11px] sm:text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                    isVerified && activeSpecies.polarity === 'nonpolar'
                      ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  <span>Non-Polar</span>
                </button>
              </div>

              {/* Row 3: Toggle 3D Dipole Vectors */}
              <div className="flex items-center justify-center pt-0.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowVectors((prev) => !prev)}
                  className={`w-full py-2 rounded-full font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                    showVectors
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/25'
                      : 'bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-sm shadow-sky-600/25'
                  }`}
                >
                  {showVectors ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showVectors ? 'Hide Dipole Vectors' : 'Show Dipole Vectors'}</span>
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
                You verified all 6 molecules in the 3D Dipole Lab.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 grid grid-cols-2 gap-2 text-xs">
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2">
                <div className="font-black text-indigo-800">3 Polar (μ ≠ 0)</div>
                <div className="text-[11px] text-indigo-600 font-mono mt-0.5">NH₃, NF₃, SF₄</div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                <div className="font-black text-emerald-800">3 Non-Polar (μ = 0)</div>
                <div className="text-[11px] text-emerald-600 font-mono mt-0.5">CO₂, BF₃, XeF₄</div>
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
                VSEPR Level 2 Guide: Dipole Moment &amp; Symmetry
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Polar vs. Non-Polar Molecules &amp; Key Exceptions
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
                Polar vs. Non-Polar Rule
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-emerald-700">Non-Polar (μ = 0):</strong> Symmetric shapes where all bond dipoles point in opposite directions and <strong>cancel out completely</strong>.
                </li>
                <li>
                  <strong className="text-indigo-700">Polar (μ ≠ 0):</strong> Asymmetric shapes (often with lone pairs) where dipoles <strong>do not cancel</strong>, leaving a net dipole!
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  2
                </span>
                Key Exceptions to Remember
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-emerald-700">XeF₄ is Non-Polar (μ = 0):</strong> Even though it has 2 lone pairs, they sit 180° apart (top &amp; bottom) and cancel, while the 4 F atoms cancel in a square plane!
                </li>
                <li>
                  <strong className="text-indigo-700">NH₃ vs. NF₃ (Both Polar):</strong> In <strong>NH₃</strong> (1.47 D), N–H and lone-pair dipoles add up; in <strong>NF₃</strong> (0.24 D), N–F dipoles oppose the lone pair, making μ smaller but still non-zero!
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
                  <strong className="text-emerald-700">Non-Polar (μ = 0):</strong> CO₂ (Linear), BF₃ (Trigonal Planar), XeF₄ (Square Planar)
                </li>
                <li>
                  <strong className="text-indigo-700">Polar (μ ≠ 0):</strong> NH₃ (1.47 D), NF₃ (0.24 D), SF₄ (See-Saw)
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
                Rotate the 3D molecule, predict <strong>Polar</strong> or <strong>Non-Polar</strong>, and use <strong>Show Dipole Vectors</strong> to see the 3D arrows in action!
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

