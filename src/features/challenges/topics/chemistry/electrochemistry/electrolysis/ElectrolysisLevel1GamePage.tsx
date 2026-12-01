"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";
import {
  Trophy,
  RotateCcw,
  BookOpen,
  ChevronRight,
  ChevronLeft,
  X,
  Play,
  Pause,
  Check,
  Target,
  Zap,
  Clock,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";

// ── FARADAY CONSTANTS & STAGES CONFIGURATION ─────────────────────────────────
const MOLAR_MASS_CU = 63.5; // g/mol
const FARADAY_CONST = 96500; // C/mol
const ION_CHARGE_N = 2; // Cu2+ requires 2 electrons
const TARGET_MASS = 0.635; // Target copper mass in grams

interface StageConfig {
  id: number;
  stageTitle: string;
  fixedLabel: string;
  askVariable: "time" | "current";
  targetMass: number; // in grams
  initialCurrent: number;
  initialTimeSeconds: number;
  options: {
    label: string;
    value: number;
  }[];
  explanationSummary: string;
}

const STAGES: StageConfig[] = [
  {
    id: 1,
    stageTitle: "Find Duration (t)",
    fixedLabel: "I = 1.00 A",
    askVariable: "time",
    targetMass: 0.635,
    initialCurrent: 1.0,
    initialTimeSeconds: 1000,
    options: [
      { label: "16m 40s", value: 1000 },
      { label: "32m 10s", value: 1930 },
      { label: "40m 00s", value: 2400 },
    ],
    explanationSummary: "m = (63.5 × 1.00 × 1930) / (2 × 96500) = 0.635 g",
  },
  {
    id: 2,
    stageTitle: "Find Current (I)",
    fixedLabel: "t = 16m 05s",
    askVariable: "current",
    targetMass: 0.635,
    initialCurrent: 1.0,
    initialTimeSeconds: 965,
    options: [
      { label: "1.00 A", value: 1.0 },
      { label: "2.00 A", value: 2.0 },
      { label: "3.00 A", value: 3.0 },
    ],
    explanationSummary: "m = (63.5 × 2.00 × 965) / (2 × 96500) = 0.635 g",
  },
];

// ── RESPONSIVE STUDIO CAMERA ─────────────────────────────────────────────────
function ElectrolysisCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 1.2) {
      // Portrait / square
      camera.position.set(0.3, 3.8, 10.2);
    } else if (size.height < 500) {
      // Mobile landscape: elevated studio angle
      camera.position.set(0.3, 2.9, 8.4);
    } else {
      // Desktop / tablet
      camera.position.set(0.3, 2.7, 7.8);
    }
    camera.lookAt(0.3, 1.15, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

// Audio synthesizers for immersive tactile feedback
function playAudioTone(type: "click" | "correct" | "wrong" | "win" | "hum") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === "click") {
      osc.frequency.setValueAtTime(600, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === "correct") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === "wrong") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.setValueAtTime(140, now + 0.1);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === "win") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.1);
      osc.frequency.setValueAtTime(659.25, now + 0.2);
      osc.frequency.setValueAtTime(880, now + 0.3);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    } else if (type === "hum") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(120, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  } catch {
    // Ignore audio errors
  }
}

// ── 3D BEAKER & ELECTROLYTE SOLUTION ─────────────────────────────────────────
function Beaker3D() {
  return (
    <group position={[-1.2, 0, 0]}>
      {/* Outer Glass Wall */}
      <mesh position={[0, 1.25, 0]} renderOrder={2}>
        <cylinderGeometry args={[1.35, 1.3, 2.6, 36, 1, true]} />
        <meshPhysicalMaterial
          color="#FFFFFF"
          transparent
          opacity={0.22}
          roughness={0.05}
          metalness={0.05}
          transmission={0.92}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Beaker Glass Base */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.3, 36]} />
        <meshStandardMaterial color="#CBD5E1" transparent opacity={0.5} roughness={0.1} />
      </mesh>

      {/* Glass Rim Top Ring */}
      <mesh position={[0, 2.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.35, 0.04, 16, 36]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.1} />
      </mesh>

      {/* Aqueous CuSO4 Electrolyte Volume (Vibrant transparent blue) */}
      <mesh position={[0, 1.05, 0]} renderOrder={1}>
        <cylinderGeometry args={[1.3, 1.26, 2.05, 36]} />
        <meshStandardMaterial
          color="#0284C7"
          roughness={0.15}
          metalness={0.1}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* Meniscus Top Surface */}
      <mesh position={[0, 2.07, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <circleGeometry args={[1.3, 36]} />
        <meshStandardMaterial
          color="#0284C7"
          roughness={0.15}
          metalness={0.15}
          transparent
          opacity={0.94}
        />
      </mesh>

      {/* Volume Measurement Lines on Beaker */}
      {[-0.4, -0.1, 0.2, 0.5].map((yOff, idx) => (
        <mesh key={idx} position={[1.32, 1.1 + yOff, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.01, 0.18, 8]} />
          <meshBasicMaterial color="#BAE6FD" />
        </mesh>
      ))}

      {/* Label under Beaker */}
      <Html position={[0, -0.16, 1.25]} center distanceFactor={7.5} zIndexRange={[10, 0]}>
        <div className="bg-white/95 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-sky-200/90 text-sky-950 font-mono text-[9px] font-extrabold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full inline-block bg-[#0284C7]" />
          <span>CuSO₄(aq) (1.00 M)</span>
        </div>
      </Html>
    </group>
  );
}

