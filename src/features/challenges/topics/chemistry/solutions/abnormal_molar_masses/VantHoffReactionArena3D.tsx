"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";

interface VantHoffReactionArena3DProps {
  mode: "dissociation" | "dimerization";
  ionCountN: number; // 2, 3, 4, 5
  alphaPct: number; // 0..100
  betaPct: number; // 0..100
}

const UNIT_CENTERS: [number, number, number][] = [
  [-0.86, 0.88, 0],
  [0.86, 0.88, 0],
  [-0.86, -0.78, 0],
  [0.86, -0.78, 0],
];

const DIMER_CENTERS: [number, number, number][] = [
  [0, 1.68, 0],
  [0, 0.56, 0],
  [0, -0.56, 0],
  [0, -1.68, 0],
];

function AtomLabel({
  text,
  size = "md",
}: {
  text: string;
  size?: "sm" | "md";
}) {
  return (
    <Html center style={{ pointerEvents: "none", userSelect: "none" }}>
      <span
        className={`font-sans font-bold text-white tracking-normal whitespace-nowrap ${
          size === "sm" ? "text-[9.5px]" : "text-[11px]"
        }`}
        style={{
          textShadow:
            "0 1px 3px rgba(0,0,0,0.92), 0 0 6px rgba(0,0,0,0.7)",
        }}
      >
        {text}
      </span>
    </Html>
  );
}

const DISSOCIATION_SPECS: Record<
  number,
  {
    coreLabel: string;
    ionLabel: string;
    coreColor: string;
    coreEmissive: string;
    coreRadius: number;
    ionColor: string;
    ionEmissive: string;
    ionRadius: number;
  }
> = {
  2: {
    coreLabel: "Na⁺",
    ionLabel: "Cl⁻",
    coreColor: "#2563eb",
    coreEmissive: "#1d4ed8",
    coreRadius: 0.20,
    ionColor: "#10b981",
    ionEmissive: "#059669",
    ionRadius: 0.24,
  },
  3: {
    coreLabel: "Ca²⁺",
    ionLabel: "Cl⁻",
    coreColor: "#0284c7",
    coreEmissive: "#0369a1",
    coreRadius: 0.21,
    ionColor: "#10b981",
    ionEmissive: "#059669",
    ionRadius: 0.22,
  },
  4: {
    coreLabel: "Al³⁺",
    ionLabel: "Cl⁻",
    coreColor: "#4f46e5",
    coreEmissive: "#4338ca",
    coreRadius: 0.19,
    ionColor: "#10b981",
    ionEmissive: "#059669",
    ionRadius: 0.21,
  },
  5: {
    coreLabel: "[Fe(CN)₆]⁴⁻",
    ionLabel: "K⁺",
    coreColor: "#7c3aed",
    coreEmissive: "#6d28d9",
    coreRadius: 0.27,
    ionColor: "#f59e0b",
    ionEmissive: "#d97706",
    ionRadius: 0.17,
  },
};

