"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";

export type LiquidBId =
  | "Toluene"
  | "Cyclohexane"
  | "Chloroform"
  | "Water"
  | "CS2";

export type DeviationChoice = "ideal" | "positive" | "negative";

export interface IdealStage {
  id: number;
  liquidA: string;
  targetLabel: string;
  conceptTag: string;
  correctLiquidB: LiquidBId;
  correctDeviation: DeviationChoice;
  defaultLiquidB: LiquidBId;
  defaultDeviation: DeviationChoice;
  successNote: string;
}

interface IdealNonIdeal3DProps {
  stage: IdealStage;
  liquidB: LiquidBId;
  observedDeviation: DeviationChoice | "idle";
  isAnimating: boolean;
  showLabels?: boolean;
}

/**
 * Renders a realistic 3D ball-and-stick molecule for each liquid species.
 */
function MoleculeMesh({
  species,
  scale = 1,
}: {
  species: string;
  scale?: number;
}) {
  const s = scale;

  if (species === "Water") {
    return (
      <group scale={s}>
        <mesh>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial color="#ef4444" roughness={0.25} />
        </mesh>
        <mesh position={[-0.07, -0.055, 0]}>
          <sphereGeometry args={[0.048, 12, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0.07, -0.055, 0]}>
          <sphereGeometry args={[0.048, 12, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (species === "CS2") {
    return (
      <group scale={s}>
        <mesh>
          <sphereGeometry args={[0.062, 14, 14]} />
          <meshStandardMaterial color="#334155" roughness={0.3} />
        </mesh>
        <mesh position={[-0.125, 0, 0]}>
          <sphereGeometry args={[0.072, 14, 14]} />
          <meshStandardMaterial color="#eab308" roughness={0.25} />
        </mesh>
        <mesh position={[0.125, 0, 0]}>
          <sphereGeometry args={[0.072, 14, 14]} />
          <meshStandardMaterial color="#eab308" roughness={0.25} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.24, 8]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      </group>
    );
  }

  if (species === "Chloroform") {
    return (
      <group scale={s}>
        <mesh>
          <sphereGeometry args={[0.065, 14, 14]} />
          <meshStandardMaterial color="#334155" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.042, 12, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[-0.095, -0.06, 0.055]}>
          <sphereGeometry args={[0.068, 14, 14]} />
          <meshStandardMaterial color="#22c55e" roughness={0.25} />
        </mesh>
        <mesh position={[0.095, -0.06, 0.055]}>
          <sphereGeometry args={[0.068, 14, 14]} />
          <meshStandardMaterial color="#22c55e" roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.06, -0.1]}>
          <sphereGeometry args={[0.068, 14, 14]} />
          <meshStandardMaterial color="#22c55e" roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (species === "Acetone") {
    return (
      <group scale={s}>
        <mesh>
          <sphereGeometry args={[0.062, 14, 14]} />
          <meshStandardMaterial color="#334155" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.105, 0]}>
          <sphereGeometry args={[0.066, 14, 14]} />
          <meshStandardMaterial color="#ef4444" roughness={0.25} />
        </mesh>
        <mesh position={[-0.105, -0.055, 0]}>
          <sphereGeometry args={[0.056, 12, 12]} />
          <meshStandardMaterial color="#64748b" roughness={0.35} />
        </mesh>
        <mesh position={[0.105, -0.055, 0]}>
          <sphereGeometry args={[0.056, 12, 12]} />
          <meshStandardMaterial color="#64748b" roughness={0.35} />
        </mesh>
      </group>
    );
  }

  if (species === "Ethanol") {
    return (
      <group scale={s}>
        <mesh position={[-0.085, -0.02, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.3} />
        </mesh>
        <mesh position={[0.09, -0.015, 0]}>
          <sphereGeometry args={[0.065, 14, 14]} />
          <meshStandardMaterial color="#ef4444" roughness={0.25} />
        </mesh>
        <mesh position={[0.15, 0.04, 0]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (species === "HNO₃") {
    return (
      <group scale={s}>
        <mesh>
          <sphereGeometry args={[0.065, 14, 14]} />
          <meshStandardMaterial color="#2563eb" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#ef4444" roughness={0.25} />
        </mesh>
        <mesh position={[-0.09, -0.06, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#ef4444" roughness={0.25} />
        </mesh>
        <mesh position={[0.09, -0.06, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#ef4444" roughness={0.25} />
        </mesh>
        <mesh position={[0.15, -0.09, 0]}>
          <sphereGeometry args={[0.038, 10, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
      </group>
    );
  }

  // Ring molecules: Benzene, Toluene, Cyclohexane
  const isToluene = species === "Toluene";
  const isCyclohexane = species === "Cyclohexane";
  const ringColor = isCyclohexane
    ? "#0284c7"
    : isToluene
      ? "#d97706"
      : "#334155";

  return (
    <group scale={s}>
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const angle = (idx * Math.PI) / 3;
        const r = 0.095;
        return (
          <mesh
            key={idx}
            position={[
              Math.cos(angle) * r,
              isCyclohexane && idx % 2 === 0 ? 0.022 : 0,
              Math.sin(angle) * r,
            ]}
          >
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color={ringColor} roughness={0.3} />
          </mesh>
        );
      })}
      {isToluene && (
        <mesh position={[0.175, 0, 0]}>
          <sphereGeometry args={[0.052, 12, 12]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.25} />
        </mesh>
      )}
    </group>
  );
}

function MixingScene({
  stage,
  liquidB,
  observedDeviation,
  isAnimating,
  showLabels = true,
}: IdealNonIdeal3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const liquidRef = useRef<THREE.Mesh>(null);
  const vortexRingRef = useRef<THREE.Mesh>(null);
  const thermometerColumnRef = useRef<THREE.Mesh>(null);
  const slideX = useRef(0);
  const swirlAngle = useRef(0);
  const liquidARefs = useRef<(THREE.Group | null)[]>([]);
  const liquidBRefs = useRef<(THREE.Group | null)[]>([]);
  const bondRefs = useRef<(THREE.Mesh | null)[]>([]);
  const vapourRefs = useRef<(THREE.Group | null)[]>([]);

  useEffect(() => {
    if (stage.id > 1) {
      slideX.current = stage.id % 2 === 0 ? 6.5 : -6.5;
    } else {
      slideX.current = 0;
    }
  }, [stage.id]);

  // Meniscus height reflects ΔV_mix
  const targetLiquidHeight =
    observedDeviation === "positive"
      ? 1.72
      : observedDeviation === "negative"
        ? 1.24
        : 1.48;

  const activeVapourCount =
    observedDeviation === "positive"
      ? 16
      : observedDeviation === "negative"
        ? 4
        : observedDeviation === "ideal"
          ? 9
          : 6;

  const liquidSeeds = useMemo(() => {
    return Array.from({ length: 10 }, (_, i) => {
      const a = i * 2.39996;
      const r = 0.18 + (i % 3) * 0.26;
      return {
        id: i,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        yFrac: (i + 0.5) / 10,
        phase: i * 0.85,
      };
    });
  }, []);

  const vapourSeeds = useMemo(() => {
    return Array.from({ length: 16 }, (_, i) => {
      const a = i * 2.39996;
      const r = 0.18 + (i % 4) * 0.2;
      return {
        id: i,
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        phase: i * 0.71,
      };
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.2) * 0.14;
      slideX.current = THREE.MathUtils.lerp(
        slideX.current,
        0,
        Math.min(1, delta * 6.5)
      );
      groupRef.current.position.x = slideX.current;
    }

    let currentTopY = 0.06;
    if (liquidRef.current) {
      const curScaleY = liquidRef.current.scale.y;
      const targetScaleY = targetLiquidHeight / 1.48;
      const nextScaleY = THREE.MathUtils.lerp(
        curScaleY,
        targetScaleY,
        Math.min(1, delta * (isAnimating ? 4.5 : 3.5))
      );
      liquidRef.current.scale.y = nextScaleY;
      liquidRef.current.position.y = -1.42 + (1.48 * nextScaleY) / 2;
      currentTopY = -1.42 + 1.48 * nextScaleY;
    }

    // Smoothly animate thermometer column
    if (thermometerColumnRef.current) {
      const targetHeight =
        observedDeviation === "negative"
          ? 1.55
          : observedDeviation === "positive"
            ? 0.75
            : 1.15;
      const targetScale = targetHeight / 1.15;
      const nextScale = THREE.MathUtils.lerp(
        thermometerColumnRef.current.scale.y,
        targetScale,
        Math.min(1, delta * 4.5)
      );
      thermometerColumnRef.current.scale.y = nextScale;
      thermometerColumnRef.current.position.y = -1.025 + (1.15 * nextScale) / 2;
    }

    // Swirl angle during active mixing
    if (isAnimating) {
      swirlAngle.current += delta * 5.2;
    } else {
      swirlAngle.current = THREE.MathUtils.lerp(
        swirlAngle.current % (Math.PI * 2),
        0,
        Math.min(1, delta * 2.5)
      );
    }

    if (vortexRingRef.current) {
      vortexRingRef.current.visible = isAnimating;
      vortexRingRef.current.rotation.z = t * 6.5;
      vortexRingRef.current.position.y = currentTopY - 0.35;
    }

    const bottomY = -1.22;
    const topY = currentTopY - 0.16;
    const isMixed = observedDeviation !== "idle";
    const driftAmp = isAnimating ? 0.11 : 0.05;
    const driftSpeed =
      observedDeviation === "positive"
        ? 1.85
        : observedDeviation === "negative"
          ? 0.65
          : 1.05;

    const clampXZ = (x: number, z: number, maxR = 0.96) => {
      const dist = Math.hypot(x, z);
      if (dist > maxR && dist > 0) {
        const k = maxR / dist;
        return [x * k, z * k] as const;
      }
      return [x, z] as const;
    };

    const swirlCos = Math.cos(swirlAngle.current);
    const swirlSin = Math.sin(swirlAngle.current);
    const rotateXZ = (x: number, z: number) =>
      [x * swirlCos - z * swirlSin, x * swirlSin + z * swirlCos] as const;

    // Animate Liquid A molecules inside the chamber
    liquidARefs.current.forEach((grp, i) => {
      if (!grp) return;
      const s = liquidSeeds[i];
      const yMin = bottomY;
      const yMax = isMixed ? topY : (bottomY + topY) * 0.46;
      const baseY = yMin + s.yFrac * (yMax - yMin);
      const spreadScale = observedDeviation === "negative" ? 0.78 : 1;

      const rawX =
        s.x * spreadScale + Math.sin(t * driftSpeed + s.phase) * driftAmp;
      const rawZ =
        s.z * spreadScale + Math.cos(t * driftSpeed + s.phase) * driftAmp;
      const [rx, rz] = rotateXZ(rawX, rawZ);
      const [cx, cz] = clampXZ(rx, rz);
      const cy = THREE.MathUtils.clamp(
        baseY + Math.cos(t * driftSpeed * 0.9 + s.phase) * 0.04,
        bottomY,
        topY
      );

      grp.position.set(cx, cy, cz);
      grp.rotation.set(t * 0.4 + s.phase, t * 0.55 + s.phase, 0);
    });

    // Animate selected Liquid B molecules inside the chamber
    liquidBRefs.current.forEach((grp, i) => {
      if (!grp) return;
      const s = liquidSeeds[i];
      const yMin = isMixed ? bottomY : (bottomY + topY) * 0.54;
      const yMax = topY;
      // In negative deviation, Liquid B pairs closely near Liquid A[i]
      const baseY =
        observedDeviation === "negative"
          ? bottomY + s.yFrac * (topY - bottomY)
          : yMin + (1 - s.yFrac) * (yMax - yMin);

      let rawX: number;
      let rawZ: number;
      let targetY = baseY;
      if (observedDeviation === "negative") {
        // Pair closely with Liquid A[i] to show H-bond attraction
        rawX = s.x * 0.78 + 0.22 + Math.sin(t * driftSpeed + s.phase) * 0.03;
        rawZ = s.z * 0.78 + 0.14 + Math.cos(t * driftSpeed + s.phase) * 0.03;
        targetY = baseY + 0.06;
      } else {
        rawX = -s.x + Math.cos(t * driftSpeed + s.phase) * driftAmp;
        rawZ = -s.z + Math.sin(t * driftSpeed + s.phase) * driftAmp;
      }

      const [rx, rz] = rotateXZ(rawX, rawZ);
      const [cx, cz] = clampXZ(rx, rz);
      const cy = THREE.MathUtils.clamp(
        targetY + Math.sin(t * driftSpeed * 0.95 + s.phase) * 0.04,
        bottomY,
        topY
      );

      grp.position.set(cx, cy, cz);
      grp.rotation.set(t * 0.35 - s.phase, t * 0.5 + s.phase, 0.3);
    });

    // Show glowing H-bond / attraction bridges between paired A & B in Negative Deviation
    const showBonds = observedDeviation === "negative" && !isAnimating;
    const upVec = new THREE.Vector3(0, 1, 0);
    bondRefs.current.forEach((bond, i) => {
      if (!bond) return;
      bond.visible = showBonds;
      if (!showBonds) return;
      const grpA = liquidARefs.current[i];
      const grpB = liquidBRefs.current[i];
      if (!grpA || !grpB) return;
      const mid = grpA.position.clone().add(grpB.position).multiplyScalar(0.5);
      const dir = grpB.position.clone().sub(grpA.position);
      const len = dir.length();
      bond.position.copy(mid);
      bond.scale.set(1, Math.max(0.05, len), 1);
      if (len > 0.001) {
        bond.quaternion.setFromUnitVectors(upVec, dir.normalize());
      }
    });

    const speed =
      observedDeviation === "positive"
        ? 2.2
        : observedDeviation === "negative"
          ? 0.7
          : 1.2;

    // Animate realistic Vapour molecules in the headspace
    vapourRefs.current.forEach((grp, i) => {
      if (!grp) return;
      const s = vapourSeeds[i];
      const visible = i < activeVapourCount;
      grp.visible = visible;
      if (!visible) return;
      const [vx, vz] = clampXZ(
        s.x + Math.sin(t * speed + s.phase) * 0.1,
        s.z + Math.cos(t * speed + s.phase) * 0.1,
        0.95
      );
      const vy = THREE.MathUtils.clamp(
        currentTopY +
          0.2 +
          ((Math.sin(t * speed * 1.1 + s.phase) + 1) * 0.5) * 0.7,
        currentTopY + 0.18,
        1.14
      );
      grp.position.set(vx, vy, vz);
      grp.rotation.set(t * 0.7 + s.phase, t * 0.9 + s.phase, 0);
    });
  });

  const thermalColor =
    observedDeviation === "negative"
      ? "#f97316" // Exothermic warming
      : observedDeviation === "positive"
        ? "#06b6d4" // Endothermic cooling
        : "#64748b";

  const liquidColor =
    observedDeviation === "negative"
      ? "#8b5cf6"
      : observedDeviation === "positive"
        ? "#0ea5e9"
        : liquidB === "CS2"
          ? "#fef08a"
          : liquidB === "Chloroform"
            ? "#bbf7d0"
            : liquidB === "Toluene"
              ? "#fde68a"
              : "#7dd3fc";

  const displayB = liquidB === "CS2" ? "CS₂" : liquidB;

  const statusText =
    observedDeviation === "idle"
      ? "Ready to Mix"
      : observedDeviation === "ideal"
        ? "Ideal Solution"
        : observedDeviation === "positive"
          ? "Positive Deviation"
          : "Negative Deviation";

  return (
    <group ref={groupRef} position={[0, 0.55, 0]} scale={0.76}>
      {/* Thermal Base Plate */}
      <mesh position={[0, -1.52, 0]}>
        <cylinderGeometry args={[1.65, 1.72, 0.16, 48]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.35}
          metalness={0.65}
          emissive={thermalColor}
          emissiveIntensity={
            observedDeviation === "positive" || observedDeviation === "negative"
              ? 0.5
              : 0.05
          }
        />
      </mesh>

      {/* Thermal Indicator Ring */}
      <mesh position={[0, -1.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.55, 0.04, 16, 48]} />
        <meshStandardMaterial
          color={thermalColor}
          emissive={thermalColor}
          emissiveIntensity={
            observedDeviation === "positive" || observedDeviation === "negative"
              ? 0.85
              : 0.2
          }
        />
      </mesh>

      {/* Outer Glass Cylinder */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 2.8, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#e2e8f0"
          transparent
          opacity={0.18}
          roughness={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Top Rim */}
      <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.04, 16, 48]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.45} />
      </mesh>

      {/* Ideal 100 mL Reference Ring */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.51, 0.02, 12, 48]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* Liquid Volume (scales with ΔV_mix) */}
      <mesh ref={liquidRef} position={[0, -0.68, 0]}>
        <cylinderGeometry args={[1.44, 1.44, 1.48, 48]} />
        <meshPhysicalMaterial
          color={liquidColor}
          transparent
          opacity={0.24}
          roughness={0.12}
          depthWrite={false}
        />
      </mesh>

      {/* Realistic Liquid A Molecules inside the Chamber */}
      {liquidSeeds.map((s, i) => (
        <group
          key={`liqA-${s.id}`}
          ref={(el) => {
            liquidARefs.current[i] = el;
          }}
          position={[s.x, -1.0, s.z]}
        >
          <MoleculeMesh species={stage.liquidA} scale={0.95} />
        </group>
      ))}

      {/* Realistic Selected Liquid B Molecules inside the Chamber */}
      {liquidSeeds.map((s, i) => (
        <group
          key={`liqB-${s.id}`}
          ref={(el) => {
            liquidBRefs.current[i] = el;
          }}
          position={[-s.x, -0.35, -s.z]}
        >
          <MoleculeMesh species={liquidB} scale={0.95} />
        </group>
      ))}

      {/* Swirling Mixing Vortex Ring (visible while mixing) */}
      <mesh
        ref={vortexRingRef}
        position={[0, -0.3, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
      >
        <torusGeometry args={[0.85, 0.035, 12, 36]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.75}
          transparent
          opacity={0.65}
        />
      </mesh>

      {/* Glowing A–B Attraction Bridges (visible on Negative Deviation) */}
      {liquidSeeds.map((s, i) => (
        <mesh
          key={`bond-${s.id}`}
          ref={(el) => {
            bondRefs.current[i] = el;
          }}
          visible={false}
        >
          <cylinderGeometry args={[0.018, 0.018, 1, 8]} />
          <meshStandardMaterial
            color="#c084fc"
            emissive="#9333ea"
            emissiveIntensity={0.95}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}

      {/* Side Thermometer Tube */}
      <group position={[1.82, -0.1, 0]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 2.2, 16]} />
          <meshPhysicalMaterial
            color="#e2e8f0"
            transparent
            opacity={0.4}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, -1.1, 0]}>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial
            color={thermalColor}
            emissive={thermalColor}
            emissiveIntensity={0.45}
          />
        </mesh>
        <mesh ref={thermometerColumnRef} position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 1.15, 12]} />
          <meshStandardMaterial
            color={thermalColor}
            emissive={thermalColor}
            emissiveIntensity={0.55}
          />
        </mesh>

        {showLabels && observedDeviation !== "idle" && !isAnimating && (
          <Html position={[0, 1.32, 0]} center style={{ pointerEvents: "none" }}>
            <div
              className={`px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shadow-sm border ${
                observedDeviation === "negative"
                  ? "bg-orange-50 text-orange-700 border-orange-200"
                  : observedDeviation === "positive"
                    ? "bg-cyan-50 text-cyan-700 border-cyan-200"
                    : "bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              {observedDeviation === "negative"
                ? "Temp ↑"
                : observedDeviation === "positive"
                  ? "Temp ↓"
                  : "Temp —"}
            </div>
          </Html>
        )}
      </group>

      {showLabels && observedDeviation !== "idle" && !isAnimating && (
        <Html position={[-1.78, 0.08, 0]} center style={{ pointerEvents: "none" }}>
          <div
            className={`px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shadow-sm border ${
              observedDeviation === "positive"
                ? "bg-sky-50 text-sky-700 border-sky-200"
                : observedDeviation === "negative"
                  ? "bg-violet-50 text-violet-700 border-violet-200"
                  : "bg-slate-50 text-slate-600 border-slate-200"
            }`}
          >
            {observedDeviation === "positive"
              ? "Vol ↑"
              : observedDeviation === "negative"
                ? "Vol ↓"
                : "Vol —"}
          </div>
        </Html>
      )}

      {/* Realistic Headspace Vapour Molecules */}
      {vapourSeeds.map((s, i) => (
        <group
          key={`vap-${s.id}`}
          ref={(el) => {
            vapourRefs.current[i] = el;
          }}
          position={[s.x, 0.65, s.z]}
        >
          <MoleculeMesh
            species={i % 2 === 0 ? stage.liquidA : liquidB}
            scale={0.78}
          />
        </group>
      ))}

      {/* Bottom 3D Label */}
      {showLabels && (
        <Html position={[0, -1.92, 0]} center style={{ pointerEvents: "none" }}>
          <div className="px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md text-xs font-extrabold text-slate-700 whitespace-nowrap">
            {stage.liquidA} + {displayB} • {statusText}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function IdealNonIdeal3D(props: IdealNonIdeal3DProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.5, 9.5], fov: 44 }}
      dpr={[1, 2]}
      className="w-full h-full"
    >
      <color attach="background" args={["#F8FAFC"]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <directionalLight position={[-4, -2, -4]} intensity={0.5} />
      <MixingScene {...props} />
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