// ── 3D ELECTRODES WITH COPPER DEPOSITION ANIMATION ────────────────────────────
function Electrodes3D({
  depositedMass,
  isActive,
  anodeConnected,
  cathodeConnected,
  onConnectAnode,
  onConnectCathode,
}: {
  depositedMass: number;
  isActive: boolean;
  anodeConnected: boolean;
  cathodeConnected: boolean;
  onConnectAnode: () => void;
  onConnectCathode: () => void;
}) {
  // Cathode copper deposit thickness grows with depositedMass
  // Submerged portion is from y=0.3 to y=1.9
  const depositRatio = Math.min(1.0, depositedMass / TARGET_MASS);
  const extraThickness = 0.02 + depositRatio * 0.065;

  return (
    <group position={[-1.2, 0, 0]}>
      {/* ── ANODE (+) [LEFT COPPER STRIP] ── */}
      <group position={[-0.65, 1.45, 0]}>
        {/* Copper Metal Strip */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.26, 2.4, 0.06]} />
          <meshStandardMaterial
            color="#D97706"
            roughness={0.3}
            metalness={0.85}
          />
        </mesh>

        {/* Electrode Clamp on Top Rim */}
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[0.34, 0.18, 0.16]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>

        {/* Terminal Connection Socket */}
        <mesh
          position={[0, 1.35, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onConnectAnode();
          }}
        >
          <cylinderGeometry args={[0.07, 0.07, 0.16, 16]} />
          <meshStandardMaterial
            color={anodeConnected ? "#DC2626" : "#EF4444"}
            emissive={anodeConnected ? "#DC2626" : "#7F1D1D"}
            emissiveIntensity={anodeConnected ? 0.6 : 0.2}
          />
        </mesh>

        {/* Label Tag */}
        {/* Anode Label Pill (offset left to avoid overlapping Cathode) */}
        <Html position={[-0.65, 1.48, 0.15]} center distanceFactor={7.5} zIndexRange={[12, 0]}>
          <button
            type="button"
            onClick={onConnectAnode}
            className={`px-2.5 py-0.5 rounded-full font-mono text-[9px] font-extrabold border shadow-xs transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              anodeConnected
                ? "bg-red-50 border-red-300 text-red-800 ring-1 ring-red-400"
                : "bg-white/95 border-slate-200 text-slate-700 hover:border-red-300"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${anodeConnected ? "bg-red-500" : "bg-slate-400"}`} />
            <span>Anode (Cu, +)</span>
          </button>
        </Html>
      </group>

      {/* ── CATHODE (-) [RIGHT COPPER / OBJECT STRIP] ── */}
      <group position={[0.65, 1.45, 0]}>
        {/* Core Metal Electrode Strip */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.24, 2.4, 0.06]} />
          <meshStandardMaterial
            color="#94A3B8"
            roughness={0.35}
            metalness={0.7}
          />
        </mesh>

        {/* Deposited Copper Layer (Submerged portion) */}
        {depositRatio > 0 && (
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.24 + extraThickness, 1.8, 0.06 + extraThickness]} />
            <meshStandardMaterial
              color="#EA580C"
              roughness={0.4}
              metalness={0.8}
            />
          </mesh>
        )}

        {/* Electrode Clamp on Top Rim */}
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[0.34, 0.18, 0.16]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>

        {/* Terminal Connection Socket */}
        <mesh
          position={[0, 1.35, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onConnectCathode();
          }}
        >
          <cylinderGeometry args={[0.07, 0.07, 0.16, 16]} />
          <meshStandardMaterial
            color={cathodeConnected ? "#2563EB" : "#3B82F6"}
            emissive={cathodeConnected ? "#2563EB" : "#1E3A8A"}
            emissiveIntensity={cathodeConnected ? 0.6 : 0.2}
          />
        </mesh>

        {/* Label Tag */}
        {/* Cathode Label Pill (offset right to avoid overlapping Anode) */}
        <Html position={[0.65, 1.48, 0.15]} center distanceFactor={7.5} zIndexRange={[12, 0]}>
          <button
            type="button"
            onClick={onConnectCathode}
            className={`px-2.5 py-0.5 rounded-full font-mono text-[9px] font-extrabold border shadow-xs transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              cathodeConnected
                ? "bg-blue-50 border-blue-300 text-blue-800 ring-1 ring-blue-400"
                : "bg-white/95 border-slate-200 text-slate-700 hover:border-blue-300"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${cathodeConnected ? "bg-blue-500" : "bg-slate-400"}`} />
            <span>Cathode (Cu, &minus;)</span>
          </button>
        </Html>
      </group>
    </group>
  );
}

