"use client";

import React, { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  PerspectiveCamera,
  Billboard,
  Html,
} from "@react-three/drei";
import * as THREE from "three";
import { useRateLawHalfLifeStore } from "./RateLawHalfLifeStore";

// ============================================================================
// Helper: 3D Bond Cylinder Between Two Vectors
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
    const fontSize = label.length > 2 ? 86 : 124;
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
// Stage 1: 2 NH3 -> N2 + 3 H2 (on Platinum Surface)
// ============================================================================
function Stage1AmmoniaScene({
  progress,
  hideLabels,
}: {
  progress: number;
  hideLabels: boolean;
}) {
  // Phase 1 (0 -> 0.45): NH3 adsorbs onto Pt slab & N-H bonds break
  // Phase 2 (0.45 -> 1.0): N atoms form N2 on left, 6 H atoms pair into 3 H2 on right
  const pBreak = Math.min(1, progress / 0.45);
  const pForm = Math.max(0, (progress - 0.45) / 0.55);

  const n1Start: [number, number, number] = [-1.45, 0.15, 0];
  const n1Mid: [number, number, number] = [-1.15, -0.55, 0];
  const n1End: [number, number, number] = [-1.75, 0.35, 0];

  const n2Start: [number, number, number] = [1.45, 0.15, 0];
  const n2Mid: [number, number, number] = [1.15, -0.55, 0];
  const n2End: [number, number, number] = [-0.95, 0.35, 0];

  const n1 = progress < 0.45 ? lerpVec(n1Start, n1Mid, pBreak) : lerpVec(n1Mid, n1End, pForm);
  const n2 = progress < 0.45 ? lerpVec(n2Start, n2Mid, pBreak) : lerpVec(n2Mid, n2End, pForm);

  // 6 Hydrogens (3 from NH3 #1, 3 from NH3 #2) -> pair into 3 H2 molecules
  const hStarts: [number, number, number][] = [
    [-2.05, -0.25, 0.35],
    [-1.45, 0.85, -0.25],
    [-0.85, -0.25, -0.35],
    [0.85, -0.25, 0.35],
    [1.45, 0.85, -0.25],
    [2.05, -0.25, -0.35],
  ];
  const hMids: [number, number, number][] = [
    [-1.65, -0.8, 0.4],
    [-1.15, -0.1, -0.3],
    [-0.65, -0.8, -0.4],
    [0.65, -0.8, 0.4],
    [1.15, -0.1, -0.3],
    [1.65, -0.8, -0.4],
  ];
  const hEnds: [number, number, number][] = [
    // H2 #1
    [0.55, 0.75, 0],
    [1.08, 0.75, 0],
    // H2 #2
    [1.55, 0.05, 0.35],
    [2.08, 0.05, 0.35],
    // H2 #3
    [0.9, -0.45, -0.35],
    [1.43, -0.45, -0.35],
  ];

  const hPositions = hStarts.map((s, i) =>
    progress < 0.45
      ? lerpVec(s, hMids[i], pBreak)
      : lerpVec(hMids[i], hEnds[i], pForm)
  );

  const nhOpacity = Math.max(0, 1 - pBreak * 1.25);
  const prodOpacity = Math.min(1, pForm * 1.4);

  return (
    <group>
      {/* Platinum Catalyst Slab */}
      <mesh position={[0, -1.25, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.28, 2.2]} />
        <meshStandardMaterial color="#64748b" roughness={0.25} metalness={0.75} />
      </mesh>
      {!hideLabels && (
        <Html center position={[4.05, -1.22, 0]} zIndexRange={[10, 0]}>
          <div className="px-2 py-0.5 rounded-full bg-slate-800/90 border border-slate-600 text-white font-mono text-[10px] font-bold shadow-sm whitespace-nowrap pointer-events-none select-none">
            Pt Surface
          </div>
        </Html>
      )}

      {/* N-H Reactant Bonds */}
      {nhOpacity > 0.02 &&
        [0, 1, 2].map((i) => (
          <React.Fragment key={`nh-b-${i}`}>
            <SimpleBond from={n1} to={hPositions[i]} opacity={nhOpacity} />
            <SimpleBond from={n2} to={hPositions[i + 3]} opacity={nhOpacity} />
          </React.Fragment>
        ))}

      {/* Product N2 Bond & 3 H2 Bonds */}
      {prodOpacity > 0.02 && (
        <>
          <SimpleBond
            from={n1}
            to={n2}
            radius={0.075}
            color="#3b82f6"
            opacity={prodOpacity}
          />
          <SimpleBond from={hPositions[0]} to={hPositions[1]} color="#cbd5e1" opacity={prodOpacity} />
          <SimpleBond from={hPositions[2]} to={hPositions[3]} color="#cbd5e1" opacity={prodOpacity} />
          <SimpleBond from={hPositions[4]} to={hPositions[5]} color="#cbd5e1" opacity={prodOpacity} />
        </>
      )}

      {/* Nitrogen Atoms */}
      <AtomSphere position={n1} radius={0.36} color="#2563eb" label="N" hideLabel={hideLabels} />
      <AtomSphere position={n2} radius={0.36} color="#2563eb" label="N" hideLabel={hideLabels} />

      {/* 6 Hydrogen Atoms */}
      {hPositions.map((pos, i) => (
        <AtomSphere
          key={`nh3-h-${i}`}
          position={pos}
          radius={0.22}
          color="#f8fafc"
          label="H"
          hideLabel={hideLabels}
        />
      ))}
    </group>
  );
}

