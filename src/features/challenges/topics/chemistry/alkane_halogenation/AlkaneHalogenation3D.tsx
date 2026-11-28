"use client";

import React, { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  PerspectiveCamera,
  Html,
  Billboard,
} from "@react-three/drei";
import * as THREE from "three";
import {
  useAlkaneHalogenationStore,
  ALKANE_STAGES,
} from "./AlkaneHalogenationStore";

// ============================================================================
// Helper: 3D Bond Cylinder Between Two Vectors
// ============================================================================
function SimpleBond({
  from,
  to,
  radius = 0.055,
  color = "#cbd5e1",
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
    const fontSize = label.length > 2 ? 90 : 122;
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
  showLabel = true,
  hideHtml = false,
}: {
  position: [number, number, number];
  radius: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  label?: string;
  showLabel?: boolean;
  hideHtml?: boolean;
}) {
  const isLightAtom = label === "H";
  const labelTexture = useAtomLabelTexture(
    showLabel && !hideHtml ? label : undefined,
    isLightAtom
  );

  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[radius, 32, 32]} />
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

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function AlkaneHalogenation3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useAlkaneHalogenationStore((s) => s.currentStage);
  const selectedHalogen = useAlkaneHalogenationStore((s) => s.selectedHalogen);
  const uvEnergy = useAlkaneHalogenationStore((s) => s.uvEnergy);
  const targetSite = useAlkaneHalogenationStore((s) => s.targetSite);
  const isSimulating = useAlkaneHalogenationStore((s) => s.isSimulating);
  const initiationProgress = useAlkaneHalogenationStore(
    (s) => s.initiationProgress
  );
  const abstractionProgress = useAlkaneHalogenationStore(
    (s) => s.abstractionProgress
  );
  const propagationProgress = useAlkaneHalogenationStore(
    (s) => s.propagationProgress
  );
  const deflectionProgress = useAlkaneHalogenationStore(
    (s) => s.deflectionProgress
  );
  const reactionOutcome = useAlkaneHalogenationStore((s) => s.reactionOutcome);
  const tickSimulation = useAlkaneHalogenationStore((s) => s.tickSimulation);

  useFrame((_, delta) => {
    const safeDelta = Math.min(delta, 0.05);
    tickSimulation(safeDelta);
  });

  const stage = ALKANE_STAGES[currentStage] || ALKANE_STAGES[1];
  const isCl = selectedHalogen === "Cl2";
  const halogenColor = isCl ? "#10b981" : "#c2410c";
  const halogenEmissive = isCl ? "#059669" : "#9a3412";
  const halogenRadius = isCl ? 0.42 : 0.48;
  const halogenSymbol = isCl ? "Cl" : "Br";

  // Planarity factor: 0 (sp3 tetrahedral) -> 1 (sp2 planar radical) -> 0 (sp3 product)
  const planarity = useMemo(() => {
    if (abstractionProgress > 0 && propagationProgress < 1) {
      if (propagationProgress === 0) return abstractionProgress;
      return 1 - propagationProgress;
    }
    return 0;
  }, [abstractionProgress, propagationProgress]);

  // Bounce offset when UV < BDE
  const bounceShift = useMemo(() => {
    if (deflectionProgress === 0) return 0;
    // Moves closer then bounces back
    return Math.sin(deflectionProgress * Math.PI) * -1.1;
  }, [deflectionProgress]);

  // Halogen molecule / radical positions
  // Before initiation: X2 sits at x = +2.35, y = 0.25
  // During initiation (0->1): X1 moves left to +1.55, X2 drifts up-right to +3.1, y = +1.35
  // During abstraction (0->1): X1 moves in to abstract H, forms H-X and drifts up-left/down
  const x1Pos: [number, number, number] = useMemo(() => {
    if (
      reactionOutcome === "no_uv" ||
      reactionOutcome === "insufficient_uv"
    ) {
      return [2.2 + bounceShift, 0.2, 0];
    }
    if (initiationProgress < 1) {
      const sep = initiationProgress * 0.65;
      return [2.2 - sep, 0.25, 0];
    }
    if (abstractionProgress < 1) {
      // Approach target H and carry it away as H-X (stays cleanly below top HUD)
      const t = abstractionProgress;
      const x = 1.55 - Math.sin(t * Math.PI) * 1.15 + t * 0.45;
      const y = 0.25 + t * 0.85;
      return [x, y, 0.35 * t];
    }
    return [2.0, 1.1, 0.35];
  }, [reactionOutcome, bounceShift, initiationProgress, abstractionProgress]);

  const x2Pos: [number, number, number] = useMemo(() => {
    if (
      reactionOutcome === "no_uv" ||
      reactionOutcome === "insufficient_uv"
    ) {
      return [3.15 + bounceShift, 0.2, 0];
    }
    const sep = initiationProgress * 0.85;
    return [3.15 + sep * 0.5, 0.25 - sep * 1.15, -0.3 * initiationProgress];
  }, [reactionOutcome, bounceShift, initiationProgress]);

  // Second X2 molecule for Propagation Step 2 (•R + X2 -> R-X + X•)
  const propX1Pos: [number, number, number] = useMemo(() => {
    // Attaches to the radical carbon
    const targetAttach: [number, number, number] =
      currentStage === 1
        ? [-0.15, 0, 0]
        : currentStage === 2
          ? targetSite === "2°"
            ? [-1.0, 1.38, -0.35]
            : [1.35, -0.35, 0]
          : targetSite === "3°"
            ? [-1.0, 1.18, 0]
            : [1.35, -0.55, 0];
    const start: [number, number, number] = [2.9, -0.1, 0.5];
    const t = propagationProgress;
    return [
      THREE.MathUtils.lerp(start[0], targetAttach[0], t),
      THREE.MathUtils.lerp(start[1], targetAttach[1], t),
      THREE.MathUtils.lerp(start[2], targetAttach[2], t),
    ];
  }, [currentStage, targetSite, propagationProgress]);

  const propX2Pos: [number, number, number] = useMemo(() => {
    const start: [number, number, number] = [2.6, -0.1, 0.4];
    const t = propagationProgress;
    return [start[0] + t * 0.45, start[1] - t * 0.55, start[2] + t * 0.25];
  }, [propagationProgress]);

  // Abstracted H atom position (leaves alkane during abstractionProgress)
  const abstractedHOffset = abstractionProgress;

  // Radical glow opacity
  const isRadicalActive =
    (initiationProgress >= 1 && propagationProgress < 1) ||
    (abstractionProgress > 0.4 && propagationProgress < 0.8);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0.4, 1.0, 7.8]} fov={45} />
      <OrbitControls
        enablePan={false}
        enableRotate={!isModalOpen}
        enableZoom={!isModalOpen}
        minDistance={4.2}
        maxDistance={12}
        maxPolarAngle={Math.PI * 0.85}
      />

      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 8, 6]} intensity={1.1} castShadow />
      <directionalLight position={[-6, -3, -4]} intensity={0.45} />

      {/* ─── REALISTIC UV PHOTON WAVE & BEAM (Fixed on initial X-X bond) ─── */}
      {uvEnergy > 0 && isSimulating && initiationProgress < 1 && (() => {
        const wavePts = Array.from({ length: 22 }, (_, i) => {
          const t = i / 21;
          const y = 2.0 * (1 - t);
          const x = Math.sin(t * Math.PI * 5 - initiationProgress * Math.PI * 6) * 0.18 * (1 - t * 0.3);
          return new THREE.Vector3(x, y, 0);
        });
        const waveGeo = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(wavePts),
          36,
          0.042,
          10,
          false
        );
        return (
          <group position={[2.675, 0.52, 0]}>
            {/* Outer soft UV glow cone */}
            <mesh position={[0, 1.0, 0]}>
              <coneGeometry args={[0.42, 2.0, 24, 1, true]} />
              <meshBasicMaterial
                color="#8b5cf6"
                transparent
                opacity={0.2}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>

            {/* Inner bright UV core ray */}
            <mesh position={[0, 1.0, 0]}>
              <cylinderGeometry args={[0.035, 0.08, 2.0, 16]} />
              <meshBasicMaterial
                color="#a78bfa"
                transparent
                opacity={0.55}
                depthWrite={false}
              />
            </mesh>

            {/* Oscillating electromagnetic photon wave */}
            <mesh geometry={waveGeo}>
              <meshBasicMaterial color="#7c3aed" transparent opacity={0.92} />
            </mesh>

            {/* Glowing energy flash at the beam tip */}
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[0.2 + initiationProgress * 0.12, 20, 20]} />
              <meshBasicMaterial
                color="#c4b5fd"
                transparent
                opacity={0.65 - initiationProgress * 0.35}
                depthWrite={false}
              />
            </mesh>

            {!isModalOpen && (
              <Html center position={[0.92, 0.95, 0]} zIndexRange={[10, 0]}>
                <div className="px-2.5 py-0.5 rounded-full bg-violet-600/95 border border-violet-400 text-white font-mono text-[10px] font-bold shadow-md whitespace-nowrap pointer-events-none select-none">
                  hν = {uvEnergy.toFixed(0)} kJ/mol
                </div>
              </Html>
            )}
          </group>
        );
      })()}

      {/* ─── STAGE 1: METHANE (CH4 -> •CH3 -> CH3X) ─── */}
      {currentStage === 1 && (
        <group>
          {/* Central Carbon */}
          <AtomSphere
            position={[-1.2, 0, 0]}
            radius={0.44}
            color="#334155"
            label={planarity > 0.35 ? "•C" : "C"}
            hideHtml={isModalOpen}
          />

          {/* Radical p-orbital lobe when planar sp2 */}
          {planarity > 0.25 && (
            <mesh position={[-0.75, 0, 0]} scale={[0.9, 0.55, 0.55]}>
              <sphereGeometry args={[0.42, 20, 20]} />
              <meshStandardMaterial
                color="#f59e0b"
                transparent
                opacity={planarity * 0.45}
                emissive="#f59e0b"
                emissiveIntensity={0.6}
              />
            </mesh>
          )}

          {/* 3 Spectator Hydrogens (fold from tetrahedral -0.35 to planar 0.0 and back) */}
          {[
            [0, 1.0, 0],
            [0, -0.5, 0.86],
            [0, -0.5, -0.86],
          ].map((dir, idx) => {
            const xShift = THREE.MathUtils.lerp(-0.36, 0.0, planarity);
            const hPos: [number, number, number] = [
              -1.2 + xShift,
              dir[1],
              dir[2],
            ];
            return (
              <React.Fragment key={`m-h-${idx}`}>
                <SimpleBond from={[-1.2, 0, 0]} to={hPos} color="#94a3b8" />
                <AtomSphere
                  position={hPos}
                  radius={0.24}
                  color="#f8fafc"
                  label="H"
                  showLabel={true}
                  hideHtml={isModalOpen}
                />
              </React.Fragment>
            );
          })}

          {/* Leaving / Abstracted Hydrogen */}
          {(() => {
            const hStart: [number, number, number] = [-0.15, 0, 0];
            const hEnd: [number, number, number] = [
              x1Pos[0] - 0.78,
              x1Pos[1],
              x1Pos[2],
            ];
            const hPos: [number, number, number] = [
              THREE.MathUtils.lerp(hStart[0], hEnd[0], abstractedHOffset),
              THREE.MathUtils.lerp(hStart[1], hEnd[1], abstractedHOffset),
              THREE.MathUtils.lerp(hStart[2], hEnd[2], abstractedHOffset),
            ];
            return (
              <>
                <SimpleBond
                  from={[-1.2, 0, 0]}
                  to={hPos}
                  color="#94a3b8"
                  opacity={Math.max(0, 1 - abstractedHOffset * 1.4)}
                />
                {abstractedHOffset > 0.35 && (
                  <SimpleBond
                    from={x1Pos}
                    to={hPos}
                    color="#10b981"
                    opacity={Math.min(1, (abstractedHOffset - 0.35) * 1.8)}
                  />
                )}
                <AtomSphere
                  position={hPos}
                  radius={0.24}
                  color="#f8fafc"
                  label="H"
                  hideHtml={isModalOpen}
                />
              </>
            );
          })()}

          {/* Product C-X bond forming during propagation */}
          {propagationProgress > 0.25 && (
            <SimpleBond
              from={[-1.2, 0, 0]}
              to={propX1Pos}
              color={halogenColor}
              opacity={Math.min(1, (propagationProgress - 0.25) * 1.5)}
            />
          )}
        </group>
      )}

      {/* ─── STAGE 2: PROPANE (CH3-CH2-CH3) ─── */}
      {currentStage === 2 && (
        <group>
          {/* C1 (1°), C2 (2°), C3 (1°) */}
          <SimpleBond
            from={[-2.2, -0.35, 0]}
            to={[-1.0, 0.35, 0]}
            color="#64748b"
          />
          <SimpleBond
            from={[-1.0, 0.35, 0]}
            to={[0.2, -0.35, 0]}
            color="#64748b"
          />

          <AtomSphere
            position={[-2.2, -0.35, 0]}
            radius={0.4}
            color="#334155"
            label="C₁"
            hideHtml={isModalOpen}
          />
          <AtomSphere
            position={[-1.0, 0.35, 0]}
            radius={0.42}
            color={targetSite === "2°" ? "#0284c7" : "#334155"}
            emissive={targetSite === "2°" ? "#0284c7" : "#000000"}
            emissiveIntensity={targetSite === "2°" ? 0.2 : 0}
            label={
              targetSite === "2°" && planarity > 0.35 ? "•C₂" : "C₂"
            }
            hideHtml={isModalOpen}
          />
          <AtomSphere
            position={[0.2, -0.35, 0]}
            radius={0.4}
            color={targetSite === "1°" ? "#0284c7" : "#334155"}
            emissive={targetSite === "1°" ? "#0284c7" : "#000000"}
            emissiveIntensity={targetSite === "1°" ? 0.2 : 0}
            label={
              targetSite === "1°" && planarity > 0.35 ? "•C₃" : "C₃"
            }
            hideHtml={isModalOpen}
          />

          {/* C1 Hydrogens */}
          {[
            [-2.95, 0.2, 0.45],
            [-2.85, -0.25, -0.55],
            [-2.2, -1.25, 0],
          ].map((pos, idx) => (
            <React.Fragment key={`p-c1-h-${idx}`}>
              <SimpleBond
                from={[-2.2, -0.35, 0]}
                to={pos as [number, number, number]}
                color="#94a3b8"
              />
              <AtomSphere
                position={pos as [number, number, number]}
                radius={0.22}
                color="#f8fafc"
                label="H"
                showLabel={true}
                hideHtml={isModalOpen}
              />
            </React.Fragment>
          ))}

          {/* C2 Hydrogens (one leaves if targetSite === 2°) */}
          {(() => {
            const h2a: [number, number, number] = [-1.0, 0.22, 0.92];
            const h2bStart: [number, number, number] = [-1.0, 1.38, -0.35];
            const h2bEnd: [number, number, number] = [
              x1Pos[0] - 0.78,
              x1Pos[1],
              x1Pos[2],
            ];
            const h2b: [number, number, number] =
              targetSite === "2°"
                ? [
                    THREE.MathUtils.lerp(h2bStart[0], h2bEnd[0], abstractedHOffset),
                    THREE.MathUtils.lerp(h2bStart[1], h2bEnd[1], abstractedHOffset),
                    THREE.MathUtils.lerp(h2bStart[2], h2bEnd[2], abstractedHOffset),
                  ]
                : h2bStart;

            return (
              <>
                <SimpleBond from={[-1.0, 0.35, 0]} to={h2a} color="#94a3b8" />
                <AtomSphere position={h2a} radius={0.22} color="#f8fafc" label="H" showLabel={true} hideHtml={isModalOpen} />
                <SimpleBond
                  from={[-1.0, 0.35, 0]}
                  to={h2b}
                  color="#94a3b8"
                  opacity={
                    targetSite === "2°"
                      ? Math.max(0, 1 - abstractedHOffset * 1.4)
                      : 1
                  }
                />
                {targetSite === "2°" && abstractedHOffset > 0.35 && (
                  <SimpleBond
                    from={x1Pos}
                    to={h2b}
                    color={halogenColor}
                    opacity={Math.min(1, (abstractedHOffset - 0.35) * 1.8)}
                  />
                )}
                <AtomSphere
                  position={h2b}
                  radius={0.22}
                  color="#f8fafc"
                  label="H"
                  showLabel={targetSite === "2°"}
                  hideHtml={isModalOpen}
                />
              </>
            );
          })()}

          {/* C3 Hydrogens (one leaves if targetSite === 1°) */}
          {(() => {
            const h3a: [number, number, number] = [0.2, -1.25, 0];
            const h3b: [number, number, number] = [0.85, 0.25, -0.5];
            const h3cStart: [number, number, number] = [1.05, -0.35, 0.4];
            const h3cEnd: [number, number, number] = [
              x1Pos[0] - 0.78,
              x1Pos[1],
              x1Pos[2],
            ];
            const h3c: [number, number, number] =
              targetSite === "1°"
                ? [
                    THREE.MathUtils.lerp(h3cStart[0], h3cEnd[0], abstractedHOffset),
                    THREE.MathUtils.lerp(h3cStart[1], h3cEnd[1], abstractedHOffset),
                    THREE.MathUtils.lerp(h3cStart[2], h3cEnd[2], abstractedHOffset),
                  ]
                : h3cStart;

            return (
              <>
                <SimpleBond from={[0.2, -0.35, 0]} to={h3a} color="#94a3b8" />
                <AtomSphere position={h3a} radius={0.22} color="#f8fafc" label="H" showLabel={true} hideHtml={isModalOpen} />
                <SimpleBond from={[0.2, -0.35, 0]} to={h3b} color="#94a3b8" />
                <AtomSphere position={h3b} radius={0.22} color="#f8fafc" label="H" showLabel={true} hideHtml={isModalOpen} />
                <SimpleBond
                  from={[0.2, -0.35, 0]}
                  to={h3c}
                  color="#94a3b8"
                  opacity={
                    targetSite === "1°"
                      ? Math.max(0, 1 - abstractedHOffset * 1.4)
                      : 1
                  }
                />
                {targetSite === "1°" && abstractedHOffset > 0.35 && (
                  <SimpleBond
                    from={x1Pos}
                    to={h3c}
                    color={halogenColor}
                    opacity={Math.min(1, (abstractedHOffset - 0.35) * 1.8)}
                  />
                )}
                <AtomSphere
                  position={h3c}
                  radius={0.22}
                  color="#f8fafc"
                  label="H"
                  showLabel={targetSite === "1°"}
                  hideHtml={isModalOpen}
                />
              </>
            );
          })()}

          {/* Product C-X bond */}
          {propagationProgress > 0.25 && (
            <SimpleBond
              from={targetSite === "2°" ? [-1.0, 0.35, 0] : [0.2, -0.35, 0]}
              to={propX1Pos}
              color={halogenColor}
              opacity={Math.min(1, (propagationProgress - 0.25) * 1.5)}
            />
          )}
        </group>
      )}

      {/* ─── STAGE 3: ISOBUTANE ((CH3)3CH) ─── */}
      {currentStage === 3 && (
        <group>
          {/* Central 3° Carbon */}
          <AtomSphere
            position={[-1.0, 0, 0]}
            radius={0.44}
            color={targetSite === "3°" ? "#0284c7" : "#334155"}
            emissive={targetSite === "3°" ? "#0284c7" : "#000000"}
            emissiveIntensity={targetSite === "3°" ? 0.2 : 0}
            label={
              targetSite === "3°" && planarity > 0.35 ? "•C" : "C"
            }
            hideHtml={isModalOpen}
          />

          {/* 3 Methyl Carbons (flatten from y = -0.55 to y = 0.0 when 3° radical forms) */}
          {[
            [1.15, 0, 0],
            [-0.58, 0, 1.0],
            [-0.58, 0, -1.0],
          ].map((offset, idx) => {
            const yShift =
              targetSite === "3°"
                ? THREE.MathUtils.lerp(-0.55, 0.0, planarity)
                : -0.55;
            const cPos: [number, number, number] = [
              -1.0 + offset[0],
              yShift,
              offset[2],
            ];
            const isTargetMethyl = targetSite === "1°" && idx === 0;
            return (
              <React.Fragment key={`iso-m-${idx}`}>
                <SimpleBond from={[-1.0, 0, 0]} to={cPos} color="#64748b" />
                <AtomSphere
                  position={cPos}
                  radius={0.36}
                  color={isTargetMethyl ? "#0284c7" : "#475569"}
                  label="CH₃"
                  showLabel={true}
                  hideHtml={isModalOpen}
                />
              </React.Fragment>
            );
          })}

          {/* Single 3° Hydrogen on top (+Y) */}
          {(() => {
            const h3Start: [number, number, number] = [-1.0, 1.05, 0];
            const h3End: [number, number, number] = [
              x1Pos[0] - 0.78,
              x1Pos[1],
              x1Pos[2],
            ];
            const h3Pos: [number, number, number] =
              targetSite === "3°"
                ? [
                    THREE.MathUtils.lerp(h3Start[0], h3End[0], abstractedHOffset),
                    THREE.MathUtils.lerp(h3Start[1], h3End[1], abstractedHOffset),
                    THREE.MathUtils.lerp(h3Start[2], h3End[2], abstractedHOffset),
                  ]
                : h3Start;
            return (
              <>
                <SimpleBond
                  from={[-1.0, 0, 0]}
                  to={h3Pos}
                  color="#94a3b8"
                  opacity={
                    targetSite === "3°"
                      ? Math.max(0, 1 - abstractedHOffset * 1.4)
                      : 1
                  }
                />
                {targetSite === "3°" && abstractedHOffset > 0.35 && (
                  <SimpleBond
                    from={x1Pos}
                    to={h3Pos}
                    color={halogenColor}
                    opacity={Math.min(1, (abstractedHOffset - 0.35) * 1.8)}
                  />
                )}
                <AtomSphere
                  position={h3Pos}
                  radius={0.23}
                  color="#f8fafc"
                  label="H"
                  showLabel={targetSite === "3°"}
                  hideHtml={isModalOpen}
                />
              </>
            );
          })()}

          {/* Product C-X bond */}
          {propagationProgress > 0.25 && (
            <SimpleBond
              from={targetSite === "3°" ? [-1.0, 0, 0] : [0.15, -0.55, 0]}
              to={propX1Pos}
              color={halogenColor}
              opacity={Math.min(1, (propagationProgress - 0.25) * 1.5)}
            />
          )}
        </group>
      )}

      {/* ─── HALOGEN MOLECULE (X2) -> 2 X• RADICALS ─── */}
      <SimpleBond
        from={x1Pos}
        to={x2Pos}
        color={halogenColor}
        opacity={Math.max(0, 1 - initiationProgress * 1.35)}
      />
      <AtomSphere
        position={x1Pos}
        radius={halogenRadius}
        color={halogenColor}
        emissive={
          isRadicalActive && abstractionProgress < 0.35
            ? halogenEmissive
            : "#000000"
        }
        emissiveIntensity={
          isRadicalActive && abstractionProgress < 0.35 ? 0.55 : 0
        }
        label={
          initiationProgress >= 0.8 && abstractionProgress < 0.35
            ? `${halogenSymbol}•`
            : halogenSymbol
        }
        hideHtml={isModalOpen}
      />
      {abstractionProgress <= 0.5 && (
        <AtomSphere
          position={x2Pos}
          radius={halogenRadius}
          color={halogenColor}
          emissive={initiationProgress >= 0.8 ? halogenEmissive : "#000000"}
          emissiveIntensity={initiationProgress >= 0.8 ? 0.55 : 0}
          label={initiationProgress >= 0.8 ? `${halogenSymbol}•` : halogenSymbol}
          hideHtml={isModalOpen}
        />
      )}

      {/* ─── SECOND X2 MOLECULE FOR PROPAGATION STEP 2 ─── */}
      {abstractionProgress > 0.5 && (
        <>
          <SimpleBond
            from={propX1Pos}
            to={propX2Pos}
            color={halogenColor}
            opacity={Math.max(0, 1 - propagationProgress * 1.3)}
          />
          <AtomSphere
            position={propX1Pos}
            radius={halogenRadius}
            color={halogenColor}
            label={halogenSymbol}
            hideHtml={isModalOpen}
          />
          <AtomSphere
            position={propX2Pos}
            radius={halogenRadius}
            color={halogenColor}
            emissive={propagationProgress > 0.6 ? halogenEmissive : "#000000"}
            emissiveIntensity={propagationProgress > 0.6 ? 0.55 : 0}
            label={
              propagationProgress > 0.6 ? `${halogenSymbol}•` : halogenSymbol
            }
            hideHtml={isModalOpen}
          />
        </>
      )}

      {/* Subtle Ground Grid */}
      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -2.0, 0]} />
    </>
  );
}

