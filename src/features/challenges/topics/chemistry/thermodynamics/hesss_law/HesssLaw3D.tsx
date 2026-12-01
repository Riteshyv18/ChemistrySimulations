"use client";

import React, { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { useHesssLawStore } from "./HesssLawStore";

// ============================================================================
// Helper: Offline CanvasTexture Label Sprite
// ============================================================================
function LabelSprite({
  position,
  text,
  bg = "#ffffff",
  color = "#0f172a",
  border = "#94a3b8",
  scale = 0.72,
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
    canvas.width = 512;
    canvas.height = 176;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 176);
    const padX = 20;
    const padY = 26;
    const w = 512 - padX * 2;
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
      text.length > 16
        ? "800 40px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
        : text.length > 11
          ? "800 46px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
          : "800 54px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 90);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [text, bg, color, border]);

  if (!texture) return null;

  return (
    <sprite position={position} scale={[scale * 2.55, scale * 0.88, 1]}>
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
// Helper: 3D Enthalpy Platform Bar
// ============================================================================
function EnergyPlatform({
  position,
  width = 2.5,
  color,
}: {
  position: [number, number, number];
  width?: number;
  color: string;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={[width, 0.16, 0.65]} />
      <meshStandardMaterial color={color} roughness={0.28} metalness={0.2} />
    </mesh>
  );
}

// ============================================================================
// Helper: 3D Energy Transition Arrow
// ============================================================================
function EnergyArrow({
  from,
  to,
  color,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
}) {
  const { position, quaternion, length } = useMemo(() => {
    const vFrom = new THREE.Vector3(...from);
    const vTo = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(vTo, vFrom);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(vFrom, vTo).multiplyScalar(0.5);
    const quat = new THREE.Quaternion();
    if (len > 0.01) {
      quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    }
    return { position: mid, quaternion: quat, length: len };
  }, [from, to]);

  if (length < 0.25) return null;

  const shaftLen = Math.max(0.1, length - 0.28);

  return (
    <group position={position} quaternion={quaternion}>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.045, 0.045, shaftLen, 14]} />
        <meshStandardMaterial color={color} roughness={0.25} />
      </mesh>
      <mesh position={[0, length / 2 - 0.14, 0]}>
        <coneGeometry args={[0.13, 0.28, 16]} />
        <meshStandardMaterial color={color} roughness={0.25} />
      </mesh>
    </group>
  );
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function HesssLaw3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useHesssLawStore((s) => s.currentStage);
  const selectedOperation = useHesssLawStore((s) => s.selectedOperation);
  const simProgress = useHesssLawStore((s) => s.simProgress);
  const reactionSuccess = useHesssLawStore((s) => s.reactionSuccess);
  const isSimulating = useHesssLawStore((s) => s.isSimulating);
  const isGameOver = useHesssLawStore((s) => s.isGameOver);
  const tickSimulation = useHesssLawStore((s) => s.tickSimulation);

  useFrame((_, delta) => {
    tickSimulation(Math.min(delta, 0.05));
  });

  const showRedStallFlash =
    !reactionSuccess && simProgress >= 0.35 && (isSimulating || isGameOver);

  // Stage-specific 3D enthalpy level coordinates
  const stageLayout = useMemo(() => {
    if (currentStage === 1) {
      // C + O2 (top y=1.35) -> CO + 1/2 O2 (mid y=0.55) -> CO2 (bot y=-1.05)
      return {
        topPos: [-1.8, 1.35, 0] as [number, number, number],
        midPos: [1.8, 0.45, 0] as [number, number, number],
        botPos: [0, -1.05, 0] as [number, number, number],
        topText: "C + O₂",
        midText: "CO + ½O₂",
        botText: "CO₂(g)",
        step1Label: "ΔH₁ = -393.5 kJ",
        step2Label:
          selectedOperation === "reverse_add"
            ? "-ΔH₂ = +283.0 kJ"
            : "ΔH₂ = -283.0 kJ",
        netLabel: "ΔH = -110.5 kJ",
        step1From: [-1.45, 1.22, 0] as [number, number, number],
        step1To: [-0.35, -0.92, 0] as [number, number, number],
        step2From: [0.35, -0.92, 0] as [number, number, number],
        step2To: [1.45, 0.32, 0] as [number, number, number],
        netFrom: [-0.45, 1.25, 0] as [number, number, number],
        netTo: [0.65, 0.52, 0] as [number, number, number],
      };
    }
    // Stage 2: Bond Enthalpy: H2 + Cl2 (mid y=0.35) -> 2H + 2Cl (top y=1.45) -> 2HCl (bot y=-0.95)
    return {
      topPos: [0, 1.45, 0] as [number, number, number],
      midPos: [-1.9, 0.35, 0] as [number, number, number],
      botPos: [1.9, -0.95, 0] as [number, number, number],
      topText: "2H + 2Cl (Atoms)",
      midText: "H–H + Cl–Cl",
      botText: "2 H–Cl(g)",
      step1Label: "Break: +679 kJ",
      step2Label: "Form: -862 kJ",
      netLabel: "ΔH = -183 kJ",
      step1From: [-1.5, 0.48, 0] as [number, number, number],
      step1To: [-0.4, 1.32, 0] as [number, number, number],
      step2From: [0.4, 1.32, 0] as [number, number, number],
      step2To: [1.5, -0.82, 0] as [number, number, number],
      netFrom: [-0.65, 0.28, 0] as [number, number, number],
      netTo: [0.75, -0.82, 0] as [number, number, number],
    };
  }, [currentStage, selectedOperation]);

  // Travelling Energy Orb along Step 1 -> across intermediate plate -> Step 2
  // Positioned at z = 0.48 (in front of the 0.65-deep plates) and lifted slightly above endpoints
  // so the sphere never intersects or sinks inside any plate.
  const orbPosition = useMemo<[number, number, number]>(() => {
    const p = simProgress;
    const step1EndY = stageLayout.step1To[1] + 0.14;
    const step2StartY = stageLayout.step2From[1] + 0.14;
    const step2EndY = stageLayout.step2To[1] + 0.14;

    if (p <= 0.44) {
      const t = p / 0.44;
      return [
        THREE.MathUtils.lerp(stageLayout.step1From[0], stageLayout.step1To[0], t),
        THREE.MathUtils.lerp(stageLayout.step1From[1] + 0.1, step1EndY, t),
        0.48,
      ];
    }
    if (p <= 0.56) {
      const t = (p - 0.44) / 0.12;
      return [
        THREE.MathUtils.lerp(stageLayout.step1To[0], stageLayout.step2From[0], t),
        THREE.MathUtils.lerp(step1EndY, step2StartY, t) + Math.sin(t * Math.PI) * 0.08,
        0.48,
      ];
    }
    const t = (p - 0.56) / 0.44;
    return [
      THREE.MathUtils.lerp(stageLayout.step2From[0], stageLayout.step2To[0], t),
      THREE.MathUtils.lerp(step2StartY, step2EndY, t),
      0.48,
    ];
  }, [simProgress, stageLayout]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.25, 8.2]} fov={45} />
      <OrbitControls
        enablePan={false}
        enableRotate={!isModalOpen}
        enableZoom={!isModalOpen}
        minDistance={4.8}
        maxDistance={12}
        maxPolarAngle={Math.PI * 0.85}
      />

      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 8, 6]} intensity={1.1} castShadow />
      <directionalLight position={[-6, -3, -4]} intensity={0.45} />

      {/* Subtle Red Warning Flash on Incorrect Setup */}
      {showRedStallFlash && (
        <group position={[0, 0.15, 0]}>
          <pointLight color="#ef4444" intensity={2.2} distance={8} />
          <mesh>
            <sphereGeometry args={[2.3, 24, 24]} />
            <meshBasicMaterial
              color="#ef4444"
              transparent
              opacity={0.08}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* 3D Enthalpy Platforms */}
      <EnergyPlatform position={stageLayout.topPos} color="#0284c7" />
      <EnergyPlatform position={stageLayout.midPos} color="#059669" />
      <EnergyPlatform position={stageLayout.botPos} color="#7c3aed" />

      {/* Two-Step Hess Cycle Arrows */}
      <EnergyArrow
        from={stageLayout.step1From}
        to={stageLayout.step1To}
        color={currentStage === 2 ? "#d97706" : "#0284c7"}
      />
      <EnergyArrow
        from={stageLayout.step2From}
        to={stageLayout.step2To}
        color={currentStage === 2 ? "#059669" : "#e11d48"}
      />
      {/* Net Direct Arrow (Highlighted when completed) */}
      <EnergyArrow
        from={stageLayout.netFrom}
        to={stageLayout.netTo}
        color={simProgress >= 0.85 && reactionSuccess ? "#10b981" : "#94a3b8"}
      />

      {/* Travelling Energy Orb during LAUNCH */}
      {simProgress > 0.02 && (
        <mesh position={orbPosition}>
          <sphereGeometry args={[0.16, 20, 20]} />
          <meshStandardMaterial
            color={reactionSuccess ? "#10b981" : "#ef4444"}
            emissive={reactionSuccess ? "#059669" : "#dc2626"}
            emissiveIntensity={0.6}
          />
        </mesh>
      )}

      {/* Crisp Platform & Step Labels */}
      {!isModalOpen && (
        <>
          <LabelSprite
            position={[stageLayout.topPos[0], stageLayout.topPos[1] + 0.45, 0]}
            text={stageLayout.topText}
            bg="#e0f2fe"
            border="#0284c7"
            color="#0369a1"
            scale={0.72}
          />
          <LabelSprite
            position={[
              stageLayout.midPos[0],
              stageLayout.midPos[1] + (currentStage === 2 ? -0.45 : 0.45),
              0,
            ]}
            text={stageLayout.midText}
            bg="#dcfce7"
            border="#059669"
            color="#065f46"
            scale={0.72}
          />
          <LabelSprite
            position={[stageLayout.botPos[0], stageLayout.botPos[1] - 0.45, 0]}
            text={stageLayout.botText}
            bg="#ede9fe"
            border="#7c3aed"
            color="#5b21b6"
            scale={0.72}
          />

          <LabelSprite
            position={[
              (stageLayout.step1From[0] + stageLayout.step1To[0]) * 0.5 - 1.32,
              (stageLayout.step1From[1] + stageLayout.step1To[1]) * 0.5,
              0,
            ]}
            text={stageLayout.step1Label}
            bg="#ffffff"
            border="#475569"
            color="#0f172a"
            scale={0.82}
          />
          <LabelSprite
            position={[
              (stageLayout.step2From[0] + stageLayout.step2To[0]) * 0.5 + 1.35,
              (stageLayout.step2From[1] + stageLayout.step2To[1]) * 0.5,
              0,
            ]}
            text={stageLayout.step2Label}
            bg="#fef3c7"
            border="#d97706"
            color="#78350f"
            scale={0.82}
          />
        </>
      )}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.25, 0]} />
    </>
  );
}

