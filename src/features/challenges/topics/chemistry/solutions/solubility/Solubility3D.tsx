"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";

export type SolventId = "H2O" | "C6H6";
export type TempCondition = "25C" | "HEAT" | "COOL";
export type VisualOutcome =
  | "idle"
  | "ionic-dissolve"
  | "nonpolar-dissolve"
  | "precipitate"
  | "gas-dissolve"
  | "gas-escape";

export interface SolubilityStage {
  id: number;
  soluteFormula: string;
  soluteName: string;
  soluteType: "ionic-soluble" | "ionic-endo" | "ionic-insoluble" | "nonpolar" | "ionic-exo" | "gas";
  targetLabel: string;
  correctSolvent: SolventId;
  correctTemp: TempCondition;
  successOutcome: Exclude<VisualOutcome, "idle">;
  successMessage: string;
  conceptTag: string;
}

interface Solubility3DProps {
  stage: SolubilityStage;
  solvent: SolventId;
  temp: TempCondition;
  outcome: VisualOutcome;
  isAnimating: boolean;
  showLabels?: boolean;
}

interface ParticleSeed {
  id: number;
  base: [number, number, number];
  dissolved: [number, number, number];
  precipitate: [number, number, number];
  phase: number;
  isCation: boolean;
}

function WaterDipole({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} scale={0.75}>
      <mesh>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color="#ef4444" roughness={0.25} metalness={0.1} />
      </mesh>
      <mesh position={[0.11, 0.08, 0]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      <mesh position={[-0.11, 0.08, 0]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
    </group>
  );
}

function BenzeneRing({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} scale={0.65}>
      <mesh>
        <torusGeometry args={[0.24, 0.045, 10, 6]} />
        <meshStandardMaterial color="#d97706" roughness={0.35} metalness={0.15} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.13, 0.025, 8, 20]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.3} />
      </mesh>
    </group>
  );
}