function DissociationUnit({
  center,
  ionCountN,
  isSplit,
  phase,
}: {
  center: [number, number, number];
  ionCountN: number;
  isSplit: boolean;
  phase: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const sepRef = useRef(isSplit ? 1 : 0);
  const ionRefs = useRef<(THREE.Group | null)[]>([]);
  const bondRefs = useRef<(THREE.Mesh | null)[]>([]);

  const spec = DISSOCIATION_SPECS[ionCountN] || DISSOCIATION_SPECS[2];

  const directions = useMemo(() => {
    const count = ionCountN - 1; // 1, 2, 3, or 4 counter-ions
    return Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2 + 0.35;
      return new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0).normalize();
    });
  }, [ionCountN]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    sepRef.current = THREE.MathUtils.lerp(
      sepRef.current,
      isSplit ? 1 : 0,
      Math.min(1, delta * 5.5)
    );

    if (groupRef.current) {
      groupRef.current.position.set(
        center[0],
        center[1] + Math.sin(t * 1.4 + phase) * 0.05,
        center[2]
      );
      groupRef.current.rotation.y = Math.sin(t * 0.6 + phase) * 0.15;
    }

    const baseDist = spec.coreRadius + spec.ionRadius + 0.14;
    const isBinary = ionCountN === 2;
    const dist = baseDist + sepRef.current * (isBinary ? 0.34 : 0.24);
    const up = new THREE.Vector3(0, 1, 0);

    const corePos = new THREE.Vector3(0, 0, 0);
    if (isBinary && directions[0]) {
      corePos.set(
        -directions[0].x * (dist * 0.5),
        -directions[0].y * (dist * 0.5),
        0
      );
    }
    if (coreRef.current) {
      coreRef.current.position.copy(corePos);
    }

    directions.forEach((dir, idx) => {
      const ionGrp = ionRefs.current[idx];
      const ionDist = isBinary ? dist * 0.5 : dist;
      const bob = sepRef.current * Math.sin(t * 2.2 + phase + idx) * 0.05;
      const ionPos = new THREE.Vector3(
        dir.x * ionDist,
        dir.y * ionDist + bob,
        dir.z * ionDist
      );
      if (ionGrp) {
        ionGrp.position.copy(ionPos);
      }
      const bond = bondRefs.current[idx];
      if (bond) {
        bond.visible = sepRef.current < 0.35;
        if (bond.visible) {
          const mid = corePos.clone().add(ionPos).multiplyScalar(0.5);
          const diff = ionPos.clone().sub(corePos);
          const len = diff.length();
          bond.position.copy(mid);
          bond.scale.set(1, len, 1);
          if (len > 0.001) {
            bond.quaternion.setFromUnitVectors(up, diff.normalize());
          }
        }
      }
    });
  });

  const isComplex = ionCountN === 5;

  return (
    <group ref={groupRef} position={center}>
      {/* Central Core Ion */}
      <group ref={coreRef}>
        <mesh>
          <sphereGeometry args={[spec.coreRadius, 32, 32]} />
          <meshPhysicalMaterial
            color={spec.coreColor}
            emissive={spec.coreEmissive}
            emissiveIntensity={isSplit ? 0.35 : 0.12}
            roughness={0.16}
            metalness={0.14}
            clearcoat={0.9}
            clearcoatRoughness={0.1}
          />
          <AtomLabel text={spec.coreLabel} size={isComplex ? "sm" : "md"} />
        </mesh>

        {/* Subtle octahedral coordination ring for [Fe(CN)6]4- */}
        {isComplex && (
          <mesh rotation={[Math.PI / 3, 0.4, 0]}>
            <torusGeometry args={[spec.coreRadius + 0.04, 0.014, 12, 36]} />
            <meshStandardMaterial
              color="#c4b5fd"
              emissive="#8b5cf6"
              emissiveIntensity={0.4}
              roughness={0.2}
            />
          </mesh>
        )}
      </group>

      {/* Counter-Ions + Breakable Ionic Bonds */}
      {directions.map((dir, idx) => (
        <React.Fragment key={idx}>
          <mesh
            ref={(el) => {
              bondRefs.current[idx] = el;
            }}
          >
            <cylinderGeometry args={[0.03, 0.03, 1, 12]} />
            <meshStandardMaterial
              color="#64748b"
              roughness={0.3}
              metalness={0.28}
            />
          </mesh>

          <group
            ref={(el) => {
              ionRefs.current[idx] = el;
            }}
            position={[
              dir.x * (spec.coreRadius + spec.ionRadius + 0.02),
              dir.y * (spec.coreRadius + spec.ionRadius + 0.02),
              0,
            ]}
          >
            <mesh>
              <sphereGeometry args={[spec.ionRadius, 32, 32]} />
              <meshPhysicalMaterial
                color={spec.ionColor}
                emissive={spec.ionEmissive}
                emissiveIntensity={isSplit ? 0.35 : 0.12}
                roughness={0.16}
                metalness={0.12}
                clearcoat={0.9}
                clearcoatRoughness={0.1}
              />
              <AtomLabel text={spec.ionLabel} size="md" />
            </mesh>
          </group>
        </React.Fragment>
      ))}
    </group>
  );
}