// ============================================================================
// Stage 2: 2 N2O5 -> 4 NO2 + O2
// ============================================================================
function Stage2N2O5Scene({
  progress,
  hideLabels,
}: {
  progress: number;
  hideLabels: boolean;
}) {
  const pBreak = Math.min(1, progress / 0.45);
  const pForm = Math.max(0, (progress - 0.45) / 0.55);
  const reactBondOpacity = Math.max(0, 1 - pBreak * 1.25);
  const o2BondOpacity = Math.min(1, pForm * 1.4);

  // 4 Nitrogen atoms (2 per N2O5 -> 4 separate NO2)
  const nStarts: [number, number, number][] = [
    [-2.15, 0.25, 0],
    [-1.15, -0.35, 0],
    [1.15, -0.35, 0],
    [2.15, 0.25, 0],
  ];
  const nEnds: [number, number, number][] = [
    [-2.25, 0.5, 0],
    [-1.35, -0.7, 0],
    [1.35, -0.7, 0],
    [2.25, 0.5, 0],
  ];
  const nPos = nStarts.map((s, i) => lerpVec(s, nEnds[i], progress));

  // 8 NO2-bound Oxygens (2 attached to each N throughout)
  const oAttachedStarts: [number, number, number][] = [
    [-2.6, 0.72, 0], [-2.55, -0.22, 0],
    [-1.55, -0.82, 0], [-0.7, -0.82, 0],
    [0.7, -0.82, 0], [1.55, -0.82, 0],
    [2.55, -0.22, 0], [2.6, 0.72, 0],
  ];
  const oAttachedEnds: [number, number, number][] = [
    [-2.72, 0.92, 0], [-2.68, 0.05, 0],
    [-1.82, -1.1, 0], [-0.88, -1.1, 0],
    [0.88, -1.1, 0], [1.82, -1.1, 0],
    [2.68, 0.05, 0], [2.72, 0.92, 0],
  ];
  const oAttached = oAttachedStarts.map((s, i) => lerpVec(s, oAttachedEnds[i], progress));

  // 2 Bridging Oxygens (cleave from N2O5 and combine into central O2)
  const oBridgeStarts: [number, number, number][] = [
    [-1.65, -0.05, 0],
    [1.65, -0.05, 0],
  ];
  const oBridgeEnds: [number, number, number][] = [
    [-0.38, 0.7, 0],
    [0.38, 0.7, 0],
  ];
  const oBridge = oBridgeStarts.map((s, i) =>
    lerpVec(s, oBridgeEnds[i], Math.max(0, (progress - 0.15) / 0.85))
  );

  return (
    <group>
      {/* Persistent N-O bonds for the 4 NO2 units */}
      {nPos.map((np, idx) => (
        <React.Fragment key={`no2-u-${idx}`}>
          <SimpleBond from={np} to={oAttached[idx * 2]} color="#94a3b8" />
          <SimpleBond from={np} to={oAttached[idx * 2 + 1]} color="#94a3b8" />
        </React.Fragment>
      ))}

      {/* Initial N-O-N bridge bonds that cleave */}
      {reactBondOpacity > 0.02 && (
        <>
          <SimpleBond from={nPos[0]} to={oBridge[0]} opacity={reactBondOpacity} />
          <SimpleBond from={nPos[1]} to={oBridge[0]} opacity={reactBondOpacity} />
          <SimpleBond from={nPos[2]} to={oBridge[1]} opacity={reactBondOpacity} />
          <SimpleBond from={nPos[3]} to={oBridge[1]} opacity={reactBondOpacity} />
        </>
      )}

      {/* Formed O2 bond */}
      {o2BondOpacity > 0.02 && (
        <SimpleBond
          from={oBridge[0]}
          to={oBridge[1]}
          radius={0.065}
          color="#ef4444"
          opacity={o2BondOpacity}
        />
      )}

      {/* 4 Nitrogen Atoms */}
      {nPos.map((pos, i) => (
        <AtomSphere key={`n2o5-n-${i}`} position={pos} radius={0.3} color="#2563eb" label="N" hideLabel={hideLabels} />
      ))}

      {/* 8 Attached Oxygen Atoms */}
      {oAttached.map((pos, i) => (
        <AtomSphere key={`n2o5-oa-${i}`} position={pos} radius={0.26} color="#dc2626" label="O" hideLabel={hideLabels} />
      ))}

      {/* 2 Bridging -> O2 Oxygen Atoms */}
      {oBridge.map((pos, i) => (
        <AtomSphere key={`n2o5-ob-${i}`} position={pos} radius={0.28} color="#dc2626" label="O" hideLabel={hideLabels} />
      ))}
    </group>
  );
}

