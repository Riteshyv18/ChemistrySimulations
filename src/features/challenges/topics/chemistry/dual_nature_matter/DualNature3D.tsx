"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { useDualNatureStore } from "./DualNatureStore";

// ============================================================================
// Helper: Offline CanvasTexture Label Sprite (Zero network font fetch)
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
    const padX = 28;
    const padY = 34;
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
      text.length > 12
        ? "900 48px ui-monospace, SFMono-Regular, Menlo, monospace"
        : text.length > 8
          ? "900 54px ui-monospace, SFMono-Regular, Menlo, monospace"
          : "900 62px ui-monospace, SFMono-Regular, Menlo, monospace";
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
    <sprite position={position} scale={[scale * 2.3, scale * 0.88, 1]}>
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
// Helper: 3D Particle Sphere with Centered Tangent Label
// ============================================================================
function ParticleSphere({
  position,
  radius,
  color,
  label,
  hideLabel = false,
}: {
  position: [number, number, number];
  radius: number;
  color: string;
  label: string;
  hideLabel?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Mesh>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const dirToCam = useMemo(() => new THREE.Vector3(), []);

  const labelTex = useMemo(() => {
    if (hideLabel || typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 512);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize = label.length > 3 ? 132 : label.length > 2 ? 168 : 220;
    ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(15, 23, 42, 0.78)";
    ctx.lineWidth = 14;
    ctx.strokeText(label, 256, 262);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, 256, 262);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [label, hideLabel]);

  useFrame(({ camera }) => {
    if (!groupRef.current || !labelRef.current) return;
    groupRef.current.getWorldPosition(worldPos);
    dirToCam.subVectors(camera.position, worldPos).normalize();
    labelRef.current.position.copy(dirToCam).multiplyScalar(radius + 0.03);
    labelRef.current.lookAt(camera.position);
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh castShadow>
        <sphereGeometry args={[radius, 28, 28]} />
        <meshStandardMaterial color={color} roughness={0.22} metalness={0.18} />
      </mesh>
      {labelTex && (
        <mesh ref={labelRef} position={[0, 0, radius + 0.03]}>
          <planeGeometry args={[radius * 1.48, radius * 1.48]} />
          <meshBasicMaterial map={labelTex} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

// ============================================================================
// Helper: 3D Sinusoidal Matter-Wave Tube
// ============================================================================
function MatterWaveBeam({
  startX,
  endX,
  currentEndX,
  y,
  cycles,
  amplitude,
  color,
  phaseShift,
}: {
  startX: number;
  endX: number;
  currentEndX: number;
  y: number;
  cycles: number;
  amplitude: number;
  color: string;
  phaseShift: number;
}) {
  const geometry = useMemo(() => {
    if (currentEndX <= startX + 0.08) return null;
    const points: THREE.Vector3[] = [];
    const segments = 96;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = THREE.MathUtils.lerp(startX, currentEndX, t);
      const frac = (x - startX) / (endX - startX);
      const waveY = y + Math.sin(frac * Math.PI * 2 * cycles - phaseShift) * amplitude;
      const waveZ = Math.cos(frac * Math.PI * 2 * cycles - phaseShift) * (amplitude * 0.22);
      points.push(new THREE.Vector3(x, waveY, waveZ));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 96, 0.042, 10, false);
  }, [startX, currentEndX, endX, y, cycles, amplitude, phaseShift]);

  React.useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.35}
        roughness={0.25}
      />
    </mesh>
  );
}

// ============================================================================
// Helper: 3D Bohr Standing-Wave Ring (Stage 3)
// ============================================================================
function StandingWaveOrbit({
  radius,
  nWaves,
  isValid,
  phase,
}: {
  radius: number;
  nWaves: number;
  isValid: boolean;
  phase: number;
}) {
  const geometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const segments = 160;
    // If invalid (non-matching), add slight fractional mismatch so seam breaks visibly
    const effectiveN = isValid ? nWaves : nWaves + 0.35;
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const rMod = radius + Math.sin(effectiveN * theta + phase) * 0.22;
      points.push(
        new THREE.Vector3(rMod * Math.cos(theta), rMod * Math.sin(theta), 0)
      );
    }
    const curve = new THREE.CatmullRomCurve3(points, isValid);
    return new THREE.TubeGeometry(curve, 160, 0.048, 12, isValid);
  }, [radius, nWaves, isValid, phase]);

  React.useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const waveColor = isValid ? "#0284c7" : "#ef4444";

  return (
    <group>
      {/* Reference dashed-style orbit ring */}
      <mesh>
        <torusGeometry args={[radius, 0.018, 12, 96]} />
        <meshStandardMaterial color="#94a3b8" transparent opacity={0.45} />
      </mesh>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color={waveColor}
          emissive={waveColor}
          emissiveIntensity={0.35}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function DualNature3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useDualNatureStore((s) => s.currentStage);
  const selectedParticle = useDualNatureStore((s) => s.selectedParticle);
  const selectedCondition = useDualNatureStore((s) => s.selectedCondition);
  const waveProgress = useDualNatureStore((s) => s.waveProgress);
  const reactionSuccess = useDualNatureStore((s) => s.reactionSuccess);
  const isSimulating = useDualNatureStore((s) => s.isSimulating);
  const isGameOver = useDualNatureStore((s) => s.isGameOver);
  const tickSimulation = useDualNatureStore((s) => s.tickSimulation);

  const [phase, setPhase] = React.useState(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    tickSimulation(dt);
    if (isSimulating) {
      setPhase((p) => p + dt * (currentStage === 3 ? 1.4 : 2.6));
    }
  });

  const showRedStallFlash =
    !reactionSuccess && waveProgress >= 0.35 && (isSimulating || isGameOver);

  // Stage 1 config
  const stage1Color =
    selectedParticle === "electron"
      ? "#0284c7"
      : selectedParticle === "proton"
        ? "#e11d48"
        : "#d97706";
  const stage1Label =
    selectedParticle === "electron"
      ? "e⁻"
      : selectedParticle === "proton"
        ? "p⁺"
        : "He²⁺";
  const stage1Radius =
    selectedParticle === "electron"
      ? 0.28
      : selectedParticle === "proton"
        ? 0.36
        : 0.42;
  // Electron has much longer λ (fewer cycles = wider wave), heavier particles have compressed λ
  const stage1Cycles =
    selectedParticle === "electron" ? 3 : selectedParticle === "proton" ? 8 : 11;

  // Stage 3 shell waves
  const nWaves =
    selectedCondition === "n_2" ? 2 : selectedCondition === "n_3" ? 3 : 4;
  const stage3Radius = nWaves === 2 ? 1.15 : nWaves === 3 ? 1.45 : 1.72;
  const isStage3Valid = selectedParticle === "electron" && nWaves === 3;

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.3, 8.2]} fov={45} />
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
        <group position={[0, 0.1, 0]}>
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

      {/* ─── STAGE 1: VELOCITY & MASS (λ = h / mv) ─── */}
      {currentStage === 1 && (() => {
        const pX = THREE.MathUtils.lerp(-2.45, 2.85, waveProgress);
        const beamEnd = pX - stage1Radius * 0.85;
        return (
          <group>
            {/* Left Emitter Source */}
            <mesh position={[-3.2, 0.25, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.38, 0.46, 0.65, 24]} />
              <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.3} />
            </mesh>

            {/* Right Detector Screen */}
            <mesh position={[3.25, 0.25, 0]}>
              <boxGeometry args={[0.18, 2.2, 1.4]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} />
            </mesh>

            {/* Subtle Beam Guide Axis */}
            <mesh position={[0.15, 0.25, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.012, 0.012, 5.9, 8]} />
              <meshStandardMaterial color="#cbd5e1" transparent opacity={0.6} />
            </mesh>

            {/* Trailing Matter-Wave (only visible after LAUNCH) & Leading Particle */}
            {waveProgress > 0.02 && (
              <MatterWaveBeam
                startX={-2.85}
                endX={3.1}
                currentEndX={beamEnd}
                y={0.25}
                cycles={stage1Cycles}
                amplitude={0.36}
                color={stage1Color}
                phaseShift={phase}
              />
            )}
            <ParticleSphere
              position={[pX, 0.25, 0]}
              radius={stage1Radius}
              color={stage1Color}
              label={stage1Label}
              hideLabel={isModalOpen}
            />

            {!isModalOpen && (
              <>
                <LabelSprite
                  position={[-3.1, 1.2, 0]}
                  text="EMITTER"
                  bg="#e0f2fe"
                  border="#0284c7"
                  color="#0369a1"
                  scale={0.78}
                />
                <LabelSprite
                  position={[3.1, 1.8, 0]}
                  text="DETECTOR"
                  bg="#ede9fe"
                  border="#7c3aed"
                  color="#5b21b6"
                  scale={0.78}
                />
              </>
            )}
          </group>
        );
      })()}

      {/* ─── STAGE 2: ACCELERATING POTENTIAL V (p⁺ vs α) ─── */}
      {currentStage === 2 && (() => {
        const topX = THREE.MathUtils.lerp(-2.4, 2.45, waveProgress);
        const botX = THREE.MathUtils.lerp(-2.4, 2.45, waveProgress);
        const botRadius = selectedParticle === "alpha" ? 0.36 : 0.28;
        return (
          <group>
            {/* Parallel Accelerator Plates (+V / -V) */}
            <mesh position={[-2.9, 0.2, 0]}>
              <boxGeometry args={[0.16, 2.9, 1.6]} />
              <meshStandardMaterial color="#0284c7" roughness={0.3} />
            </mesh>
            <mesh position={[2.9, 0.2, 0]}>
              <boxGeometry args={[0.16, 2.9, 1.6]} />
              <meshStandardMaterial color="#475569" roughness={0.3} />
            </mesh>

            {/* Top Track: Proton (p⁺) — longer λ */}
            {waveProgress > 0.02 && (
              <MatterWaveBeam
                startX={-2.75}
                endX={2.75}
                currentEndX={topX - 0.26}
                y={0.85}
                cycles={3.5}
                amplitude={0.32}
                color="#e11d48"
                phaseShift={phase}
              />
            )}
            <ParticleSphere
              position={[topX, 0.85, 0]}
              radius={0.3}
              color="#e11d48"
              label="p⁺"
              hideLabel={isModalOpen}
            />

            {/* Bottom Track: Comparison Particle (α / e⁻ / p⁺) */}
            {waveProgress > 0.02 && (
              <MatterWaveBeam
                startX={-2.75}
                endX={2.75}
                currentEndX={botX - botRadius * 0.85}
                y={-0.55}
                cycles={
                  selectedParticle === "alpha"
                    ? 9.9
                    : selectedParticle === "electron"
                      ? 1.8
                      : 3.5
                }
                amplitude={0.32}
                color={
                  selectedParticle === "alpha"
                    ? "#d97706"
                    : selectedParticle === "electron"
                      ? "#0284c7"
                      : "#e11d48"
                }
                phaseShift={phase}
              />
            )}
            <ParticleSphere
              position={[botX, -0.55, 0]}
              radius={botRadius}
              color={
                selectedParticle === "alpha"
                  ? "#d97706"
                  : selectedParticle === "electron"
                    ? "#0284c7"
                    : "#e11d48"
              }
              label={
                selectedParticle === "alpha"
                  ? "He²⁺"
                  : selectedParticle === "electron"
                    ? "e⁻"
                    : "p⁺"
              }
              hideLabel={isModalOpen}
            />

            {!isModalOpen && (
              <>
                <LabelSprite
                  position={[-2.9, 2.0, 0]}
                  text="+ V"
                  bg="#e0f2fe"
                  border="#0284c7"
                  color="#0369a1"
                  scale={0.72}
                />
                <LabelSprite
                  position={[2.9, 2.0, 0]}
                  text="- V"
                  bg="#ede9fe"
                  border="#7c3aed"
                  color="#5b21b6"
                  scale={0.72}
                />
                <LabelSprite
                  position={[0, -1.5, 0]}
                  text="λ ∝ 1 / √(m·q)"
                  bg="#fef3c7"
                  border="#d97706"
                  color="#92400e"
                  scale={0.95}
                />
              </>
            )}
          </group>
        );
      })()}

      {/* ─── STAGE 3: BOHR STANDING WAVE (2πr = nλ) ─── */}
      {currentStage === 3 && (() => {
        const theta = waveProgress * Math.PI * 2;
        const effectiveN =
          isStage3Valid || (!isSimulating && !isGameOver) ? nWaves : nWaves + 0.35;
        const particleR = stage3Radius + Math.sin(effectiveN * theta + phase) * 0.2;
        return (
          <group position={[0, 0.12, 0]}>
            {/* Central Nucleus */}
            <ParticleSphere
              position={[0, 0, 0]}
              radius={0.34}
              color="#dc2626"
              label="+Ze"
              hideLabel={isModalOpen}
            />

            {/* 3D Standing Wave Orbit */}
            <StandingWaveOrbit
              radius={stage3Radius}
              nWaves={nWaves}
              isValid={isStage3Valid || (!isSimulating && !isGameOver)}
              phase={phase}
            />

            {/* Orbiting Particle riding the standing wave */}
            <ParticleSphere
              position={[
                particleR * Math.cos(theta),
                particleR * Math.sin(theta),
                0,
              ]}
              radius={0.26}
              color={selectedParticle === "electron" ? "#0284c7" : "#e11d48"}
              label={selectedParticle === "electron" ? "e⁻" : "p⁺"}
              hideLabel={isModalOpen}
            />
          </group>
        );
      })()}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.25, 0]} />
    </>
  );
}

