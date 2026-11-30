"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Html } from "@react-three/drei";
import * as THREE from "three";
import { useAromaticEasStore } from "./AromaticEasStore";

// ============================================================================
// Helper: Single 3D Bond Cylinder
// ============================================================================
function SimpleBond({
  from,
  to,
  radius = 0.046,
  color = "#64748b",
  opacity = 1,
}: {
  from: [number, number, number];
  to: [number, number, number];
  radius?: number;
  color?: string;
  opacity?: number;
}) {
  const { position, quaternion, length } = useMemo(() => {
    const vFrom = new THREE.Vector3(...from);
    const vTo = new THREE.Vector3(...to);
    const mid = new THREE.Vector3().addVectors(vFrom, vTo).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(vTo, vFrom);
    const len = dir.length();

    const quat = new THREE.Quaternion();
    if (len > 0.0001) {
      quat.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );
    }
    return { position: mid, quaternion: quat, length: len };
  }, [from, to]);

  if (length < 0.01 || opacity <= 0.02) return null;

  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 14]} />
      <meshStandardMaterial
        color={color}
        roughness={0.35}
        metalness={0.15}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
}

// ============================================================================
// Helper: Offline CanvasTexture for Atom Labels (No network font fetch)
// ============================================================================
function useAtomLabelTexture(label?: string, isLightAtom?: boolean) {
  return useMemo(() => {
    if (!label || typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 512);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize =
      label.length > 4
        ? 122
        : label.length > 3
          ? 144
          : label.length > 2
            ? 168
            : 224;
    ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;

    if (isLightAtom) {
      ctx.fillStyle = "#0f172a";
    } else {
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
      ctx.lineWidth = 14;
      ctx.strokeText(label, 256, 262);
      ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = "#ffffff";
    }
    ctx.fillText(label, 256, 262);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, [label, isLightAtom]);
}

// ============================================================================
// Helper: Atom Sphere with Fixed WebGL Label
// ============================================================================
function AtomSphere({
  position,
  radius,
  color,
  emissive,
  emissiveIntensity = 0,
  label,
  hideLabel = false,
}: {
  position: [number, number, number];
  radius: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  label?: string;
  hideLabel?: boolean;
}) {
  const isLightAtom = label === "H" || label === "H⁺";
  const labelTexture = useAtomLabelTexture(
    !hideLabel ? label : undefined,
    isLightAtom
  );

  const groupRef = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Mesh>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const dirToCam = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera }) => {
    if (!groupRef.current || !labelRef.current) return;
    groupRef.current.getWorldPosition(worldPos);
    dirToCam.subVectors(camera.position, worldPos).normalize();
    labelRef.current.position.copy(dirToCam).multiplyScalar(radius + 0.03);
    labelRef.current.lookAt(camera.position);
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[radius, 30, 30]} />
        <meshStandardMaterial
          color={color}
          roughness={0.25}
          metalness={0.12}
          emissive={emissive ?? "#000000"}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {labelTexture && (
        <mesh ref={labelRef} position={[0, 0, radius + 0.02]}>
          <planeGeometry args={[radius * 1.48, radius * 1.48]} />
          <meshBasicMaterial
            map={labelTexture}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

function lerpVec(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    THREE.MathUtils.lerp(a[0], b[0], t),
    THREE.MathUtils.lerp(a[1], b[1], t),
    THREE.MathUtils.lerp(a[2], b[2], t),
  ];
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function AromaticEas3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useAromaticEasStore((s) => s.currentStage);
  const selectedReagent = useAromaticEasStore((s) => s.selectedReagent);
  const selectedPosition = useAromaticEasStore((s) => s.selectedPosition);
  const attackProgress = useAromaticEasStore((s) => s.attackProgress);
  const deprotonationProgress = useAromaticEasStore(
    (s) => s.deprotonationProgress
  );
  const reactionSuccess = useAromaticEasStore((s) => s.reactionSuccess);
  const isSimulating = useAromaticEasStore((s) => s.isSimulating);
  const isGameOver = useAromaticEasStore((s) => s.isGameOver);
  const tickSimulation = useAromaticEasStore((s) => s.tickSimulation);

  useFrame((_, delta) => {
    tickSimulation(Math.min(delta, 0.05));
  });

  // Ring center & compact radius so top/bottom substituents clear HUD and dock
  const cx = -0.65;
  const cy = 0.2;
  const R = 1.05;
  const HR = 1.74;

  // 6 Ring carbons (0 = top C1, 1 = ortho-right C2, 2 = meta-right C3, 3 = para C4, 4 = meta-left C5, 5 = ortho-left C6)
  const ringCarbons = useMemo<[number, number, number][]>(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const angle = Math.PI / 2 - (i * Math.PI) / 3;
      return [cx + R * Math.cos(angle), cy + R * Math.sin(angle), 0];
    });
  }, []);

  const ringHydrogens = useMemo<[number, number, number][]>(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const angle = Math.PI / 2 - (i * Math.PI) / 3;
      return [cx + HR * Math.cos(angle), cy + HR * Math.sin(angle), 0];
    });
  }, []);

  // Target attack index on the ring
  const targetIdx =
    currentStage === 1
      ? 1 // C2 on benzene
      : selectedPosition === "ortho_para"
        ? 3 // Para (C4)
        : 2; // Meta (C3)

  const targetC = ringCarbons[targetIdx];
  const targetHStart = ringHydrogens[targetIdx];

  // Electrophile visual config
  const elecColor =
    selectedReagent === "nitration"
      ? "#7c3aed"
      : selectedReagent === "chlorination"
        ? "#10b981"
        : "#475569";
  const elecLabel =
    selectedReagent === "nitration"
      ? attackProgress > 0.75
        ? "NO₂"
        : "NO₂⁺"
      : selectedReagent === "chlorination"
        ? attackProgress > 0.75
          ? "Cl"
          : "Cl⁺"
        : attackProgress > 0.75
          ? "CH₃"
          : "CH₃⁺";

  // Electrophile generation & attack timing
  const genSplit = Math.min(1, attackProgress * 2.4);
  const ringAttack = Math.max(0, (attackProgress - 0.25) / 0.75);

  const elecStart: [number, number, number] = [2.05, 0.55, 0];
  const elecAttach: [number, number, number] = [
    targetC[0] + ((targetC[0] - cx) / R) * 0.78,
    targetC[1] + ((targetC[1] - cy) / R) * 0.78,
    0.25 * (1 - deprotonationProgress),
  ];
  const elecPos = lerpVec(elecStart, elecAttach, ringAttack);

  // Counter-group & Lewis/Brønsted acid catalyst on the right
  const leavingGroupPos: [number, number, number] = [
    2.95 + genSplit * 0.35,
    0.55 - genSplit * 0.3,
    0,
  ];
  const catalystPos: [number, number, number] = [
    3.75 + genSplit * 0.1,
    -0.55 + genSplit * 0.1,
    0,
  ];
  const elecSplitBondOpacity = Math.max(0, 1 - genSplit * 1.4);

  // Target H moves out slightly during sigma-complex, then ejects as H+
  const leavingHPos = lerpVec(
    targetHStart,
    targetIdx === 3
      ? [targetHStart[0] + 2.5, targetHStart[1] + 1.05, 0.2]
      : [targetHStart[0] + 1.15, targetHStart[1] - 0.35, 0.4],
    deprotonationProgress
  );

  // Aromatic torus opacity: 1 -> 0.2 (Wheland sigma-complex) -> 1 (aromaticity restored)
  const aromaticOpacity =
    attackProgress < 1
      ? 1 - attackProgress * 0.78
      : 0.22 + deprotonationProgress * 0.78;

  const isSigmaComplex = attackProgress >= 0.6 && deprotonationProgress < 0.7;

  const showRedStallFlash =
    !reactionSuccess && attackProgress >= 0.35 && (isSimulating || isGameOver);

  // Top substituent on C1 (index 0)
  const subLabel =
    currentStage === 1 ? "H" : currentStage === 2 ? "CH₃" : "NO₂";
  const subColor =
    currentStage === 1 ? "#f8fafc" : currentStage === 2 ? "#475569" : "#7c3aed";
  const subRadius = currentStage === 1 ? 0.26 : 0.36;

  return (
    <>
      <PerspectiveCamera makeDefault position={[0.2, 0.4, 8.2]} fov={45} />
      <OrbitControls
        enablePan={false}
        enableRotate={!isModalOpen}
        enableZoom={!isModalOpen}
        minDistance={4.2}
        maxDistance={12}
        maxPolarAngle={Math.PI * 0.85}
      />

      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 8, 6]} intensity={1.1} castShadow />
      <directionalLight position={[-6, -3, -4]} intensity={0.45} />

      {/* Subtle Red Warning Flash on Incorrect Setup */}
      {showRedStallFlash && (
        <group position={[cx, cy, 0]}>
          <pointLight color="#ef4444" intensity={2.2} distance={7} />
          <mesh>
            <sphereGeometry args={[2.1, 24, 24]} />
            <meshBasicMaterial
              color="#ef4444"
              transparent
              opacity={0.08}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* ─── BENZENE HEXAGON BONDS (3 Alternating Double Bonds) ─── */}
      {ringCarbons.map((cPos, idx) => {
        const nextIdx = (idx + 1) % 6;
        const nextPos = ringCarbons[nextIdx];
        const isDouble = idx % 2 === 0; // C1=C2, C3=C4, C5=C6

        // Inward perpendicular offset toward ring center (cx, cy)
        const midX = (cPos[0] + nextPos[0]) * 0.5;
        const midY = (cPos[1] + nextPos[1]) * 0.5;
        const inX = cx - midX;
        const inY = cy - midY;
        const inLen = Math.hypot(inX, inY) || 1;
        const offX = (inX / inLen) * 0.11;
        const offY = (inY / inLen) * 0.11;

        const touchesTarget = idx === targetIdx || nextIdx === targetIdx;
        const piOpacity = touchesTarget ? aromaticOpacity : 1;

        return (
          <React.Fragment key={`ring-b-${idx}`}>
            <SimpleBond
              from={cPos}
              to={nextPos}
              color="#475569"
              radius={0.048}
            />
            {isDouble && piOpacity > 0.05 && (
              <SimpleBond
                from={[
                  cPos[0] + offX + (nextPos[0] - cPos[0]) * 0.1,
                  cPos[1] + offY + (nextPos[1] - cPos[1]) * 0.1,
                  0,
                ]}
                to={[
                  nextPos[0] + offX - (nextPos[0] - cPos[0]) * 0.1,
                  nextPos[1] + offY - (nextPos[1] - cPos[1]) * 0.1,
                  0,
                ]}
                color="#0284c7"
                radius={0.036}
                opacity={piOpacity}
              />
            )}
          </React.Fragment>
        );
      })}

      {/* 6 Ring Carbons */}
      {ringCarbons.map((cPos, idx) => {
        const isTarget = idx === targetIdx;
        const label =
          currentStage === 1
            ? "C"
            : idx === 0
              ? "C₁"
              : selectedPosition === "ortho_para"
                ? idx === 1 || idx === 5
                  ? "o"
                  : idx === 3
                    ? "p"
                    : "C"
                : idx === 2 || idx === 4
                  ? "m"
                  : "C";
        return (
          <AtomSphere
            key={`ring-c-${idx}`}
            position={cPos}
            radius={0.33}
            color={
              isTarget && isSigmaComplex
                ? "#f59e0b"
                : isTarget
                  ? "#0284c7"
                  : "#334155"
            }
            emissive={isTarget && isSigmaComplex ? "#d97706" : "#000000"}
            emissiveIntensity={isTarget && isSigmaComplex ? 0.35 : 0}
            label={label}
            hideLabel={isModalOpen}
          />
        );
      })}

      {/* C1 Substituent (H / CH3 / NO2) */}
      {(() => {
        const c1SubPos: [number, number, number] =
          currentStage === 1
            ? ringHydrogens[0]
            : [ringCarbons[0][0], ringCarbons[0][1] + 0.79, 0];
        return (
          <>
            <SimpleBond from={ringCarbons[0]} to={c1SubPos} color="#64748b" />
            <AtomSphere
              position={c1SubPos}
              radius={subRadius}
              color={subColor}
              label={subLabel}
              hideLabel={isModalOpen}
            />
          </>
        );
      })()}

      {/* Remaining Ring Hydrogens (indices 1..5) */}
      {[1, 2, 3, 4, 5].map((idx) => {
        const isLeaving = idx === targetIdx;
        const hPos = isLeaving ? leavingHPos : ringHydrogens[idx];
        const bondOpacity = isLeaving
          ? Math.max(0, 1 - deprotonationProgress * 1.4)
          : 1;
        return (
          <React.Fragment key={`ring-h-${idx}`}>
            {bondOpacity > 0.03 && (
              <SimpleBond
                from={ringCarbons[idx]}
                to={hPos}
                color="#94a3b8"
                opacity={bondOpacity}
              />
            )}
            <AtomSphere
              position={hPos}
              radius={0.26}
              color="#f8fafc"
              label={
                isLeaving && deprotonationProgress > 0.5 ? "H⁺" : "H"
              }
              hideLabel={isModalOpen}
            />
          </React.Fragment>
        );
      })}

      {/* ─── 3D REAGENT CLEAVAGE & ELECTROPHILE ATTACK ─── */}
      {/* Bond between electrophile and leaving group (HO-NO2, Cl-Cl, CH3-Cl) */}
      {elecSplitBondOpacity > 0.03 && (
        <SimpleBond
          from={elecPos}
          to={leavingGroupPos}
          color={elecColor}
          opacity={elecSplitBondOpacity}
        />
      )}

      {/* Leaving group (OH / Cl / Cl) + Acid/Catalyst (H2SO4 / FeCl3 / AlCl3) */}
      <AtomSphere
        position={leavingGroupPos}
        radius={0.28}
        color={selectedReagent === "nitration" ? "#dc2626" : "#10b981"}
        label={selectedReagent === "nitration" ? "OH" : "Cl"}
        hideLabel={isModalOpen}
      />
      {genSplit > 0.35 && (
        <SimpleBond
          from={leavingGroupPos}
          to={catalystPos}
          color="#94a3b8"
          opacity={Math.min(1, (genSplit - 0.35) * 1.6)}
        />
      )}
      <AtomSphere
        position={catalystPos}
        radius={0.36}
        color={
          selectedReagent === "nitration"
            ? "#d97706"
            : selectedReagent === "chlorination"
              ? "#ea580c"
              : "#0284c7"
        }
        label={
          selectedReagent === "nitration"
            ? "H₂SO₄"
            : selectedReagent === "chlorination"
              ? "FeCl₃"
              : "AlCl₃"
        }
        hideLabel={isModalOpen}
      />

      {/* Active Electrophile (NO2+ / Cl+ / CH3+) */}
      {ringAttack > 0.35 && (
        <SimpleBond
          from={targetC}
          to={elecPos}
          color={elecColor}
          opacity={Math.min(1, (ringAttack - 0.35) * 1.8)}
        />
      )}
      <AtomSphere
        position={elecPos}
        radius={0.35}
        color={elecColor}
        label={elecLabel}
        hideLabel={isModalOpen}
      />

      {/* Wheland Sigma-Complex Indicator Badge */}
      {isSigmaComplex && !isModalOpen && (
        <Html center position={[cx, cy - 2.15, 0]} zIndexRange={[10, 0]}>
          <div className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white font-mono text-[10px] font-bold shadow-md whitespace-nowrap pointer-events-none select-none">
            Wheland σ-Complex (Arenium Ion)
          </div>
        </Html>
      )}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.25, 0]} />
    </>
  );
}

