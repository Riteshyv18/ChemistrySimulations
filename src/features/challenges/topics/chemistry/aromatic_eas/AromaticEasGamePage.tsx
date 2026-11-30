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
  X,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import AromaticEas3D from "./AromaticEas3D";
import {
  useAromaticEasStore,
  AROMATIC_STAGES,
  EAS_REAGENT_OPTIONS,
  POSITION_OPTIONS,
} from "./AromaticEasStore";

export interface AromaticEasGamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

export default function AromaticEasGamePage({
  onExit,
}: AromaticEasGamePageProps) {
  const [screen, setScreen] = useState<"mission" | "instructions" | "lab">(
    "mission"
  );

  // Zustand Store
  const currentStage = useAromaticEasStore((s) => s.currentStage);
  const selectedReagent = useAromaticEasStore((s) => s.selectedReagent);
  const selectedPosition = useAromaticEasStore((s) => s.selectedPosition);
  const isSimulating = useAromaticEasStore((s) => s.isSimulating);
  const isWon = useAromaticEasStore((s) => s.isWon);
  const isGameOver = useAromaticEasStore((s) => s.isGameOver);
  const failureReason = useAromaticEasStore((s) => s.failureReason);
  const showResultModal = useAromaticEasStore((s) => s.showResultModal);

  const setSelectedReagent = useAromaticEasStore((s) => s.setSelectedReagent);
  const setSelectedPosition = useAromaticEasStore(
    (s) => s.setSelectedPosition
  );
  const react = useAromaticEasStore((s) => s.react);
  const resetSimulation = useAromaticEasStore((s) => s.resetSimulation);
  const nextStage = useAromaticEasStore((s) => s.nextStage);
  const restartAll = useAromaticEasStore((s) => s.restartAll);

  const stage = AROMATIC_STAGES[currentStage] || AROMATIC_STAGES[1];

  const [showExplanation, setShowExplanation] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<
    "reagent" | "position" | null
  >(null);

  const handleExit = () => {
    if (onExit) {
      onExit();
    } else {
      exitSimulation();
    }
  };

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
              <span className="text-[#2563EB]">MISSION:</span> Pick the right electrophile and ring position (Ortho/Para vs. Meta) to synthesize the target aromatic product!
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
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          SCREEN 2: INSTRUCTIONS SCREEN (3 CARDS LANDSCAPE GRID)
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

          <div className="max-w-4xl mx-auto my-auto flex flex-col justify-between z-10 px-2 sm:px-3 py-1 w-full animate-in fade-in duration-200 flex-1">
            <div className="text-center pt-0.5 pb-2">
              <h2 className="text-[#1E293B] text-sm sm:text-base md:text-lg font-black tracking-wide uppercase">
                INSTRUCTIONS TO PLAY
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 landscape:grid-cols-3 gap-2.5 sm:gap-3.5 w-full mx-auto my-auto items-stretch">
              {/* Card 1 */}
              <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-3.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      1
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Choose Reagent
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Pick HNO₃/H₂SO₄, Cl₂/FeCl₃, or CH₃Cl/AlCl₃ to generate the electrophile.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/aromatic_step1_reagent.svg"
                    alt="Reagent selection"
                    className="max-h-full max-w-full object-contain pointer-events-none select-none"
                  />
                </div>
              </div>

              {/* Card 2 */}
              <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-3.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      2
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Pick Ring Site
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    In Stages 2 &amp; 3, choose Ortho/Para or Meta based on the ring substituent.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/aromatic_step2_site.svg"
                    alt="Ring site selection"
                    className="max-h-full max-w-full object-contain pointer-events-none select-none"
                  />
                </div>
              </div>

              {/* Card 3 */}
              <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-3.5 shadow-md border border-slate-200 flex flex-col justify-between transition-all hover:shadow-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                      3
                    </div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 leading-tight">
                      Click React
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Press REACT to watch the σ-complex form, H⁺ eject, and aromaticity restore!
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/aromatic_step3_eas.svg"
                    alt="Electrophilic aromatic substitution"
                    className="max-h-full max-w-full object-contain pointer-events-none select-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 pb-0.5 flex items-center justify-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setScreen("mission")}
                className="px-5 sm:px-6 py-1.5 rounded-full font-bold text-xs uppercase tracking-wider bg-slate-900 hover:bg-slate-800 text-white shadow-md flex items-center gap-1 cursor-pointer transition-all active:scale-95"
              >
                <ChevronLeft className="w-3.5 h-3.5 text-white" />
                <span>BACK</span>
              </button>

              <button
                type="button"
                onClick={() => setScreen("lab")}
                className="px-6 sm:px-8 py-1.5 rounded-full font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-1.5 cursor-pointer transition-all transform hover:scale-105 active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>PLAY</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          SCREEN 3: INTERACTIVE LAB GAMEPLAY
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "lab" && (
        <div className="w-full h-full relative z-10 overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0] rounded-3xl sm:rounded-[32px]">
          <div className="absolute inset-0 w-full h-full z-0">
            <Canvas
              shadows
              gl={{ antialias: true, alpha: true }}
              className="w-full h-full"
            >
              <AromaticEas3D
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
                STAGE {currentStage}/3
              </span>
              <span className="font-bold text-slate-800">
                {stage.substrateName}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-600">
                Target:{" "}
                <span className="font-bold text-emerald-700">
                  {stage.targetProductFormula}
                </span>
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
              {/* Reagent Upward Dropdown (Violet) */}
              <div className="relative">
                {openDropdown === "reagent" && !isSimulating && (
                  <div className="absolute bottom-full left-0 w-44 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-violet-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                    {EAS_REAGENT_OPTIONS.map((opt) => {
                      const isSelected = selectedReagent === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedReagent(opt.id);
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
                      v === "reagent" ? null : "reagent"
                    )
                  }
                  className="px-3 py-1.5 rounded-full bg-violet-50 hover:bg-violet-100 border border-violet-200 font-mono text-[11px] font-bold text-violet-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <span>
                    {
                      EAS_REAGENT_OPTIONS.find((r) => r.id === selectedReagent)
                        ?.label
                    }
                  </span>
                  {openDropdown === "reagent" ? (
                    <ChevronDown className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  )}
                </button>
              </div>

              {/* Ring Position Upward Dropdown (Stages 2 & 3, Amber) */}
              {stage.requiresPositionChoice && (
                <div className="relative">
                  {openDropdown === "position" && !isSimulating && (
                    <div className="absolute bottom-full left-0 w-40 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-amber-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {POSITION_OPTIONS.map((opt) => {
                        const isSelected = selectedPosition === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedPosition(opt.id);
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
                        v === "position" ? null : "position"
                      )
                    }
                    className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 font-mono text-[11px] font-bold text-amber-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span>
                      {
                        POSITION_OPTIONS.find((p) => p.id === selectedPosition)
                          ?.label
                      }
                    </span>
                    {openDropdown === "position" ? (
                      <ChevronDown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    )}
                  </button>
                </div>
              )}

              {/* REACT Action Button (Emerald) */}
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => {
                  setOpenDropdown(null);
                  react();
                }}
                className={`shrink-0 flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full font-mono text-xs font-bold tracking-wider transition-all duration-200 shadow-sm ${
                  isSimulating
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25 active:scale-95 cursor-pointer"
                }`}
              >
                <Play
                  className={`w-3.5 h-3.5 fill-current ${
                    isSimulating ? "animate-pulse" : ""
                  }`}
                />
                <span>{isSimulating ? "REACTING..." : "REACT"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 1: EXPLANATION MODAL (Beginner-Friendly Short Book)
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
                  {stage.mathDerivation.title}
                </h2>
                <p className="text-xs text-slate-500 font-bold tracking-wider uppercase font-mono">
                  Module 10 • Aromatic Hydrocarbons &amp; EAS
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
            {/* Section 1: 3-Step Mechanism */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                1. How EAS Works (3 Simple Steps)
              </h3>
              <ol className="space-y-1.5 text-slate-600 list-decimal pl-5">
                <li>
                  <strong className="text-slate-900">Step 1 — Make the Attacker (E⁺):</strong>{" "}
                  Reagent + Catalyst splits to form a positive ion:{" "}
                  <span className="font-mono font-bold text-slate-800">NO₂⁺</span> (from HNO₃/H₂SO₄),{" "}
                  <span className="font-mono font-bold text-slate-800">Cl⁺</span> (from Cl₂/FeCl₃), or{" "}
                  <span className="font-mono font-bold text-slate-800">CH₃⁺</span> (from CH₃Cl/AlCl₃).
                </li>
                <li>
                  <strong className="text-slate-900">Step 2 — Attack Ring (σ-Complex):</strong>{" "}
                  <span className="font-mono font-bold">E⁺</span> bonds to a ring carbon, briefly breaking one double bond.
                </li>
                <li>
                  <strong className="text-slate-900">Step 3 — Kick Out H⁺:</strong>{" "}
                  <span className="font-mono font-bold">H⁺</span> leaves so the ring restores its{" "}
                  <strong>3 double bonds (6π aromaticity)</strong>. <em>(Substitution keeps the ring stable; addition would break it!)</em>
                </li>
              </ol>
            </div>

            {/* Section 2: Ring Positions (C1, o, m, p) */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                2. Ring Positions: C₁, Ortho (o), Meta (m), Para (p)
              </h3>
              <ul className="space-y-1 text-slate-600 list-disc pl-5">
                <li>
                  <strong className="text-slate-900">C₁ (Reference Carbon):</strong>{" "}
                  Top carbon already holding the group (–CH₃ or –NO₂). It has no H, so it cannot be attacked.
                </li>
                <li>
                  <strong className="text-slate-900">Ortho (o) — Positions 2 &amp; 6:</strong>{" "}
                  Immediate neighbors right next to C₁.
                </li>
                <li>
                  <strong className="text-slate-900">Meta (m) — Positions 3 &amp; 5:</strong>{" "}
                  One carbon away from C₁ (middle sides).
                </li>
                <li>
                  <strong className="text-slate-900">Para (p) — Position 4:</strong>{" "}
                  Directly opposite C₁ (at the bottom).
                </li>
              </ul>
            </div>

            {/* Section 3: Directing Rules Cheat Sheet */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                3. Directing Rules (Who Goes Where?)
              </h3>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  <strong className="text-emerald-700">Ortho / Para Directors (+I / +M):</strong>{" "}
                  <span className="font-mono font-bold">–CH₃, –OH, –OCH₃, –NH₂</span>{" "}
                  push electrons into the ring → make <strong>o &amp; p</strong> electron-rich{" "}
                  <em>(Para is usually major due to less crowding).</em>
                </li>
                <li>
                  <strong className="text-amber-700">Meta Directors (–M Deactivators):</strong>{" "}
                  <span className="font-mono font-bold">–NO₂, –CHO, –COOH, –CN</span>{" "}
                  pull electrons out of o &amp; p → force E⁺ to attack <strong>Meta (m)</strong>.
                </li>
                <li>
                  <strong className="text-rose-600">Important Exception:</strong>{" "}
                  –NO₂ deactivates the ring so strongly that{" "}
                  <strong>Friedel–Crafts (CH₃Cl / AlCl₃) FAILS</strong> on Nitrobenzene!
                </li>
              </ul>
            </div>

            {/* Section 4: Stage Handbook Summary */}
            <div className="space-y-2">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                4. Quick Stage Guide
              </h3>
              <div className="space-y-1.5 font-mono text-[11px] sm:text-xs text-slate-700">
                <div>
                  <strong className="text-slate-900 font-sans">Stage 1 (Benzene):</strong>{" "}
                  C₆H₆ + <strong>HNO₃ / H₂SO₄</strong> ⟶ C₆H₅–NO₂{" "}
                  <span className="text-slate-500 font-sans">(all 6 C equal)</span>
                </div>
                <div>
                  <strong className="text-slate-900 font-sans">Stage 2 (Toluene):</strong>{" "}
                  C₆H₅–CH₃ + <strong>HNO₃ / H₂SO₄</strong> (<strong>Ortho / Para</strong>) ⟶ p-O₂N–C₆H₄–CH₃
                </div>
                <div>
                  <strong className="text-slate-900 font-sans">Stage 3 (Nitrobenzene):</strong>{" "}
                  C₆H₅–NO₂ + <strong>Cl₂ / FeCl₃</strong> (<strong>Meta</strong>) ⟶ m-Cl–C₆H₄–NO₂
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar: RESUME CHALLENGE Button */}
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
          MODAL 2: VICTORY MODAL (Compact, Replay + Next Level)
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
              Aromaticity Restored!
            </h3>

            <p className="text-[11px] text-slate-600 mb-2.5 leading-snug font-medium">
              <strong>{stage.substrateName}</strong> converted into{" "}
              <strong>{stage.targetProductName}</strong>!
            </p>

            <div className="w-full p-2 rounded-xl bg-slate-50 border border-slate-200 text-left font-mono text-[10px] mb-3 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Product:</span>
                <span className="font-bold text-emerald-600">
                  {stage.targetProductFormula}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Electrophile:</span>
                <span className="font-bold text-sky-700">
                  {
                    EAS_REAGENT_OPTIONS.find(
                      (r) => r.id === stage.requiredReagent
                    )?.electrophile
                  }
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
          MODAL 3: FAILURE MODAL (Compact, Retry + Explanation)
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "lab" && !showExplanation && showResultModal && isGameOver && (
        <div className="pointer-events-auto bg-slate-900/60 backdrop-blur-xs fixed inset-0 flex items-center justify-center p-4 z-[110] animate-in fade-in zoom-in-95 duration-200 rounded-3xl sm:rounded-[32px]">
          <div className="bg-white rounded-2xl p-4 text-center max-w-xs w-full shadow-2xl border border-rose-300">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
              <XCircle className="w-5 h-5" />
            </div>

            <span className="text-[10px] font-mono font-bold text-rose-700 uppercase tracking-widest px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200">
              STAGE {currentStage} • CHECK REAGENT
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

