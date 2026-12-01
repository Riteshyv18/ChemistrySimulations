"use client";

import React, { useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import DualNature3D from "./DualNature3D";
import {
  useDualNatureStore,
  DUAL_NATURE_STAGES,
} from "./DualNatureStore";

export interface DualNatureLevel1GamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

export default function DualNatureLevel1GamePage({
  onExit,
}: DualNatureLevel1GamePageProps) {
  const [screen, setScreen] = useState<"mission" | "instructions" | "lab">(
    "mission"
  );

  // Zustand Store
  const currentStage = useDualNatureStore((s) => s.currentStage);
  const selectedParticle = useDualNatureStore((s) => s.selectedParticle);
  const selectedCondition = useDualNatureStore((s) => s.selectedCondition);
  const isSimulating = useDualNatureStore((s) => s.isSimulating);
  const isWon = useDualNatureStore((s) => s.isWon);
  const isGameOver = useDualNatureStore((s) => s.isGameOver);
  const failureReason = useDualNatureStore((s) => s.failureReason);
  const showResultModal = useDualNatureStore((s) => s.showResultModal);

  const setSelectedParticle = useDualNatureStore((s) => s.setSelectedParticle);
  const setSelectedCondition = useDualNatureStore(
    (s) => s.setSelectedCondition
  );
  const launchWave = useDualNatureStore((s) => s.launchWave);
  const resetSimulation = useDualNatureStore((s) => s.resetSimulation);
  const nextStage = useDualNatureStore((s) => s.nextStage);
  const restartAll = useDualNatureStore((s) => s.restartAll);

  const stage = DUAL_NATURE_STAGES[currentStage] || DUAL_NATURE_STAGES[1];

  const [showExplanation, setShowExplanation] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<
    "particle" | "condition" | null
  >(null);

  const handleExit = () => {
    if (onExit) {
      onExit();
    } else {
      exitSimulation();
    }
  };

  const selectedParticleLabel =
    stage.particleOptions.find((p) => p.id === selectedParticle)?.label ??
    stage.particleOptions[0].label;

  const selectedConditionLabel =
    stage.conditionOptions.find((c) => c.id === selectedCondition)?.label ??
    stage.conditionOptions[0].label;

  return (
    <div className="w-full h-full h-[100dvh] bg-[#F8FAFC] text-slate-800 relative overflow-hidden select-none font-sans flex flex-col rounded-3xl sm:rounded-[32px]">
      {/* ══════════════════════════════════════════════════════════════════
          SCREEN 1: MISSION SCREEN
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "mission" && (
        <div className="absolute inset-0 z-50 flex flex-col justify-between p-3 sm:p-4 bg-white/98 backdrop-blur-md overflow-y-auto rounded-3xl sm:rounded-[32px]">
          <div className="w-full flex items-center justify-between z-10 shrink-0">
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer"
              title="Exit Simulation"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>EXIT</span>
            </button>
          </div>

          <div className="max-w-2xl mx-auto my-auto text-center space-y-3 sm:space-y-4 z-10 px-2 sm:px-4 py-2 animate-in fade-in duration-200">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1E293B] tracking-tight leading-snug">
              <span className="text-[#2563EB]">MISSION:</span> Pick the right particle, accelerating condition, and standing-wave shell to master de Broglie matter-waves!
            </h1>

            <div className="pt-2 sm:pt-4">
              <button
                type="button"
                onClick={() => setScreen("instructions")}
                className="px-6 sm:px-8 py-2 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 mx-auto cursor-pointer transition-all transform hover:scale-105 active:scale-95"
              >
                <span>NEXT</span>
                <ChevronRight className="w-4 h-4 text-sky-200" />
              </button>
            </div>
          </div>

          <div className="h-2 shrink-0" />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          SCREEN 2: INSTRUCTIONS SCREEN (3 CARDS HORIZONTAL GRID)
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "instructions" && (
        <div className="absolute inset-0 z-50 flex flex-col justify-between p-3 sm:p-4 bg-white/98 backdrop-blur-md overflow-y-auto rounded-3xl sm:rounded-[32px]">
          <div className="w-full flex items-center justify-between z-10 shrink-0">
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer"
              title="Exit Simulation"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>EXIT</span>
            </button>
          </div>

          <div className="max-w-4xl mx-auto my-auto flex flex-col justify-between z-10 px-2 sm:px-4 py-1 animate-in fade-in duration-200 w-full flex-1">
            <div className="text-center pt-1 pb-2.5">
              <h2 className="text-[#1E293B] text-base sm:text-lg font-black tracking-wide uppercase">
                INSTRUCTIONS TO PLAY
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 w-full mx-auto my-auto">
              {/* Card 1: Read the Target Pill */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      1
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Read the Top Target
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Check the <strong>Target</strong> pill at the top to see what wavelength, ratio, or Bohr orbit you need to match.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center">
                  <div className="px-2.5 py-1 rounded-full bg-white border border-slate-200 shadow-xs font-mono text-[10px] flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded-full border border-sky-200/80">
                      Target:
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Longest λ at Same v
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Check Formula & Pick Options */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      2
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Use Formula &amp; Select
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Use the <strong>formula pill</strong> on the bottom-left as a guide, then pick the matching <strong>Particle</strong> or <strong>Ratio / Shell</strong>.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold">
                  <span className="px-2 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 whitespace-nowrap">
                    λ = h / mv
                  </span>
                  <span className="px-2 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-800 flex items-center gap-1 whitespace-nowrap">
                    <span>Proton (p⁺)</span>
                    <ChevronUp className="w-3 h-3 text-violet-500" />
                  </span>
                </div>
              </div>

              {/* Card 3: Launch 3D Matter-Wave */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      3
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Launch Matter-Wave
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Press <strong>LAUNCH</strong> to watch the 3D wave beam or standing orbit form live!
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2 mt-2.5 flex items-center justify-center">
                  <span className="px-4 py-1 rounded-full bg-[#059669] text-white font-mono font-bold text-[10px] tracking-wider flex items-center gap-1">
                    <Play className="w-3 h-3 fill-white" />
                    <span>LAUNCH</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 pb-1 flex items-center justify-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setScreen("mission")}
                className="px-6 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              >
                <ChevronLeft className="w-4 h-4 text-slate-400" />
                <span>BACK</span>
              </button>

              <button
                type="button"
                onClick={() => setScreen("lab")}
                className="px-8 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 cursor-pointer transition-all transform hover:scale-105 active:scale-95"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>PLAY</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          SCREEN 3: INTERACTIVE 3D LAB GAMEPLAY
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "lab" && (
        <div className="w-full h-full relative z-10 overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0] rounded-3xl sm:rounded-[32px]">
          <div className="absolute inset-0 w-full h-full z-0">
            <Canvas
              shadows
              gl={{ antialias: true, alpha: true }}
              className="w-full h-full"
            >
              <DualNature3D
                isModalOpen={showExplanation || showResultModal}
              />
            </Canvas>
          </div>

          {/* Floating Top Header Bar */}
          <div className="absolute top-0 left-0 right-0 p-3 sm:p-4 z-20 flex items-center justify-between pointer-events-none">
            <button
              type="button"
              onClick={handleExit}
              className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>EXIT</span>
            </button>

            {/* Single-Line Central Target HUD */}
            <div className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-sm font-mono text-[11px] select-none pointer-events-none flex items-center gap-2 whitespace-nowrap">
              <span className="font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200/80">
                Target:
              </span>
              <span className="text-emerald-700 font-bold">
                {stage.targetSummary}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setOpenDropdown(null);
                setShowExplanation(true);
              }}
              className="pointer-events-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition active:scale-95 shadow-md shadow-sky-600/25 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>EXPLANATION</span>
            </button>
          </div>

          {/* Floating Bottom Control Dock */}
          <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 z-30 flex items-center justify-center pointer-events-none">
            <div className="pointer-events-auto py-2 px-3.5 sm:px-5 rounded-full bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-lg flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5 sm:gap-3">
              {/* Formula Pill (Left side of bottom dock) */}
              <span className="px-3 py-1.5 rounded-full bg-sky-50 border border-sky-200 font-mono text-[11px] font-bold text-sky-800 whitespace-nowrap">
                {stage.formulaLabel}
              </span>

              {/* Particle Upward Dropdown (Stages 1 & 3, Violet) */}
              {stage.requiresParticleChoice && (
                <div className="relative">
                  {openDropdown === "particle" && !isSimulating && (
                    <div className="absolute bottom-full left-0 w-48 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-violet-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {stage.particleOptions.map((opt) => {
                        const isSelected = selectedParticle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedParticle(opt.id);
                              setOpenDropdown(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? "bg-violet-50 text-violet-700 border border-violet-200"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-violet-600" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isSimulating}
                    onClick={() =>
                      setOpenDropdown((v) =>
                        v === "particle" ? null : "particle"
                      )
                    }
                    className="px-3 py-1.5 rounded-full bg-violet-50 hover:bg-violet-100 border border-violet-200 font-mono text-[11px] font-bold text-violet-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span>{selectedParticleLabel}</span>
                    {openDropdown === "particle" ? (
                      <ChevronDown className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                    )}
                  </button>
                </div>
              )}

              {/* Condition / Shell Upward Dropdown (Stages 2 & 3, Amber) */}
              {stage.requiresConditionChoice && (
                <div className="relative">
                  {openDropdown === "condition" && !isSimulating && (
                    <div className="absolute bottom-full left-0 w-52 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-amber-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {stage.conditionOptions.map((opt) => {
                        const isSelected = selectedCondition === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedCondition(opt.id);
                              setOpenDropdown(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? "bg-amber-50 text-amber-800 border border-amber-200"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isSimulating}
                    onClick={() =>
                      setOpenDropdown((v) =>
                        v === "condition" ? null : "condition"
                      )
                    }
                    className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 font-mono text-[11px] font-bold text-amber-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span>{selectedConditionLabel}</span>
                    {openDropdown === "condition" ? (
                      <ChevronDown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                  </button>
                </div>
              )}

              {/* Green LAUNCH Action Button */}
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => {
                  setOpenDropdown(null);
                  launchWave();
                }}
                className="px-5 py-1.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white font-mono font-black text-xs uppercase tracking-wider shadow-md shadow-emerald-600/25 flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>LAUNCH</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 1: EXPLANATION MODAL (Beginner-Friendly Short Handbook)
          ══════════════════════════════════════════════════════════════════ */}
      {showExplanation && (
        <div className="absolute inset-0 z-[120] bg-white/98 backdrop-blur-md flex flex-col justify-between overflow-hidden animate-in fade-in duration-200 rounded-3xl sm:rounded-[32px]">
          <div className="flex items-center justify-between p-4 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Dual Nature of Matter — de Broglie Equations
                </h2>
                <p className="text-xs text-slate-500 font-bold tracking-wider uppercase font-mono">
                  Atomic Structure • Matter-Waves
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowExplanation(false)}
              className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-4 text-slate-700 text-xs sm:text-sm leading-relaxed w-full">
            {/* Section 1: Big Idea & Key Formulas */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                1. What is Matter-Wave Duality?
              </h3>
              <p className="text-slate-600">
                Louis de Broglie showed that every moving particle behaves like a wave with wavelength{" "}
                <span className="font-mono font-bold text-slate-900">λ = h / p</span>. Depending on what is kept constant in a problem, we use three forms:
              </p>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  <strong className="text-slate-900">Same Speed (v):</strong>{" "}
                  <span className="font-mono font-bold text-sky-700">λ = h / mv</span> →{" "}
                  <span className="font-mono font-bold">λ ∝ 1 / m</span>. Lighter particles have a <strong>much longer</strong> wavelength!
                </li>
                <li>
                  <strong className="text-slate-900">Same Kinetic Energy (KE):</strong>{" "}
                  <span className="font-mono font-bold text-sky-700">λ = h / √(2m·KE)</span> →{" "}
                  <span className="font-mono font-bold">λ ∝ 1 / √m</span>.
                </li>
                <li>
                  <strong className="text-slate-900">Same Accelerating Voltage (V):</strong>{" "}
                  Since <span className="font-mono">KE = qV</span>,{" "}
                  <span className="font-mono font-bold text-sky-700">λ = h / √(2mqV)</span> →{" "}
                  <span className="font-mono font-bold">λ ∝ 1 / √(m · q)</span>.
                </li>
              </ul>
            </div>

            {/* Section 2: Particle Cheat Sheet */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                2. Particle Cheat Sheet (Mass &amp; Charge)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-950">
                  <div className="font-black text-sky-700">Electron (e⁻)</div>
                  <div>Mass: mₚ / 1836 (Lightest)</div>
                  <div>Charge: -1e</div>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-950">
                  <div className="font-black text-rose-700">Proton (p⁺)</div>
                  <div>Mass: 1 mₚ</div>
                  <div>Charge: +1e</div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
                  <div className="font-black text-amber-700">α-Particle (He²⁺)</div>
                  <div>Mass: 4 mₚ (Heaviest)</div>
                  <div>Charge: +2e</div>
                </div>
              </div>
              <p className="text-slate-600 text-xs">
                <strong>Stage 1 Tip:</strong> Because <strong>e⁻</strong> is ~1836× lighter than a proton, at equal speed <em>v</em> its matter-wave is ~1836× longer!
              </p>
            </div>

            {/* Section 3: Step-by-Step Ratio Derivation */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                3. Stage 2 Trick: Proton (p⁺) vs α-Particle (He²⁺) at Same V
              </h3>
              <p className="text-slate-600">
                When accelerated through the same voltage <em>V</em>, both <strong>mass (4×)</strong> and <strong>charge (2×)</strong> change for an α-particle:
              </p>
              <div className="font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-bold text-center space-y-1">
                <div>λₚ / λα = √(mα · qα) / √(mₚ · qₚ)</div>
                <div className="text-emerald-700">= √(4 × 2) / √(1 × 1) = √8 = 2√2 : 1</div>
              </div>
              <p className="text-slate-600 text-xs">
                <strong>Common Mistake:</strong> Forgetting the 2× charge gives 2:1, and forgetting the square root gives 4:1 — both are wrong!
              </p>
            </div>

            {/* Section 4: Bohr Standing Waves */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                4. Stage 3: Bohr Standing Wave (2πr = nλ)
              </h3>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  An <strong>electron (e⁻)</strong> orbiting a nucleus only stays stable if its wave wraps around the circumference{" "}
                  <span className="font-mono font-bold">2πr</span> an exact integer number of times:{" "}
                  <span className="font-mono font-bold text-sky-700">2πr = nλ</span>.
                </li>
                <li>
                  For the <strong>3rd orbit</strong>, you need <strong>n = 3 full wavelengths</strong> so the wave ends meet smoothly (constructive interference). Wrong <em>n</em> or a proton breaks the loop!
                </li>
              </ul>
            </div>

            {/* Section 5: How to Play & Win */}
            <div className="space-y-2">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                5. How to Play &amp; Win Every Stage
              </h3>
              <div className="space-y-1.5 font-mono text-[11px] sm:text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <strong className="text-slate-900 font-sans">Stage 1 (Longest λ at Same v):</strong>{" "}
                  Select <strong>Electron (e⁻)</strong> → Click <strong>LAUNCH</strong>
                </div>
                <div>
                  <strong className="text-slate-900 font-sans">Stage 2 (λ Ratio for p⁺ &amp; α):</strong>{" "}
                  Select <strong>λₚ : λα = 2√2 : 1</strong> → Click <strong>LAUNCH</strong>
                </div>
                <div>
                  <strong className="text-slate-900 font-sans">Stage 3 (3rd Orbit Standing Wave):</strong>{" "}
                  Select <strong>Electron (e⁻)</strong> + <strong>n = 3 (3 Waves)</strong> → Click <strong>LAUNCH</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 border-t border-slate-200 bg-white flex items-center justify-center shrink-0">
            <button
              type="button"
              onClick={() => setShowExplanation(false)}
              className="px-8 py-2.5 rounded-full font-black text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer transform hover:scale-105 active:scale-95"
            >
              RESUME CHALLENGE
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 2: VICTORY MODAL (Replay + Next Level / Restart)
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "lab" && !showExplanation && showResultModal && isWon && (
        <div className="pointer-events-auto bg-slate-900/60 backdrop-blur-xs fixed inset-0 flex items-center justify-center p-4 z-[110] animate-in fade-in zoom-in-95 duration-200 rounded-3xl sm:rounded-[32px]">
          <div className="bg-white rounded-2xl p-4 text-center max-w-xs w-full shadow-2xl border border-emerald-300">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
              <CheckCircle2 className="w-5 h-5" />
            </div>

            <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
              STAGE {currentStage} COMPLETE
            </span>

            <h3 className="text-sm font-black text-slate-800 mt-1.5 mb-1">
              Matter-Wave Verified!
            </h3>

            <p className="text-[11px] text-slate-600 mb-2.5 leading-snug font-medium">
              {stage.successSummary}
            </p>

            <div className="w-full p-2 rounded-xl bg-slate-50 border border-slate-200 text-left font-mono text-[10px] mb-3 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Formula:</span>
                <span className="font-bold text-emerald-600">
                  {stage.formulaLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Result:</span>
                <span className="font-bold text-sky-700">
                  {stage.targetSummary}
                </span>
              </div>
            </div>

            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={resetSimulation}
                className="flex-1 py-2 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-extrabold text-xs transition-all cursor-pointer flex items-center justify-center gap-1 active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>

              <button
                type="button"
                onClick={currentStage < 3 ? nextStage : restartAll}
                className="flex-1 py-2 px-3 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/20 transition-all cursor-pointer active:scale-95 flex items-center justify-center"
              >
                {currentStage < 3 ? "Next Level" : "Restart"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 3: FAILURE MODAL (Retry + Explanation)
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "lab" && !showExplanation && showResultModal && isGameOver && (
        <div className="pointer-events-auto bg-slate-900/60 backdrop-blur-xs fixed inset-0 flex items-center justify-center p-4 z-[110] animate-in fade-in zoom-in-95 duration-200 rounded-3xl sm:rounded-[32px]">
          <div className="bg-white rounded-2xl p-4 text-center max-w-xs w-full shadow-2xl border border-rose-300">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
              <XCircle className="w-5 h-5" />
            </div>

            <span className="text-[10px] font-mono font-bold text-rose-700 uppercase tracking-widest px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200">
              STAGE {currentStage} • CHECK FORMULA
            </span>

            <h3 className="text-sm font-black text-slate-800 mt-1.5 mb-1">
              Target Not Achieved!
            </h3>

            <p className="text-[11px] text-slate-600 mb-3 leading-snug font-medium">
              {failureReason}
            </p>

            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={resetSimulation}
                className="flex-1 py-2 px-3 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-all cursor-pointer flex items-center justify-center gap-1 active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>

              <button
                type="button"
                onClick={() => setShowExplanation(true)}
                className="flex-1 py-2 px-3 rounded-xl border border-sky-300 text-sky-700 font-extrabold text-xs hover:bg-sky-50 transition-all cursor-pointer flex items-center justify-center gap-1 active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Explanation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
