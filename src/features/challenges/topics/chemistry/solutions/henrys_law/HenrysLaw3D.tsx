"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";

export type GasId = "CO2" | "O2" | "N2" | "He" | "NH3";
export type HenryCondition = "1ATM" | "3ATM" | "5ATM" | "COOL" | "HEAT";

export interface HenryStage {
  id: number;
  title: string;
  targetLabel: string;
  conceptTag: string;
  defaultGas: GasId;
  defaultCondition: HenryCondition;
}

export const GAS_META: Record<
  GasId,
  { label: string; khLabel: string; color: string; solubilityRank: number }
> = {
  CO2: {
    label: "CO₂",
    khLabel: "K_H = 1.67 kbar",
    color: "#0284c7",
    solubilityRank: 4,
  },
  O2: {
    label: "O₂",
    khLabel: "K_H = 34.9 kbar",
    color: "#ef4444",
    solubilityRank: 3,
  },
  N2: {
    label: "N₂",
    khLabel: "K_H = 76.5 kbar",
    color: "#6366f1",
    solubilityRank: 2,
  },
  He: {
    label: "He",
    khLabel: "K_H = 145 kbar",
    color: "#f59e0b",
    solubilityRank: 1,
  },
  NH3: {
    label: "NH₃",
    khLabel: "Reacts (Deviates)",
    color: "#8b5cf6",
    solubilityRank: 5,
  },
};

interface HenrysLaw3DProps {
  stage: HenryStage;
  gas: GasId;
  condition: HenryCondition;
  isTesting: boolean;
  showLabels?: boolean;
}

