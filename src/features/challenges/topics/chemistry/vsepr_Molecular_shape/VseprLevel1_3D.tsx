"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { VSEPR_PAIR_OPTIONS, useVseprLevel1Store } from "./VseprLevel1Store";

// ============================================================================
// Helper: Offline CanvasTexture Atom Symbol / Angle Sprite
// ============================================================================
function AtomSymbolSprite({
  text,
  color = "#ffffff",
  scale = 0.42,
  depthTest = false,
}: {
  text: string;
  color?: string;
  scale?: number;
  depthTest?: boolean;
}) {
  const isWide = text.length > 2;

  const texture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const width = isWide ? 256 : 128;
    const height = 128;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    ctx.font = isWide
      ? "900 58px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
      : "900 76px Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, width / 2, height / 2 + 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [text, color, isWide]);

  if (!texture) return null;

  return (
    <sprite
      scale={[isWide ? scale * 2 : scale, scale, 1]}
      renderOrder={10}
    >
      <spriteMaterial
        map={texture}
        transparent
        toneMapped={false}
        depthTest={depthTest}
        depthWrite={false}
      />
    </sprite>
  );
}

// ============================================================================
// Helper: 3D Bond Cylinder between Origin and Atom Position
// ============================================================================
function BondCylinder({ end }: { end: THREE.Vector3 }) {
  const { pos, quat, len } = useMemo(() => {
    const start = new THREE.Vector3(0, 0, 0);
    const dir = new THREE.Vector3().subVectors(end, start);
    const length = dir.length();
    const mid = dir.clone().multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { pos: mid, quat: q, len: length };
  }, [end]);

  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[0.075, 0.075, len, 18]} />
      <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.35} />
    </mesh>
  );
}

// ============================================================================
// Helper: 3D Colored Bond Angle Arc + Degree Label
// ============================================================================
function BondAngleArc({
  v1,
  v2,
  color,
  angleText,
  arcRadius = 0.86,
}: {
  v1: THREE.Vector3;
  v2: THREE.Vector3;
  color: string;
  angleText?: string;
  arcRadius?: number;
}) {
  const { tubeGeometry, midPos } = useMemo(() => {
    const n1 = v1.clone().normalize();
    const n2 = v2.clone().normalize();
    const points: THREE.Vector3[] = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = new THREE.Vector3()
        .copy(n1)
        .lerp(n2, t)
        .normalize()
        .multiplyScalar(arcRadius);
      points.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geom = new THREE.TubeGeometry(curve, 24, 0.032, 10, false);
    const mid = new THREE.Vector3()
      .copy(n1)
      .lerp(n2, 0.5)
      .normalize()
      .multiplyScalar(arcRadius + 0.36);
    return { tubeGeometry: geom, midPos: mid };
  }, [v1, v2, arcRadius]);

  return (
    <group>
      <mesh geometry={tubeGeometry}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.35}
          roughness={0.25}
        />
      </mesh>
      {angleText && (
        <group position={midPos}>
          <AtomSymbolSprite
            text={angleText}
            color={color}
            scale={0.42}
            depthTest={true}
          />
        </group>
      )}
    </group>
  );
}

