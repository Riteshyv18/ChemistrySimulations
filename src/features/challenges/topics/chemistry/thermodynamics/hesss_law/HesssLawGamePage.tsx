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
import HesssLaw3D from "./HesssLaw3D";
import { useHesssLawStore, HESS_STAGES } from "./HesssLawStore";

export interface HesssLawGamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

export default function HesssLawGamePage({ onExit }: HesssLawGamePageProps) {
  const [screen, setScreen] = useState<"mission" | "instructions" | "lab">(
    "mission"
  );

  // Zustand Store
  const currentStage = useHesssLawStore((s) => s.currentStage);
  const selectedOperation = useHesssLawStore((s) => s.selectedOperation);
  const selectedResult = useHesssLawStore((s) => s.selectedResult);
  const isSimulating = useHesssLawStore((s) => s.isSimulating);
  const isWon = useHesssLawStore((s) => s.isWon);
  const isGameOver = useHesssLawStore((s) => s.isGameOver);
  const failureReason = useHesssLawStore((s) => s.failureReason);
  const showResultModal = useHesssLawStore((s) => s.showResultModal);

  const setSelectedOperation = useHesssLawStore((s) => s.setSelectedOperation);
  const setSelectedResult = useHesssLawStore((s) => s.setSelectedResult);
  const launchCycle = useHesssLawStore((s) => s.launchCycle);
  const resetSimulation = useHesssLawStore((s) => s.resetSimulation);
  const nextStage = useHesssLawStore((s) => s.nextStage);
  const restartAll = useHesssLawStore((s) => s.restartAll);

  const stage = HESS_STAGES[currentStage] || HESS_STAGES[1];

  const [showExplanation, setShowExplanation] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<
    "operation" | "result" | null
  >(null);

  const handleExit = () => {
    if (onExit) {
      onExit();
    } else {
      exitSimulation();
    }
  };

  const selectedOpLabel =
    stage.operationOptions.find((o) => o.id === selectedOperation)?.label ??
    stage.operationOptions[0].label;

  const selectedResultLabel =
    stage.resultOptions.find((r) => r.id === selectedResult)?.label ??
    stage.resultOptions[0].label;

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
              <span className="text-[#2563EB]">MISSION:</span> Flip, scale, and combine enthalpy steps to balance the 3D Hess&apos;s Law energy cycle!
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
              {/* Card 1: Read Top Target */}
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
                    Check the <strong>Target</strong> pill at the top to see which reaction enthalpy (ΔH) you need to calculate.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center">
                  <div className="px-2.5 py-1 rounded-full bg-white border border-slate-200 shadow-xs font-mono text-[10px] flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded-full border border-sky-200/80">
                      Target:
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Find ΔH°f of CO
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Choose Operation & Net ΔH */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      2
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Apply Operation &amp; ΔH
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Pick the right <strong>equation rule</strong> (reverse, multiply, or bond sum) and the matching <strong>net ΔH</strong>.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold">
                  <span className="px-2 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 whitespace-nowrap">
                    ΔH = ΔH₁ − ΔH₂
                  </span>
                  <span className="px-2 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-1 whitespace-nowrap">
                    <span>-110.5 kJ</span>
                    <ChevronUp className="w-3 h-3 text-amber-500" />
                  </span>
                </div>
              </div>

              {/* Card 3: Launch 3D Cycle */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      3
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Launch Energy Cycle
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Press <strong>LAUNCH</strong> to watch the energy orb trace the 3D enthalpy ladder and verify your answer!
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
              <HesssLaw3D isModalOpen={showExplanation || showResultModal} />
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
          <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-4 z-30 flex items-center justify-center pointer-events-none">
            <div className="pointer-events-auto py-1.5 px-3 sm:px-4 rounded-full bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-lg flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 sm:gap-2.5 max-w-full">
              {/* Operation / Rule Upward Dropdown (Violet) */}
              <div className="relative">
                {openDropdown === "operation" && !isSimulating && (
                  <div className="absolute bottom-full left-0 w-56 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-violet-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                    {stage.operationOptions.map((opt) => {
                      const isSelected = selectedOperation === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedOperation(opt.id);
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
                      v === "operation" ? null : "operation"
                    )
                  }
                  className="px-3 py-1.5 rounded-full bg-violet-50 hover:bg-violet-100 border border-violet-200 font-mono text-[11px] font-bold text-violet-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <span>{selectedOpLabel}</span>
                  {openDropdown === "operation" ? (
                    <ChevronDown className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  )}
                </button>
              </div>

              {/* Net ΔH Result Upward Dropdown (Amber) */}
              <div className="relative">
                {openDropdown === "result" && !isSimulating && (
                  <div className="absolute bottom-full left-0 w-44 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-amber-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                    {stage.resultOptions.map((opt) => {
                      const isSelected = selectedResult === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedResult(opt.id);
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
                    setOpenDropdown((v) => (v === "result" ? null : "result"))
                  }
                  className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 font-mono text-[11px] font-bold text-amber-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <span>{selectedResultLabel}</span>
                  {openDropdown === "result" ? (
                    <ChevronDown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                </button>
              </div>

              {/* Green LAUNCH Action Button */}
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => {
                  setOpenDropdown(null);
                  launchCycle();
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
          MODAL 1: EXPLANATION MODAL (Beginner-Friendly Handbook)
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
                  Hess&apos;s Law &amp; Bond Enthalpy Handbook
                </h2>
                <p className="text-xs text-slate-500 font-bold tracking-wider uppercase font-mono">
                  Chemical Thermodynamics • Enthalpy Cycles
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
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                1. What is Hess&apos;s Law? (Path Independence)
              </h3>
              <p className="text-slate-600">
                Enthalpy (<strong>H</strong>) is a <strong>state function</strong>. Whether a reaction happens in 1 direct step or 2–3 indirect steps, the <strong>total ΔH is identical</strong>:
              </p>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  <strong className="text-slate-900">Flip Rule:</strong> If you <strong>reverse</strong> an equation, <strong>flip the sign</strong> of ΔH (e.g., −283.0 kJ becomes +283.0 kJ).
                </li>
                <li>
                  <strong className="text-slate-900">Add &amp; Cancel Rule:</strong> When you add two equations, species appearing on both sides (like CO₂ or ½O₂) cancel out!
                </li>
              </ul>
            </div>

            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                2. Bond Enthalpy Formula (Common Sign Trap!)
              </h3>
              <div className="font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-bold text-center">
                ΔH = ΣBE(Reactants Broken) − ΣBE(Products Formed)
              </div>
              <p className="text-slate-600">
                Breaking bonds always <strong>absorbs energy (+)</strong>, while forming bonds <strong>releases energy (−)</strong>. That&apos;s why it is <strong>Reactants − Products</strong> (opposite of ΔH°f)!
              </p>
            </div>

            <div className="space-y-2.5 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                3. Stage 1 Worked Example: Equation Cancellation (C → CO)
              </h3>
              <div className="font-mono text-[11px] sm:text-xs bg-sky-50/70 border border-sky-200 rounded-xl p-3 space-y-1.5 text-slate-800">
                <div>
                  <strong className="text-sky-800">Eq 1:</strong> C + O₂ ⟶ CO₂{" "}
                  <span className="text-slate-600">(ΔH₁ = −393.5 kJ)</span>
                </div>
                <div>
                  <strong className="text-rose-700">Reversed Eq 2:</strong> CO₂ ⟶ CO + ½O₂{" "}
                  <span className="text-slate-600">(−ΔH₂ = +283.0 kJ)</span>
                </div>
                <div className="pt-1 border-t border-sky-200/80">
                  <strong className="text-slate-900">Add both:</strong> C + O₂ +{" "}
                  <span className="line-through text-slate-400">CO₂</span> ⟶{" "}
                  <span className="line-through text-slate-400">CO₂</span> + CO + ½O₂
                </div>
                <div>
                  <strong className="text-slate-900">Cancel CO₂:</strong> C + O₂ ⟶ CO + ½O₂{" "}
                  <span className="text-slate-500">(matches 3D path!)</span>
                </div>
                <div>
                  <strong className="text-emerald-700">Cancel ½O₂:</strong> C + ½O₂ ⟶ CO{" "}
                  <span className="font-bold text-emerald-700">
                    (ΔH°f = −393.5 + 283.0 = −110.5 kJ/mol)
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                4. Stage 2 Worked Example: Bond Enthalpy (H₂ + Cl₂ → 2HCl)
              </h3>
              <div className="font-mono text-[11px] sm:text-xs bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-1.5 text-slate-800">
                <div>
                  <strong className="text-amber-800">Step 1 (Break Reactants):</strong> H–H (436) + Cl–Cl (243){" "}
                  <span className="text-slate-600">= +679 kJ absorbed</span>
                </div>
                <div>
                  <strong className="text-emerald-700">Step 2 (Form Products):</strong> 2 × H–Cl (2 × 431){" "}
                  <span className="text-slate-600">= −862 kJ released</span>
                </div>
                <div className="pt-1 border-t border-amber-200/80">
                  <strong className="text-slate-900">Formula:</strong> ΔH = ΣBE(Reactants) − ΣBE(Products)
                </div>
                <div>
                  <strong className="text-emerald-700">Result:</strong> ΔH = 679 − 862 ={" "}
                  <span className="font-bold text-emerald-700">−183 kJ/mol</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                5. How to Play &amp; Win Every Stage
              </h3>
              <div className="space-y-1.5 font-mono text-[11px] sm:text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <strong className="text-slate-900 font-sans">Stage 1 (C → CO):</strong>{" "}
                  <strong>Reverse Eq 2 &amp; Add</strong> + <strong>-110.5 kJ/mol</strong> → <strong>LAUNCH</strong>
                </div>
                <div>
                  <strong className="text-slate-900 font-sans">Stage 2 (H₂ + Cl₂ → 2HCl):</strong>{" "}
                  <strong>ΣBE(Reactants) − ΣBE(Products)</strong> + <strong>-183 kJ/mol</strong> → <strong>LAUNCH</strong>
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
              Enthalpy Cycle Balanced!
            </h3>

            <p className="text-[11px] text-slate-600 mb-2.5 leading-snug font-medium">
              {stage.successSummary}
            </p>

            <div className="w-full p-2 rounded-xl bg-slate-50 border border-slate-200 text-left font-mono text-[10px] mb-3 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Formula:</span>
                <span className="font-bold text-sky-700">
                  {stage.formulaLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Net ΔH:</span>
                <span className="font-bold text-emerald-600">
                  {stage.expectedDeltaHLabel}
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
                onClick={currentStage < 2 ? nextStage : restartAll}
                className="flex-1 py-2 px-3 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/20 transition-all cursor-pointer active:scale-95 flex items-center justify-center"
              >
                {currentStage < 2 ? "Next Level" : "Restart"}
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
              STAGE {currentStage} • CHECK SIGN / FACTOR
            </span>

            <h3 className="text-sm font-black text-slate-800 mt-1.5 mb-1">
              Cycle Not Balanced!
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
