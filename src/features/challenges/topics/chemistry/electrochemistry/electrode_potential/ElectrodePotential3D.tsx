"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import {
  useElectrodePotentialStore,
  METAL_SRP,
  ElectrodeMetal,
} from "./ElectrodePotentialStore";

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
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 192);
    const padX = 24;
    const padY = 30;
    const w = 512 - padX * 2;
    const h = 192 - padY * 2;
    const r = 28;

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
      text.length > 14
        ? "900 40px ui-monospace, SFMono-Regular, Menlo, monospace"
        : text.length > 9
          ? "900 48px ui-monospace, SFMono-Regular, Menlo, monospace"
          : "900 58px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 98);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [text, bg, color, border]);

  if (!texture) return null;

  return (
    <sprite position={position} scale={[scale * 2.35, scale * 0.88, 1]}>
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
// Helper: 3D Half-Cell Beaker + Electrode
// ============================================================================
function HalfCellBeaker({
  x,
  electrodeColor,
  liquidColor,
  isShe = false,
  bubbleProgress = 0,
  showBubbles = false,
}: {
  x: number;
  electrodeColor: string;
  liquidColor: string;
  isShe?: boolean;
  bubbleProgress?: number;
  showBubbles?: boolean;
}) {
  return (
    <group position={[x, -0.55, 0]}>
      {/* Glass Beaker Shell */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.92, 0.88, 1.85, 32, 1, true]} />
        <meshPhysicalMaterial
          color="#e2e8f0"
          transparent
          opacity={0.28}
          roughness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Beaker Base */}
      <mesh position={[0, -0.92, 0]}>
        <cylinderGeometry args={[0.88, 0.88, 0.06, 32]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} />
      </mesh>

      {/* Electrolyte Liquid */}
      <mesh position={[0, -0.22, 0]}>
        <cylinderGeometry args={[0.85, 0.83, 1.32, 32]} />
        <meshStandardMaterial
          color={liquidColor}
          transparent
          opacity={0.58}
          roughness={0.18}
        />
      </mesh>

      {/* Metal Electrode Plate or SHE Pt Tube */}
      {isShe ? (
        <group position={[0.15, 0.48, 0]}>
          {/* Outer Glass H2 Jacket */}
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 1.65, 24]} />
            <meshStandardMaterial
              color="#f8fafc"
              transparent
              opacity={0.45}
              roughness={0.15}
            />
          </mesh>
          {/* Inner Platinum Foil */}
          <mesh position={[0, -0.35, 0]}>
            <boxGeometry args={[0.22, 0.55, 0.05]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.2} />
          </mesh>
          {/* Rising H2 Bubbles when Zn displaces H2 */}
          {showBubbles &&
            [0, 1, 2, 3].map((idx) => {
              const offset = ((bubbleProgress * 2.5 + idx * 0.25) % 1) * 1.1;
              return (
                <mesh
                  key={idx}
                  position={[
                    (idx % 2 === 0 ? -1 : 1) * 0.08,
                    -0.55 + offset,
                    0.06,
                  ]}
                >
                  <sphereGeometry args={[0.055, 14, 14]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.1} />
                </mesh>
              );
            })}
        </group>
      ) : (
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.38, 1.78, 0.14]} />
          <meshStandardMaterial
            color={electrodeColor}
            metalness={0.55}
            roughness={0.28}
          />
        </mesh>
      )}
    </group>
  );
}