function PistonScene({
  stage,
  gas,
  condition,
  isTesting,
  showLabels = true,
}: HenrysLaw3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pistonRef = useRef<THREE.Group>(null);
  const slideX = useRef(0);
  const particleRefs = useRef<(THREE.Group | null)[]>([]);

  useEffect(() => {
    if (stage.id > 1) {
      slideX.current = stage.id % 2 === 0 ? 6.5 : -6.5;
    } else {
      slideX.current = 0;
    }
  }, [stage.id]);

  const targetPistonY =
    condition === "5ATM" ? 0.38 : condition === "3ATM" ? 0.72 : 1.06;
  const weightCount = condition === "5ATM" ? 3 : condition === "3ATM" ? 2 : 1;

  // How many of the 16 particles dissolve into the liquid
  const dissolvedCount = useMemo(() => {
    if (gas === "NH3") return 13;
    const baseByGas =
      gas === "CO2" ? 6 : gas === "O2" ? 4 : gas === "N2" ? 3 : 1;
    if (condition === "5ATM") return Math.min(14, baseByGas + 6);
    if (condition === "3ATM") return Math.min(12, baseByGas + 3);
    if (condition === "COOL") return Math.min(13, baseByGas + 4);
    if (condition === "HEAT") return Math.max(1, baseByGas - 2);
    return baseByGas;
  }, [gas, condition]);

  const seeds = useMemo(() => {
    return Array.from({ length: 16 }, (_, i) => {
      const a = i * 2.39996;
      const r = 0.25 + (i % 4) * 0.24;
      return {
        id: i,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        phase: i * 0.73,
      };
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.22) * 0.14;
      slideX.current = THREE.MathUtils.lerp(
        slideX.current,
        0,
        Math.min(1, delta * 6.5)
      );
      groupRef.current.position.x = slideX.current;
    }

    if (pistonRef.current) {
      pistonRef.current.position.y = THREE.MathUtils.lerp(
        pistonRef.current.position.y,
        targetPistonY,
        Math.min(1, delta * (isTesting ? 5.5 : 4))
      );
    }

    const currentPistonY = pistonRef.current?.position.y ?? targetPistonY;
    const gasCeiling = Math.max(0.18, currentPistonY - 0.16);
    const speed = condition === "HEAT" ? 2.2 : condition === "COOL" ? 0.7 : 1.3;

    particleRefs.current.forEach((node, i) => {
      if (!node) return;
      const s = seeds[i];
      const isDissolved = i < dissolvedCount;

      if (isDissolved) {
        const targetY = -1.18 + ((i * 0.17) % 1.0);
        const bob =
          condition === "HEAT"
            ? ((t * 0.65 + s.phase) % 1.2) - 0.1
            : Math.sin(t * 1.4 + s.phase) * 0.08;
        node.position.x = THREE.MathUtils.lerp(
          node.position.x,
          s.x + Math.sin(t * 0.9 + s.phase) * 0.08,
          Math.min(1, delta * 4)
        );
        node.position.y = THREE.MathUtils.lerp(
          node.position.y,
          Math.min(-0.14, targetY + bob),
          Math.min(1, delta * 4)
        );
        node.position.z = THREE.MathUtils.lerp(
          node.position.z,
          s.z + Math.cos(t * 0.8 + s.phase) * 0.08,
          Math.min(1, delta * 4)
        );
      } else {
        const span = Math.max(0.12, gasCeiling - 0.12);
        const targetY = 0.12 + ((Math.sin(t * speed + s.phase) + 1) * 0.5) * span;
        node.position.x = THREE.MathUtils.lerp(
          node.position.x,
          s.x + Math.cos(t * speed * 0.8 + s.phase) * 0.18,
          Math.min(1, delta * 5)
        );
        node.position.y = THREE.MathUtils.lerp(
          node.position.y,
          targetY,
          Math.min(1, delta * 5)
        );
        node.position.z = THREE.MathUtils.lerp(
          node.position.z,
          s.z + Math.sin(t * speed * 0.9 + s.phase) * 0.18,
          Math.min(1, delta * 5)
        );
      }
    });
  });

  const thermalColor =
    condition === "HEAT"
      ? "#f97316"
      : condition === "COOL"
        ? "#06b6d4"
        : "#64748b";
  const gasColor = GAS_META[gas].color;
  const conditionText =
    condition === "1ATM"
      ? "1 atm"
      : condition === "3ATM"
        ? "3 atm"
        : condition === "5ATM"
          ? "5 atm"
          : condition === "COOL"
            ? "Cool (↓T)"
            : "Heat (↑T)";

  return (
    <group ref={groupRef} position={[0, 0.55, 0]} scale={0.76}>
      {/* Base Plate */}
      <mesh position={[0, -1.52, 0]}>
        <cylinderGeometry args={[1.65, 1.72, 0.16, 48]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.35}
          metalness={0.65}
          emissive={thermalColor}
          emissiveIntensity={
            condition === "HEAT" || condition === "COOL" ? 0.45 : 0.05
          }
        />
      </mesh>

      {/* Thermal Ring */}
      <mesh position={[0, -1.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.55, 0.04, 16, 48]} />
        <meshStandardMaterial
          color={thermalColor}
          emissive={thermalColor}
          emissiveIntensity={
            condition === "HEAT" || condition === "COOL" ? 0.85 : 0.2
          }
        />
      </mesh>

      {/* Outer Glass Cylinder */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 2.8, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#e2e8f0"
          transparent
          opacity={0.22}
          roughness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Top Rim */}
      <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.04, 16, 48]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.45} />
      </mesh>

      {/* Water Volume (Bottom Half) */}
      <mesh position={[0, -0.72, 0]}>
        <cylinderGeometry args={[1.45, 1.45, 1.42, 48]} />
        <meshPhysicalMaterial
          color="#38bdf8"
          transparent
          opacity={0.22}
          roughness={0.12}
          depthWrite={false}
        />
      </mesh>

      {/* Movable Weighted Piston */}
      <group ref={pistonRef} position={[0, targetPistonY, 0]}>
        <mesh>
          <cylinderGeometry args={[1.44, 1.44, 0.14, 48]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.25} />
        </mesh>
        {/* Piston Rod */}
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.95, 20]} />
          <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.2} />
        </mesh>
        {/* Pressure Weights */}
        {Array.from({ length: weightCount }).map((_, idx) => (
          <mesh key={idx} position={[0, 0.16 + idx * 0.15, 0]}>
            <cylinderGeometry args={[0.52, 0.55, 0.12, 32]} />
            <meshStandardMaterial
              color={
                weightCount === 3
                  ? "#0284c7"
                  : weightCount === 2
                    ? "#0ea5e9"
                    : "#94a3b8"
              }
              metalness={0.5}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>

      {/* Gas Molecules */}
      {seeds.map((s, i) => {
        const isReacted = gas === "NH3" && i < dissolvedCount;
        return (
          <group
            key={s.id}
            ref={(el) => {
              particleRefs.current[i] = el;
            }}
            position={[s.x, i < dissolvedCount ? -0.6 : 0.45, s.z]}
          >
            <mesh>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshStandardMaterial
                color={isReacted ? (i % 2 === 0 ? "#10b981" : "#a855f7") : gasColor}
                roughness={0.25}
                metalness={0.15}
              />
            </mesh>
          </group>
        );
      })}

      {/* Bottom 3D Label (hidden when modals/overlays open) */}
      {showLabels && (
        <Html position={[0, -1.92, 0]} center style={{ pointerEvents: "none" }}>
          <div className="px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md text-xs font-extrabold text-slate-700 whitespace-nowrap">
            {GAS_META[gas].label} ({GAS_META[gas].khLabel}) • {conditionText}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function HenrysLaw3D(props: HenrysLaw3DProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.5, 9.5], fov: 44 }}
      dpr={[1, 2]}
      className="w-full h-full"
    >
      <color attach="background" args={["#F8FAFC"]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 8, 5]} intensity={1.15} />
      <directionalLight position={[-4, -2, -4]} intensity={0.45} />
      <PistonScene {...props} />
      <OrbitControls
        enablePan={false}
        minDistance={6}
        maxDistance={13}
        enableDamping
        dampingFactor={0.07}
      />
    </Canvas>
  );
}