function AceticAcidMonomer({ side }: { side: -1 | 1 }) {
  // Realistic 3D ball-and-stick CH3COOH monomer with clearly visible covalent bonds & atom labels
  // side === 1 rotates 180° in XY so =O pairs with -O-H (head-to-tail cyclic dimer)
  return (
    <group rotation={[0, 0, side === 1 ? Math.PI : 0]}>
      {/* C(methyl) - C(carboxyl) single bond */}
      <mesh position={[-0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.026, 0.026, 0.36, 12]} />
        <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.3} />
      </mesh>

      {/* C = O double bond (two parallel cylinders) */}
      <mesh position={[0.08, 0.105, 0.024]} rotation={[0, 0, -0.651]}>
        <cylinderGeometry args={[0.016, 0.016, 0.264, 10]} />
        <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.3} />
      </mesh>
      <mesh position={[0.08, 0.105, -0.024]} rotation={[0, 0, -0.651]}>
        <cylinderGeometry args={[0.016, 0.016, 0.264, 10]} />
        <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.3} />
      </mesh>

      {/* C - O(H) single bond */}
      <mesh position={[0.08, -0.105, 0]} rotation={[0, 0, 0.651]}>
        <cylinderGeometry args={[0.024, 0.024, 0.264, 12]} />
        <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.3} />
      </mesh>

      {/* O - H single bond */}
      <mesh position={[0.28, -0.21, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 0.24, 10]} />
        <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.3} />
      </mesh>

      {/* Methyl group (CH3) */}
      <mesh position={[-0.36, 0, 0]}>
        <sphereGeometry args={[0.135, 28, 28]} />
        <meshPhysicalMaterial
          color="#334155"
          roughness={0.22}
          metalness={0.15}
          clearcoat={0.8}
          clearcoatRoughness={0.12}
        />
        <AtomLabel text="CH₃" size="sm" />
      </mesh>

      {/* Carboxyl Carbon (C) */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.112, 28, 28]} />
        <meshPhysicalMaterial
          color="#475569"
          roughness={0.22}
          metalness={0.15}
          clearcoat={0.8}
          clearcoatRoughness={0.12}
        />
        <AtomLabel text="C" size="sm" />
      </mesh>

      {/* Carbonyl Oxygen (=O) */}
      <mesh position={[0.16, 0.21, 0]}>
        <sphereGeometry args={[0.105, 28, 28]} />
        <meshPhysicalMaterial
          color="#ef4444"
          roughness={0.18}
          metalness={0.1}
          clearcoat={0.85}
          clearcoatRoughness={0.1}
        />
        <AtomLabel text="O" size="sm" />
      </mesh>

      {/* Hydroxyl Oxygen (-O-) */}
      <mesh position={[0.16, -0.21, 0]}>
        <sphereGeometry args={[0.105, 28, 28]} />
        <meshPhysicalMaterial
          color="#ef4444"
          roughness={0.18}
          metalness={0.1}
          clearcoat={0.85}
          clearcoatRoughness={0.1}
        />
        <AtomLabel text="O" size="sm" />
      </mesh>

      {/* Hydroxyl Hydrogen (H) */}
      <mesh position={[0.40, -0.21, 0]}>
        <sphereGeometry args={[0.076, 24, 24]} />
        <meshPhysicalMaterial
          color="#94a3b8"
          roughness={0.2}
          metalness={0.1}
          clearcoat={0.85}
        />
        <AtomLabel text="H" size="sm" />
      </mesh>
    </group>
  );
}

