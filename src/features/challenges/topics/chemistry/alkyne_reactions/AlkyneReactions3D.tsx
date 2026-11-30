"use client";

import React, { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Billboard, Html } from "@react-three/drei";
import * as THREE from "three";
import { useAlkyneReactionsStore } from "./AlkyneReactionsStore";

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
// Helper: Dynamic Triple -> Double -> Single Bond
// ============================================================================
function AlkyneBond({
  from,
  to,
  pi1Opacity,
  pi2Opacity,
}: {
  from: [number, number, number];
  to: [number, number, number];
  pi1Opacity: number; // 2nd pi bond (triple -> double)
  pi2Opacity: number; // 1st pi bond (double -> single)
}) {
  const centerShift = pi2Opacity > 0.03 ? -0.045 * pi2Opacity : 0;
  return (
    <>
      <SimpleBond
        from={[from[0], from[1] + centerShift, from[2]]}
        to={[to[0], to[1] + centerShift, to[2]]}
        radius={0.046}
        color="#64748b"
      />
      {pi2Opacity > 0.03 && (
        <SimpleBond
          from={[from[0], from[1] + 0.07, from[2]]}
          to={[to[0], to[1] + 0.07, to[2]]}
          radius={0.038}
          color="#0284c7"
          opacity={pi2Opacity}
        />
      )}
      {pi1Opacity > 0.03 && (
        <SimpleBond
          from={[from[0], from[1] - 0.14, from[2]]}
          to={[to[0], to[1] - 0.14, to[2]]}
          radius={0.036}
          color="#38bdf8"
          opacity={pi1Opacity}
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
  label,
  hideLabel = false,
}: {
  position: [number, number, number];
  radius: number;
  color: string;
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
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.12} />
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
// Stage 1 & 2: 2-Butyne -> cis-2-Butene (Syn) / trans-2-Butene (Anti)
// ============================================================================
function Stage12ButyneScene({
  isTrans,
  progress,
  hideLabels,
}: {
  isTrans: boolean;
  progress: number;
  hideLabels: boolean;
}) {
  const c2Pos: [number, number, number] = [-0.72, 0.1, 0];
  const c1Pos: [number, number, number] = [0.72, 0.1, 0];

  // Linear 180 deg CH3 -> bends to 120 deg cis or trans
  const ch3Left = lerpVec([-2.05, 0.1, 0], [-1.55, -0.78, 0], progress);
  const ch3Right = lerpVec(
    [2.05, 0.1, 0],
    isTrans ? [1.55, 0.98, 0] : [1.55, -0.78, 0],
    progress
  );

  // Incoming H2 atoms
  const hLeft = lerpVec([-0.38, 1.55, 0], [-1.3, 0.95, 0], progress);
  const hRight = lerpVec(
    [0.38, 1.55, 0],
    isTrans ? [1.3, -0.78, 0] : [1.3, 0.95, 0],
    progress
  );

  const hhBondOpacity = Math.max(0, 1 - progress * 1.4);
  const chBondOpacity = Math.min(1, Math.max(0, (progress - 0.35) * 1.6));
  const pi1Opacity = Math.max(0, 1 - progress * 1.3);

  return (
    <group>
      <SimpleBond from={ch3Left} to={c2Pos} color="#64748b" />
      <SimpleBond from={c1Pos} to={ch3Right} color="#64748b" />
      <AlkyneBond from={c2Pos} to={c1Pos} pi1Opacity={pi1Opacity} pi2Opacity={1} />

      {/* H-H initial bond & forming C-H bonds */}
      {hhBondOpacity > 0.03 && (
        <SimpleBond from={hLeft} to={hRight} color="#cbd5e1" opacity={hhBondOpacity} />
      )}
      {chBondOpacity > 0.03 && (
        <>
          <SimpleBond from={c2Pos} to={hLeft} color="#94a3b8" opacity={chBondOpacity} />
          <SimpleBond from={c1Pos} to={hRight} color="#94a3b8" opacity={chBondOpacity} />
        </>
      )}

      <AtomSphere position={ch3Left} radius={0.38} color="#475569" label="CH₃" hideLabel={hideLabels} />
      <AtomSphere position={c2Pos} radius={0.42} color="#334155" label="C₂" hideLabel={hideLabels} />
      <AtomSphere position={c1Pos} radius={0.42} color="#334155" label="C₁" hideLabel={hideLabels} />
      <AtomSphere position={ch3Right} radius={0.38} color="#475569" label="CH₃" hideLabel={hideLabels} />

      <AtomSphere position={hLeft} radius={0.23} color="#f8fafc" label="H" hideLabel={hideLabels} />
      <AtomSphere position={hRight} radius={0.23} color="#f8fafc" label="H" hideLabel={hideLabels} />
    </group>
  );
}

// ============================================================================
// Stage 3: Propyne + H2O -> Enol -> Acetone (Kucherov Hydration)
// ============================================================================
function Stage3KucherovScene({
  step1,
  tautomer,
  hideLabels,
}: {
  step1: number;
  tautomer: number;
  hideLabels: boolean;
}) {
  const c2Pos: [number, number, number] = [-0.7, 0.1, 0];
  const c1Pos: [number, number, number] = [0.75, 0.1, 0];

  // CH3 bends down to 120 deg as C2 becomes sp2
  const ch3Pos = lerpVec([-2.05, 0.1, 0], [-1.55, -0.78, 0], step1);

  // Original terminal H on C1 bends up-right
  const hTermPos = lerpVec([1.72, 0.1, 0], [1.4, 0.85, -0.35], step1);

  // Water molecule (O + H_water1 + H_water2)
  // H_water1 adds to C1 during step1
  const hWater1 = lerpVec([-0.55, 1.55, 0.25], [1.4, -0.68, 0.25], step1);
  // O attaches to C2 during step1 -> stays at C2=O
  const oPos = lerpVec([0.0, 1.75, 0], [-0.7, 1.25, 0], step1);
  // H_water2 stays on O during step1 (Enol), then shifts to C1 during tautomerism!
  const hWater2Step1 = lerpVec([0.55, 1.55, -0.25], [-0.05, 1.72, 0], step1);
  const hWater2 = lerpVec(hWater2Step1, [1.75, 0.1, 0.35], tautomer);

  const pi1Opacity = Math.max(0, 1 - step1 * 1.3);
  const pi2Opacity = Math.max(0, 1 - tautomer * 1.3); // C=C fades to C-C during tautomerism

  const waterBondOpacity = Math.max(0, 1 - step1 * 1.4);
  const c2oOpacity = Math.min(1, Math.max(0, (step1 - 0.3) * 1.5));
  const c1h1Opacity = Math.min(1, Math.max(0, (step1 - 0.3) * 1.5));
  const ohEnolOpacity =
    step1 > 0.35 ? Math.max(0, 1 - tautomer * 1.4) : waterBondOpacity;
  const c1h2Opacity = Math.min(1, Math.max(0, (tautomer - 0.35) * 1.6));

  return (
    <group>
      <SimpleBond from={ch3Pos} to={c2Pos} color="#64748b" />
      <AlkyneBond
        from={c2Pos}
        to={c1Pos}
        pi1Opacity={pi1Opacity}
        pi2Opacity={pi2Opacity}
      />
      <SimpleBond from={c1Pos} to={hTermPos} color="#94a3b8" />

      {/* Water O-H1 initial bond */}
      {waterBondOpacity > 0.03 && (
        <SimpleBond from={oPos} to={hWater1} color="#94a3b8" opacity={waterBondOpacity} />
      )}
      {/* Enol O-H2 bond (breaks during tautomerism) */}
      {ohEnolOpacity > 0.03 && (
        <SimpleBond from={oPos} to={hWater2} color="#94a3b8" opacity={ohEnolOpacity} />
      )}

      {/* C2-O single bond -> C2=O carbonyl double bond during tautomerism */}
      {c2oOpacity > 0.03 && (
        <>
          <SimpleBond
            from={[c2Pos[0] - 0.05 * tautomer, c2Pos[1], c2Pos[2]]}
            to={[oPos[0] - 0.05 * tautomer, oPos[1], oPos[2]]}
            color="#dc2626"
            opacity={c2oOpacity}
          />
          {tautomer > 0.25 && (
            <SimpleBond
              from={[c2Pos[0] + 0.07, c2Pos[1], c2Pos[2]]}
              to={[oPos[0] + 0.07, oPos[1], oPos[2]]}
              color="#dc2626"
              opacity={Math.min(1, (tautomer - 0.25) * 1.5)}
            />
          )}
        </>
      )}

      {/* C1-H bonds */}
      {c1h1Opacity > 0.03 && (
        <SimpleBond from={c1Pos} to={hWater1} color="#94a3b8" opacity={c1h1Opacity} />
      )}
      {c1h2Opacity > 0.03 && (
        <SimpleBond from={c1Pos} to={hWater2} color="#94a3b8" opacity={c1h2Opacity} />
      )}

      <AtomSphere position={ch3Pos} radius={0.38} color="#475569" label="CH₃" hideLabel={hideLabels} />
      <AtomSphere position={c2Pos} radius={0.42} color="#334155" label="C₂" hideLabel={hideLabels} />
      <AtomSphere position={c1Pos} radius={0.42} color="#334155" label="C₁" hideLabel={hideLabels} />
      <AtomSphere position={hTermPos} radius={0.22} color="#f8fafc" label="H" hideLabel={hideLabels} />
      <AtomSphere position={hWater1} radius={0.22} color="#f8fafc" label="H" hideLabel={hideLabels} />
      <AtomSphere position={oPos} radius={0.34} color="#dc2626" label="O" hideLabel={hideLabels} />
      <AtomSphere position={hWater2} radius={0.22} color="#f8fafc" label="H" hideLabel={hideLabels} />

      {/* Enol -> Ketone Tautomerism badge */}
      {tautomer > 0.08 && tautomer < 0.95 && !hideLabels && (
        <Html center position={[0.45, 1.55, 0]} zIndexRange={[10, 0]}>
          <div className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white font-mono text-[10px] font-bold shadow-md whitespace-nowrap pointer-events-none select-none">
            Enol ⇌ Ketone Tautomerism
          </div>
        </Html>
      )}
    </group>
  );
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function AlkyneReactions3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useAlkyneReactionsStore((s) => s.currentStage);
  const step1Progress = useAlkyneReactionsStore((s) => s.step1Progress);
  const tautomerProgress = useAlkyneReactionsStore((s) => s.tautomerProgress);
  const reactionSuccess = useAlkyneReactionsStore((s) => s.reactionSuccess);
  const isSimulating = useAlkyneReactionsStore((s) => s.isSimulating);
  const isGameOver = useAlkyneReactionsStore((s) => s.isGameOver);
  const tickSimulation = useAlkyneReactionsStore((s) => s.tickSimulation);

  useFrame((_, delta) => {
    tickSimulation(Math.min(delta, 0.05));
  });

  const showRedStallFlash =
    !reactionSuccess && step1Progress >= 0.35 && (isSimulating || isGameOver);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.9, 7.6]} fov={44} />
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

      {showRedStallFlash && (
        <group position={[0, 0, 0]}>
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

      {(currentStage === 1 || currentStage === 2) && (
        <Stage12ButyneScene
          isTrans={currentStage === 2}
          progress={step1Progress}
          hideLabels={isModalOpen}
        />
      )}
      {currentStage === 3 && (
        <Stage3KucherovScene
          step1={step1Progress}
          tautomer={tautomerProgress}
          hideLabels={isModalOpen}
        />
      )}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.0, 0]} />
    </>
  );
}

