"use client";

import React, { useState, useRef, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Cylinder, Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import {
  RotateCcw,
  ZoomIn,
  CheckCircle2,
  Lock,
  ChevronLeft,
  RefreshCw,
  Check,
  Award,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  X,
  ArrowDown,
  Move,
  BookOpen,
  Target,
  Info,
  ChevronRight,
  Eye,
  Maximize2,
  ArrowLeft,
  Play
} from 'lucide-react';
import { exitSimulation } from '@/lib/mobileBridge';
import { getQuaternionFromDirection } from './helpers';

// ── 5 Molecules Definition (BeCl2, BF3, CH4, PCl5, SF6) ──────────────────────
export interface MoleculeItem {
  id: string; // 'BeCl2' | 'BF3' | 'CH4' | 'PCl5' | 'SF6'
  name: string;
  formula: string;
  centralAtom: string;
  centralAtomName: string;
  hybridization: 'sp' | 'sp²' | 'sp³' | 'sp³d' | 'sp³d²';
  geometry: string;
  correctBox: 'A' | 'B' | 'C' | 'D' | 'E';
}

const MOLECULES: MoleculeItem[] = [
  {
    id: 'BeCl2',
    name: 'Beryllium Dichloride',
    formula: 'BeCl₂',
    centralAtom: 'Be',
    centralAtomName: 'Beryllium',
    hybridization: 'sp',
    geometry: 'Linear',
    correctBox: 'A',
  },
  {
    id: 'BF3',
    name: 'Boron Trifluoride',
    formula: 'BF₃',
    centralAtom: 'B',
    centralAtomName: 'Boron',
    hybridization: 'sp²',
    geometry: 'Trigonal planar',
    correctBox: 'D',
  },
  {
    id: 'CH4',
    name: 'Methane',
    formula: 'CH₄',
    centralAtom: 'C',
    centralAtomName: 'Carbon',
    hybridization: 'sp³',
    geometry: 'Tetrahedral',
    correctBox: 'C',
  },
  {
    id: 'PCl5',
    name: 'Phosphorus Pentachloride',
    formula: 'PCl₅',
    centralAtom: 'P',
    centralAtomName: 'Phosphorus',
    hybridization: 'sp³d',
    geometry: 'Trigonal bipyramidal',
    correctBox: 'B',
  },
  {
    id: 'SF6',
    name: 'Sulfur Hexafluoride',
    formula: 'SF₆',
    centralAtom: 'S',
    centralAtomName: 'Sulfur',
    hybridization: 'sp³d²',
    geometry: 'Octahedral',
    correctBox: 'E',
  },
];

// Target hybridization mapping for boxes A-E (Ordered: sp, sp³d, sp³, sp², sp³d²)
const BOX_MAPPINGS: Record<'A' | 'B' | 'C' | 'D' | 'E', { hybridization: string; isUsed: boolean }> = {
  A: { hybridization: 'sp', isUsed: true },
  B: { hybridization: 'sp³d', isUsed: true },
  C: { hybridization: 'sp³', isUsed: true },
  D: { hybridization: 'sp²', isUsed: true },
  E: { hybridization: 'sp³d²', isUsed: true },
};

// Molecule Box Distinct Color Schemes (Light Mode Refined)
const MOLECULE_CARD_STYLES: Record<string, { border: string; bg: string; hover: string; glow: string }> = {
  BeCl2: {
    border: 'border-cyan-400',
    bg: 'bg-cyan-50/50',
    hover: 'hover:border-cyan-500 hover:shadow-md',
    glow: 'shadow-md border-cyan-500 ring-2 ring-cyan-200',
  },
  BF3: {
    border: 'border-emerald-400',
    bg: 'bg-emerald-50/50',
    hover: 'hover:border-emerald-500 hover:shadow-md',
    glow: 'shadow-md border-emerald-500 ring-2 ring-emerald-200',
  },
  CH4: {
    border: 'border-purple-400',
    bg: 'bg-purple-50/50',
    hover: 'hover:border-purple-500 hover:shadow-md',
    glow: 'shadow-md border-purple-500 ring-2 ring-purple-200',
  },
  PCl5: {
    border: 'border-amber-400',
    bg: 'bg-amber-50/50',
    hover: 'hover:border-amber-500 hover:shadow-md',
    glow: 'shadow-md border-amber-500 ring-2 ring-amber-200',
  },
  SF6: {
    border: 'border-rose-400',
    bg: 'bg-rose-50/50',
    hover: 'hover:border-rose-500 hover:shadow-md',
    glow: 'shadow-md border-rose-500 ring-2 ring-rose-200',
  },
};

// ── 3D Atom & Bond Components (Matching Topic 2 Level 2 Style) ───────────────

interface AtomTheme {
  color: string;
  emissive: string;
  highlight: string;
  emissiveHighlight: string;
}

const ATOM_THEMES: Record<string, AtomTheme> = {
  Be: { color: '#0284c7', emissive: '#0369a1', highlight: '#bae6fd', emissiveHighlight: '#38bdf8' },
  B:  { color: '#8b5cf6', emissive: '#5b21b6', highlight: '#ddd6fe', emissiveHighlight: '#a78bfa' },
  C:  { color: '#6366f1', emissive: '#312e81', highlight: '#c7d2fe', emissiveHighlight: '#818cf8' },
  H:  { color: '#3b82f6', emissive: '#1d4ed8', highlight: '#bfdbfe', emissiveHighlight: '#60a5fa' },
  P:  { color: '#f59e0b', emissive: '#92400e', highlight: '#fde68a', emissiveHighlight: '#f59e0b' },
  S:  { color: '#e11d48', emissive: '#9f1239', highlight: '#fecdd3', emissiveHighlight: '#fb7185' },
  Cl: { color: '#10b981', emissive: '#047857', highlight: '#a7f3d0', emissiveHighlight: '#34d399' },
  F:  { color: '#06b6d4', emissive: '#0e7490', highlight: '#cffafe', emissiveHighlight: '#22d3ee' },
};

// True 3D depth-tested atom label sprite positioned on the camera-facing surface
const AtomLabelSprite = ({ symbol, radius }: { symbol: string; radius: number }) => {
  const spriteRef = useRef<THREE.Sprite>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const dirVec = useMemo(() => new THREE.Vector3(), []);

  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 8;
    ctx.fillText(symbol, 64, 66);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [symbol]);

  useFrame(({ camera }) => {
    const sprite = spriteRef.current;
    const parent = sprite?.parent;
    if (!sprite || !parent) return;
    parent.getWorldPosition(worldPos);
    dirVec.copy(camera.position).sub(worldPos).normalize();
    worldPos.addScaledVector(dirVec, radius + 0.05);
    parent.worldToLocal(worldPos);
    sprite.position.copy(worldPos);
  });

  if (!texture) return null;
  const scale = Math.max(0.36, radius * 0.85);

  return (
    <sprite ref={spriteRef} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        toneMapped={false}
        depthTest={true}
        depthWrite={false}
      />
    </sprite>
  );
};

