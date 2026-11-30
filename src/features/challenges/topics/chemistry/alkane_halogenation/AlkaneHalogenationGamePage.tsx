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
  Sun,
  X,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import AlkaneHalogenation3D from "./AlkaneHalogenation3D";
import {
  useAlkaneHalogenationStore,
  ALKANE_STAGES,
  HALOGEN_BDE,
  computeSelectivityYields,
} from "./AlkaneHalogenationStore";

export interface AlkaneHalogenationGamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

export default function AlkaneHalogenationGamePage({
  onExit,
}: AlkaneHalogenationGamePageProps) {
  const [screen, setScreen] = useState<"mission" | "instructions" | "lab">(
    "mission"
  );

  // Zustand Store
  const currentStage = useAlkaneHalogenationStore((s) => s.currentStage);
  const selectedHalogen = useAlkaneHalogenationStore((s) => s.selectedHalogen);
  const uvEnergy = useAlkaneHalogenationStore((s) => s.uvEnergy);
  const targetSite = useAlkaneHalogenationStore((s) => s.targetSite);
  const stoichRatio = useAlkaneHalogenationStore((s) => s.stoichRatio);
  const isSimulating = useAlkaneHalogenationStore((s) => s.isSimulating);
  const isWon = useAlkaneHalogenationStore((s) => s.isWon);
  const isGameOver = useAlkaneHalogenationStore((s) => s.isGameOver);
  const failureReason = useAlkaneHalogenationStore((s) => s.failureReason);
  const showResultModal = useAlkaneHalogenationStore((s) => s.showResultModal);
  const computedYieldSummary = useAlkaneHalogenationStore(
    (s) => s.computedYieldSummary
  );

  const setSelectedHalogen = useAlkaneHalogenationStore(
    (s) => s.setSelectedHalogen
  );
  const setUvEnergy = useAlkaneHalogenationStore((s) => s.setUvEnergy);
  const setTargetSite = useAlkaneHalogenationStore((s) => s.setTargetSite);
  const setStoichRatio = useAlkaneHalogenationStore((s) => s.setStoichRatio);
  const irradiate = useAlkaneHalogenationStore((s) => s.irradiate);
  const resetSimulation = useAlkaneHalogenationStore((s) => s.resetSimulation);
  const nextStage = useAlkaneHalogenationStore((s) => s.nextStage);
  const restartAll = useAlkaneHalogenationStore((s) => s.restartAll);

  const stage = ALKANE_STAGES[currentStage] || ALKANE_STAGES[1];
  const requiredBde = HALOGEN_BDE[selectedHalogen];
  const yields = computeSelectivityYields(currentStage, selectedHalogen);

  const [showExplanation, setShowExplanation] = useState(false);
  const [showOptionDropdown, setShowOptionDropdown] = useState(false);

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
          SCREEN 1: MISSION SCREEN (Matching Module 11 Template)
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
              <span className="text-[#2563EB]">MISSION:</span> Use UV light to split halogens into radicals and make the right alkane product!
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
                      Set UV Energy (hν)
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Slide UV ENERGY high enough to split the halogen bond into free radicals.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/alkane_step1_uv.svg"
                    alt="UV homolytic cleavage"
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
                      Pick Halogen & Site
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Choose Cl₂ or Br₂ and select the major C–H site (1°, 2°, or 3°) or stoichiometry ratio.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/alkane_step2_halogen.svg"
                    alt="Halogen and site selection"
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
                      Click Irradiate
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Press IRRADIATE to watch homolytic cleavage, planar sp² radical formation, and substitution!
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/alkane_step3_selectivity.svg"
                    alt="Radical mechanism and product"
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
          SCREEN 3: INTERACTIVE LAB GAMEPLAY (3D Canvas & HUD)
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "lab" && (
        <div className="w-full h-full relative z-10 overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0] rounded-3xl sm:rounded-[32px]">
          {/* Main 3D Simulation Canvas */}
          <div className="absolute inset-0 w-full h-full z-0">
            <Canvas
              shadows
              gl={{ antialias: true, alpha: true }}
              className="w-full h-full"
            >
              <AlkaneHalogenation3D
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
                {stage.alkaneName}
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
              onClick={() => setShowExplanation(true)}
              className="pointer-events-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition active:scale-95 shadow-md shadow-sky-600/25 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>EXPLANATION</span>
            </button>
          </div>

          {/* Floating Bottom Control Dock */}
          <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 z-30 flex items-center justify-center pointer-events-none">
            <div className="pointer-events-auto py-2 px-3.5 sm:px-5 rounded-full bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-lg flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5 sm:gap-3">
              {/* Halogen Selector */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-full border border-slate-200">
                {(["Cl2", "Br2"] as const).map((hal) => (
                  <button
                    key={hal}
                    type="button"
                    disabled={isSimulating}
                    onClick={() => setSelectedHalogen(hal)}
                    className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 ${
                      selectedHalogen === hal
                        ? hal === "Cl2"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-orange-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {hal === "Cl2" ? "Cl₂" : "Br₂"}
                  </button>
                ))}
              </div>

              <div className="hidden sm:block w-px h-4 bg-slate-200" />

              {/* UV Energy Slider */}
              <div className="flex items-center gap-2 min-w-[165px] sm:min-w-[190px]">
                <span className="font-mono text-[10px] font-bold text-violet-700 uppercase whitespace-nowrap flex items-center gap-1">
                  <Sun className="w-3 h-3" />
                  UV
                </span>
                <input
                  type="range"
                  min={stage.minUvEnergy}
                  max={stage.maxUvEnergy}
                  step={10}
                  value={uvEnergy}
                  disabled={isSimulating}
                  onChange={(e) => setUvEnergy(parseFloat(e.target.value))}
                  className="flex-1 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-violet-600 disabled:opacity-50"
                />
                <span className="font-mono text-xs font-bold text-slate-800 w-14 text-right shrink-0">
                  {uvEnergy === 0 ? "DARK" : `${uvEnergy.toFixed(0)} kJ`}
                </span>
              </div>

              <div className="hidden sm:block w-px h-4 bg-slate-200" />

              {/* Stage 1: Stoichiometry Upward Dropdown | Stage 2 & 3: Target Site Upward Dropdown */}
              <div className="relative">
                {showOptionDropdown && !isSimulating && (
                  <div className="absolute bottom-full left-0 w-40 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                    {currentStage === 1
                      ? (
                          [
                            {
                              id: "excess_X2" as const,
                              label: `Excess ${selectedHalogen === "Cl2" ? "Cl₂" : "Br₂"}`,
                            },
                            { id: "1:1" as const, label: "1:1 CH₄" },
                          ] as const
                        ).map((opt) => {
                          const isSelected = stoichRatio === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setStoichRatio(opt.id);
                                setShowOptionDropdown(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${
                                isSelected
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : "text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <span>{opt.label}</span>
                              {isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />
                              )}
                            </button>
                          );
                        })
                      : stage.allowedSites.map((site) => {
                          const isSelected = targetSite === site;
                          return (
                            <button
                              key={site}
                              type="button"
                              onClick={() => {
                                setTargetSite(site);
                                setShowOptionDropdown(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${
                                isSelected
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : "text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <span>{site} C–H</span>
                              {isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />
                              )}
                            </button>
                          );
                        })}
                  </div>
                )}

                <button
                  type="button"
                  disabled={isSimulating}
                  onClick={() => setShowOptionDropdown((v) => !v)}
                  className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 border border-slate-200 font-mono text-[11px] font-bold text-slate-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <span>
                    {currentStage === 1
                      ? stoichRatio === "1:1"
                        ? "1:1 CH₄"
                        : `Excess ${selectedHalogen === "Cl2" ? "Cl₂" : "Br₂"}`
                      : `${targetSite} C–H`}
                  </span>
                  {showOptionDropdown ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                </button>
              </div>

              {/* Action Trigger Button */}
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => {
                  setShowOptionDropdown(false);
                  irradiate();
                }}
                className={`shrink-0 flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full font-mono text-xs font-bold tracking-wider transition-all duration-200 shadow-sm ${
                  isSimulating
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-[#0284C7] hover:bg-[#0369A1] text-white active:scale-95 cursor-pointer"
                }`}
              >
                <Play
                  className={`w-3.5 h-3.5 fill-current ${
                    isSimulating ? "animate-pulse" : ""
                  }`}
                />
                <span>{isSimulating ? "REACTING..." : "IRRADIATE"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 1: EXPLANATION MODAL
          ══════════════════════════════════════════════════════════════════ */}
      {showExplanation && (
        <div className="absolute inset-0 z-[110] bg-white/98 backdrop-blur-md flex flex-col justify-between overflow-hidden animate-in fade-in duration-200 rounded-3xl sm:rounded-[32px]">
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
                  Module 10 • Alkanes & Free-Radical Halogenation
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

          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-4xl mx-auto">
            <div className="space-y-2">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                Mechanism & Regioselectivity
              </h3>
              <p className="whitespace-pre-line leading-relaxed text-slate-600">
                {stage.mathDerivation.concept}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                Fundamental Equations & Selectivity Math
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {stage.mathDerivation.formulas.map((f, fIdx) => (
                  <div
                    key={`formula-${fIdx}`}
                    className="bg-slate-50 p-3.5 rounded-xl border border-slate-200"
                  >
                    <div className="font-mono font-bold text-sky-800 text-xs mb-1">
                      {f.label}
                    </div>
                    <div className="font-mono font-black text-slate-900 text-sm sm:text-base mb-1">
                      {f.formula}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {f.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                Step-by-Step Solution Analysis
              </h3>
              <div className="space-y-2">
                {stage.mathDerivation.steps.map((st) => (
                  <div
                    key={`step-${st.step}`}
                    className="p-3 rounded-xl bg-slate-50 border-l-4 border-sky-500"
                  >
                    <div className="font-bold text-slate-900 text-xs mb-1">
                      Step {st.step}: {st.title}
                    </div>
                    {st.math && (
                      <div className="font-mono text-xs font-black text-sky-700 mb-1">
                        {st.math}
                      </div>
                    )}
                    <p className="text-[11px] text-slate-600">
                      {st.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-medium">
              {stage.mathDerivation.conclusion}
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
          MODAL 2: VICTORY / STAGE CLEARED MODAL
          ══════════════════════════════════════════════════════════════════ */}
      {showResultModal && isWon && (
        <div className="pointer-events-auto bg-slate-900/60 backdrop-blur-xs fixed inset-0 flex items-center justify-center p-4 z-[100] animate-in fade-in zoom-in-95 duration-200 rounded-3xl sm:rounded-[32px]">
          <div className="bg-white rounded-2xl p-4 text-center max-w-xs w-full shadow-2xl border border-emerald-300">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
              <CheckCircle2 className="w-5 h-5" />
            </div>

            <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
              STAGE {currentStage} COMPLETE
            </span>

            <h3 className="text-sm font-black text-slate-800 mt-1.5 mb-1">
              Target Product Synthesized!
            </h3>

            <p className="text-[11px] text-slate-600 mb-2.5 leading-snug font-medium">
              <strong>{stage.alkaneName}</strong> converted into{" "}
              <strong>{stage.targetProductName}</strong>!
            </p>

            <div className="w-full p-2 rounded-xl bg-slate-50 border border-slate-200 text-left font-mono text-[10px] mb-3 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-slate-500">UV Energy:</span>
                <span className="font-bold text-violet-700">
                  {uvEnergy.toFixed(0)} kJ (≥ {requiredBde})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Yield:</span>
                <span className="font-bold text-emerald-600">
                  {computedYieldSummary}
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
          MODAL 3: FAILURE MODAL
          ══════════════════════════════════════════════════════════════════ */}
      {showResultModal && isGameOver && (
        <div className="pointer-events-auto bg-slate-900/60 backdrop-blur-xs fixed inset-0 flex items-center justify-center p-4 z-[100] animate-in fade-in zoom-in-95 duration-200 rounded-3xl sm:rounded-[32px]">
          <div className="bg-white rounded-2xl p-4 text-center max-w-xs w-full shadow-2xl border border-rose-300">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
              <XCircle className="w-5 h-5" />
            </div>

            <span className="text-[10px] font-mono font-bold text-rose-700 uppercase tracking-widest px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200">
              STAGE {currentStage} • SUBOPTIMAL
            </span>

            <h3 className="text-sm font-black text-slate-800 mt-1.5 mb-1">
              Target Not Achieved!
            </h3>

            <p className="text-[11px] text-slate-600 mb-2.5 leading-snug font-medium">
              {failureReason}
            </p>

            {currentStage > 1 && uvEnergy >= requiredBde && (
              <div className="w-full p-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[10px] mb-3 text-slate-700">
                Computed Yield:{" "}
                <strong className="text-rose-600">
                  {yields.majorSite} = {yields.majorYield.toFixed(1)}%
                </strong>
              </div>
            )}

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

