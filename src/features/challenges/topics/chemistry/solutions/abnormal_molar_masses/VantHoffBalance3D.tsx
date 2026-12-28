"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";

export type SoluteChoice =
  | "Urea"
  | "NaCl"
  | "CaCl2"
  | "K4[Fe(CN)6]"
  | "CH3COOH";

export type ConditionChoice = "water_100" | "water_50" | "benzene_dimer";

export interface VantHoffStage {
  id: number;
  targetLabel: string;
  conceptTag: string;
  correctSolute: SoluteChoice;
  correctCondition: ConditionChoice;
  defaultSolute: SoluteChoice;
  defaultCondition: ConditionChoice;
  expectedI: number;
  mCalc: number;
  successNote: string;
}

export const SOLUTE_MCALC: Record<SoluteChoice, number> = {
  Urea: 60,
  NaCl: 58.5,
  CaCl2: 111,
  "K4[Fe(CN)6]": 368,
  CH3COOH: 60,
};

export function computeActualI(
  solute: SoluteChoice,
  condition: ConditionChoice
): number {
  if (solute === "Urea") return 1.0;

  if (condition === "benzene_dimer") {
    // Carboxylic acid dimerizes in nonpolar benzene (2A ⇌ A2, i ≈ 0.5)
    return solute === "CH3COOH" ? 0.5 : 1.0;
  }

  const alpha = condition === "water_100" ? 1.0 : 0.5;
  if (solute === "NaCl") return 1 + (2 - 1) * alpha;
  if (solute === "CaCl2") return 1 + (3 - 1) * alpha;
  if (solute === "K4[Fe(CN)6]") return 1 + (5 - 1) * alpha;
  // Acetic acid is a weak acid in water (slight dissociation, i ≈ 1.05)
  if (solute === "CH3COOH") return 1.05;
  return 1.0;
}

interface VantHoffBalance3DProps {
  stage: VantHoffStage;
  solute: SoluteChoice;
  condition: ConditionChoice;
  observedI: number | null;
  isAnimating: boolean;
  showLabels?: boolean;
  activeFraction?: number; // 0..1 fraction of particles split/dimerized for slider mode
}