// Atom3D matching Topic 2 Level 2 CarbonAtom3D & HydrogenAtom3D
const Atom3D = ({
  symbol,
  position = [0, 0, 0],
  radius = 0.48,
  showLabels = true,
}: {
  symbol: string;
  position?: [number, number, number];
  radius?: number;
  showLabels?: boolean;
}) => {
  const theme = ATOM_THEMES[symbol] || {
    color: '#6366f1',
    emissive: '#312e81',
    highlight: '#c7d2fe',
    emissiveHighlight: '#818cf8',
  };

  return (
    <group position={position}>
      {/* Central 3D Nucleus (Big, 3D Shaded Sphere) */}
      <Sphere args={[radius, 32, 32]}>
        <meshStandardMaterial
          color={theme.color}
          emissive={theme.emissive}
          emissiveIntensity={0.25}
          roughness={0.2}
          metalness={0.45}
        />
      </Sphere>

      {/* Specular Fresnel highlight shell */}
      <Sphere args={[radius + 0.015, 24, 24]}>
        <meshStandardMaterial
          color={theme.highlight}
          emissive={theme.emissiveHighlight}
          emissiveIntensity={0.12}
          roughness={0.1}
          metalness={0.7}
          transparent
          opacity={0.35}
        />
      </Sphere>

      {/* True 3D depth-tested atom symbol */}
      {showLabels && <AtomLabelSprite symbol={symbol} radius={radius} />}
    </group>
  );
};

// ── 3D Bond Cylinder Helper ──────────────────────────────────────────────────
const Bond = ({
  start,
  end,
  color = "#64748b",
  radius = 0.05
}: {
  start: [number, number, number];
  end: [number, number, number];
  color?: string;
  radius?: number;
}) => {
  const p1 = useMemo(() => new THREE.Vector3(...start), [start]);
  const p2 = useMemo(() => new THREE.Vector3(...end), [end]);
  const length = useMemo(() => p1.distanceTo(p2), [p1, p2]);
  const midpoint = useMemo(() => p1.clone().add(p2).multiplyScalar(0.5), [p1, p2]);
  const orientation = useMemo(() => {
    const dir = p2.clone().sub(p1).normalize();
    return getQuaternionFromDirection(dir);
  }, [p1, p2]);

  return (
    <group position={[midpoint.x, midpoint.y, midpoint.z]} quaternion={orientation}>
      <Cylinder args={[radius, radius, length, 16]}>
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.2} />
      </Cylinder>
    </group>
  );
};

// ── 3D Molecule Geometry Renderers ────────────────────────────────────────────

// 1. BeCl2 - Linear
const BeCl2Molecule3D = ({ showLabels = true }: { showLabels?: boolean }) => {
  const bePos: [number, number, number] = [0, 0, 0];
  const cl1Pos: [number, number, number] = [-1.7, 0, 0];
  const cl2Pos: [number, number, number] = [1.7, 0, 0];

  return (
    <group>
      <Atom3D symbol="Be" position={bePos} radius={0.50} showLabels={showLabels} />
      <Atom3D symbol="Cl" position={cl1Pos} radius={0.46} showLabels={showLabels} />
      <Atom3D symbol="Cl" position={cl2Pos} radius={0.46} showLabels={showLabels} />

      <Bond start={bePos} end={cl1Pos} />
      <Bond start={bePos} end={cl2Pos} />
    </group>
  );
};

// 2. BF3 - Trigonal Planar
const BF3Molecule3D = ({ showLabels = true }: { showLabels?: boolean }) => {
  const bPos: [number, number, number] = [0, 0, 0];
  const r = 1.6;
  const f1Pos: [number, number, number] = [0, r, 0];
  const f2Pos: [number, number, number] = [r * Math.cos(-Math.PI / 6), r * Math.sin(-Math.PI / 6), 0];
  const f3Pos: [number, number, number] = [-r * Math.cos(-Math.PI / 6), r * Math.sin(-Math.PI / 6), 0];

  return (
    <group>
      <Atom3D symbol="B" position={bPos} radius={0.50} showLabels={showLabels} />
      <Atom3D symbol="F" position={f1Pos} radius={0.44} showLabels={showLabels} />
      <Atom3D symbol="F" position={f2Pos} radius={0.44} showLabels={showLabels} />
      <Atom3D symbol="F" position={f3Pos} radius={0.44} showLabels={showLabels} />

      <Bond start={bPos} end={f1Pos} />
      <Bond start={bPos} end={f2Pos} />
      <Bond start={bPos} end={f3Pos} />
    </group>
  );
};

// 3. CH4 - Tetrahedral
const CH4Molecule3D = ({ showLabels = true }: { showLabels?: boolean }) => {
  const cPos: [number, number, number] = [0, 0, 0];
  const r = 1.5;
  const h1Pos: [number, number, number] = [0, r, 0];
  const h2Pos: [number, number, number] = [r * (8 / 9) ** 0.5, -r / 3, 0];
  const h3Pos: [number, number, number] = [-r * (2 / 9) ** 0.5, -r / 3, r * (2 / 3) ** 0.5];
  const h4Pos: [number, number, number] = [-r * (2 / 9) ** 0.5, -r / 3, -r * (2 / 3) ** 0.5];

  return (
    <group>
      <Atom3D symbol="C" position={cPos} radius={0.52} showLabels={showLabels} />
      {[h1Pos, h2Pos, h3Pos, h4Pos].map((pos, idx) => (
        <group key={idx}>
          <Atom3D symbol="H" position={pos} radius={0.38} showLabels={showLabels} />
          <Bond start={cPos} end={pos} />
        </group>
      ))}
    </group>
  );
};

// 4. PCl5 - Trigonal Bipyramidal
const PCl5Molecule3D = ({ showLabels = true }: { showLabels?: boolean }) => {
  const pPos: [number, number, number] = [0, 0, 0];
  const rAxial = 1.55;
  const rEq = 1.4;

  const clAx1: [number, number, number] = [0, rAxial, 0];
  const clAx2: [number, number, number] = [0, -rAxial, 0];

  const clEq1: [number, number, number] = [rEq, 0, 0];
  const clEq2: [number, number, number] = [-rEq * 0.5, 0, rEq * 0.866];
  const clEq3: [number, number, number] = [-rEq * 0.5, 0, -rEq * 0.866];

  return (
    <group>
      <Atom3D symbol="P" position={pPos} radius={0.52} showLabels={showLabels} />
      {[clAx1, clAx2, clEq1, clEq2, clEq3].map((pos, idx) => (
        <group key={idx}>
          <Atom3D symbol="Cl" position={pos} radius={0.42} showLabels={showLabels} />
          <Bond start={pPos} end={pos} />
        </group>
      ))}
    </group>
  );
};

// 5. SF6 - Octahedral
const SF6Molecule3D = ({ showLabels = true }: { showLabels?: boolean }) => {
  const sPos: [number, number, number] = [0, 0, 0];
  const r = 1.4;

  const fPositions: [number, number, number][] = [
    [r, 0, 0],
    [-r, 0, 0],
    [0, r, 0],
    [0, -r, 0],
    [0, 0, r],
    [0, 0, -r],
  ];

  return (
    <group>
      <Atom3D symbol="S" position={sPos} radius={0.52} showLabels={showLabels} />
      {fPositions.map((pos, idx) => (
        <group key={idx}>
          <Atom3D symbol="F" position={pos} radius={0.40} showLabels={showLabels} />
          <Bond start={sPos} end={pos} />
        </group>
      ))}
    </group>
  );
};