// ============================================================================
// Helper: U-Shaped Salt Bridge
// ============================================================================
function SaltBridge3D() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, -0.55, 0.15),
      new THREE.Vector3(-1.35, 0.55, 0.15),
      new THREE.Vector3(-0.75, 0.85, 0.15),
      new THREE.Vector3(0.75, 0.85, 0.15),
      new THREE.Vector3(1.35, 0.55, 0.15),
      new THREE.Vector3(1.35, -0.55, 0.15),
    ]);
    return new THREE.TubeGeometry(curve, 64, 0.11, 14, false);
  }, []);

  React.useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#f1f5f9"
        transparent
        opacity={0.78}
        roughness={0.15}
      />
    </mesh>
  );
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function ElectrodePotential3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useElectrodePotentialStore((s) => s.currentStage);
  const selectedPrimary = useElectrodePotentialStore((s) => s.selectedPrimary);
  const selectedSecondary = useElectrodePotentialStore(
    (s) => s.selectedSecondary
  );
  const simProgress = useElectrodePotentialStore((s) => s.simProgress);
  const reactionSuccess = useElectrodePotentialStore((s) => s.reactionSuccess);
  const isSimulating = useElectrodePotentialStore((s) => s.isSimulating);
  const isGameOver = useElectrodePotentialStore((s) => s.isGameOver);
  const tickSimulation = useElectrodePotentialStore((s) => s.tickSimulation);

  const [clockPhase, setClockPhase] = React.useState(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    tickSimulation(dt);
    if (isSimulating) {
      setClockPhase((p) => (p + dt * 1.4) % 1);
    }
  });

  const showRedStallFlash =
    !reactionSuccess && simProgress >= 0.35 && (isSimulating || isGameOver);

  // Determine Left & Right half-cell visuals
  const leftMetal: ElectrodeMetal =
    currentStage === 3 ? "zn" : selectedPrimary;
  const rightIsShe = currentStage === 2;
  const rightMetal: ElectrodeMetal =
    currentStage === 1
      ? selectedSecondary === "zn" ||
        selectedSecondary === "cu" ||
        selectedSecondary === "ag"
        ? selectedSecondary
        : "cu"
      : "cu";

  const leftInfo = METAL_SRP[leftMetal];
  const rightInfo = METAL_SRP[rightMetal];

  // Live Voltmeter Readout
  const liveVoltage = useMemo(() => {
    if (simProgress < 0.05) return "0.00 V";
    if (currentStage === 1) {
      const val = rightInfo.e0 - leftInfo.e0;
      return `${val >= 0 ? "+" : ""}${val.toFixed(2)} V`;
    }
    if (currentStage === 2) {
      const val = 0 - leftInfo.e0;
      return `${val >= 0 ? "+" : ""}${val.toFixed(2)} V`;
    }
    // Stage 3 Nernst
    if (selectedSecondary === "conc_boost") return "+1.16 V";
    if (selectedSecondary === "conc_drop") return "+1.04 V";
    return "+1.10 V";
  }, [simProgress, currentStage, leftInfo.e0, rightInfo.e0, selectedSecondary]);

  const wireCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.95, 0.78, 0),
      new THREE.Vector3(-1.95, 1.72, 0),
      new THREE.Vector3(0, 1.72, 0),
      new THREE.Vector3(1.95, 1.72, 0),
      new THREE.Vector3(1.95, 0.78, 0),
    ]);
  }, []);

  const wireGeo = useMemo(
    () => new THREE.TubeGeometry(wireCurve, 64, 0.032, 10, false),
    [wireCurve]
  );

  React.useEffect(() => {
    return () => wireGeo.dispose();
  }, [wireGeo]);

  // Electron positions travelling Anode -> Cathode during spontaneous simulation
  const showElectrons = (isSimulating || simProgress >= 1) && reactionSuccess;
  const electronPoints = useMemo(() => {
    if (!showElectrons) return [];
    return [0, 0.33, 0.66].map((offset) => {
      const t = (clockPhase + offset) % 1;
      return wireCurve.getPoint(t);
    });
  }, [showElectrons, clockPhase, wireCurve]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.35, 8.2]} fov={45} />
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
        <group position={[0, 0.2, 0]}>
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

      {/* Left & Right 3D Half-Cells */}
      <HalfCellBeaker
        x={-1.95}
        electrodeColor={leftInfo.color}
        liquidColor={leftInfo.liquidColor}
      />
      <HalfCellBeaker
        x={1.95}
        electrodeColor={rightInfo.color}
        liquidColor={rightIsShe ? "#e0f2fe" : rightInfo.liquidColor}
        isShe={rightIsShe}
        bubbleProgress={clockPhase}
        showBubbles={rightIsShe && reactionSuccess && simProgress > 0.15}
      />

      {/* Salt Bridge */}
      <SaltBridge3D />

      {/* External Wire */}
      <mesh geometry={wireGeo}>
        <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.3} />
      </mesh>

      {/* Digital 3D Voltmeter Box */}
      <mesh position={[0, 1.72, 0]} castShadow>
        <boxGeometry args={[1.45, 0.62, 0.28]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Travelling Electrons along Wire */}
      {electronPoints.map((pt, idx) => (
        <mesh key={idx} position={[pt.x, pt.y, pt.z]}>
          <sphereGeometry args={[0.095, 16, 16]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}

      {/* Clear 3D Labels */}
      {!isModalOpen && (
        <>
          <LabelSprite
            position={[0, 1.72, 0.22]}
            text={liveVoltage}
            bg={
              simProgress > 0.2
                ? reactionSuccess
                  ? "#dcfce7"
                  : "#fee2e2"
                : "#f8fafc"
            }
            border={
              simProgress > 0.2
                ? reactionSuccess
                  ? "#059669"
                  : "#dc2626"
                : "#64748b"
            }
            color={
              simProgress > 0.2
                ? reactionSuccess
                  ? "#065f46"
                  : "#991b1b"
                : "#0f172a"
            }
            scale={0.62}
          />

          <LabelSprite
            position={[-3.85, -0.55, 0]}
            text={
              currentStage === 3
                ? selectedSecondary === "conc_boost"
                  ? "Zn (0.01 M)"
                  : "Zn (1.0 M)"
                : `${leftInfo.symbol} (${leftInfo.e0 >= 0 ? "+" : ""}${leftInfo.e0.toFixed(2)}V)`
            }
            bg="#e0f2fe"
            border="#0284c7"
            color="#0369a1"
            scale={0.72}
          />

          <LabelSprite
            position={[3.85, -0.55, 0]}
            text={
              rightIsShe
                ? "SHE (0.00 V)"
                : currentStage === 3
                  ? selectedSecondary === "conc_drop"
                    ? "Cu (0.01 M)"
                    : "Cu (1.0 M)"
                  : `${rightInfo.symbol} (${rightInfo.e0 >= 0 ? "+" : ""}${rightInfo.e0.toFixed(2)}V)`
            }
            bg="#ede9fe"
            border="#7c3aed"
            color="#5b21b6"
            scale={0.72}
          />
        </>
      )}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.25, 0]} />
    </>
  );
}