// ============================================================================
// Stage 3: 2 NO2 -> 2 NO + O2
// ============================================================================
function Stage3NO2Scene({
  progress,
  hideLabels,
}: {
  progress: number;
  hideLabels: boolean;
}) {
  const pCollide = Math.min(1, progress / 0.45);
  const pSep = Math.max(0, (progress - 0.45) / 0.55);

  const n1 =
    progress < 0.45
      ? lerpVec([-1.55, 0.1, 0], [-0.95, 0.1, 0], pCollide)
      : lerpVec([-0.95, 0.1, 0], [-1.75, -0.3, 0], pSep);
  const n2 =
    progress < 0.45
      ? lerpVec([1.55, 0.1, 0], [0.95, 0.1, 0], pCollide)
      : lerpVec([0.95, 0.1, 0], [1.75, -0.3, 0], pSep);

  // Persistent O on each NO
  const oStay1: [number, number, number] = [n1[0] - 0.72, n1[1] - 0.32, 0];
  const oStay2: [number, number, number] = [n2[0] + 0.72, n2[1] - 0.32, 0];

  // Leaving O from each NO2 -> forms central O2
  const oFree1 =
    progress < 0.45
      ? lerpVec([-0.95, 0.55, 0], [-0.35, 0.5, 0], pCollide)
      : lerpVec([-0.35, 0.5, 0], [-0.42, 0.78, 0], pSep);
  const oFree2 =
    progress < 0.45
      ? lerpVec([0.95, 0.55, 0], [0.35, 0.5, 0], pCollide)
      : lerpVec([0.35, 0.5, 0], [0.42, 0.78, 0], pSep);

  const breakOpacity = Math.max(0, 1 - pSep * 1.4);
  const o2Opacity = Math.min(1, pSep * 1.5);

  return (
    <group>
      {/* Persistent N-O bonds */}
      <SimpleBond from={n1} to={oStay1} radius={0.06} color="#94a3b8" />
      <SimpleBond from={n2} to={oStay2} radius={0.06} color="#94a3b8" />

      {/* Breaking N-O bonds */}
      {breakOpacity > 0.02 && (
        <>
          <SimpleBond from={n1} to={oFree1} color="#94a3b8" opacity={breakOpacity} />
          <SimpleBond from={n2} to={oFree2} color="#94a3b8" opacity={breakOpacity} />
        </>
      )}

      {/* Formed O2 bond */}
      {o2Opacity > 0.02 && (
        <SimpleBond from={oFree1} to={oFree2} radius={0.065} color="#ef4444" opacity={o2Opacity} />
      )}

      <AtomSphere position={n1} radius={0.36} color="#2563eb" label="N" hideLabel={hideLabels} />
      <AtomSphere position={n2} radius={0.36} color="#2563eb" label="N" hideLabel={hideLabels} />
      <AtomSphere position={oStay1} radius={0.32} color="#dc2626" label="O" hideLabel={hideLabels} />
      <AtomSphere position={oStay2} radius={0.32} color="#dc2626" label="O" hideLabel={hideLabels} />
      <AtomSphere position={oFree1} radius={0.32} color="#dc2626" label="O" hideLabel={hideLabels} />
      <AtomSphere position={oFree2} radius={0.32} color="#dc2626" label="O" hideLabel={hideLabels} />
    </group>
  );
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function RateLawHalfLife3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useRateLawHalfLifeStore((s) => s.currentStage);
  const reactionProgress = useRateLawHalfLifeStore((s) => s.reactionProgress);
  const reactionSuccess = useRateLawHalfLifeStore((s) => s.reactionSuccess);
  const isSimulating = useRateLawHalfLifeStore((s) => s.isSimulating);
  const isGameOver = useRateLawHalfLifeStore((s) => s.isGameOver);
  const tickSimulation = useRateLawHalfLifeStore((s) => s.tickSimulation);

  useFrame((_, delta) => {
    tickSimulation(Math.min(delta, 0.05));
  });

  const showRedStallFlash =
    !reactionSuccess && reactionProgress >= 0.35 && (isSimulating || isGameOver);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.85, 7.6]} fov={44} />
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

      {/* Subtle Red Warning Flash when incorrect order stalls mid-reaction */}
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

      {currentStage === 1 && (
        <Stage1AmmoniaScene progress={reactionProgress} hideLabels={isModalOpen} />
      )}
      {currentStage === 2 && (
        <Stage2N2O5Scene progress={reactionProgress} hideLabels={isModalOpen} />
      )}
      {currentStage === 3 && (
        <Stage3NO2Scene progress={reactionProgress} hideLabels={isModalOpen} />
      )}

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.0, 0]} />
    </>
  );
}