// Single 3D Molecule Switcher Component
const Molecule3DRenderer = ({
  code,
  isHighlighted = false,
  autoRotate = true,
  showLabels = true
}: {
  code: string;
  isHighlighted?: boolean;
  autoRotate?: boolean;
  showLabels?: boolean;
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current && autoRotate) {
      groupRef.current.rotation.y += delta * 0.45;
    }
  });

  return (
    <group ref={groupRef} scale={isHighlighted ? [0.95, 0.95, 0.95] : [0.8, 0.8, 0.8]}>
      {code === 'BeCl2' && <BeCl2Molecule3D showLabels={showLabels} />}
      {code === 'BF3' && <BF3Molecule3D showLabels={showLabels} />}
      {code === 'CH4' && <CH4Molecule3D showLabels={showLabels} />}
      {code === 'PCl5' && <PCl5Molecule3D showLabels={showLabels} />}
      {code === 'SF6' && <SF6Molecule3D showLabels={showLabels} />}
    </group>
  );
};

// Orbital Clue Lobe 3D Mini View for Step 1
const OrbitalClueLobe3D = ({ count }: { count: number }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.35;
      groupRef.current.rotation.x = 0.22; // slight 3D tilt to clearly show depth and geometry
    }
  });

  // Colors for clues
  const colors: Record<number, string> = {
    2: '#06b6d4',
    3: '#22c55e',
    4: '#3b82f6',
    5: '#f59e0b',
    6: '#a855f7',
  };
  const color = colors[count] || '#3b82f6';

  return (
    <group ref={groupRef} scale={0.82}>
      {/* Central Nucleus */}
      <Sphere args={[0.18, 24, 24]}>
        <meshStandardMaterial color="#1e293b" roughness={0.3} />
      </Sphere>

      {/* 2 hybrid orbitals (sp - Linear 180°) */}
      {count === 2 && (
        <group>
          <Sphere args={[0.38, 24, 24]} position={[-0.6, 0, 0]} scale={[1.2, 0.65, 0.65]}>
            <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
          </Sphere>
          <Sphere args={[0.38, 24, 24]} position={[0.6, 0, 0]} scale={[1.2, 0.65, 0.65]}>
            <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
          </Sphere>
        </group>
      )}

      {/* 3 hybrid orbitals (sp² - Trigonal Planar 120°) */}
      {count === 3 && (
        <group>
          {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((angle, idx) => (
            <group key={idx} rotation={[0, 0, angle]}>
              <Sphere args={[0.34, 24, 24]} position={[0, 0.58, 0]} scale={[0.65, 1.15, 0.65]}>
                <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
              </Sphere>
            </group>
          ))}
        </group>
      )}

      {/* 4 hybrid orbitals (sp³ - Tetrahedral 109.5°) */}
      {count === 4 && (
        <group>
          {[
            [0, 0.62, 0],
            [0.58, -0.22, 0],
            [-0.29, -0.22, 0.5],
            [-0.29, -0.22, -0.5],
          ].map((pos, idx) => (
            <Sphere key={idx} args={[0.31, 24, 24]} position={pos as any}>
              <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
            </Sphere>
          ))}
        </group>
      )}

      {/* 5 hybrid orbitals (sp³d - Trigonal Bipyramidal: 2 Axial + 3 Equatorial) */}
      {count === 5 && (
        <group>
          {/* 2 Axial Lobes (Top & Bottom along Y) */}
          <Sphere args={[0.27, 24, 24]} position={[0, 0.62, 0]} scale={[0.65, 1.15, 0.65]}>
            <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
          </Sphere>
          <Sphere args={[0.27, 24, 24]} position={[0, -0.62, 0]} scale={[0.65, 1.15, 0.65]}>
            <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
          </Sphere>
          {/* 3 Equatorial Lobes (Horizontal at 120°) */}
          {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((angle, idx) => (
            <group key={idx} rotation={[0, angle, 0]}>
              <Sphere args={[0.27, 24, 24]} position={[0.54, 0, 0]} scale={[1.15, 0.65, 0.65]}>
                <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
              </Sphere>
            </group>
          ))}
        </group>
      )}

      {/* 6 hybrid orbitals (sp³d² - Octahedral: 6 symmetric lobes along ±X, ±Y, ±Z) */}
      {count === 6 && (
        <group>
          {[
            { pos: [0, 0.56, 0], scale: [0.65, 1.15, 0.65] },
            { pos: [0, -0.56, 0], scale: [0.65, 1.15, 0.65] },
            { pos: [0.56, 0, 0], scale: [1.15, 0.65, 0.65] },
            { pos: [-0.56, 0, 0], scale: [1.15, 0.65, 0.65] },
            { pos: [0, 0, 0.56], scale: [0.65, 0.65, 1.15] },
            { pos: [0, 0, -0.56], scale: [0.65, 0.65, 1.15] },
          ].map((item, idx) => (
            <Sphere key={idx} args={[0.25, 24, 24]} position={item.pos as any} scale={item.scale as any}>
              <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} />
            </Sphere>
          ))}
        </group>
      )}
    </group>
  );
};