function DimerPairUnit({
  center,
  isDimerized,
  phase,
}: {
  center: [number, number, number];
  isDimerized: boolean;
  phase: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const hbondTopRef = useRef<THREE.Group>(null);
  const hbondBotRef = useRef<THREE.Group>(null);
  const snapRef = useRef(isDimerized ? 1 : 0);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    snapRef.current = THREE.MathUtils.lerp(
      snapRef.current,
      isDimerized ? 1 : 0,
      Math.min(1, delta * 5.5)
    );

    if (groupRef.current) {
      groupRef.current.position.set(
        center[0],
        center[1] + Math.sin(t * 1.3 + phase) * 0.04,
        center[2]
      );
      groupRef.current.rotation.y = Math.sin(t * 0.5 + phase) * 0.12;
    }

    const halfDist = 0.72 - snapRef.current * 0.22; // 0.72 apart -> 0.50 snapped
    if (leftRef.current) leftRef.current.position.x = -halfDist;
    if (rightRef.current) rightRef.current.position.x = halfDist;

    const showHBond = snapRef.current > 0.65;
    if (hbondTopRef.current) hbondTopRef.current.visible = showHBond;
    if (hbondBotRef.current) hbondBotRef.current.visible = showHBond;
  });

  const dashOffsets = [-0.075, 0, 0.075];

  return (
    <group ref={groupRef} position={center} scale={1.32}>
      <group ref={leftRef} position={[-0.72, 0, 0]}>
        <AceticAcidMonomer side={-1} />
      </group>
      <group ref={rightRef} position={[0.72, 0, 0]}>
        <AceticAcidMonomer side={1} />
      </group>

      {/* Dashed glowing H-bond bridges (=O ··· H-O on top, O-H ··· O= on bottom) */}
      <group ref={hbondTopRef} position={[-0.11, 0.21, 0]} visible={false}>
        {dashOffsets.map((dx, i) => (
          <mesh key={i} position={[dx, 0, 0]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial
              color="#c084fc"
              emissive="#9333ea"
              emissiveIntensity={1.1}
            />
          </mesh>
        ))}
      </group>
      <group ref={hbondBotRef} position={[0.11, -0.21, 0]} visible={false}>
        {dashOffsets.map((dx, i) => (
          <mesh key={i} position={[dx, 0, 0]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial
              color="#c084fc"
              emissive="#9333ea"
              emissiveIntensity={1.1}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function ArenaScene({
  mode,
  ionCountN,
  alphaPct,
  betaPct,
}: VantHoffReactionArena3DProps) {
  const splitUnits = Math.round((alphaPct / 100) * 4);
  const dimerUnits = Math.round((betaPct / 100) * 4);

  const formulaMap: Record<number, { eq: string; mCalc: number }> = {
    2: { eq: "NaCl ⇌ Na⁺ + Cl⁻", mCalc: 58.5 },
    3: { eq: "CaCl₂ ⇌ Ca²⁺ + 2 Cl⁻", mCalc: 111 },
    4: { eq: "AlCl₃ ⇌ Al³⁺ + 3 Cl⁻", mCalc: 133.5 },
    5: { eq: "K₄[Fe(CN)₆] ⇌ 4 K⁺ + [Fe(CN)₆]⁴⁻", mCalc: 368 },
  };

  const info = formulaMap[ionCountN] || formulaMap[2];
  const iVal =
    mode === "dissociation"
      ? 1 + (ionCountN - 1) * (alphaPct / 100)
      : 1 - 0.5 * (betaPct / 100);
  const mCalc = mode === "dissociation" ? info.mCalc : 60;
  const mObs = mCalc / iVal;

  const initialCount = mode === "dissociation" ? 4 : 8;
  const finalCount =
    mode === "dissociation"
      ? 4 - splitUnits + splitUnits * ionCountN
      : 8 - dimerUnits * 2 + dimerUnits;

  return (
    <group position={[0, 0.1, 0]} scale={mode === "dimerization" ? 0.78 : 0.72}>
      {mode === "dissociation"
        ? UNIT_CENTERS.map((c, idx) => (
            <DissociationUnit
              key={`diss-${idx}`}
              center={c}
              ionCountN={ionCountN}
              isSplit={idx < splitUnits}
              phase={idx * 1.1}
            />
          ))
        : DIMER_CENTERS.map((c, idx) => (
            <DimerPairUnit
              key={`dimer-${idx}`}
              center={c}
              isDimerized={idx < dimerUnits}
              phase={idx * 1.1}
            />
          ))}

      {/* Top Live Equation Badge */}
      <Html
        position={[0, mode === "dimerization" ? 2.42 : 2.05, 0]}
        center
        style={{ pointerEvents: "none" }}
      >
        <div
          className={`px-3.5 py-1 rounded-full border shadow-sm text-xs font-black whitespace-nowrap ${
            mode === "dissociation"
              ? "bg-sky-50/95 border-sky-200 text-sky-900"
              : "bg-violet-50/95 border-violet-200 text-violet-900"
          }`}
        >
          {mode === "dissociation"
            ? info.eq
            : "2 CH₃COOH ⇌ (CH₃COOH)₂"}
        </div>
      </Html>

      {/* Bottom Live Particle & Molar Mass Readout */}
      <Html
        position={[0, mode === "dimerization" ? -2.42 : -2.05, 0]}
        center
        style={{ pointerEvents: "none" }}
      >
        <div className="px-3.5 py-1.5 rounded-2xl bg-white/95 border border-slate-200 shadow-md flex items-center gap-3 text-[11px] font-extrabold text-slate-700 whitespace-nowrap">
          <span>
            Particles:{" "}
            <strong className="font-mono text-slate-900">
              {initialCount} → {finalCount}
            </strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            i ={" "}
            <strong className="font-mono text-sky-700">
              {iVal.toFixed(2)}
            </strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            M_obs ={" "}
            <strong className="font-mono text-slate-900">
              {mObs.toFixed(1)}
            </strong>
          </span>
        </div>
      </Html>
    </group>
  );
}

export default function VantHoffReactionArena3D(
  props: VantHoffReactionArena3DProps
) {
  return (
    <Canvas
      camera={{ position: [0, 0.1, 7.8], fov: 44 }}
      dpr={[1, 2]}
      className="w-full h-full"
    >
      <color
        attach="background"
        args={[props.mode === "dissociation" ? "#F0F9FF" : "#FAF5FF"]}
      />
      <ambientLight intensity={0.95} />
      <directionalLight position={[5, 8, 5]} intensity={1.25} />
      <directionalLight position={[-4, -3, -4]} intensity={0.5} />
      <ArenaScene {...props} />
      <OrbitControls
        enablePan={false}
        minDistance={5.5}
        maxDistance={10.5}
        enableDamping
        dampingFactor={0.07}
      />
    </Canvas>
  );
}