// ── 3D COPPER ION PARTICLES (MIGRATING FROM ANODE TO CATHODE) ────────────────
function CopperIons3D({ isActive }: { isActive: boolean }) {
  const ionCount = 20;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const instMeshRef = useRef<THREE.InstancedMesh>(null);

  useFrame(({ clock }) => {
    if (!instMeshRef.current || !isActive) return;
    const t = clock.getElapsedTime();

    for (let i = 0; i < ionCount; i++) {
      const progress = (t * 0.45 + i / ionCount) % 1.0;
      // Interpolate from Anode (x=-1.85) to Cathode (x=-0.55)
      const x = -1.85 + progress * 1.3;
      const y = 0.5 + Math.sin(i * 1.7 + t * 2) * 0.45;
      const z = Math.cos(i * 2.3 + t * 2) * 0.45;

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(0.045 + Math.sin(t * 6 + i) * 0.01);
      dummy.updateMatrix();
      instMeshRef.current.setMatrixAt(i, dummy.matrix);
    }
    instMeshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!isActive) return null;

  return (
    <instancedMesh ref={instMeshRef} args={[undefined, undefined, ionCount]}>
      <sphereGeometry args={[1, 12, 12]} />
      <meshBasicMaterial color="#38BDF8" toneMapped={false} />
    </instancedMesh>
  );
}

// ── 3D DC POWER SUPPLY BENCHTOP UNIT ─────────────────────────────────────────
function PowerSupply3D({
  currentAmps,
  isActive,
  onConnectPositive,
  onConnectNegative,
}: {
  currentAmps: number;
  isActive: boolean;
  onConnectPositive: () => void;
  onConnectNegative: () => void;
}) {
  return (
    <group position={[1.8, 1.25, 0]}>
      {/* Power Supply Main Housing Case */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[1.8, 1.6, 1.2]} />
        <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Front Face Plate */}
      <mesh position={[0, 0, 0.61]}>
        <planeGeometry args={[1.72, 1.52]} />
        <meshStandardMaterial color="#0F172A" roughness={0.4} />
      </mesh>

      {/* Digital Voltage Display */}
      <mesh position={[-0.42, 0.42, 0.62]}>
        <planeGeometry args={[0.68, 0.35]} />
        <meshBasicMaterial color="#022C22" />
      </mesh>
      <Html position={[-0.42, 0.42, 0.64]} center distanceFactor={7.5} zIndexRange={[12, 0]}>
        <div className="font-mono text-xs font-black text-emerald-400 select-none pointer-events-none drop-shadow-[0_0_6px_rgba(52,211,153,0.8)]">
          {isActive ? (currentAmps * 3.2).toFixed(1) : "0.0"}
          <span className="text-[9px] text-emerald-500 ml-0.5">V</span>
        </div>
      </Html>

      {/* Digital Current (Ammeter) Display */}
      <mesh position={[0.42, 0.42, 0.62]}>
        <planeGeometry args={[0.68, 0.35]} />
        <meshBasicMaterial color="#022C22" />
      </mesh>
      <Html position={[0.42, 0.42, 0.64]} center distanceFactor={7.5} zIndexRange={[12, 0]}>
        <div className="font-mono text-xs font-black text-amber-400 select-none pointer-events-none drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]">
          {isActive ? currentAmps.toFixed(2) : "0.00"}
          <span className="text-[9px] text-amber-500 ml-0.5">A</span>
        </div>
      </Html>

      {/* Control Knobs */}
      <mesh position={[-0.35, -0.05, 0.64]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.08, 16]} />
        <meshStandardMaterial color="#475569" roughness={0.3} />
      </mesh>
      <mesh position={[0.35, -0.05, 0.64]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.08, 16]} />
        <meshStandardMaterial color="#475569" roughness={0.3} />
      </mesh>

      {/* Positive Output Terminal (+) RED */}
      <mesh
        position={[-0.45, -0.45, 0.64]}
        rotation={[Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onConnectPositive();
        }}
      >
        <cylinderGeometry args={[0.075, 0.075, 0.12, 16]} />
        <meshStandardMaterial color="#DC2626" roughness={0.2} />
      </mesh>

      {/* Negative Output Terminal (-) BLUE */}
      <mesh
        position={[0.45, -0.45, 0.64]}
        rotation={[Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onConnectNegative();
        }}
      >
        <cylinderGeometry args={[0.075, 0.075, 0.12, 16]} />
        <meshStandardMaterial color="#2563EB" roughness={0.2} />
      </mesh>

      {/* Power Indicator LED */}
      <mesh position={[0, -0.45, 0.63]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color={isActive ? "#22C55E" : "#64748B"} />
      </mesh>

      {/* Unit Banner Label */}
      <Html position={[0, 0.98, 0.6]} center distanceFactor={7.5} zIndexRange={[10, 0]}>
        <div className="bg-white/95 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-slate-200 text-slate-800 font-mono text-[9px] font-extrabold shadow-xs pointer-events-none whitespace-nowrap flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span>DC Power Supply</span>
        </div>
      </Html>
    </group>
  );
}

// ── 3D WIRES CONNECTING POWER SUPPLY TO ELECTRODES ────────────────────────────
function ConnectingWires3D({
  anodeConnected,
  cathodeConnected,
  isActive,
}: {
  anodeConnected: boolean;
  cathodeConnected: boolean;
  isActive: boolean;
}) {
  // Red Positive Wire: from Power Supply Positive (1.35, 0.8, 0.64) to Anode (-1.85, 2.8, 0)
  const curveRed = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(1.35, 0.8, 0.64),
        new THREE.Vector3(1.0, 0.3, 0.8),
        new THREE.Vector3(-0.2, 0.15, 0.9),
        new THREE.Vector3(-1.6, 0.5, 0.7),
        new THREE.Vector3(-2.2, 1.8, 0.3),
        new THREE.Vector3(-1.85, 2.8, 0),
      ],
      false,
      "catmullrom",
      0.3
    );
  }, []);

  // Blue Negative Wire: from Power Supply Negative (2.25, 0.8, 0.64) to Cathode (-0.55, 2.8, 0)
  const curveBlue = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(2.25, 0.8, 0.64),
        new THREE.Vector3(2.5, 0.4, 0.8),
        new THREE.Vector3(1.5, 0.2, 0.9),
        new THREE.Vector3(0.5, 0.6, 0.8),
        new THREE.Vector3(-0.2, 1.9, 0.4),
        new THREE.Vector3(-0.55, 2.8, 0),
      ],
      false,
      "catmullrom",
      0.3
    );
  }, []);

  const tubeGeoRed = useMemo(() => new THREE.TubeGeometry(curveRed, 40, 0.032, 10, false), [curveRed]);
  const tubeGeoBlue = useMemo(() => new THREE.TubeGeometry(curveBlue, 40, 0.032, 10, false), [curveBlue]);

  return (
    <group>
      {anodeConnected && (
        <mesh geometry={tubeGeoRed}>
          <meshStandardMaterial color="#DC2626" roughness={0.3} metalness={0.1} />
        </mesh>
      )}

      {cathodeConnected && (
        <mesh geometry={tubeGeoBlue}>
          <meshStandardMaterial color="#2563EB" roughness={0.3} metalness={0.1} />
        </mesh>
      )}
    </group>
  );
}