// ── MAIN PAGE COMPONENT ──────────────────────────────────────────────────────
export default function HybridizationMatchPuzzleGamePage({
  difficulty = 'level3',
  onExit
}: {
  difficulty?: string;
  onExit?: () => void;
}) {
  const router = useRouter();

  // Intro Target Screen State
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [introStep, setIntroStep] = useState<'mission' | 'instructions'>('mission');
  const [showExplanationModal, setShowExplanationModal] = useState<boolean>(false);

  // ── Game State ─────────────────────────────────────────────────────────────

  // Step 1 Orbital Clue assignments: count (2,3,4,5,6) -> assigned hybridization string
  const [clueAnswers, setClueAnswers] = useState<Record<number, string | null>>({
    2: null,
    3: null,
    4: null,
    5: null,
    6: null,
  });

  // Step 1 skipped: boxes unlocked by default
  const [boxesUnlocked, setBoxesUnlocked] = useState<boolean>(true);
  // Collapsed state for Step 1 when boxes are unlocked
  const [step1Collapsed, setStep1Collapsed] = useState<boolean>(false);

  // Active inspected molecule
  const [activeMoleculeId, setActiveMoleculeId] = useState<string>('BeCl2');

  // Matched molecules mapping: moleculeId -> boxKey ('A' | 'B' | 'C' | 'D' | 'E')
  const [matchedMolecules, setMatchedMolecules] = useState<Record<string, 'A' | 'B' | 'C' | 'D' | 'E'>>({});

  // Incorrectly placed molecules mapping: moleculeId -> boxKey ('A' | 'B' | 'C' | 'D' | 'E')
  const [incorrectMatches, setIncorrectMatches] = useState<Record<string, 'A' | 'B' | 'C' | 'D' | 'E'>>({});

  // Active step focus (1: 'Unlock', 2: 'Inspect', 3: 'Match', 4: 'Complete')
  const [activeStep, setActiveStep] = useState<number>(1);

  // Feedback State
  const [feedback, setFeedback] = useState<{
    type: 'correct' | 'incorrect' | null;
    message?: string;
  } | null>(null);

  // 3D View Inspection Controls
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const controlsRef = useRef<any>(null);

  // Modal State
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [showHud, setShowHud] = useState<boolean>(true);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleReset = () => {
    setMatchedMolecules({});
    setIncorrectMatches({});
    setClueAnswers({});
    setBoxesUnlocked(true);
    setActiveStep(2);
    setStep1Collapsed(false);
    setShowSuccessModal(false);
    setFeedback(null);
  };

  // Ref for lower section
  const mainGameplayRef = useRef<HTMLDivElement>(null);

  // Active molecule item lookup
  const activeMolecule = useMemo(() => {
    return MOLECULES.find((m) => m.id === activeMoleculeId) || MOLECULES[0];
  }, [activeMoleculeId]);

  // Matches Count (0/5)
  const matchesCount = useMemo(() => Object.keys(matchedMolecules).length, [matchedMolecules]);

  // When boxes are unlocked, auto-collapse Step 1 & bring main gameplay cleanly into view
  useEffect(() => {
    if (boxesUnlocked) {
      setStep1Collapsed(true);
      if (mainGameplayRef.current) {
        setTimeout(() => {
          mainGameplayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      }
    }
  }, [boxesUnlocked]);

  // Trigger Completion Screen when all 5 molecules are correctly matched
  useEffect(() => {
    if (matchesCount === 5) {
      setActiveStep(4);
    }
  }, [matchesCount]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  // Step 1: Assign Hybridization to Orbital Clue Card
  const handleAssignClue = (orbitalCount: number, selectedHybrid: string) => {
    const updated = { ...clueAnswers, [orbitalCount]: selectedHybrid };
    setClueAnswers(updated);

    const targets: Record<number, string> = {
      2: 'sp',
      3: 'sp²',
      4: 'sp³',
      5: 'sp³d',
      6: 'sp³d²',
    };

    let allCorrect = true;
    for (const c of [2, 3, 4, 5, 6]) {
      if (updated[c] !== targets[c]) {
        allCorrect = false;
        break;
      }
    }

    if (allCorrect) {
      setBoxesUnlocked(true);
      setFeedback({
        type: 'correct',
        message: '✓ Boxes Unlocked Successfully! Proceed to inspect & match molecules.',
      });
      setActiveStep(2);
    } else {
      setBoxesUnlocked(false);
    }
  };

  // Reset 3D Inspection Camera
  const handleResetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
    setZoomLevel(1);
    setAutoRotate(true);
  };

  // Step 2 & 3: Attempt to Match Molecule to Target Box
  const handleMatchToBox = (moleculeId: string, boxKey: 'A' | 'B' | 'C' | 'D' | 'E') => {
    if (!boxesUnlocked) {
      setFeedback({
        type: 'incorrect',
        message: 'Complete Step 1 to unlock the hybridization boxes first.',
      });
      return;
    }

    const targetMolecule = MOLECULES.find((m) => m.id === moleculeId);
    if (!targetMolecule) return;

    // If molecule is already correctly matched or placed in an incorrect box, ignore
    if (matchedMolecules[moleculeId] || incorrectMatches[moleculeId]) return;

    // If target box is already occupied by any molecule, ignore
    const isBoxOccupied = Object.values(matchedMolecules).includes(boxKey) || Object.values(incorrectMatches).includes(boxKey);
    if (isBoxOccupied) return;

    if (targetMolecule.correctBox === boxKey) {
      // Correct Match!
      const updatedMatches = {
        ...matchedMolecules,
        [moleculeId]: boxKey as 'A' | 'B' | 'C' | 'D' | 'E',
      };
      setMatchedMolecules(updatedMatches);
      setActiveStep(3);

      setFeedback(null);

      // Automatically select the next unmatched molecule
      const nextUnmatched = MOLECULES.find((m) => !updatedMatches[m.id] && !incorrectMatches[m.id]);
      if (nextUnmatched) {
        setTimeout(() => {
          setActiveMoleculeId(nextUnmatched.id);
        }, 400);
      }
    } else {
      // Incorrect Match: Droppable into the red box with instant revert option
      setIncorrectMatches((prev) => ({
        ...prev,
        [moleculeId]: boxKey,
      }));

      setActiveMoleculeId(moleculeId);

      setFeedback({
        type: 'incorrect',
        message: '✕ Incorrect Match! Look closely at the 3D domain arrangement.',
      });
    }
  };

  // Instant Revert Handler to return an incorrectly dropped molecule back to the pool
  const handleRevert = (moleculeId: string) => {
    setIncorrectMatches((prev) => {
      const updated = { ...prev };
      delete updated[moleculeId];
      return updated;
    });
    setActiveMoleculeId(moleculeId);
    setFeedback(null);
  };

  // Full Game Reset
  const handleResetGame = () => {
    setClueAnswers({ 2: null, 3: null, 4: null, 5: null, 6: null });
    setBoxesUnlocked(true);
    setStep1Collapsed(false);
    setMatchedMolecules({});
    setIncorrectMatches({});
    setActiveMoleculeId('BeCl2');
    setFeedback(null);
    setShowSuccessModal(false);
    setActiveStep(2);
  };

  // Touch Drag-and-Drop state for Mobile
  const [touchDragInfo, setTouchDragInfo] = useState<{
    active: boolean;
    moleculeId: string | null;
    x: number;
    y: number;
  } | null>(null);

  const handleTouchStart = (e: React.TouchEvent, moleculeId: string) => {
    if (!boxesUnlocked) return;
    const touch = e.touches[0];
    setActiveMoleculeId(moleculeId);
    setTouchDragInfo({
      active: true,
      moleculeId,
      x: touch.clientX,
      y: touch.clientY,
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchDragInfo || !touchDragInfo.active) return;
    const touch = e.touches[0];
    setTouchDragInfo((prev) => (prev ? { ...prev, x: touch.clientX, y: touch.clientY } : null));
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchDragInfo || !touchDragInfo.active || !touchDragInfo.moleculeId) {
      setTouchDragInfo(null);
      return;
    }
    const touch = e.changedTouches[0];
    const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
    const boxCard = targetEl?.closest('[data-box-key]');
    if (boxCard) {
      const boxKey = boxCard.getAttribute('data-box-key') as 'A' | 'B' | 'C' | 'D' | 'E';
      if (boxKey) {
        handleMatchToBox(touchDragInfo.moleculeId, boxKey);
      }
    }
    setTouchDragInfo(null);
  };

  // HTML5 Drag and Drop Support
  const handleMoleculeDragStart = (e: React.DragEvent, moleculeId: string) => {
    e.dataTransfer.setData('text/plain', moleculeId);
  };

  const handleBoxDrop = (e: React.DragEvent, boxKey: 'A' | 'B' | 'C' | 'D' | 'E') => {
    e.preventDefault();
    const moleculeId = e.dataTransfer.getData('text/plain');
    if (moleculeId) {
      handleMatchToBox(moleculeId, boxKey);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans rounded-3xl border border-slate-200 shadow-xl flex flex-col p-1.5 sm:p-2.5 gap-1.5 sm:gap-2"
    >
      {/* ── INTRO MISSION & INSTRUCTIONS VIEW OVERLAY (NO SCROLL AT HEIGHT 376) ── */}
      {!gameStarted && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-1.5 sm:p-2.5 bg-white/95 backdrop-blur-md overflow-y-auto">
          {/* Top Header Bar: Exit Button Only */}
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

          {/* STEP 1: MISSION SCREEN (COMPACT, FITS AT HEIGHT 376) */}
          {introStep === 'mission' && (
            <div className="max-w-3xl mx-auto my-auto text-center space-y-2 sm:space-y-4 z-10 px-2 sm:px-4 py-1 animate-in fade-in duration-200">
              <div className="text-[#2563EB] text-[10px] sm:text-xs font-mono font-bold tracking-[0.2em] uppercase">
                HYBRIDIZATION &amp; ORBITAL OVERLAP
              </div>

              <h1 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Inspect each 3D molecule and match it to its correct hybridization!
              </h1>

              <div className="pt-1.5 sm:pt-2">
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

          {/* STEP 2: INSTRUCTIONS SCREEN (WITH IMAGES, NO SUBTITLE TEXT, FULLY VISIBLE AT HEIGHT 376) */}
          {introStep === 'instructions' && (
            <div className="max-w-xl mx-auto my-auto flex flex-col justify-between z-10 px-2 sm:px-3 py-0.5 animate-in fade-in duration-200 w-full flex-1">
              {/* Header Title */}
              <div className="text-center pt-0.5 pb-1 sm:pb-1.5">
                <h2 className="text-[#1E293B] text-xs sm:text-sm md:text-base font-black tracking-wide uppercase">
                  INSTRUCTIONS TO PLAY
                </h2>
              </div>

              {/* Horizontal Instruction Cards Grid - side-by-side in landscape */}
              <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-2 gap-2 sm:gap-3.5 w-full mx-auto my-auto items-stretch">
                {/* 1. Inspect 3D Molecule */}
                <div className="bg-white rounded-xl sm:rounded-2xl p-2 sm:p-2.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                        1
                      </div>
                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                        Inspect 3D Molecule
                      </h3>
                    </div>
                    <div className="mt-1">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 font-bold text-[9px] sm:text-[10px] tracking-wide">
                        3D Geometry
                      </span>
                    </div>
                    <p className="text-slate-600 font-medium text-[10px] sm:text-[11px] leading-tight mt-0.5 sm:mt-1">
                      Select any molecule to rotate and inspect its 3D bond geometry.
                    </p>
                  </div>

                  <div className="w-full h-18 sm:h-22 md:h-24 rounded-lg overflow-hidden bg-slate-50 border border-slate-200 shadow-inner flex items-center justify-center p-1 mt-1 sm:mt-1.5">
                    <svg viewBox="0 0 200 90" className="w-full h-full">
                      <defs>
                        <radialGradient id="clGrad" cx="35%" cy="30%" r="70%">
                          <stop offset="0%" stopColor="#34d399" />
                          <stop offset="55%" stopColor="#10b981" />
                          <stop offset="100%" stopColor="#047857" />
                        </radialGradient>
                        <radialGradient id="beGrad" cx="35%" cy="30%" r="70%">
                          <stop offset="0%" stopColor="#60a5fa" />
                          <stop offset="55%" stopColor="#2563eb" />
                          <stop offset="100%" stopColor="#1e3a8a" />
                        </radialGradient>
                      </defs>
                      <line x1="48" y1="45" x2="152" y2="45" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
                      <circle cx="44" cy="45" r="19" fill="url(#clGrad)" />
                      <text x="44" y="49" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily="sans-serif">Cl</text>
                      <circle cx="100" cy="45" r="22" fill="url(#beGrad)" />
                      <text x="100" y="49" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900" fontFamily="sans-serif">Be</text>
                      <circle cx="156" cy="45" r="19" fill="url(#clGrad)" />
                      <text x="156" y="49" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily="sans-serif">Cl</text>
                    </svg>
                  </div>
                </div>

                {/* 2. Match molecules */}
                <div className="bg-white rounded-xl sm:rounded-2xl p-2 sm:p-2.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                        2
                      </div>
                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                        Match Molecules
                      </h3>
                    </div>
                    <div className="mt-1">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 font-bold text-[9px] sm:text-[10px] tracking-wide">
                        Tap in Box
                      </span>
                    </div>
                    <p className="text-slate-600 font-medium text-[10px] sm:text-[11px] leading-tight mt-0.5 sm:mt-1">
                      Tap each molecule and place it into its matching hybridization box.
                    </p>
                  </div>

                  <div className="w-full h-18 sm:h-22 md:h-24 rounded-lg overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-1 mt-1 sm:mt-1.5">
                    <img
                      src="/images/hybridization/l3_step2_drop_molecules.svg"
                      alt="Step 2: Drop molecules"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons: Back and Play */}
              <div className="pt-1.5 sm:pt-2 pb-0.5 flex items-center justify-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIntroStep('mission')}
                  className="px-5 sm:px-6 py-1 rounded-full font-extrabold text-[11px] sm:text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 shadow-md flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
                  <span>BACK</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGameStarted(true)}
                  className="px-6 sm:px-8 py-1 rounded-full font-extrabold text-[11px] sm:text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-1.5 cursor-pointer transition-all transform hover:scale-105 active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>PLAY</span>
                </button>
              </div>
            </div>
          )}

          <div className="h-2 shrink-0" />
        </div>
      )}

      {/* Floating touch drag avatar */}
      {touchDragInfo?.active && touchDragInfo.moleculeId && (
        <div
          className="fixed z-[300] pointer-events-none px-3 py-1.5 rounded-xl bg-blue-600 text-white font-black text-xs shadow-2xl border-2 border-white -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5"
          style={{ left: `${touchDragInfo.x}px`, top: `${touchDragInfo.y}px` }}
        >
          <span>{MOLECULES.find((m) => m.id === touchDragInfo.moleculeId)?.formula}</span>
        </div>
      )}

      {/* ── TOP TOOLBAR HEADER (EXIT, TARGET COMPLETED BADGE, EXPLANATION) ── */}
      <div className="w-full flex items-center justify-between z-20 shrink-0 gap-2">
        {/* Top Left: Exit Button Only */}
        <button
          type="button"
          onClick={() => (onExit ? onExit() : exitSimulation())}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer shrink-0"
          title="Exit Simulation (Back to App)"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>EXIT</span>
        </button>

        {/* Center: Target Completed Badge (shown with green light color as used in Level 1 & Level 2) */}
        {matchesCount === 5 ? (
          <div className="bg-emerald-600/85 border border-emerald-400/60 backdrop-blur-md text-white px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-xl shadow-md flex items-center gap-2 select-none animate-in fade-in zoom-in-95 duration-300">
            <div className="w-4 h-4 rounded-md bg-white/20 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3 h-3 text-white" />
            </div>
            <div className="text-left">
              <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-100 leading-tight">
                Target Completed (100%)
              </div>
              <div className="text-[9px] sm:text-[10px] font-medium text-white/95 leading-tight hidden xs:block">
                All 5 Molecules Successfully Matched to Hybridization Boxes!
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Top Right: Explanation Button Only */}
        <button
          type="button"
          onClick={() => setShowExplanationModal(true)}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition active:scale-95 shadow-md shadow-sky-600/25 cursor-pointer shrink-0"
          title="View Theory & Explanation"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>EXPLANATION</span>
        </button>
      </div>

      {/* ── MAIN GAMEPLAY AREA ── */}
      {!boxesUnlocked ? (
        /* ── PHASE 1: STEP 1 UNLOCK THE HYBRIDIZATION BOXES (5 ORBITAL CARDS GRID) ── */
        <section className="flex-1 w-full bg-white border border-slate-200 rounded-2xl p-1.5 sm:p-2.5 shadow-sm flex flex-col justify-between min-h-0 overflow-y-auto overflow-x-hidden">
          {/* Header Row */}
          <div className="flex items-center gap-1.5 mb-0.5 pb-0.5 border-b border-slate-100 shrink-0">
            <div className="w-4 h-4 rounded-full bg-blue-600 text-white font-extrabold text-[9px] flex items-center justify-center shrink-0">
              1
            </div>
            <div>
              <h2 className="text-[11px] sm:text-xs font-extrabold text-[#1E293B] leading-tight">
                Unlock the Hybridization Boxes
              </h2>
              <p className="text-[8.5px] sm:text-[9.5px] text-[#64748B] font-medium leading-tight">
                Match the number of hybrid orbitals to the correct hybridization.
              </p>
            </div>
          </div>

          {/* 5 Orbital Cards Grid */}
          <div className="grid grid-cols-5 gap-1 sm:gap-2 flex-1 min-h-0 items-stretch py-0.5">
            {[2, 3, 4, 5, 6].map((count) => {
              const assigned = clueAnswers[count];
              const targets: Record<number, string> = { 2: 'sp', 3: 'sp²', 4: 'sp³', 5: 'sp³d', 6: 'sp³d²' };
              const isCorrect = assigned === targets[count];
              const isIncorrect = !!assigned && assigned !== targets[count];

              return (
                <div
                  key={count}
                  className={`border rounded-xl p-1 sm:p-1.5 flex flex-col items-center justify-between text-center transition-all min-h-0 overflow-hidden h-full ${
                    isCorrect
                      ? 'border-emerald-400 bg-emerald-50/60 shadow-xs'
                      : isIncorrect
                        ? 'border-red-400 bg-red-50/60 shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:border-blue-300'
                  }`}
                >
                  {/* 3D Mini Canvas Lobe */}
                  <div className="w-full flex-1 min-h-[40px] sm:min-h-[50px] rounded-lg bg-white border border-slate-200 overflow-hidden relative shadow-inner pointer-events-none">
                    <Canvas camera={{ position: [0, 0, 3.4], fov: 45 }}>
                      <ambientLight intensity={1.1} />
                      <directionalLight position={[3, 4, 2]} intensity={1.5} />
                      <OrbitalClueLobe3D count={count} />
                    </Canvas>
                  </div>

                  <span className="text-[9px] sm:text-[10.5px] font-extrabold text-[#1E293B] mt-0.5 shrink-0 leading-tight">
                    {count} hybrid orbitals
                  </span>

                  {/* Dropdown Selector */}
                  <select
                    disabled={boxesUnlocked}
                    value={assigned || ''}
                    onChange={(e) => handleAssignClue(count, e.target.value)}
                    className={`mt-0.5 w-full text-[9px] sm:text-[10.5px] font-mono font-bold rounded-lg px-1 py-0.5 text-center border focus:outline-none transition-all cursor-pointer shrink-0 ${
                      isCorrect
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : isIncorrect
                          ? 'bg-red-50 border-red-400 text-red-700'
                          : 'bg-white border-slate-200 text-[#1E293B] hover:border-blue-300'
                    }`}
                  >
                    <option value="">Select...</option>
                    <option value="sp">sp</option>
                    <option value="sp²">sp²</option>
                    <option value="sp³">sp³</option>
                    <option value="sp³d">sp³d</option>
                    <option value="sp³d²">sp³d²</option>
                  </select>

                  {isIncorrect && (
                    <span className="text-[7.5px] sm:text-[8px] font-bold text-red-600 mt-0.5 leading-none shrink-0 truncate max-w-full">
                      ✕ Incorrect
                    </span>
                  )}
                  {isCorrect && (
                    <span className="text-[7.5px] sm:text-[8px] font-bold text-emerald-600 mt-0.5 leading-none shrink-0 truncate max-w-full">
                      ✓ Correct
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* ── PHASE 2: STEP 2 & 3: MAIN 3-PANEL GAMEPLAY AREA (NO BANNER, 100% HEIGHT) ── */
        <div
          ref={mainGameplayRef}
          className="flex-1 w-full flex flex-col sm:flex-row gap-2 sm:gap-3 sm:divide-x sm:divide-slate-200/80 items-stretch min-h-0 animate-in fade-in duration-300"
        >
          {/* ── PANEL 1 (LEFT): (2) MOLECULES (35% Width) ────────────────────── */}
          <section className="w-full sm:w-[35%] flex flex-col justify-between min-h-0 flex-1">
            <div className="flex flex-col flex-1 min-h-0 justify-between">
              <div className="mb-1.5 pb-1 border-b border-slate-100 shrink-0">
                <h3 className="text-sm sm:text-base font-extrabold text-[#1E293B] leading-tight">
                  Molecules
                </h3>
              </div>

              {/* 5 Molecule Cards Grid */}
              <div className="grid grid-cols-2 gap-1 p-0.5 flex-1 min-h-0 auto-rows-fr">
                {MOLECULES.map((mol) => {
                  const isMatched = !!matchedMolecules[mol.id];
                  const isIncorrect = !!incorrectMatches[mol.id];
                  const isSelected = activeMoleculeId === mol.id;
                  const cardStyle = MOLECULE_CARD_STYLES[mol.id] || MOLECULE_CARD_STYLES.BeCl2;

                  return (
                    <div
                      key={mol.id}
                      draggable={!isMatched && !isIncorrect}
                      onDragStart={(e) => handleMoleculeDragStart(e, mol.id)}
                      onTouchStart={(e) => !isIncorrect && handleTouchStart(e, mol.id)}
                      onClick={() => setActiveMoleculeId(mol.id)}
                      className={`border-2 rounded-xl p-1 flex flex-col items-center justify-between text-center cursor-pointer transition-all relative h-full w-full min-h-0 ${cardStyle.bg} ${
                        isMatched
                          ? 'border-emerald-400 bg-emerald-50/50'
                          : isIncorrect
                            ? 'border-red-300 bg-red-50/40 opacity-75'
                            : isSelected
                              ? `${cardStyle.glow} scale-[1.01]`
                              : `${cardStyle.border} ${cardStyle.hover}`
                      }`}
                    >
                      <Move className="w-2.5 h-2.5 text-slate-400 opacity-60 absolute top-1 right-1 pointer-events-none" />

                      {isMatched && (
                        <div className="absolute top-1 right-1 w-3 h-3 rounded-full bg-emerald-500 text-white font-extrabold flex items-center justify-center text-[8px] shadow-sm z-10">
                          ✓
                        </div>
                      )}

                      {isIncorrect && (
                        <div className="absolute top-1 right-1 w-3 h-3 rounded-full bg-red-500 text-white font-extrabold flex items-center justify-center text-[8px] shadow-sm z-10" title="Placed incorrectly">
                          ✕
                        </div>
                      )}

                      <div className="w-full flex-1 min-h-[28px] rounded-lg bg-white border border-slate-200 overflow-hidden relative shadow-inner">
                        <Canvas camera={{ position: [0, 0, 4.8], fov: 45 }}>
                          <ambientLight intensity={0.85} />
                          <directionalLight position={[6, 9, 7]} intensity={1.8} />
                          <pointLight position={[0, 2, 5]} intensity={0.9} color="#ffffff" />
                          <Molecule3DRenderer code={mol.id} autoRotate={!isMatched && !isIncorrect} showLabels={false} />
                        </Canvas>
                      </div>

                      <div className="mt-0.5 text-center shrink-0">
                        <div className="text-[10px] sm:text-[11px] font-extrabold text-[#1E293B] leading-tight">{mol.formula}</div>
                        <div className="text-[8px] sm:text-[9px] font-semibold text-[#64748B] truncate max-w-[80px] sm:max-w-none">{mol.centralAtomName}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── PANEL 2 (MIDDLE): (3) HYBRIDIZATION BOXES (35% Width) ────────── */}
          <section className="w-full sm:w-[35%] sm:pl-3 flex flex-col justify-between min-h-0 flex-1">
            <div className="flex flex-col flex-1 min-h-0 justify-between">
              <div className="mb-1.5 pb-1 border-b border-slate-100 shrink-0">
                <h3 className="text-sm sm:text-base font-extrabold text-[#1E293B] leading-tight">
                  Hybridization Boxes
                </h3>
              </div>

              {/* 5 Target Box Cards Grid */}
              <div className="grid grid-cols-2 gap-1 p-0.5 flex-1 min-h-0 auto-rows-fr">
                {(['A', 'B', 'C', 'D', 'E'] as const).map((boxKey) => {
                  const info = BOX_MAPPINGS[boxKey];
                  const matchedMolId = Object.keys(matchedMolecules).find(
                    (mId) => matchedMolecules[mId] === boxKey
                  );
                  const matchedMol = MOLECULES.find((m) => m.id === matchedMolId);

                  const incorrectMolId = Object.keys(incorrectMatches).find(
                    (mId) => incorrectMatches[mId] === boxKey
                  );
                  const incorrectMol = MOLECULES.find((m) => m.id === incorrectMolId);

                  return (
                    <div
                      key={boxKey}
                      data-box-key={boxKey}
                      onDrop={(e) => handleBoxDrop(e, boxKey)}
                      onDragOver={handleDragOver}
                      onClick={() => !matchedMol && !incorrectMol && handleMatchToBox(activeMoleculeId, boxKey)}
                      className={`border-2 rounded-xl p-1 flex flex-col items-center justify-between transition-all h-full w-full min-h-0 ${
                        matchedMol
                          ? 'border-emerald-400 bg-emerald-50/50 shadow-sm cursor-default'
                          : incorrectMol
                            ? 'border-red-400 bg-red-50/70 shadow-sm cursor-default'
                            : 'bg-slate-50 border-blue-200 bg-blue-50/30 hover:border-blue-400 hover:scale-[1.01] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1.5 shrink-0">
                        <span className="text-xs sm:text-sm font-extrabold text-[#1E293B] leading-none">{boxKey}</span>
                        <span className={`text-[10px] sm:text-[11px] font-mono font-bold leading-none ${
                          matchedMol
                            ? 'text-emerald-700'
                            : incorrectMol
                              ? 'text-red-600'
                              : 'text-blue-700'
                        }`}>
                          {info.hybridization}
                        </span>
                      </div>

                      {/* Drop Zone Box */}
                      <div className={`w-full mt-1 flex-1 min-h-0 rounded-lg border-2 border-dashed flex flex-col items-center justify-center transition-all p-1 overflow-hidden ${
                        matchedMol
                          ? 'border-emerald-300 bg-white text-emerald-800 font-extrabold text-xs'
                          : incorrectMol
                            ? 'border-red-300 bg-white text-red-800 font-extrabold'
                            : 'border-slate-300 bg-white text-[#64748B]'
                      }`}>
                        {matchedMol ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="text-xs font-extrabold text-emerald-800">{matchedMol.formula}</span>
                            <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 text-white text-[9px] flex items-center justify-center font-extrabold">✓</span>
                          </div>
                        ) : incorrectMol ? (
                          <div className="flex flex-col items-center justify-center gap-0.5 w-full text-center">
                            <div className="flex items-center justify-center gap-1">
                              <span className="text-[11px] font-extrabold text-red-700 leading-none">{incorrectMol.formula}</span>
                              <span className="w-3 h-3 rounded-full bg-red-500 text-white text-[8px] flex items-center justify-center font-extrabold shrink-0">✕</span>
                            </div>
                            <span className="text-[10px] font-extrabold text-red-600 leading-tight">Incorrect Match</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRevert(incorrectMol.id);
                              }}
                              className="px-2 py-0.5 rounded bg-red-100 hover:bg-red-200 text-red-700 border border-red-300 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-xs leading-tight"
                              title="Revert molecule"
                            >
                              <RotateCcw className="w-2.5 h-2.5 shrink-0" />
                              <span>Revert</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[8px] font-mono font-bold text-[#64748B]">DROP</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── PANEL 3 (RIGHT): 3D MOLECULE INSPECTION VIEWER (30% Width) ───── */}
          <section className="w-full sm:w-[30%] sm:pl-3 flex flex-col justify-between min-h-0 flex-1">
            <div className="shrink-0">
              <div className="flex items-center justify-between mb-1 pb-1 border-b border-slate-100">
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#1E293B] tracking-tight truncate">{activeMolecule.formula}</h3>
                  <p className="text-[10px] font-bold text-[#64748B] truncate">{activeMolecule.centralAtomName}</p>
                </div>

                {feedback && feedback.type === 'correct' && (
                  <div className="px-1.5 py-0.5 rounded-lg text-[9px] font-bold border transition-all shrink-0 ml-1 bg-emerald-50 border-emerald-200 text-emerald-800">
                    {feedback.message}
                  </div>
                )}
              </div>
            </div>

            {/* 3D Canvas View Container */}
            <div className="relative bg-[#f8fafc] border border-slate-200 rounded-xl overflow-hidden flex-1 min-h-[120px] flex items-center justify-center shadow-inner my-0.5">
              <Canvas camera={{ position: [0, 0, 6.2 / zoomLevel], fov: 45 }}>
                <ambientLight intensity={0.85} />
                <directionalLight position={[6, 9, 7]} intensity={1.8} />
                <directionalLight position={[-6, -4, 4]} intensity={0.6} color="#818cf8" />
                <pointLight position={[0, 2, 5]} intensity={0.9} color="#ffffff" />
                <Sparkles count={24} scale={4} size={2} speed={0.4} color="#38bdf8" />
                <Molecule3DRenderer
                  code={activeMolecule.id}
                  isHighlighted={true}
                  autoRotate={autoRotate}
                  showLabels={gameStarted && !showExplanationModal && !showSuccessModal}
                />
                <OrbitControls ref={controlsRef} enableZoom={true} />
              </Canvas>
            </div>
          </section>
        </div>
      )}

      {/* ── EDUCATIONAL EXPLANATION & THEORY PAGE (FULL CANVAS / WHOLE SCREEN) ── */}
      {showExplanationModal && (
        <div className="absolute inset-0 z-50 bg-white flex flex-col overflow-hidden text-black animate-in fade-in duration-200 select-text">
          {/* Header Bar */}
          <div className="flex items-center justify-between px-4 sm:px-8 py-3 border-b border-neutral-300 bg-white shrink-0">
            <div>
              <h2 className="text-base sm:text-xl font-bold text-black tracking-tight">
                Hybridization &amp; Molecular Geometries Guide
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Mastering Steric Numbers, Hybrid Orbitals, and 3D Molecular Shapes
              </p>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setShowExplanationModal(false)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black font-semibold text-xs transition-all cursor-pointer border border-neutral-300 active:scale-95"
            >
              <X className="w-4 h-4 text-black" />
              <span>Close</span>
            </button>
          </div>

          {/* Scrollable Content Body (Clean Box-Free Style with Theory & Reference Points) */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5 text-slate-700 text-xs sm:text-sm leading-relaxed w-full">
            {/* Section 1: Core Theory */}
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-[11px] shrink-0">
                  1
                </span>
                What is Orbital Hybridization?
              </h3>
              <p className="text-slate-700 leading-relaxed">
                <strong>Hybridization</strong> is the mixing of atomic orbitals (<em>s</em>, <em>p</em>, <em>d</em>) of comparable energy on a central atom to form new equivalent <strong>hybrid orbitals</strong>. These lobes point as far apart as possible in 3D space to minimize electron-pair repulsion.
              </p>
              <p className="font-mono font-bold text-sky-700 text-xs sm:text-sm">
                Golden Rule: Number of Hybrid Orbitals Formed = Number of Atomic Orbitals Mixed
              </p>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            {/* Section 2: Steric Number Shortcut */}
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-[11px] shrink-0">
                  2
                </span>
                Steric Number (SN) Shortcut
              </h3>
              <p className="font-mono font-bold text-indigo-700 text-xs sm:text-sm">
                SN = (Number of σ-Bonds) + (Number of Lone Pairs on Central Atom)
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                <li>
                  <strong className="text-cyan-700 font-mono">SN = 2 → sp:</strong> 1s + 1p → Linear (<strong>180°</strong>)
                </li>
                <li>
                  <strong className="text-emerald-700 font-mono">SN = 3 → sp²:</strong> 1s + 2p → Trigonal Planar (<strong>120°</strong>)
                </li>
                <li>
                  <strong className="text-violet-700 font-mono">SN = 4 → sp³:</strong> 1s + 3p → Tetrahedral (<strong>109.5°</strong>)
                </li>
                <li>
                  <strong className="text-amber-700 font-mono">SN = 5 → sp³d:</strong> 1s + 3p + 1d → Trigonal Bipyramidal (<strong>90° / 120°</strong>)
                </li>
                <li>
                  <strong className="text-rose-700 font-mono">SN = 6 → sp³d²:</strong> 1s + 3p + 2d → Octahedral (<strong>90°</strong>)
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            {/* Section 3: Molecule Reference Points */}
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-[11px] shrink-0">
                  3
                </span>
                Molecule Reference Points
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-cyan-700">BeCl₂ (sp, 180°):</strong> 2 σ-bonds + 0 LP → Linear, non-polar (μ = 0).
                </li>
                <li>
                  <strong className="text-emerald-700">BF₃ (sp², 120°):</strong> 3 σ-bonds + 0 LP → Trigonal Planar; incomplete octet makes it a strong Lewis acid.
                </li>
                <li>
                  <strong className="text-violet-700">CH₄ (sp³, 109.5°):</strong> 4 equivalent C–H σ-bonds + 0 LP → Symmetric Tetrahedral (μ = 0).
                </li>
                <li>
                  <strong className="text-amber-700">PCl₅ (sp³d, 90° &amp; 120°):</strong> 5 σ-bonds + 0 LP → Trigonal Bipyramidal; axial P–Cl bonds are longer and weaker than equatorial bonds due to 90° repulsions.
                </li>
                <li>
                  <strong className="text-rose-700">SF₆ (sp³d², 90°):</strong> 6 identical S–F σ-bonds + 0 LP → Symmetric Octahedral, sterically shielded and chemically inert.
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            {/* Section 4: How to Play */}
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-[11px] shrink-0">
                  4
                </span>
                How to Play
              </h3>
              <p className="text-slate-700">
                Select any molecule to inspect its 3D geometry, count the bonded atoms around the central atom (SN), and tap the matching hybridization box!
              </p>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="p-3.5 border-t border-neutral-300 bg-white shrink-0 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setShowExplanationModal(false)}
              className="px-8 py-2.5 rounded-full font-black text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer transform hover:scale-105 active:scale-95"
            >
              RESUME CHALLENGE
            </button>
          </div>
        </div>
      )}

      {/* ── FINAL SUCCESS COMPLETION MODAL ───────────────────────────────── */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative text-center animate-in fade-in zoom-in-95 my-auto text-[#1E293B]">
            <button
              type="button"
              onClick={() => setShowSuccessModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full bg-slate-100 text-[#64748B] hover:text-[#1E293B] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto mb-2.5 shadow-sm">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-[#1E293B] tracking-tight mb-1">
              🎉 Level 3 Completed!
            </h2>
            <p className="text-xs text-[#64748B] font-medium mb-3">
              Successfully matched all 5 molecules to their correct hybridization boxes!
            </p>

            <div className="inline-block bg-emerald-50 border border-emerald-200 px-3.5 py-0.5 rounded-full text-xs font-bold text-emerald-800 mb-3 font-mono">
              Score: 5/5 Correct (100%)
            </div>

            {/* Summary Table */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-left mb-4 overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="text-blue-700 border-b border-slate-200 text-[10px]">
                    <th className="pb-1 font-bold text-left">Molecule</th>
                    <th className="pb-1 font-bold text-center">Hybridization</th>
                    <th className="pb-1 font-bold text-right">Geometry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {MOLECULES.map((m) => (
                    <tr key={m.id} className="text-[#1E293B]">
                      <td className="py-1 font-bold">{m.formula} ({m.name})</td>
                      <td className="py-1 text-center text-blue-700 font-bold">{m.hybridization}</td>
                      <td className="py-1 text-right text-purple-700">{m.geometry}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleResetGame}
                className="flex-1 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#1E293B] py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer"
              >
                Replay Challenge
              </button>

              <button
                type="button"
                onClick={() => (onExit ? onExit() : router.back())}
                className="flex-1 flex items-center justify-center gap-1.5 bg-[#2563EB] hover:bg-[#1d4ed8] text-white py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-md cursor-pointer"
              >
                <span>Back to Topic</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
