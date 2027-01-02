"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Cylinder, OrbitControls, Sphere, Torus, Html } from "@react-three/drei";
import * as THREE from "three";

interface EthanolWaterChamber3DProps {
  ethanolPct: number;
}

const TOTAL_MOLECULES = 24;

interface MoleculeNode {
  id: number;
  isEthanol: boolean;
  basePos: [number, number, number];
  rot: [number, number, number];
  phase: number;
}

function WaterMolecule3D({
  position,
  rot,
  phase,
}: {
  position: [number, number, number];
  rot: [number, number, number];
  phase: number;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.set(
      position[0] + Math.sin(t * 0.9 + phase) * 0.035,
      position[1] + Math.cos(t * 1.15 + phase) * 0.04,
      position[2] + Math.sin(t * 0.8 + phase * 1.3) * 0.035
    );
    ref.current.rotation.set(
      rot[0] + t * 0.25,
      rot[1] + t * 0.35,
      rot[2]
    );
  });

  return (
    <group ref={ref} position={position} scale={0.85}>
      {/* Oxygen */}
      <Sphere args={[0.075, 18, 18]}>
        <meshPhysicalMaterial
          color="#ef4444"
          roughness={0.18}
          clearcoat={0.85}
          clearcoatRoughness={0.1}
        />
      </Sphere>
      {/* Hydrogen 1 */}
      <Sphere args={[0.048, 14, 14]} position={[0.072, 0.052, 0]}>
        <meshPhysicalMaterial color="#f8fafc" roughness={0.22} clearcoat={0.7} />
      </Sphere>
      {/* Hydrogen 2 */}
      <Sphere args={[0.048, 14, 14]} position={[-0.072, 0.052, 0]}>
        <meshPhysicalMaterial color="#f8fafc" roughness={0.22} clearcoat={0.7} />
      </Sphere>
    </group>
  );
}

function EthanolMolecule3D({
  position,
  rot,
  phase,
}: {
  position: [number, number, number];
  rot: [number, number, number];
  phase: number;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.set(
      position[0] + Math.cos(t * 0.85 + phase) * 0.035,
      position[1] + Math.sin(t * 1.05 + phase) * 0.04,
      position[2] + Math.cos(t * 0.75 + phase * 1.2) * 0.035
    );
    ref.current.rotation.set(
      rot[0] + t * 0.2,
      rot[1] - t * 0.28,
      rot[2]
    );
  });

  return (
    <group ref={ref} position={position} scale={0.82}>
      {/* C1 (CH3) */}
      <Sphere args={[0.078, 16, 16]} position={[-0.12, -0.02, 0]}>
        <meshPhysicalMaterial color="#334155" roughness={0.25} clearcoat={0.75} />
      </Sphere>
      {/* C-C bond */}
      <Cylinder
        args={[0.02, 0.02, 0.12, 8]}
        position={[-0.06, 0.005, 0]}
        rotation={[0, 0, Math.PI / 2 - 0.2]}
      >
        <meshStandardMaterial color="#64748b" roughness={0.35} />
      </Cylinder>
      {/* C2 (CH2) */}
      <Sphere args={[0.075, 16, 16]} position={[0, 0.03, 0]}>
        <meshPhysicalMaterial color="#475569" roughness={0.25} clearcoat={0.75} />
      </Sphere>
      {/* C-O bond */}
      <Cylinder
        args={[0.018, 0.018, 0.11, 8]}
        position={[0.06, 0.005, 0]}
        rotation={[0, 0, Math.PI / 2 + 0.22]}
      >
        <meshStandardMaterial color="#64748b" roughness={0.35} />
      </Cylinder>
      {/* Oxygen (-O-) */}
      <Sphere args={[0.072, 16, 16]} position={[0.12, -0.02, 0]}>
        <meshPhysicalMaterial
          color="#a855f7"
          emissive="#7e22ce"
          emissiveIntensity={0.25}
          roughness={0.18}
          clearcoat={0.85}
        />
      </Sphere>
      {/* Hydroxyl H */}
      <Sphere args={[0.045, 12, 12]} position={[0.185, 0.03, 0]}>
        <meshPhysicalMaterial color="#f8fafc" roughness={0.22} clearcoat={0.7} />
      </Sphere>
    </group>
  );
}