// ============================================================================
// Helper: 3D Glowing Lone Pair Lobe
// ============================================================================
function LonePairLobe({ dir }: { dir: THREE.Vector3 }) {
  const { pos, quat } = useMemo(() => {
    const norm = dir.clone().normalize();
    const p = norm.clone().multiplyScalar(0.85);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      norm
    );
    return { pos: p, quat: q };
  }, [dir]);

  return (
    <group position={pos} quaternion={quat}>
      <mesh scale={[0.52, 0.85, 0.52]}>
        <sphereGeometry args={[0.62, 24, 24]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#d97706"
          emissiveIntensity={0.35}
          transparent
          opacity={0.55}
          roughness={0.2}
        />
      </mesh>
      {/* Two electron dots inside the lone pair lobe */}
      <mesh position={[-0.12, 0.16, 0]}>
        <sphereGeometry args={[0.075, 14, 14]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={0.8}
        />
      </mesh>
      <mesh position={[0.12, 0.16, 0]}>
        <sphereGeometry args={[0.075, 14, 14]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={0.8}
        />
      </mesh>
    </group>
  );
}

// ============================================================================
// Main 3D Scene
// ============================================================================
export default function VseprLevel1_3D({
  isModalOpen = false,
}: {
  isModalOpen?: boolean;
}) {
  const currentStage = useVseprLevel1Store((s) => s.currentStage);
  const selectedPairs = useVseprLevel1Store((s) => s.selectedPairs);
  const simProgress = useVseprLevel1Store((s) => s.simProgress);
  const reactionSuccess = useVseprLevel1Store((s) => s.reactionSuccess);
  const isSimulating = useVseprLevel1Store((s) => s.isSimulating);
  const isGameOver = useVseprLevel1Store((s) => s.isGameOver);
  const tickSimulation = useVseprLevel1Store((s) => s.tickSimulation);

  const moleculeRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    tickSimulation(Math.min(delta, 0.05));
    if (moleculeRef.current && !isModalOpen) {
      moleculeRef.current.rotation.y += delta * (isSimulating ? 1.35 : 0.32);
    }
  });

  const showRedStallFlash =
    !reactionSuccess && simProgress >= 0.35 && (isSimulating || isGameOver);
  const showGreenWinGlow = simProgress >= 0.65 && reactionSuccess;

  // Compute 3D bond & lone pair vectors based on selected BP + LP
  const { bonds, lonePairs } = useMemo(() => {
    const R = 1.48;
    if (selectedPairs === "bp3_lp0") {
      // Trigonal Planar (120 deg in XZ plane)
      return {
        bonds: [0, 1, 2].map((i) => {
          const a = (i * 2 * Math.PI) / 3;
          return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R);
        }),
        lonePairs: [] as THREE.Vector3[],
      };
    }
    if (selectedPairs === "bp4_lp0") {
      // Tetrahedral (109.5 deg)
      return {
        bonds: [
          new THREE.Vector3(0, R, 0),
          new THREE.Vector3(Math.sqrt(8 / 9) * R, -R / 3, 0),
          new THREE.Vector3(
            -Math.sqrt(2 / 9) * R,
            -R / 3,
            Math.sqrt(2 / 3) * R
          ),
          new THREE.Vector3(
            -Math.sqrt(2 / 9) * R,
            -R / 3,
            -Math.sqrt(2 / 3) * R
          ),
        ],
        lonePairs: [] as THREE.Vector3[],
      };
    }
    if (selectedPairs === "bp2_lp2") {
      // Bent (104.5 deg) + 2 Lone Pairs
      const half = THREE.MathUtils.degToRad(52.25);
      return {
        bonds: [
          new THREE.Vector3(Math.sin(half) * R, -Math.cos(half) * R, 0),
          new THREE.Vector3(-Math.sin(half) * R, -Math.cos(half) * R, 0),
        ],
        lonePairs: [
          new THREE.Vector3(0, 0.72, 0.7),
          new THREE.Vector3(0, 0.72, -0.7),
        ],
      };
    }
    // bp3_lp1 (NH3 Trigonal Pyramidal, 107 deg compressed by top LP)
    const tilt = THREE.MathUtils.degToRad(111.5);
    const yDown = Math.cos(tilt) * R;
    const rHoriz = Math.sin(tilt) * R;
    return {
      bonds: [0, 1, 2].map((i) => {
        const a = (i * 2 * Math.PI) / 3;
        return new THREE.Vector3(Math.cos(a) * rHoriz, yDown, Math.sin(a) * rHoriz);
      }),
      lonePairs: [new THREE.Vector3(0, 1, 0)],
    };
  }, [selectedPairs]);

  const pairMeta =
    VSEPR_PAIR_OPTIONS.find((p) => p.id === selectedPairs) ??
    VSEPR_PAIR_OPTIONS[2];

  const primaryArcColor =
    selectedPairs === "bp4_lp0"
      ? "#0284c7"
      : selectedPairs === "bp3_lp1"
        ? "#059669"
        : selectedPairs === "bp3_lp0"
          ? "#7c3aed"
          : "#e11d48";

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 1.0, 6.8]} fov={45} />
      <OrbitControls
        enablePan={false}
        enableRotate={!isModalOpen}
        enableZoom={!isModalOpen}
        minDistance={4.0}
        maxDistance={10.0}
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

      {/* Subtle Emerald Glow on Verified Molecule */}
      {showGreenWinGlow && (
        <group position={[0, 0.1, 0]}>
          <pointLight color="#10b981" intensity={2.0} distance={8} />
          <mesh>
            <sphereGeometry args={[2.1, 24, 24]} />
            <meshBasicMaterial
              color="#10b981"
              transparent
              opacity={0.07}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* 3D Molecular Builder Assembly */}
      <group ref={moleculeRef} position={[0, -0.15, 0]}>
        {/* Central Atom (Carbon C in Stage 1, Nitrogen N in Stage 2) */}
        <mesh castShadow>
          <sphereGeometry args={[0.46, 32, 32]} />
          <meshStandardMaterial
            color={currentStage === 1 ? "#334155" : "#0284c7"}
            roughness={0.22}
            metalness={0.2}
          />
        </mesh>
        {!isModalOpen && (
          <AtomSymbolSprite
            text={currentStage === 1 ? "C" : "N"}
            color="#ffffff"
            scale={0.48}
          />
        )}

        {/* Bonded Hydrogen Atoms & Bonds */}
        {bonds.map((b, idx) => (
          <group key={idx}>
            <BondCylinder end={b} />
            <group position={b}>
              <mesh castShadow>
                <sphereGeometry args={[0.34, 24, 24]} />
                <meshStandardMaterial
                  color="#f1f5f9"
                  roughness={0.25}
                  metalness={0.1}
                />
              </mesh>
              {!isModalOpen && (
                <AtomSymbolSprite text="H" color="#0f172a" scale={0.38} />
              )}
            </group>
          </group>
        ))}

        {/* Colored Bond Angle Arc (single arc since all H-X-H angles are equal) */}
        {bonds.length >= 2 && (
          <BondAngleArc
            v1={bonds[0]}
            v2={bonds[1]}
            color={primaryArcColor}
            angleText={!isModalOpen ? pairMeta.angle : undefined}
          />
        )}

        {/* Lone Pair Lobes */}
        {lonePairs.map((lp, idx) => (
          <LonePairLobe key={idx} dir={lp} />
        ))}
      </group>

      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -1.75, 0]} />
    </>
  );
}