function BalanceScene({
  stage,
  solute,
  condition,
  observedI,
  isAnimating,
  showLabels = true,
  activeFraction,
}: VantHoffBalance3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Group>(null);
  const leftPanRef = useRef<THREE.Group>(null);
  const rightPanRef = useRef<THREE.Group>(null);
  const pointerRef = useRef<THREE.Mesh>(null);
  const particleRefs = useRef<(THREE.Group | null)[]>([]);
  const slideX = useRef(0);

  useEffect(() => {
    if (stage.id > 1) {
      slideX.current = stage.id % 2 === 0 ? 6.5 : -6.5;
    } else {
      slideX.current = 0;
    }
  }, [stage.id]);

  // Target beam tilt angle (radians):
  // observedI > 1 => M_obs < M_calc => Right pan lighter => beam tilts +Z (right goes UP)
  // observedI < 1 => M_obs > M_calc => Right pan heavier => beam tilts -Z (right goes DOWN)
  const targetTilt = useMemo(() => {
    if (observedI === null) return 0;
    if (Math.abs(observedI - 1) < 0.02) return 0;
    if (observedI > 1) {
      return Math.min(0.26, 0.09 + (observedI - 1) * 0.045);
    }
    return -0.22;
  }, [observedI]);

  const seeds = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.24 : 0.42;
      return {
        id: i,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        phase: i * 0.85,
      };
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.22) * 0.1;
      slideX.current = THREE.MathUtils.lerp(
        slideX.current,
        0,
        Math.min(1, delta * 6.5)
      );
      rootRef.current.position.x = slideX.current;
    }

    if (beamRef.current) {
      const wobble = isAnimating ? Math.sin(t * 9) * 0.08 : 0;
      const nextZ = THREE.MathUtils.lerp(
        beamRef.current.rotation.z,
        targetTilt + wobble,
        Math.min(1, delta * 4.5)
      );
      beamRef.current.rotation.z = nextZ;

      if (leftPanRef.current) leftPanRef.current.rotation.z = -nextZ;
      if (rightPanRef.current) rightPanRef.current.rotation.z = -nextZ;
      if (pointerRef.current) pointerRef.current.rotation.z = nextZ * 1.4;
    }

    // Animate particles on the right sample pan
    const activeI = observedI ?? 1;
    particleRefs.current.forEach((grp, i) => {
      if (!grp) return;
      const s = seeds[i];
      if (observedI !== null && activeI > 1.02) {
        // Dissociated: ions bounce slightly higher & spread
        grp.position.set(
          s.x + Math.sin(t * 2.1 + s.phase) * 0.06,
          0.16 + Math.abs(Math.sin(t * 2.4 + s.phase)) * 0.14,
          s.z + Math.cos(t * 2.1 + s.phase) * 0.06
        );
      } else if (observedI !== null && activeI < 0.95) {
        // Dimerized: pairs pull inward closely
        const pairIdx = Math.floor(i / 2);
        const angle = (pairIdx / 4) * Math.PI * 2;
        const px = Math.cos(angle) * 0.24 + (i % 2 === 0 ? -0.07 : 0.07);
        const pz = Math.sin(angle) * 0.24;
        grp.position.set(
          px,
          0.12 + Math.sin(t * 1.2 + pairIdx) * 0.02,
          pz
        );
      } else {
        grp.position.set(
          s.x + Math.sin(t * 1.1 + s.phase) * 0.02,
          0.13 + Math.sin(t * 1.4 + s.phase) * 0.02,
          s.z
        );
      }
      grp.rotation.y = t * 0.5 + s.phase;
    });
  });

  const mCalc = SOLUTE_MCALC[solute];
  const mObs = observedI !== null ? mCalc / observedI : mCalc;

  const isDissociated = observedI !== null && observedI > 1.02;
  const isDimerized = observedI !== null && observedI < 0.95;
  const activeParticleCount =
    activeFraction !== undefined
      ? Math.round(activeFraction * seeds.length)
      : seeds.length;

  const badgeTone = isDissociated
    ? "bg-sky-50 text-sky-800 border-sky-200"
    : isDimerized
      ? "bg-violet-50 text-violet-800 border-violet-200"
      : "bg-slate-50 text-slate-700 border-slate-200";

  const statusLabel =
    observedI === null
      ? "Ready to Weigh"
      : isDissociated
        ? `Dissociation (i = ${observedI.toFixed(2)})`
        : isDimerized
          ? `Dimerization (i = ${observedI.toFixed(2)})`
          : `No Change (i = ${observedI.toFixed(2)})`;

  const displaySolute =
    solute === "CaCl2"
      ? "CaCl₂"
      : solute === "K4[Fe(CN)6]"
        ? "K₄[Fe(CN)₆]"
        : solute === "CH3COOH"
          ? "CH₃COOH"
          : solute;

  const displayCond =
    condition === "water_100"
      ? "Water (100% α)"
      : condition === "water_50"
        ? "Water (50% α)"
        : "Benzene (Dimer)";

  return (
    <group ref={rootRef} position={[0, 0.3, 0]} scale={0.68}>
      {/* Balance Base Platform */}
      <mesh position={[0, -1.65, 0]}>
        <boxGeometry args={[3.8, 0.18, 1.3]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, -1.52, 0]}>
        <cylinderGeometry args={[0.38, 0.48, 0.12, 32]} />
        <meshStandardMaterial color="#d97706" roughness={0.25} metalness={0.75} />
      </mesh>

      {/* Central Vertical Pillar */}
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.09, 0.13, 2.55, 24]} />
        <meshStandardMaterial color="#475569" roughness={0.25} metalness={0.7} />
      </mesh>

      {/* Fulcrum Housing & Tilt Pointer */}
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.2, 24]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.25} metalness={0.8} />
      </mesh>
      <mesh ref={pointerRef} position={[0, 0.78, 0.12]}>
        <coneGeometry args={[0.05, 0.52, 12]} />
        <meshStandardMaterial color="#ef4444" roughness={0.3} />
      </mesh>

      {/* Tilting Balance Beam */}
      <group ref={beamRef} position={[0, 1.05, 0]}>
        {/* Main Horizontal Beam */}
        <mesh>
          <boxGeometry args={[3.5, 0.11, 0.14]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.75} />
        </mesh>
        {/* End Pivots */}
        <mesh position={[-1.65, 0, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[1.65, 0, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* ── LEFT PAN: Calculated Formula Mass (M_calc) ── */}
        <group ref={leftPanRef} position={[-1.65, 0, 0]}>
          {/* Hanging Rods */}
          <mesh position={[-0.22, -0.75, 0]} rotation={[0, 0, -0.15]}>
            <cylinderGeometry args={[0.015, 0.015, 1.5, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} />
          </mesh>
          <mesh position={[0.22, -0.75, 0]} rotation={[0, 0, 0.15]}>
            <cylinderGeometry args={[0.015, 0.015, 1.5, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} />
          </mesh>

          {/* Pan Plate */}
          <mesh position={[0, -1.48, 0]}>
            <cylinderGeometry args={[0.68, 0.58, 0.08, 32]} />
            <meshStandardMaterial color="#d97706" roughness={0.25} metalness={0.75} />
          </mesh>

          {/* Calibrated Reference Weight Block */}
          <mesh position={[0, -1.24, 0]}>
            <cylinderGeometry args={[0.32, 0.36, 0.42, 24]} />
            <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.99, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.1, 16]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.25} metalness={0.8} />
          </mesh>

          {showLabels && (
            <Html position={[0, -0.58, 0]} center style={{ pointerEvents: "none" }}>
              <div className="px-2.5 py-1 rounded-xl bg-white/95 border border-slate-200 shadow-sm text-center whitespace-nowrap">
                <div className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                  M_calc
                </div>
                <div className="text-xs font-mono font-black text-slate-900">
                  {mCalc} g/mol
                </div>
              </div>
            </Html>
          )}
        </group>

        {/* ── RIGHT PAN: Observed Colligative Mass (M_obs) + 3D Particles ── */}
        <group ref={rightPanRef} position={[1.65, 0, 0]}>
          {/* Hanging Rods */}
          <mesh position={[-0.22, -0.75, 0]} rotation={[0, 0, -0.15]}>
            <cylinderGeometry args={[0.015, 0.015, 1.5, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} />
          </mesh>
          <mesh position={[0.22, -0.75, 0]} rotation={[0, 0, 0.15]}>
            <cylinderGeometry args={[0.015, 0.015, 1.5, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} />
          </mesh>

          {/* Pan Plate */}
          <mesh position={[0, -1.48, 0]}>
            <cylinderGeometry args={[0.68, 0.58, 0.08, 32]} />
            <meshStandardMaterial color="#0284c7" roughness={0.25} metalness={0.6} />
          </mesh>

          {/* Translucent Solvent Dish */}
          <mesh position={[0, -1.32, 0]}>
            <cylinderGeometry args={[0.58, 0.54, 0.24, 32]} />
            <meshPhysicalMaterial
              color={condition === "benzene_dimer" ? "#fef08a" : "#bae6fd"}
              transparent
              opacity={0.42}
              roughness={0.1}
              depthWrite={false}
            />
          </mesh>

          {/* 3D Solute Particles on Dish */}
          <group position={[0, -1.42, 0]}>
            {seeds.map((s, i) => {
              const splitThis = isDissociated && i < activeParticleCount;
              const dimerThis = isDimerized && i < activeParticleCount;
              return (
                <group
                  key={s.id}
                  ref={(el) => {
                    particleRefs.current[i] = el;
                  }}
                  position={[s.x, 0.13, s.z]}
                >
                  {splitThis ? (
                    // Split into Cation (blue) + Anion (green)
                    <group>
                      <mesh position={[-0.075, 0.03, 0]}>
                        <sphereGeometry args={[0.055, 14, 14]} />
                        <meshStandardMaterial
                          color="#0284c7"
                          emissive="#0ea5e9"
                          emissiveIntensity={0.35}
                        />
                      </mesh>
                      <mesh position={[0.075, -0.02, 0]}>
                        <sphereGeometry args={[0.065, 14, 14]} />
                        <meshStandardMaterial
                          color="#10b981"
                          emissive="#34d399"
                          emissiveIntensity={0.35}
                        />
                      </mesh>
                    </group>
                  ) : dimerThis ? (
                    // H-bonded dimer pair
                    <group>
                      <mesh>
                        <sphereGeometry args={[0.072, 14, 14]} />
                        <meshStandardMaterial
                          color="#9333ea"
                          emissive="#7e22ce"
                          emissiveIntensity={0.35}
                        />
                      </mesh>
                    </group>
                  ) : (
                    // Intact neutral molecule
                    <mesh>
                      <sphereGeometry args={[0.065, 14, 14]} />
                      <meshStandardMaterial color="#475569" roughness={0.3} />
                    </mesh>
                  )}
                </group>
              );
            })}
          </group>

          {showLabels && (
            <Html position={[0, -0.58, 0]} center style={{ pointerEvents: "none" }}>
              <div
                className={`px-2.5 py-1 rounded-xl border shadow-sm text-center whitespace-nowrap ${badgeTone}`}
              >
                <div className="text-[9px] font-black uppercase tracking-wider opacity-80">
                  M_obs
                </div>
                <div className="text-xs font-mono font-black">
                  {observedI === null ? "?" : `${mObs.toFixed(1)} g/mol`}
                </div>
              </div>
            </Html>
          )}
        </group>
      </group>

      {/* Center Fulcrum van't Hoff Badge */}
      {showLabels && (
        <Html position={[0, 1.55, 0]} center style={{ pointerEvents: "none" }}>
          <div
            className={`px-3 py-1 rounded-full border shadow-md text-[11px] font-black whitespace-nowrap ${badgeTone}`}
          >
            {statusLabel}
          </div>
        </Html>
      )}

      {/* Bottom 3D Summary Pill */}
      {showLabels && (
        <Html position={[0, -2.02, 0]} center style={{ pointerEvents: "none" }}>
          <div className="px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md text-xs font-extrabold text-slate-700 whitespace-nowrap">
            {displaySolute} • {displayCond}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function VantHoffBalance3D(props: VantHoffBalance3DProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.65, 9.8], fov: 44 }}
      dpr={[1, 2]}
      className="w-full h-full"
    >
      <color attach="background" args={["#F8FAFC"]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <directionalLight position={[-4, -2, -4]} intensity={0.45} />
      <BalanceScene {...props} />
      <OrbitControls
        enablePan={false}
        minDistance={7.5}
        maxDistance={15}
        enableDamping
        dampingFactor={0.07}
      />
    </Canvas>
  );
}