function LiquidChamberScene({ ethanolPct }: EthanolWaterChamber3DProps) {
  const vesselRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (vesselRef.current) {
      vesselRef.current.rotation.y += delta * 0.28;
    }
  });

  // Interleave Ethanol & Water evenly so the solution is visibly homogeneous at every ratio
  const molecules = useMemo<MoleculeNode[]>(() => {
    const ethanolCount = Math.round((ethanolPct / 100) * TOTAL_MOLECULES);
    const list: MoleculeNode[] = [];
    let acc = 0;

    for (let i = 0; i < TOTAL_MOLECULES; i++) {
      // Bresenham-style uniform interleaving across i = 0..23
      const nextAcc = Math.round(((i + 1) * ethanolCount) / TOTAL_MOLECULES);
      const isEthanol = nextAcc > acc;
      acc = nextAcc;

      const angle = i * 2.39996;
      const radius = 0.22 + ((i * 7) % 9) * 0.095;
      const y = -0.95 + (i / (TOTAL_MOLECULES - 1)) * 1.42; // inside liquid [-1.05 .. +0.55]

      list.push({
        id: i,
        isEthanol,
        basePos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
        rot: [(i * 0.7) % 3, (i * 1.1) % 3, (i * 0.5) % 2],
        phase: i * 0.65,
      });
    }
    return list;
  }, [ethanolPct]);

  // Subtle liquid color shift: cool crystal sky-blue (water-rich) -> soft violet-blue (ethanol-rich)
  const liquidColor = useMemo(() => {
    const cWater = new THREE.Color("#bae6fd");
    const cEthanol = new THREE.Color("#ddd6fe");
    return cWater.lerp(cEthanol, ethanolPct / 100).getStyle();
  }, [ethanolPct]);

  const meniscusColor = ethanolPct > 50 ? "#a78bfa" : "#38bdf8";

  return (
    <group position={[0, 0.12, 0]}>
      <group ref={vesselRef}>
        {/* Thick Glass Beaker Base */}
        <Cylinder args={[1.38, 1.42, 0.12, 48]} position={[0, -1.24, 0]}>
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.28} />
        </Cylinder>

        {/* Top Glass Rim */}
        <Torus args={[1.32, 0.042, 16, 48]} position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#94a3b8" metalness={0.55} roughness={0.2} />
        </Torus>

        {/* Translucent Homogeneous Liquid Column */}
        <Cylinder args={[1.27, 1.27, 1.78, 48]} position={[0, -0.29, 0]}>
          <meshPhysicalMaterial
            color={liquidColor}
            transparent
            opacity={0.34}
            roughness={0.08}
            metalness={0.02}
            depthWrite={false}
          />
        </Cylinder>

        {/* Top Liquid Meniscus Surface & Rim */}
        <Cylinder args={[1.27, 1.27, 0.02, 48]} position={[0, 0.6, 0]}>
          <meshPhysicalMaterial
            color={meniscusColor}
            transparent
            opacity={0.42}
            roughness={0.08}
            depthWrite={false}
          />
        </Cylinder>
        <Torus args={[1.27, 0.018, 12, 48]} position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial
            color={meniscusColor}
            emissive={meniscusColor}
            emissiveIntensity={0.35}
          />
        </Torus>

        {/* Outer Translucent Glass Beaker Wall */}
        <Cylinder args={[1.32, 1.32, 2.38, 48, 1, true]} position={[0, -0.01, 0]}>
          <meshPhysicalMaterial
            color="#f0f9ff"
            transparent
            opacity={0.18}
            roughness={0.06}
            clearcoat={1}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </Cylinder>

        {/* Homogeneous 3D Molecules Inside the Liquid */}
        {molecules.map((m) =>
          m.isEthanol ? (
            <EthanolMolecule3D
              key={`etoh-${m.id}`}
              position={m.basePos}
              rot={m.rot}
              phase={m.phase}
            />
          ) : (
            <WaterMolecule3D
              key={`h2o-${m.id}`}
              position={m.basePos}
              rot={m.rot}
              phase={m.phase}
            />
          )
        )}
      </group>

      {/* Bottom Legend Pill */}
      <Html position={[0, -1.62, 0]} center style={{ pointerEvents: "none" }}>
        <div className="px-3.5 py-1.5 rounded-full bg-white/95 border border-slate-200 shadow-md flex items-center gap-3 text-[11px] font-extrabold text-slate-800 whitespace-nowrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
            Ethanol C₂H₅OH ({ethanolPct}%)
          </span>
          <span className="text-slate-300">|</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            Water H₂O ({100 - ethanolPct}%)
          </span>
        </div>
      </Html>
    </group>
  );
}

export default function EthanolWaterChamber3D({
  ethanolPct,
}: EthanolWaterChamber3DProps) {
  return (
    <Canvas camera={{ position: [0, 0.35, 8.2], fov: 42 }} dpr={[1, 2]}>
      <color attach="background" args={["#F8FAFC"]} />
      <ambientLight intensity={0.95} />
      <directionalLight position={[5, 8, 6]} intensity={1.25} />
      <directionalLight position={[-5, 4, -4]} intensity={0.5} color="#38bdf8" />
      <pointLight position={[0, 1.5, 3]} intensity={0.55} />

      <LiquidChamberScene ethanolPct={ethanolPct} />

      <OrbitControls
        enablePan={false}
        minDistance={5.8}
        maxDistance={11.5}
        enableDamping
        dampingFactor={0.07}
      />
    </Canvas>
  );
}

