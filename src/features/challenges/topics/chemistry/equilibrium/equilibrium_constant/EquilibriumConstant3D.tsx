"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { useEquilibriumConstantStore } from "./EquilibriumConstantStore";

// ============================================================================
// Helper: Offline CanvasTexture Label Sprite
// ============================================================================
function LabelSprite({
  position,
  text,
  bg = "#ffffff",
  color = "#0f172a",
  border = "#64748b",
  scale = 0.78,
}: {
  position: [number, number, number];
  text: string;
  bg?: string;
  color?: string;
  border?: string;
  scale?: number;
}) {
  const texture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 176;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, 560, 176);
    const padX = 18;
    const padY = 24;
    const w = 560 - padX * 2;
    const h = 176 - padY * 2;
    const r = 26;

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(padX + r, padY);
    ctx.lineTo(padX + w - r, padY);
    ctx.quadraticCurveTo(padX + w, padY, padX + w, padY + r);
    ctx.lineTo(padX + w, padY + h - r);
    ctx.quadraticCurveTo(padX + w, padY + h, padX + w - r, padY + h);
    ctx.lineTo(padX + r, padY + h);
    ctx.quadraticCurveTo(padX, padY + h, padX, padY + h - r);
    ctx.lineTo(padX, padY + r);
    ctx.quadraticCurveTo(padX, padY, padX + r, padY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font =
      text.length > 20
        ? "800 36px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
        : text.length > 14
          ? "800 42px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
          : "800 48px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 280, 90);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [text, bg, color, border]);

  if (!texture) return null;

  return (
    <sprite position={position} scale={[scale * 2.75, scale * 0.86, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        toneMapped={false}
        depthTest={true}
        depthWrite={false}
      />
    </sprite>
  );
}

// ============================================================================
// Helper: Bouncing Gas Molecules inside the 3D Chamber
// ============================================================================
interface MoleculeSeed {
  id: number;
  kind: "reactant" | "product" | "catalyst";
  basePos: [number, number, number];
  vel: [number, number, number];
  radius: number;
}

function GasMolecules({
  currentStage,
  simProgress,
  reactionSuccess,
  pistonY,
}: {
  currentStage: 1 | 2;
  simProgress: number;
  reactionSuccess: boolean;
  pistonY: number;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const seeds = useMemo<MoleculeSeed[]>(() => {
    const arr: MoleculeSeed[] = [];
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const r = 0.25 + ((i * 37) % 100) / 110;
      const y = -0.8 + ((i * 53) % 100) / 65;
      const kind: MoleculeSeed["kind"] =
        i < 7 ? "reactant" : i < 13 ? "product" : "catalyst";
      arr.push({
        id: i,
        kind,
        basePos: [Math.cos(angle) * r, y, Math.sin(angle) * r],
        vel: [
          ((i % 2 === 0 ? 1 : -1) * (0.45 + (i % 4) * 0.15)),
          ((i % 3 === 0 ? 1 : -1) * (0.4 + (i % 3) * 0.18)),
          ((i % 2 === 1 ? 1 : -1) * (0.42 + (i % 5) * 0.12)),
        ],
        radius: kind === "catalyst" ? 0.11 : kind === "product" ? 0.13 : 0.12,
      });
    }
    return arr;
  }, []);

  const colors = useMemo(() => {
    if (currentStage === 1) {
      return {
        reactant: "#0284c7", // N2
        product: "#7c3aed", // NH3
        catalyst: "#64748b", // H2
      };
    }
    return {
      reactant: "#7c3aed", // PCl5
      product: "#d97706", // PCl3
      catalyst: "#10b981", // Cl2
    };
  }, [currentStage]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const minY = -1.05;
    const maxY = pistonY - 0.18;
    const maxR = 1.15;

    groupRef.current.children.forEach((child, idx) => {
      const s = seeds[idx];
      if (!s) return;
      const spanY = Math.max(0.45, maxY - minY);
      const rawX = Math.sin(t * s.vel[0] + s.id * 1.3) * maxR * 0.82;
      const rawZ = Math.cos(t * s.vel[2] + s.id * 0.9) * maxR * 0.82;
      const normY = (Math.sin(t * s.vel[1] + s.id * 1.7) + 1) * 0.5;
      const rawY = minY + normY * spanY;

      // Subtle directional shift visual during simulation
      const shiftX =
        simProgress > 0.05 && reactionSuccess && currentStage === 2
          ? -simProgress * 0.18
          : 0;
      child.position.set(rawX + shiftX, rawY, rawZ);
    });
  });

  return (
    <group ref={groupRef}>
      {seeds.map((s) => {
        const isConverted =
          reactionSuccess && simProgress > 0.4 && s.kind === "catalyst";
        const color = isConverted
          ? currentStage === 2
            ? colors.reactant
            : colors.product
          : colors[s.kind];
        return (
          <mesh key={s.id} position={s.basePos} castShadow>
            <sphereGeometry args={[s.radius, 18, 18]} />
            <meshStandardMaterial
              color={color}
              roughness={0.22}
              metalness={0.15}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function EquilibriumConstant3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useEquilibriumConstantStore((s) => s.currentStage);
  const selectedRule = useEquilibriumConstantStore((s) => s.selectedRule);
  const simProgress = useEquilibriumConstantStore((s) => s.simProgress);
  const reactionSuccess = useEquilibriumConstantStore((s) => s.reactionSuccess);
  const isSimulating = useEquilibriumConstantStore((s) => s.isSimulating);
  const isGameOver = useEquilibriumConstantStore((s) => s.isGameOver);
  const tickSimulation = useEquilibriumConstantStore((s) => s.tickSimulation);

  useFrame((_, delta) => {
    tickSimulation(Math.min(delta, 0.05));
  });

  const showRedStallFlash =
    !reactionSuccess && simProgress >= 0.35 && (isSimulating || isGameOver);

  // Dynamic Piston Height (Stage 1 compresses as 4 mol gas -> 2 mol gas)
  const pistonY = useMemo(() => {
    if (currentStage === 1) {
      if (selectedRule === "dng_neg2") {
        return THREE.MathUtils.lerp(1.25, 0.72, simProgress);
      }
      if (selectedRule === "dng_pos2") {
        return THREE.MathUtils.lerp(1.15, 1.48, simProgress);
      }
      return 1.15;
    }
    return 1.15;
  }, [currentStage, selectedRule, simProgress]);

  const stageBadges = useMemo(() => {
    if (currentStage === 1) {
      return {
        left: "4 mol (N₂ + 3H₂)",
        right: "2 mol (2NH₃)",
        bottom:
          selectedRule === "dng_neg2"
            ? "Δng = 2 − 4 = −2"
            : selectedRule === "dng_0"
              ? "Δng = 0"
              : "Δng = +2",
      };
    }
    return {
      left: "[PCl₅] = 0.5 M",
      right: "[PCl₃]=2 M, [Cl₂]=1 M",
      bottom:
        selectedRule === "qc_gt_kc"
          ? "Qc > Kc → Backward (←)"
          : selectedRule === "qc_eq_kc"
            ? "Qc = Kc (Balanced)"
            : "Qc < Kc → Forward (→)",
    };
  }, [currentStage, selectedRule]);

  const ringColor =
    simProgress >= 0.85 && reactionSuccess
      ? "#10b981"
      : showRedStallFlash
        ? "#ef4444"
        : "#0284c7";

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.05, 7.6]} fov={45} />
      <OrbitControls
        enablePan={false}
        enableRotate={!isModalOpen}
        enableZoom={!isModalOpen}
        minDistance={4.8}
        maxDistance={11.5}
        maxPolarAngle={Math.PI * 0.82}
      />

      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 8, 6]} intensity={1.1} castShadow />
      <directionalLight position={[-6, -3, -4]} intensity={0.45} />

      {/* Subtle Red Warning Flash on Incorrect Setup */}
      {showRedStallFlash && (
        <group position={[0, 0.05, 0]}>
          <pointLight color="#ef4444" intensity={2.2} distance={8} />
          <mesh>
            <sphereGeometry args={[2.2, 24, 24]} />
            <meshBasicMaterial
              color="#ef4444"
              transparent
              opacity={0.08}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* 3D Cylindrical Gas-Phase Equilibrium Chamber */}
      <group position={[0, -0.18, 0]}>
        {/* Metallic Base Plate */}
        <mesh position={[0, -1.25, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.52, 1.58, 0.18, 40]} />
          <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.65} />
        </mesh>

        {/* Equilibrium Status Ring */}
        <mesh position={[0, -1.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.48, 0.045, 14, 48]} />
          <meshStandardMaterial
            color={ringColor}
            emissive={ringColor}
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Transparent Glass Cylinder */}
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[1.4, 1.4, 2.75, 40, 1, true]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={0.22}
            roughness={0.08}
            transmission={0.5}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Top Rim */}
        <mesh position={[0, 1.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.41, 0.045, 14, 48]} />
          <meshStandardMaterial color="#475569" roughness={0.25} metalness={0.7} />
        </mesh>

        {/* Movable Piston Disc & Rod */}
        <group position={[0, pistonY, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[1.36, 1.36, 0.14, 36]} />
            <meshStandardMaterial color="#64748b" roughness={0.25} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.62, 16]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0.66, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.1, 24]} />
            <meshStandardMaterial color="#0284c7" roughness={0.28} metalness={0.4} />
          </mesh>
        </group>

        {/* Bouncing Gas Molecules */}
        <GasMolecules
          currentStage={currentStage}
          simProgress={simProgress}
          reactionSuccess={reactionSuccess}
          pistonY={pistonY}
        />
      </group>

      {/* Crisp Offline Sprite Labels */}
      {!isModalOpen && (
        <>
          <LabelSprite
            position={[-2.85, 0.25, 0]}
            text={stageBadges.left}
            bg="#e0f2fe"
            border="#0284c7"
            color="#0369a1"
            scale={0.84}
          />
          <LabelSprite
            position={[2.85, 0.55, 0]}
            text={stageBadges.right}
            bg="#dcfce7"
            border="#059669"
            color="#065f46"
            scale={0.84}
          />
          <LabelSprite
            position={[2.85, -0.35, 0]}
            text={stageBadges.bottom}
            bg="#fef3c7"
            border="#d97706"
            color="#78350f"
            scale={0.82}
          />
        </>
      )}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.28, 0]} />
    </>
  );
}