// ── MAIN EXPORT COMPONENT ────────────────────────────────────────────────────
export default function ElectrolysisLevel1GamePage({
  onExit,
}: {
  difficulty?: string;
  onExit?: () => void;
}) {
  // Navigation & Intro Flow
  const [introStep, setIntroStep] = useState<"mission" | "instructions">("mission");
  const [gameStarted, setGameStarted] = useState(false);

  // Progressive Stage State
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const currentStage = STAGES[currentStageIdx];

  // Simulation State (Pre-connected for clean immediate interaction)
  const [anodeConnected, setAnodeConnected] = useState(true);
  const [cathodeConnected, setCathodeConnected] = useState(true);
  const [currentAmps, setCurrentAmps] = useState(currentStage.initialCurrent);
  const [targetSimSeconds, setTargetSimSeconds] = useState(currentStage.initialTimeSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(currentStage.initialTimeSeconds);
  const [isSimRunning, setIsSimRunning] = useState(false);

  // Feedback & Victory States
  const [score, setScore] = useState(0);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [showFailedModal, setShowFailedModal] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);

  // Live Deposited Mass (Faraday's First Law: m = (M * I * t) / (n * F))
  const depositedMass = useMemo(() => {
    const raw = (MOLAR_MASS_CU * currentAmps * elapsedSeconds) / (ION_CHARGE_N * FARADAY_CONST);
    return Math.min(currentStage.targetMass * 1.5, Number(raw.toFixed(3)));
  }, [currentAmps, elapsedSeconds, currentStage.targetMass]);

  // Stage Switch Handler
  const handleStageSelect = (idx: number) => {
    setCurrentStageIdx(idx);
    const stg = STAGES[idx];
    setCurrentAmps(stg.initialCurrent);
    setTargetSimSeconds(stg.initialTimeSeconds);
    setElapsedSeconds(stg.initialTimeSeconds);
    setIsSimRunning(false);
    setScore(0);
    setShowVictoryModal(false);
    setShowFailedModal(false);
    playAudioTone("click");
  };

  // Option Select Handler (animates deposition smoothly)
  const handleSelectOption = (val: number) => {
    playAudioTone("click");
    if (currentStage.askVariable === "time") {
      setTargetSimSeconds(val);
    } else {
      setCurrentAmps(val);
    }
    setElapsedSeconds(0);
    setIsSimRunning(true);
  };

  // Simulation Clock Engine (fast smooth animation)
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      if (isSimRunning && anodeConnected && cathodeConnected) {
        const speed = targetSimSeconds / 1.2; // Complete animation in ~1.2s
        setElapsedSeconds((prev) => {
          const next = prev + deltaSec * speed;
          if (next >= targetSimSeconds) {
            setIsSimRunning(false);
            return targetSimSeconds;
          }
          return next;
        });
      }
      animId = requestAnimationFrame(tick);
    };

    if (isSimRunning) {
      animId = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(animId);
  }, [isSimRunning, anodeConnected, cathodeConnected, targetSimSeconds]);

  // Handle Play/Pause
  const handleToggleSimulation = () => {
    if (!anodeConnected || !cathodeConnected) {
      setAnodeConnected(true);
      setCathodeConnected(true);
    }

    if (elapsedSeconds >= targetSimSeconds) {
      // Restart if reached target
      setElapsedSeconds(0);
    }

    setIsSimRunning((prev) => {
      const next = !prev;
      playAudioTone(next ? "click" : "hum");
      return next;
    });
  };

  // Submit Mass Check (evaluates selected option immediately even if animation is still running)
  const handleSubmitMass = () => {
    const finalMass =
      (MOLAR_MASS_CU * currentAmps * targetSimSeconds) / (ION_CHARGE_N * FARADAY_CONST);
    setIsSimRunning(false);
    setElapsedSeconds(targetSimSeconds);

    if (Math.abs(finalMass - currentStage.targetMass) <= 0.005) {
      setScore(100);
      playAudioTone("win");
      setShowVictoryModal(true);
    } else {
      playAudioTone("wrong");
      setShowFailedModal(true);
    }
  };

  // Reset Simulation
  const handleResetChallenge = () => {
    setIsSimRunning(false);
    setElapsedSeconds(0);
    setCurrentAmps(currentStage.initialCurrent);
    setTargetSimSeconds(currentStage.initialTimeSeconds);
    setScore(0);
    setShowVictoryModal(false);
    setShowFailedModal(false);
    playAudioTone("click");
  };

  return (
    <div className="w-full h-full h-screen h-[100dvh] bg-[#F8FAFC] text-slate-800 relative overflow-hidden select-none font-sans flex flex-col rounded-3xl sm:rounded-[32px] border border-slate-200 shadow-2xl">
      {/* ══════════════════════════════════════════════════════════════════════
          SCREEN 0: MISSION INTRO POPUP SCREEN
          ══════════════════════════════════════════════════════════════════════ */}
      {!gameStarted && introStep === "mission" && (
        <div className="absolute inset-0 z-40 flex flex-col justify-between p-3 sm:p-5 bg-white overflow-y-auto rounded-3xl sm:rounded-[32px]">
          {/* Top Bar: Exit Button */}
          <div className="w-full flex items-center justify-between z-10 shrink-0">
            <button
              type="button"
              onClick={() => (onExit ? onExit() : exitSimulation())}
              className="flex items-center gap-1.5 h-7 sm:h-8 px-3.5 rounded-full font-bold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-white shadow-sm transition-all cursor-pointer active:scale-95"
              title="Exit Simulation"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>EXIT</span>
            </button>
          </div>

          <div className="max-w-2xl mx-auto my-auto text-center space-y-4 sm:space-y-6 z-10 px-4 py-2 animate-in fade-in duration-200">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1E293B] tracking-tight leading-tight">
              <span className="text-[#0284C7]">MISSION:</span> Control current and time to deposit exactly 0.635 g of copper onto the cathode!
            </h1>


            <div>
              <button
                type="button"
                onClick={() => setIntroStep("instructions")}
                className="px-8 sm:px-10 py-2.5 sm:py-3 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 inline-flex items-center gap-2 cursor-pointer transition-all transform hover:scale-105 active:scale-95"
              >
                <span>NEXT</span>
                <ChevronRight className="w-4 h-4 text-sky-200" />
              </button>
            </div>
          </div>

          <div className="h-8 shrink-0" />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
            SCREEN 1: INSTRUCTIONS SCREEN (3 CARDS WITH STEP GUIDANCE)
            ══════════════════════════════════════════════════════════════════════ */}
      {!gameStarted && introStep === "instructions" && (
        <div className="absolute inset-0 z-40 flex flex-col justify-between pt-3 sm:pt-4 px-3 sm:px-5 pb-0 bg-gradient-to-b from-sky-50 via-white to-sky-100 overflow-hidden rounded-3xl sm:rounded-[32px] select-none">
          
          {/* Subtle Science Molecule Backdrop Accents (Top Right & Bottom Left) */}
          <div className="absolute top-3 right-6 pointer-events-none opacity-30 hidden sm:block">
            <svg width="130" height="95" viewBox="0 0 120 90" fill="none" stroke="#0284C7" strokeWidth="1.5">
              <circle cx="20" cy="25" r="5" fill="#38BDF8" />
              <circle cx="60" cy="15" r="6" fill="#38BDF8" />
              <circle cx="100" cy="35" r="5" fill="#38BDF8" />
              <circle cx="75" cy="65" r="6" fill="#38BDF8" />
              <circle cx="35" cy="70" r="5" fill="#38BDF8" />
              <line x1="25" y1="23" x2="54" y2="16" />
              <line x1="66" y1="17" x2="95" y2="33" />
              <line x1="97" y1="39" x2="79" y2="61" />
              <line x1="70" y1="66" x2="40" y2="70" />
              <line x1="32" y1="66" x2="22" y2="30" />
            </svg>
          </div>
          <div className="absolute bottom-4 left-6 pointer-events-none opacity-25 hidden sm:block">
            <svg width="120" height="90" viewBox="0 0 100 80" fill="none" stroke="#0284C7" strokeWidth="1.5">
              <circle cx="20" cy="40" r="6" fill="#38BDF8" />
              <circle cx="50" cy="20" r="5" fill="#38BDF8" />
              <circle cx="80" cy="45" r="6" fill="#38BDF8" />
              <circle cx="50" cy="65" r="5" fill="#38BDF8" />
              <line x1="25" y1="37" x2="45" y2="23" />
              <line x1="55" y1="23" x2="75" y2="42" />
              <line x1="76" y1="48" x2="55" y2="62" />
              <line x1="45" y1="62" x2="25" y2="43" />
            </svg>
          </div>

          {/* Bottom Aesthetic Wave (covers the bottom edge seamlessly) */}
          <div className="absolute bottom-0 inset-x-0 h-32 sm:h-44 pointer-events-none opacity-30 z-0">
            <svg className="w-full h-full" viewBox="0 0 1200 120" preserveAspectRatio="none">
              <path
                d="M0,0 C150,90 350,-40 500,45 C650,130 900,10 1200,50 L1200,120 L0,120 Z"
                fill="#7DD3FC"
              />
            </svg>
          </div>

          {/* Top Bar: Exit Button & Styled Pill Header */}
          <div className="w-full flex items-center justify-between z-10 shrink-0 relative">
            <button
              type="button"
              onClick={() => (onExit ? onExit() : exitSimulation())}
              className="flex items-center gap-1.5 h-8 px-4 rounded-full font-black text-xs uppercase tracking-wider bg-slate-900 hover:bg-slate-800 text-white shadow-md transition-all cursor-pointer active:scale-95"
              title="Exit Simulation"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>EXIT</span>
            </button>

            {/* Cyan Accent Bar Under Top Header */}
            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2">
              <div className="w-8 sm:w-16 h-[2px] bg-gradient-to-r from-transparent via-[#0284C7] to-[#0284C7] rounded-full hidden xs:block" />
              <div className="px-5 py-1 rounded-full bg-[#0F172A] border border-sky-500/30 text-white font-black text-xs sm:text-sm tracking-wider uppercase shadow-md flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8] animate-ping" />
                <span>INSTRUCTIONS TO PLAY</span>
              </div>
              <div className="w-8 sm:w-16 h-[2px] bg-gradient-to-l from-transparent via-[#0284C7] to-[#0284C7] rounded-full hidden xs:block" />
            </div>

            <div className="w-16" />
          </div>

          {/* Main Centered 3 Cards Section - shifted downwards */}
          <div className="max-w-5xl w-full mx-auto flex flex-col justify-center items-center z-10 px-2 sm:px-4 flex-1 translate-y-4 sm:translate-y-7">
            <div className="grid grid-cols-1 sm:grid-cols-3 landscape:grid-cols-3 gap-3 sm:gap-5 w-full items-stretch">
              {/* Card 1: Connect Terminals */}
              <div className="bg-white/95 backdrop-blur-xs rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-lg shadow-sky-900/5 border border-sky-200/80 hover:border-sky-400 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      1
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Connect Terminals
                    </h3>
                  </div>
                  <div className="mt-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-extrabold text-[9px] sm:text-[10px]">
                      Circuit Setup
                    </span>
                  </div>
                  <p className="text-slate-600 font-medium text-[10px] sm:text-[11px] leading-tight mt-1.5">
                    Click the electrode terminals to connect the positive wire to the Anode and negative wire to the Cathode.
                  </p>
                </div>
                <div className="w-full h-24 sm:h-28 rounded-xl overflow-hidden border border-slate-100 bg-slate-50/80 flex items-center justify-center mt-2.5 shadow-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/instructions/electrolysis_step1_circuit.png"
                    alt="Connect Terminals"
                    className="w-full h-full object-contain p-1"
                  />
                </div>
              </div>

              {/* Card 2: Set Current & Time */}
              <div className="bg-white/95 backdrop-blur-xs rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-lg shadow-sky-900/5 border border-sky-200/80 hover:border-sky-400 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      2
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Set Current &amp; Time
                    </h3>
                  </div>
                  <div className="mt-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[9px] sm:text-[10px]">
                      Faraday Controls
                    </span>
                  </div>
                  <p className="text-slate-600 font-medium text-[10px] sm:text-[11px] leading-tight mt-1.5">
                    Adjust the current slider and select duration using the control dock, then start the electrolysis.
                  </p>
                </div>
                <div className="w-full h-24 sm:h-28 rounded-xl overflow-hidden border border-slate-100 bg-slate-50/80 flex items-center justify-center mt-2.5 shadow-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/instructions/electrolysis_step2_controls.png"
                    alt="Set Current and Time"
                    className="w-full h-full object-contain p-1"
                  />
                </div>
              </div>

              {/* Card 3: Reach Target Mass */}
              <div className="bg-white/95 backdrop-blur-xs rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-lg shadow-sky-900/5 border border-sky-200/80 hover:border-sky-400 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      3
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Reach Target Mass
                    </h3>
                  </div>
                  <div className="mt-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 font-extrabold text-[9px] sm:text-[10px]">
                      Deposit &amp; Submit
                    </span>
                  </div>
                  <p className="text-slate-600 font-medium text-[10px] sm:text-[11px] leading-tight mt-1.5">
                    Watch the copper deposit onto the cathode until the deposited mass reaches the required target, then submit.
                  </p>
                </div>
                <div className="w-full h-24 sm:h-28 rounded-xl overflow-hidden border border-slate-100 bg-slate-50/80 flex items-center justify-center mt-2.5 shadow-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/instructions/electrolysis_step3_target.png"
                    alt="Reach Target Mass"
                    className="w-full h-full object-contain p-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Modern Pill BACK and PLAY Buttons Styled like Image */}
          <div className="pt-2 pb-5 sm:pb-7 flex items-center justify-center gap-3 sm:gap-4 shrink-0 z-10">
            <button
              type="button"
              onClick={() => setIntroStep("mission")}
              className="w-28 sm:w-32 py-2 rounded-full font-black text-xs uppercase tracking-wider bg-slate-900 hover:bg-slate-800 text-white shadow-md transition-all cursor-pointer active:scale-95 text-center flex items-center justify-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-400 stroke-[3]" />
              <span>BACK</span>
            </button>
            <button
              type="button"
              onClick={() => setGameStarted(true)}
              className="w-28 sm:w-32 py-2 rounded-full font-black text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer transform hover:scale-105 active:scale-95 text-center flex items-center justify-center gap-1"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>PLAY</span>
            </button>
          </div>
        </div>
      )}

      {/* ── FLOATING TOP HEADER BAR (TOPIC 1 / STUDIO STYLE) ────────────────── */}
      {gameStarted && (
        <header className="absolute top-0 left-0 right-0 p-3 sm:p-4 z-20 flex items-center justify-between pointer-events-none gap-2">
          {/* Top-Left Exit Button */}
          <button
            type="button"
            onClick={() => (onExit ? onExit() : exitSimulation())}
            className="pointer-events-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-900 text-white border border-slate-700 shadow-md transition-all cursor-pointer active:scale-95"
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
              {currentStage.fixedLabel}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-600">
              Target:{" "}
              <span className="font-bold text-emerald-700">
                {currentStage.targetMass.toFixed(3)} g Cu
              </span>
            </span>
          </div>

          {/* Top-Right Explanation Button */}
          <button
            type="button"
            onClick={() => setShowExplanationModal(true)}
            className="pointer-events-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer active:scale-95"
            title="Explanation Guide"
          >
            <BookOpen className="w-3.5 h-3.5 text-white shrink-0" />
            <span>EXPLANATION</span>
          </button>
        </header>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
            MAIN SIMULATION CANVAS & INTERACTIVE APPARATUS
            ══════════════════════════════════════════════════════════════════════ */}
      {gameStarted && (
        <div className="flex-1 w-full relative flex flex-col overflow-hidden">
          {/* 3D WebGL Canvas for Electrolysis Lab */}
          <div className="absolute inset-0 w-full h-full">
            <Canvas
              camera={{ position: [0.3, 2.9, 8.4], fov: 38 }}
              gl={{ antialias: true, alpha: false }}
              className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
            >
              <color attach="background" args={["#F8FAFC"]} />
              <ElectrolysisCamera />
              <ambientLight intensity={1.5} />
              <directionalLight position={[6, 9, 6]} intensity={1.4} castShadow />
              <directionalLight position={[-6, -4, -4]} intensity={0.5} />

              {/* Lab Bench Surface */}
              <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[20, 12]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.3} metalness={0.05} />
              </mesh>
              <gridHelper args={[20, 40, "#E2E8F0", "#F1F5F9"]} position={[0, -0.04, 0]} />

              {/* 3D Glass Beaker with CuSO4 Solution */}
              <Beaker3D />

              {/* Anode & Cathode Electrodes with live Copper Growth */}
              <Electrodes3D
                depositedMass={depositedMass}
                isActive={isSimRunning}
                anodeConnected={anodeConnected}
                cathodeConnected={cathodeConnected}
                onConnectAnode={() => {
                  setAnodeConnected((prev) => !prev);
                  playAudioTone("click");
                }}
                onConnectCathode={() => {
                  setCathodeConnected((prev) => !prev);
                  playAudioTone("click");
                }}
              />

              {/* Migrating Cu2+ Ions */}
              <CopperIons3D isActive={isSimRunning} />

              {/* DC Power Supply Box */}
              <PowerSupply3D
                currentAmps={currentAmps}
                isActive={isSimRunning}
                onConnectPositive={() => {
                  setAnodeConnected((prev) => !prev);
                  playAudioTone("click");
                }}
                onConnectNegative={() => {
                  setCathodeConnected((prev) => !prev);
                  playAudioTone("click");
                }}
              />

              {/* Connecting Wires */}
              <ConnectingWires3D
                anodeConnected={anodeConnected}
                cathodeConnected={cathodeConnected}
                isActive={isSimRunning}
              />

              <OrbitControls
                makeDefault
                target={[0.3, 1.15, 0]}
                enableZoom={false}
                enablePan={false}
                minDistance={5}
                maxDistance={12}
                maxPolarAngle={Math.PI / 2.05}
                minPolarAngle={Math.PI / 4.5}
              />
            </Canvas>
          </div>

          {/* ── MINIMALIST UNIFIED BOTTOM DOCK (1-VARIABLE INPUT PILL) ─────── */}
          <footer className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex flex-col items-center">
            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-lg rounded-full px-2.5 sm:px-3.5 py-1.5 flex flex-row items-center justify-center gap-1.5 sm:gap-2 select-none">
              {currentStage.options.map((opt) => {
                const isSelected =
                  currentStage.askVariable === "time"
                    ? targetSimSeconds === opt.value
                    : currentAmps === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelectOption(opt.value)}
                    className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? "bg-[#0284C7] text-white shadow-sm"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleSubmitMass}
                className="px-4 sm:px-5 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/25 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
              >
                SUBMIT
              </button>
            </div>
          </footer>
        </div>
      )}

      {/* ── MISSION FAILED MODAL ──────────────────────────────────────────── */}
      {showFailedModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-rose-200 max-w-md w-full text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <X className="w-8 h-8 stroke-[2.5]" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                MISSION FAILED!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Deposited mass did not match the target of {currentStage.targetMass.toFixed(3)} g Cu.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs space-y-1.5 text-left font-mono">
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-bold font-sans">Your Deposited Mass:</span>
                <span className="font-black text-rose-600 text-sm">
                  {depositedMass.toFixed(3)} g
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-bold font-sans">Target Mass:</span>
                <span className="font-black text-emerald-600 text-sm">
                  {currentStage.targetMass.toFixed(3)} g
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowFailedModal(false);
                  handleResetChallenge();
                }}
                className="flex items-center gap-1.5 px-6 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-500/20 transition-all cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowFailedModal(false);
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

      {/* ── VICTORY SUCCESS MODAL ─────────────────────────────────────────── */}
      {showVictoryModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-emerald-200 max-w-md w-full text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center justify-center gap-1.5">
                <span>TARGET ACHIEVED!</span>
                <Sparkles className="w-5 h-5 text-amber-500 fill-amber-400" />
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Stage {currentStage.id}: Exactly {currentStage.targetMass.toFixed(3)} g Cu deposited!
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs space-y-1.5 text-left font-mono">
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-bold font-sans">Deposited Mass (m):</span>
                <span className="font-black text-emerald-600 text-sm">
                  {depositedMass.toFixed(3)} g
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-bold font-sans">Current (I):</span>
                <span className="font-bold text-slate-900">{currentAmps.toFixed(2)} A</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-bold font-sans">Time (t):</span>
                <span className="font-bold text-slate-900">
                  {Math.floor(elapsedSeconds / 60)}m {Math.floor(elapsedSeconds % 60)}s ({Math.floor(elapsedSeconds)}s)
                </span>
              </div>
              <div className="border-t border-slate-200 pt-1 text-center text-[11px] text-sky-800 font-bold font-sans">
                {currentStage.explanationSummary}
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              {currentStageIdx < STAGES.length - 1 ? (
                <button
                  type="button"
                  onClick={() => handleStageSelect(currentStageIdx + 1)}
                  className="flex items-center gap-1.5 px-6 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer active:scale-95"
                >
                  <span>Next Stage &gt;</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStageSelect(0)}
                  className="flex items-center gap-1.5 px-6 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer active:scale-95"
                >
                  <span>Replay Lab ↺</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowVictoryModal(false);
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

      {/* ── FULL-SCREEN EXPLANATION MODAL (Clean Step-by-Step Light Theme) ── */}
      {showExplanationModal && (
        <div className="absolute inset-0 z-50 flex flex-col justify-between bg-white overflow-hidden animate-in fade-in duration-200">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white/95 backdrop-blur-md shrink-0">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Electrolysis of CuSO₄ &amp; Faraday&apos;s Laws
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-500 font-medium">
                Topic 04: Electrochemistry • Quantitative Electrolytic Deposition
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

          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-4xl mx-auto w-full text-left">
            {/* 1. What is Electrolysis */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                  1
                </span>
                <span>What is Electrolysis and Why Do We Use It?</span>
              </h3>
              <p className="text-slate-600">
                <strong>Electrolysis</strong> is a process that uses direct electrical current (DC) to drive an otherwise non-spontaneous chemical reaction. Unlike a galvanic cell (which generates voltage from spontaneous redox), an electrolytic cell <strong>consumes electrical energy</strong> to produce chemical change.
              </p>
              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <div className="font-bold text-slate-900">Key Real-World Industrial Applications:</div>
                <div className="text-slate-600 text-[11.5px] leading-relaxed">
                  • <strong>Electroplating:</strong> Coating jewelry or car parts with pure gold, silver, or chromium.<br />
                  • <strong>Electro-refining:</strong> Purifying blister copper up to 99.99% pure cathode copper for electrical cables.<br />
                  • <strong>Extraction:</strong> Smelting reactive metals like aluminum (Hall-Héroult process) and sodium.
                </div>
              </div>
            </div>

            {/* 2. Electrode Reactions */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                  2
                </span>
                <span>Electrode Reactions in CuSO₄ Electrolysis (Active Cu Electrodes)</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {/* Anode */}
                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-rose-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block"></span>
                      Anode (+) • Oxidation
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">
                      e⁻ Loss
                    </span>
                  </div>
                  <div className="font-mono text-xs font-bold text-rose-900 bg-rose-50/50 p-2 rounded border border-rose-200">
                    Cu(s) &rarr; Cu²⁺(aq) + 2e⁻
                  </div>
                  <p className="text-[11.5px] text-slate-600 leading-normal">
                    Copper atoms from the anode lose electrons to the positive power supply terminal and dissolve into solution as blue Cu²⁺ ions.
                  </p>
                </div>

                {/* Cathode */}
                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sky-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block"></span>
                      Cathode (&minus;) • Reduction
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                      e⁻ Gain
                    </span>
                  </div>
                  <div className="font-mono text-xs font-bold text-sky-900 bg-sky-50/50 p-2 rounded border border-sky-200">
                    Cu²⁺(aq) + 2e⁻ &rarr; Cu(s)
                  </div>
                  <p className="text-[11.5px] text-slate-600 leading-normal">
                    Dissolved Cu²⁺ ions migrate to the negative cathode, accept 2 incoming electrons, and plate out as reddish-orange solid copper metal.
                  </p>
                </div>
              </div>

              <div className="p-2.5 bg-sky-50/70 border border-sky-200 rounded-xl text-[11.5px] text-sky-950 font-medium">
                <strong>Note on Solution Color:</strong> Because the rate of Cu dissolution at the anode exactly equals the rate of Cu deposition at the cathode, the concentration of Cu²⁺ ions and the blue color of the electrolyte remain constant throughout!
              </div>
            </div>

            {/* 3. Faraday's First Law */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-xs">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                  3
                </span>
                <span>Faraday&apos;s First Law of Electrolysis</span>
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm">
                In 1834, Michael Faraday formulated that the <strong>mass (m)</strong> of any substance liberated or deposited at an electrode is directly proportional to the <strong>total quantity of electricity (Q)</strong> passed through the electrolyte:
              </p>
              <div className="bg-white p-3 rounded-xl border border-slate-200 text-center font-mono font-black text-sm text-slate-900">
                m ∝ Q &nbsp; &rArr; &nbsp; m = Z × Q = Z × I × t
              </div>
              <p className="text-slate-600 text-xs">
                Where <strong>Z</strong> is the <em>electrochemical equivalent</em> of the substance, defined as:
              </p>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 text-center font-mono text-xs font-bold text-purple-900">
                Z = M / (n × F) = 63.5 / (2 × 96,500) ≈ 3.29 × 10⁻⁴ g/C
              </div>
            </div>

            {/* 4. Mathematical Formula & Stage Solution */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                  4
                </span>
                <span>The Master Formula &amp; Stage {currentStage.id} Solution</span>
              </h3>
              <div className="bg-white p-3 rounded-xl border border-slate-200 text-center space-y-1 font-mono text-xs sm:text-sm font-black text-slate-900">
                <div>m = (M × I × t) / (n × F)</div>
                <div className="text-xs text-slate-600 font-normal">
                  M = 63.5 g/mol • n = 2 electrons/Cu²⁺ • F = 96,500 C/mol
                </div>
              </div>

              {/* Stage Specific Walkthrough */}
              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Detailed Solution for Stage {currentStage.id} ({currentStage.stageTitle}):
                </div>

                {currentStage.id === 1 ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2 text-xs text-emerald-950 font-mono">
                    <div className="font-bold text-slate-900 font-sans">
                      Goal: Deposit 0.635 g of Cu using a fixed current of I = 1.00 A. Find the time (t).
                    </div>
                    <div className="space-y-1.5 pl-1">
                      <div>1. Start with Faraday&apos;s formula: m = (M &times; I &times; t) / (n &times; F)</div>
                      <div>2. Rearrange to solve for time (t): t = (m &times; n &times; F) / (M &times; I)</div>
                      <div>3. Plug in the known values: t = (0.635 &times; 2 &times; 96,500) / (63.5 &times; 1.00)</div>
                      <div>4. Notice that 0.635 / 63.5 = 0.01 moles of Cu!</div>
                      <div>5. Multiply: t = 0.01 &times; 2 &times; 96,500 = 1,930 seconds</div>
                      <div>6. Convert seconds to minutes: 1,930 &divide; 60 = 32 minutes and 10 seconds</div>
                      <div className="font-extrabold text-emerald-800 text-sm pt-1 font-sans">
                        &rArr; Correct Answer: 32m 10s
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2 text-xs text-emerald-950 font-mono">
                    <div className="font-bold text-slate-900 font-sans">
                      Goal: Deposit 0.635 g of Cu in a fixed time of t = 16m 05s (965 s). Find the current (I).
                    </div>
                    <div className="space-y-1.5 pl-1">
                      <div>1. Start with Faraday&apos;s formula: m = (M &times; I &times; t) / (n &times; F)</div>
                      <div>2. Rearrange to solve for current (I): I = (m &times; n &times; F) / (M &times; t)</div>
                      <div>3. Plug in the known values: I = (0.635 &times; 2 &times; 96,500) / (63.5 &times; 965)</div>
                      <div>4. Simplify: (0.635 / 63.5) = 0.01, and (96,500 / 965) = 100</div>
                      <div>5. Multiply: I = 0.01 &times; 2 &times; 100 = 2.00 A</div>
                      <div className="font-extrabold text-emerald-800 text-sm pt-1 font-sans">
                        &rArr; Correct Answer: 2.00 A (Half the time requires double the current!)
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 5. Memory Hook & Key Rules */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-2 text-xs text-amber-950 shadow-xs">
              <h4 className="font-black text-amber-900 text-sm uppercase tracking-wide flex items-center gap-1.5">
                <span>💡</span>
                <span>Key Exam Mnemonics &amp; Rules</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] leading-relaxed pt-1">
                <div className="bg-white p-2.5 rounded-xl border border-amber-200">
                  <strong>• RED CAT &amp; AN OX:</strong> <strong>RED</strong>uction at <strong>CAT</strong>hode, <strong>OX</strong>idation at <strong>AN</strong>ode holds true for both Galvanic and Electrolytic cells!
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-amber-200">
                  <strong>• Sign Convention:</strong> In Electrolytic cells, Anode is connected to (+), Cathode to (&minus;). (Opposite signs from Galvanic cell, but reactions remain oxidation at anode, reduction at cathode).
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-amber-200">
                  <strong>• Faraday Constant:</strong> 1 Faraday (F) = 96,500 Coulombs ≈ Charge of 1 mole of electrons.
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-amber-200">
                  <strong>• Charge Formula:</strong> Q = I × t (Current in Amperes × Time in seconds).
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar: RESUME CHALLENGE Button centered */}
          <div className="p-3.5 border-t border-slate-200 bg-white flex items-center justify-center shrink-0">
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
        </div>
      );
}
