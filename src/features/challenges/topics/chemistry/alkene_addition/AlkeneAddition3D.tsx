"use client";

import React, { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Billboard, Html } from "@react-three/drei";
import * as THREE from "three";
import { useAlkeneAdditionStore } from "./AlkeneAdditionStore";

// ============================================================================
// Helper: Single 3D Bond Cylinder
// ============================================================================
function SimpleBond({
  from,
  to,
  radius = 0.048,
  color = "#94a3b8",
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
// Helper: C=C Double Bond (π-bond fades smoothly during addition)
// ============================================================================
function DoubleBond({
  from,
  to,
  piOpacity,
}: {
  from: [number, number, number];
  to: [number, number, number];
  piOpacity: number;
}) {
  const sigmaOffset = -0.055 * piOpacity;
  return (
    <>
      <SimpleBond
        from={[from[0], from[1] + sigmaOffset, from[2]]}
        to={[to[0], to[1] + sigmaOffset, to[2]]}
        radius={0.046}
        color="#64748b"
      />
      {piOpacity > 0.03 && (
        <SimpleBond
          from={[from[0], from[1] + 0.075, from[2]]}
          to={[to[0], to[1] + 0.075, to[2]]}
          radius={0.04}
          color="#0284c7"
          opacity={piOpacity}
        />
      )}
    </>
  );
}

// ============================================================================
// Helper: Offline CanvasTexture for Atom Labels (No network font fetch)
// ============================================================================
function useAtomLabelTexture(label?: string, isLightAtom?: boolean) {
  return useMemo(() => {
    if (!label || typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, 256, 256);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize = label.length > 2 ? 84 : 118;
    ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;

    if (isLightAtom) {
      ctx.fillStyle = "#0f172a";
    } else {
      ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = "#ffffff";
    }
    ctx.fillText(label, 128, 132);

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
  const isLightAtom = label === "H";
  const labelTexture = useAtomLabelTexture(
    !hideLabel ? label : undefined,
    isLightAtom
  );

  return (
    <group position={position}>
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
        <Billboard follow={true}>
          <mesh position={[0, 0, radius + 0.02]}>
            <planeGeometry args={[radius * 1.45, radius * 1.45]} />
            <meshBasicMaterial
              map={labelTexture}
              transparent
              depthWrite={false}
            />
          </mesh>
        </Billboard>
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
export default function AlkeneAddition3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useAlkeneAdditionStore((s) => s.currentStage);
  const selectedReagent = useAlkeneAdditionStore((s) => s.selectedReagent);
  const peroxideOn = useAlkeneAdditionStore((s) => s.peroxideOn);
  const targetSite = useAlkeneAdditionStore((s) => s.targetSite);
  const step1Progress = useAlkeneAdditionStore((s) => s.step1Progress);
  const shiftProgress = useAlkeneAdditionStore((s) => s.shiftProgress);
  const step2Progress = useAlkeneAdditionStore((s) => s.step2Progress);
  const deflectionProgress = useAlkeneAdditionStore((s) => s.deflectionProgress);
  const reactionOutcome = useAlkeneAdditionStore((s) => s.reactionOutcome);
  const tickSimulation = useAlkeneAdditionStore((s) => s.tickSimulation);

  useFrame((_, delta) => {
    tickSimulation(Math.min(delta, 0.05));
  });

  const isBr = selectedReagent === "HBr";
  const halColor = isBr ? "#c2410c" : "#10b981";
  const halLabel = isBr ? "Br" : "Cl";
  const halRadius = isBr ? 0.38 : 0.34;

  // Pi bond fades out during step 1
  const piOpacity = Math.max(0, 1 - step1Progress * 1.3);

  // Bounce offset for HCl + ROOR trap
  const bounceShift =
    reactionOutcome === "hcl_peroxide_trap"
      ? Math.sin(deflectionProgress * Math.PI) * -1.2
      : 0;

  // Carbon backbone coordinates
  const c3Pos: [number, number, number] =
    currentStage === 3 ? [-2.05, -0.2, 0] : [-2.15, -0.35, 0];
  const c2Pos: [number, number, number] =
    currentStage === 3 ? [-0.8, 0.35, 0] : [-0.9, 0.35, 0];
  const c1Pos: [number, number, number] =
    currentStage === 3 ? [0.5, 0.35, 0] : [0.4, 0.35, 0];

  // Reagent H-X initial position
  const hxStartX = 2.45 + bounceShift;
  const hStart: [number, number, number] = [hxStartX - 0.55, 0.45, 0];
  const xStart: [number, number, number] = [hxStartX + 0.15, 0.45, 0];

  // Determine where X (Br/Cl) and H attach
  // In Radical mode (peroxideOn && HBr): X adds FIRST (step1) to targetSite, H adds SECOND (step2) to other C
  // In Ionic mode: H+ adds FIRST (step1) to C1 (if target is C2 or C3) or C2 (if target is C1), X- adds SECOND (step2) to targetSite
  const xAttachPos: [number, number, number] =
    targetSite === "C1"
      ? [c1Pos[0] + 0.98, c1Pos[1] + 0.05, 0.1]
      : targetSite === "C2"
        ? [c2Pos[0], c2Pos[1] + 1.05, 0]
        : [c3Pos[0] - 0.62, c3Pos[1] + 0.98, -0.1];

  const hAttachTargetPos: [number, number, number] =
    targetSite === "C1"
      ? [c2Pos[0], c2Pos[1] + 0.92, 0]
      : [c1Pos[0] + 0.92, c1Pos[1], 0.15];

  const isRadicalPath = peroxideOn && isBr;

  const hPos: [number, number, number] = isRadicalPath
    ? lerpVec(hStart, hAttachTargetPos, step2Progress)
    : lerpVec(hStart, hAttachTargetPos, step1Progress);

  const xPos: [number, number, number] = isRadicalPath
    ? lerpVec(xStart, xAttachPos, step1Progress)
    : lerpVec(xStart, xAttachTargetPosIfReady(xAttachPos, step2Progress), step2Progress);

  // Stage 3 1,2-Hydride shift H atom (moves from C3 to C2 during shiftProgress)
  const shiftHStart: [number, number, number] = [c3Pos[0] + 0.25, c3Pos[1] + 0.88, 0.35];
  const shiftHEnd: [number, number, number] = [c2Pos[0], c2Pos[1] + 0.85, 0.25];
  const shiftHPos = lerpVec(shiftHStart, shiftHEnd, shiftProgress);

  // Active carbocation / radical intermediate highlight
  const c2ActiveIntermediate =
    step1Progress >= 0.8 &&
    step2Progress < 0.7 &&
    !(currentStage === 3 && !peroxideOn && shiftProgress >= 0.6);

  const c3ActiveIntermediate =
    currentStage === 3 &&
    !peroxideOn &&
    shiftProgress >= 0.6 &&
    step2Progress < 0.7;

  const hxBondOpacity =
    reactionOutcome === "hcl_peroxide_trap"
      ? 1
      : Math.max(0, 1 - step1Progress * 1.4);

  // 3D Peroxide (R-O-O-R) positions when ROOR is ON (clear of C1 hydrogens)
  const roorSplit =
    peroxideOn && isBr && reactionOutcome !== "hcl_peroxide_trap"
      ? Math.min(1, step1Progress * 1.8)
      : 0;
  const ro1Center: [number, number, number] = [2.25 - roorSplit * 0.1, 1.55, 0];
  const ro2Center: [number, number, number] = [3.0 + roorSplit * 0.45, 1.55, 0];
  const ooBondOpacity = Math.max(0, 1 - roorSplit * 1.3);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.9, 7.8]} fov={45} />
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

      {/* ─── CARBON BACKBONE ─── */}
      <SimpleBond from={c3Pos} to={c2Pos} color="#64748b" />
      <DoubleBond from={c2Pos} to={c1Pos} piOpacity={piOpacity} />

      {/* C3 (CH3 in Stage 1-2, 3° CH(CH3)2 in Stage 3) */}
      <AtomSphere
        position={c3Pos}
        radius={0.42}
        color={
          c3ActiveIntermediate
            ? "#f59e0b"
            : targetSite === "C3"
              ? "#0284c7"
              : "#334155"
        }
        emissive={c3ActiveIntermediate ? "#d97706" : "#000000"}
        emissiveIntensity={c3ActiveIntermediate ? 0.35 : 0}
        label={
          currentStage === 3
            ? c3ActiveIntermediate
              ? "C₃⁺"
              : "C₃"
            : "CH₃"
        }
        hideLabel={isModalOpen}
      />

      {/* Stage 3 extra methyls & shifting 3° H on C3 */}
      {currentStage === 3 && (
        <>
          <SimpleBond
            from={c3Pos}
            to={[c3Pos[0] - 1.0, c3Pos[1] - 0.32, 0.62]}
            color="#64748b"
          />
          <AtomSphere
            position={[c3Pos[0] - 1.0, c3Pos[1] - 0.32, 0.62]}
            radius={0.34}
            color="#475569"
            label="CH₃"
            hideLabel={isModalOpen}
          />
          <SimpleBond
            from={c3Pos}
            to={[c3Pos[0] - 0.3, c3Pos[1] - 0.98, -0.55]}
            color="#64748b"
          />
          <AtomSphere
            position={[c3Pos[0] - 0.3, c3Pos[1] - 0.98, -0.55]}
            radius={0.34}
            color="#475569"
            label="CH₃"
            hideLabel={isModalOpen}
          />
          {/* 1,2-Hydride Shift H atom */}
          <SimpleBond
            from={shiftProgress < 0.5 ? c3Pos : c2Pos}
            to={shiftHPos}
            color="#0284c7"
          />
          <AtomSphere
            position={shiftHPos}
            radius={0.22}
            color="#f8fafc"
            label="H"
            hideLabel={isModalOpen}
          />
        </>
      )}

      {/* C2 (2° Alkene Carbon) */}
      <AtomSphere
        position={c2Pos}
        radius={0.42}
        color={
          c2ActiveIntermediate
            ? isRadicalPath
              ? "#7c3aed"
              : "#f59e0b"
            : targetSite === "C2"
              ? "#0284c7"
              : "#334155"
        }
        emissive={c2ActiveIntermediate ? "#d97706" : "#000000"}
        emissiveIntensity={c2ActiveIntermediate ? 0.35 : 0}
        label={
          c2ActiveIntermediate
            ? isRadicalPath
              ? "•C₂"
              : "C₂⁺"
            : "C₂"
        }
        hideLabel={isModalOpen}
      />
      {/* C2 attached H */}
      <SimpleBond from={c2Pos} to={[c2Pos[0], c2Pos[1] - 0.85, 0.45]} />
      <AtomSphere
        position={[c2Pos[0], c2Pos[1] - 0.85, 0.45]}
        radius={0.22}
        color="#f8fafc"
        label="H"
        hideLabel={isModalOpen}
      />

      {/* C1 (1° Terminal =CH2) */}
      <AtomSphere
        position={c1Pos}
        radius={0.42}
        color={targetSite === "C1" ? "#0284c7" : "#334155"}
        label="C₁"
        hideLabel={isModalOpen}
      />
      {/* C1 two existing H's */}
      <SimpleBond from={c1Pos} to={[c1Pos[0] + 0.35, c1Pos[1] + 0.82, -0.55]} />
      <AtomSphere
        position={[c1Pos[0] + 0.35, c1Pos[1] + 0.82, -0.55]}
        radius={0.22}
        color="#f8fafc"
        label="H"
        hideLabel={isModalOpen}
      />
      <SimpleBond from={c1Pos} to={[c1Pos[0] + 0.35, c1Pos[1] - 0.82, 0.45]} />
      <AtomSphere
        position={[c1Pos[0] + 0.35, c1Pos[1] - 0.82, 0.45]}
        radius={0.22}
        color="#f8fafc"
        label="H"
        hideLabel={isModalOpen}
      />

      {/* ─── REAGENT (H-Br or H-Cl) ─── */}
      {hxBondOpacity > 0.03 && (
        <SimpleBond from={hPos} to={xPos} color={halColor} opacity={hxBondOpacity} />
      )}

      {/* Forming C-H bond */}
      {(isRadicalPath ? step2Progress : step1Progress) > 0.35 && (
        <SimpleBond
          from={targetSite === "C1" ? c2Pos : c1Pos}
          to={hPos}
          color="#94a3b8"
          opacity={Math.min(
            1,
            ((isRadicalPath ? step2Progress : step1Progress) - 0.35) * 1.6
          )}
        />
      )}

      {/* Forming C-X bond */}
      {(isRadicalPath ? step1Progress : step2Progress) > 0.35 && (
        <SimpleBond
          from={
            targetSite === "C1"
              ? c1Pos
              : targetSite === "C2"
                ? c2Pos
                : c3Pos
          }
          to={xPos}
          color={halColor}
          opacity={Math.min(
            1,
            ((isRadicalPath ? step1Progress : step2Progress) - 0.35) * 1.6
          )}
        />
      )}

      <AtomSphere
        position={hPos}
        radius={0.23}
        color="#f8fafc"
        label="H"
        hideLabel={isModalOpen}
      />
      <AtomSphere
        position={xPos}
        radius={halRadius}
        color={halColor}
        label={halLabel}
        hideLabel={isModalOpen}
      />

      {/* ─── 3D PEROXIDE (R-O-O-R) WHEN ROOR IS ON ─── */}
      {peroxideOn && (
        <group>
          {/* Left R-O unit */}
          <SimpleBond
            from={[ro1Center[0] - 0.78, ro1Center[1], 0]}
            to={ro1Center}
            color="#94a3b8"
          />
          <AtomSphere
            position={[ro1Center[0] - 0.78, ro1Center[1], 0]}
            radius={0.28}
            color="#6d28d9"
            label="R"
            hideLabel={isModalOpen}
          />
          <AtomSphere
            position={ro1Center}
            radius={0.26}
            color="#dc2626"
            emissive={roorSplit > 0.5 ? "#f59e0b" : "#000000"}
            emissiveIntensity={roorSplit > 0.5 ? 0.4 : 0}
            label={roorSplit > 0.6 ? "O•" : "O"}
            hideLabel={isModalOpen}
          />

          {/* Weak O-O Peroxide Bond (cleaves when HBr reacts) */}
          {ooBondOpacity > 0.03 && (
            <SimpleBond
              from={ro1Center}
              to={ro2Center}
              radius={0.04}
              color="#f59e0b"
              opacity={ooBondOpacity}
            />
          )}

          {/* Right O-R unit */}
          <AtomSphere
            position={ro2Center}
            radius={0.26}
            color="#dc2626"
            emissive={roorSplit > 0.5 ? "#f59e0b" : "#000000"}
            emissiveIntensity={roorSplit > 0.5 ? 0.4 : 0}
            label={roorSplit > 0.6 ? "O•" : "O"}
            hideLabel={isModalOpen}
          />
          <SimpleBond
            from={ro2Center}
            to={[ro2Center[0] + 0.78, ro2Center[1], 0]}
            color="#94a3b8"
          />
          <AtomSphere
            position={[ro2Center[0] + 0.78, ro2Center[1], 0]}
            radius={0.28}
            color="#6d28d9"
            label="R"
            hideLabel={isModalOpen}
          />
        </group>
      )}

      {/* Stage 3 1,2-Hydride Shift badge when active */}
      {currentStage === 3 &&
        !peroxideOn &&
        shiftProgress > 0.1 &&
        shiftProgress < 0.95 &&
        !isModalOpen && (
          <Html center position={[-1.4, 1.35, 0]} zIndexRange={[10, 0]}>
            <div className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white font-mono text-[10px] font-bold shadow-md whitespace-nowrap pointer-events-none select-none">
              1,2-H⁻ Shift (2° ⟶ 3°)
            </div>
          </Html>
        )}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.0, 0]} />
    </>
  );
}

function xAttachTargetPosIfReady(
  target: [number, number, number],
  _step2: number
): [number, number, number] {
  return target;
}