function BeakerScene({
  stage,
  solvent,
  temp,
  outcome,
  isAnimating,
  showLabels = true,
}: Solubility3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const slideX = useRef(0);
  const progressRef = useRef(0);
  const ionRefs = useRef<(THREE.Group | null)[]>([]);
  const solventRefs = useRef<(THREE.Group | null)[]>([]);

  useEffect(() => {
    if (stage.id > 1) {
      slideX.current = stage.id % 2 === 0 ? 6.5 : -6.5;
    } else {
      slideX.current = 0;
    }
  }, [stage.id]);

  const seeds = useMemo<ParticleSeed[]>(() => {
    const items: ParticleSeed[] = [];
    let idx = 0;
    for (let x = -1; x <= 1; x += 1) {
      for (let y = -1; y <= 1; y += 1) {
        if (idx >= 12) break;
        const isCation = Math.abs(x + y) % 2 === 0;
        const angle = (idx / 12) * Math.PI * 2;
        const radius = 0.75 + (idx % 3) * 0.35;
        items.push({
          id: idx,
          base: [x * 0.34, y * 0.34 + 0.15, ((idx % 3) - 1) * 0.3],
          dissolved: [
            Math.cos(angle) * radius,
            -0.65 + (idx % 4) * 0.42,
            Math.sin(angle) * radius,
          ],
          precipitate: [
            x * 0.32,
            -1.18 + (Math.floor(idx / 4) * 0.28),
            ((idx % 3) - 1) * 0.28,
          ],
          phase: idx * 0.6,
          isCation,
        });
        idx += 1;
      }
    }
    return items;
  }, [stage.id]);

  const solventSeeds = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const r = 1.05 + (i % 3) * 0.32;
      return {
        id: i,
        pos: [
          Math.cos(a) * r,
          -0.85 + (i % 5) * 0.4,
          Math.sin(a) * r,
        ] as [number, number, number],
        rot: [i * 0.5, i * 0.9, i * 0.3] as [number, number, number],
      };
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const targetProgress = outcome === "idle" ? 0 : 1;
    progressRef.current = THREE.MathUtils.lerp(
      progressRef.current,
      targetProgress,
      Math.min(1, delta * (isAnimating ? 2.4 : 4))
    );
    const p = progressRef.current;

    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.2) * 0.15;
      slideX.current = THREE.MathUtils.lerp(
        slideX.current,
        0,
        Math.min(1, delta * 6.5)
      );
      groupRef.current.position.x = slideX.current;
    }

    ionRefs.current.forEach((node, i) => {
      if (!node) return;
      const seed = seeds[i];
      if (!seed) return;

      if (outcome === "gas-escape") {
        const cycle = ((t * 0.7 + seed.phase) % 2.4) / 2.4;
        node.position.set(
          seed.dissolved[0] * 0.65 + Math.sin(t * 2 + seed.phase) * 0.12,
          -0.8 + cycle * 2.5,
          seed.dissolved[2] * 0.65
        );
        return;
      }

      if (outcome === "gas-dissolve") {
        node.position.set(
          THREE.MathUtils.lerp(seed.base[0], seed.dissolved[0] * 0.85, p) +
            Math.sin(t * 1.1 + seed.phase) * 0.08,
          THREE.MathUtils.lerp(seed.base[1] + 0.5, seed.dissolved[1], p) +
            Math.cos(t * 1.2 + seed.phase) * 0.06,
          THREE.MathUtils.lerp(seed.base[2], seed.dissolved[2] * 0.85, p)
        );
        return;
      }

      const target =
        outcome === "precipitate" ? seed.precipitate : seed.dissolved;
      const drift =
        outcome === "ionic-dissolve" || outcome === "nonpolar-dissolve"
          ? Math.sin(t * 1.4 + seed.phase) * 0.08 * p
          : 0;

      node.position.set(
        THREE.MathUtils.lerp(seed.base[0], target[0], p) + drift,
        THREE.MathUtils.lerp(seed.base[1], target[1], p) + drift * 0.7,
        THREE.MathUtils.lerp(seed.base[2], target[2], p)
      );
    });

    solventRefs.current.forEach((node, i) => {
      if (!node) return;
      const s = solventSeeds[i];
      if (!s) return;
      const speed = temp === "HEAT" ? 1.8 : temp === "COOL" ? 0.5 : 1.0;
      node.position.y = s.pos[1] + Math.sin(t * speed + i) * 0.08;
      node.rotation.y = s.rot[1] + t * 0.35 * speed;
    });
  });

  const liquidColor = solvent === "H2O" ? "#38bdf8" : "#f59e0b";
  const thermalColor =
    temp === "HEAT" ? "#f97316" : temp === "COOL" ? "#06b6d4" : "#64748b";

  const showHydrationShells = outcome === "ionic-dissolve";
  const isGas = stage.soluteType === "gas";
  const isNonPolar = stage.soluteType === "nonpolar";

  return (
    <group ref={groupRef} position={[0, 0.55, 0]} scale={0.76}>
      {/* Thermal Base Plate */}
      <mesh position={[0, -1.62, 0]}>
        <cylinderGeometry args={[2.05, 2.15, 0.18, 48]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.35}
          metalness={0.65}
          emissive={thermalColor}
          emissiveIntensity={temp === "25C" ? 0.05 : 0.45}
        />
      </mesh>

      {/* Thermal Indicator Ring */}
      <mesh position={[0, -1.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.9, 0.045, 16, 48]} />
        <meshStandardMaterial
          color={thermalColor}
          emissive={thermalColor}
          emissiveIntensity={temp === "25C" ? 0.2 : 0.85}
        />
      </mesh>

      {/* Outer Glass Beaker */}
      <mesh position={[0, -0.15, 0]}>
        <cylinderGeometry args={[1.82, 1.82, 2.75, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#e2e8f0"
          transparent
          opacity={0.22}
          roughness={0.08}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Beaker Rim */}
      <mesh position={[0, 1.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.82, 0.04, 16, 48]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.3} />
      </mesh>

      {/* Liquid Volume */}
      <mesh position={[0, -0.32, 0]}>
        <cylinderGeometry args={[1.76, 1.76, 2.25, 48]} />
        <meshPhysicalMaterial
          color={liquidColor}
          transparent
          opacity={0.18}
          roughness={0.15}
          depthWrite={false}
        />
      </mesh>

      {/* Solvent Molecules */}
      {solventSeeds.map((s, i) => (
        <group
          key={s.id}
          ref={(el) => {
            solventRefs.current[i] = el;
          }}
          position={s.pos}
          rotation={s.rot}
        >
          {solvent === "H2O" ? (
            <WaterDipole position={[0, 0, 0]} rotation={[0, 0, 0]} />
          ) : (
            <BenzeneRing position={[0, 0, 0]} rotation={[0, 0, 0]} />
          )}
        </group>
      ))}

      {/* Solute Ions / Molecules */}
      {seeds.map((seed, i) => {
        if (isGas) {
          return (
            <group
              key={seed.id}
              ref={(el) => {
                ionRefs.current[i] = el;
              }}
              position={seed.base}
            >
              <mesh position={[-0.08, 0, 0]}>
                <sphereGeometry args={[0.1, 16, 16]} />
                <meshStandardMaterial color="#ef4444" roughness={0.25} />
              </mesh>
              <mesh position={[0.08, 0, 0]}>
                <sphereGeometry args={[0.1, 16, 16]} />
                <meshStandardMaterial color="#ef4444" roughness={0.25} />
              </mesh>
            </group>
          );
        }

        if (isNonPolar) {
          return (
            <group
              key={seed.id}
              ref={(el) => {
                ionRefs.current[i] = el;
              }}
              position={seed.base}
            >
              <mesh rotation={[0.4, 0.2, 0]}>
                <torusGeometry args={[0.16, 0.04, 10, 6]} />
                <meshStandardMaterial color="#6366f1" roughness={0.3} />
              </mesh>
              <mesh position={[0.22, 0, 0]} rotation={[0.4, 0.2, 0]}>
                <torusGeometry args={[0.16, 0.04, 10, 6]} />
                <meshStandardMaterial color="#818cf8" roughness={0.3} />
              </mesh>
            </group>
          );
        }

        const ionColor =
          stage.soluteType === "ionic-insoluble"
            ? seed.isCation
              ? "#94a3b8"
              : "#e2e8f0"
            : seed.isCation
              ? "#7c3aed"
              : "#10b981";

        return (
          <group
            key={seed.id}
            ref={(el) => {
              ionRefs.current[i] = el;
            }}
            position={seed.base}
          >
            <mesh>
              <sphereGeometry args={[seed.isCation ? 0.14 : 0.18, 20, 20]} />
              <meshStandardMaterial
                color={ionColor}
                roughness={0.25}
                metalness={0.15}
              />
            </mesh>

            {/* Oriented Ion-Dipole Hydration Shells */}
            {showHydrationShells && (
              <group>
                <WaterDipole
                  position={[0.34, 0, 0]}
                  rotation={[0, 0, seed.isCation ? Math.PI / 2 : -Math.PI / 2]}
                />
                <WaterDipole
                  position={[-0.34, 0, 0]}
                  rotation={[0, 0, seed.isCation ? -Math.PI / 2 : Math.PI / 2]}
                />
                <WaterDipole
                  position={[0, 0.34, 0]}
                  rotation={[0, 0, seed.isCation ? Math.PI : 0]}
                />
              </group>
            )}
          </group>
        );
      })}

      {/* Subtle 3D Label (hidden when modals or intro overlays are open) */}
      {showLabels && (
        <Html position={[0, -2.02, 0]} center style={{ pointerEvents: "none" }}>
          <div className="px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md text-xs font-extrabold text-slate-700 whitespace-nowrap">
            {stage.soluteFormula} in {solvent === "H2O" ? "H₂O (Polar)" : "C₆H₆ (Non-Polar)"} •{" "}
            {temp === "25C" ? "25°C" : temp === "HEAT" ? "Heat (↑T)" : "Cool (↓T)"}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function Solubility3D(props: Solubility3DProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.5, 9.5], fov: 44 }}
      dpr={[1, 2]}
      className="w-full h-full"
    >
      <color attach="background" args={["#F8FAFC"]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 8, 5]} intensity={1.15} />
      <directionalLight position={[-4, -2, -4]} intensity={0.4} />
      <BeakerScene {...props} />
      <OrbitControls enablePan={false} minDistance={6} maxDistance={13} enableDamping dampingFactor={0.07} />
    </Canvas>
  );
}

