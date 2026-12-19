"use client";

import React, { useState, useRef } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Play,
  Droplets,
  Thermometer,
  Trophy,
  Sparkles,
  X,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import Solubility3D, {
  SolubilityStage,
  SolventId,
  TempCondition,
  VisualOutcome,
} from "./Solubility3D";

export interface SolubilityLevel1GamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

const SOLUBILITY_STAGES: SolubilityStage[] = [
  {
    id: 1,
    soluteFormula: "NaCl",
    soluteName: "Sodium Chloride",
    soluteType: "ionic-soluble",
    targetLabel: "Hydration Shells (Soluble)",
    correctSolvent: "H2O",
    correctTemp: "25C",
    successOutcome: "ionic-dissolve",
    successMessage:
      "Hydration energy of H₂O overcomes NaCl lattice energy! Polar water dipoles surround Na⁺ and Cl⁻.",
    conceptTag: "Ion-Dipole Hydration",
  },
  {
    id: 2,
    soluteFormula: "KNO₃",
    soluteName: "Potassium Nitrate (ΔH_sol > 0)",
    soluteType: "ionic-endo",
    targetLabel: "Max Dissolution (Endothermic)",
    correctSolvent: "H2O",
    correctTemp: "HEAT",
    successOutcome: "ionic-dissolve",
    successMessage:
      "KNO₃ dissolution is endothermic (ΔH_sol > 0). Heating (↑T) shifts equilibrium toward dissolved ions!",
    conceptTag: "Endothermic Solid (ΔH > 0)",
  },
  {
    id: 3,
    soluteFormula: "AgCl",
    soluteName: "Silver Chloride",
    soluteType: "ionic-insoluble",
    targetLabel: "Insoluble Precipitate",
    correctSolvent: "H2O",
    correctTemp: "25C",
    successOutcome: "precipitate",
    successMessage:
      "Lattice energy of AgCl exceeds hydration energy, so the crystal stays intact and settles as a precipitate.",
    conceptTag: "Lattice > Hydration",
  },
  {
    id: 4,
    soluteFormula: "C₁₀H₈",
    soluteName: "Naphthalene",
    soluteType: "nonpolar",
    targetLabel: "Like Dissolves Like",
    correctSolvent: "C6H6",
    correctTemp: "25C",
    successOutcome: "nonpolar-dissolve",
    successMessage:
      "Non-polar naphthalene dissolves smoothly in non-polar benzene (C₆H₆) via London dispersion forces.",
    conceptTag: "Like Dissolves Like",
  },
  {
    id: 5,
    soluteFormula: "Li₂SO₄",
    soluteName: "Lithium Sulfate (ΔH_sol < 0)",
    soluteType: "ionic-exo",
    targetLabel: "Higher Solubility (Exothermic)",
    correctSolvent: "H2O",
    correctTemp: "COOL",
    successOutcome: "ionic-dissolve",
    successMessage:
      "Li₂SO₄ dissolution is exothermic (ΔH_sol < 0). Cooling (↓T) favors higher solubility by Le Chatelier's principle!",
    conceptTag: "Exothermic Solid (ΔH < 0)",
  },
  {
    id: 6,
    soluteFormula: "O₂(g)",
    soluteName: "Oxygen Gas",
    soluteType: "gas",
    targetLabel: "Higher Gas Solubility",
    correctSolvent: "H2O",
    correctTemp: "COOL",
    successOutcome: "gas-dissolve",
    successMessage:
      "Gas dissolution in liquids is exothermic (ΔH < 0). Lowering temperature keeps O₂ dissolved instead of escaping!",
    conceptTag: "Gas Solubility & Temp",
  },
];

export default function SolubilityLevel1GamePage({
  onExit,
}: SolubilityLevel1GamePageProps) {
  const [gameStarted, setGameStarted] = useState(false);
  const [introStep, setIntroStep] = useState<"mission" | "instructions">(
    "mission"
  );

  const [stageIndex, setStageIndex] = useState(0);
  const [solvent, setSolvent] = useState<SolventId>("H2O");
  const [temp, setTemp] = useState<TempCondition>("25C");
  const [outcome, setOutcome] = useState<VisualOutcome>("idle");
  const [isAnimating, setIsAnimating] = useState(false);

  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(
    null
  );
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [openMenu, setOpenMenu] = useState<"solvent" | "temp" | null>(null);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stage = SOLUBILITY_STAGES[stageIndex] || SOLUBILITY_STAGES[0];
  const isFinalStage = stageIndex === SOLUBILITY_STAGES.length - 1;

  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const handleExit = () => {
    clearAutoAdvance();
    if (onExit) {
      onExit();
    } else {
      exitSimulation();
    }
  };

  const handleMixAndObserve = () => {
    if (isAnimating) return;
    clearAutoAdvance();
    setErrorFeedback(null);
    setCorrectBadge(null);
    setIsAnimating(true);

    let computedOutcome: VisualOutcome = "precipitate";
    let won = false;
    let message = "";

    if (stage.id === 1) {
      if (solvent === "H2O" && (temp === "25C" || temp === "HEAT")) {
        computedOutcome = "ionic-dissolve";
        won = true;
        message = stage.successMessage;
      } else {
        computedOutcome = "precipitate";
        message =
          "NaCl is ionic! Select polar H₂O so water dipoles can hydrate Na⁺ and Cl⁻ ions.";
      }
    } else if (stage.id === 2) {
      if (solvent !== "H2O") {
        computedOutcome = "precipitate";
        message =
          "KNO₃ is an ionic salt — it needs polar H₂O, not non-polar C₆H₆.";
      } else if (temp !== "HEAT") {
        computedOutcome = "precipitate";
        message =
          "KNO₃ dissolution is endothermic (ΔH_sol > 0). Select Heat (↑T) for maximum solubility!";
      } else {
        computedOutcome = "ionic-dissolve";
        won = true;
        message = stage.successMessage;
      }
    } else if (stage.id === 3) {
      if (solvent === "H2O" && temp === "25C") {
        computedOutcome = "precipitate";
        won = true;
        message = stage.successMessage;
      } else {
        computedOutcome = "precipitate";
        message =
          "Test AgCl in H₂O at 25°C to observe why Lattice Energy > Hydration Energy causes precipitation.";
      }
    } else if (stage.id === 4) {
      if (solvent === "C6H6" && (temp === "25C" || temp === "HEAT")) {
        computedOutcome = "nonpolar-dissolve";
        won = true;
        message = stage.successMessage;
      } else {
        computedOutcome = "precipitate";
        message =
          "Naphthalene is non-polar! By 'Like Dissolves Like', select non-polar Benzene (C₆H₆).";
      }
    } else if (stage.id === 5) {
      if (solvent !== "H2O") {
        computedOutcome = "precipitate";
        message = "Li₂SO₄ is an ionic salt — choose polar H₂O.";
      } else if (temp !== "COOL") {
        computedOutcome = "precipitate";
        message =
          "Li₂SO₄ dissolution is exothermic (ΔH_sol < 0). Select Cool (↓T) to favor dissolution!";
      } else {
        computedOutcome = "ionic-dissolve";
        won = true;
        message = stage.successMessage;
      }
    } else if (stage.id === 6) {
      if (solvent !== "H2O") {
        computedOutcome = "gas-escape";
        message = "Test O₂(g) solubility in aqueous H₂O.";
      } else if (temp !== "COOL") {
        computedOutcome = "gas-escape";
        message =
          "Gas dissolution in liquid is exothermic (ΔH < 0). Heating or warm water drives O₂ bubbles out — select Cool (↓T)!";
      } else {
        computedOutcome = "gas-dissolve";
        won = true;
        message = stage.successMessage;
      }
    }

    setOutcome(computedOutcome);

    autoAdvanceTimerRef.current = setTimeout(() => {
      setIsAnimating(false);
      if (won) {
        setCorrectBadge(`Correct! ${stage.conceptTag}`);
        if (isFinalStage) {
          autoAdvanceTimerRef.current = setTimeout(() => {
            setShowCompletionModal(true);
          }, 1100);
        } else {
          autoAdvanceTimerRef.current = setTimeout(() => {
            setStageIndex((prev) => prev + 1);
            setSolvent("H2O");
            setTemp("25C");
            setOutcome("idle");
            setCorrectBadge(null);
          }, 1450);
        }
      } else {
        setErrorFeedback({ reason: message });
      }
    }, 1050);
  };

  const handleResetGame = () => {
    clearAutoAdvance();
    setStageIndex(0);
    setSolvent("H2O");
    setTemp("25C");
    setOutcome("idle");
    setIsAnimating(false);
    setCorrectBadge(null);
    setErrorFeedback(null);
    setShowCompletionModal(false);
  };

  const show3DLabels =
    gameStarted &&
    !showConceptsModal &&
    !showCompletionModal &&
    !errorFeedback;

  return (
    <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans rounded-3xl border border-slate-200 shadow-xl flex flex-col">
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        <Solubility3D
          stage={stage}
          solvent={solvent}
          temp={temp}
          outcome={outcome}
          isAnimating={isAnimating}
          showLabels={show3DLabels}
        />
      </div>

      {/* ── SCREEN 1: INTRO MISSION & INSTRUCTIONS OVERLAY ───────────────────── */}
      {!gameStarted && (
        <div className="absolute inset-0 z-40 flex flex-col justify-between p-2 sm:p-4 bg-white/95 backdrop-blur-md overflow-y-auto">
          <div className="w-full flex items-center justify-between z-10 shrink-0">
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer"
              title="Exit Simulation (Back to App)"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>EXIT</span>
            </button>
          </div>

          {introStep === "mission" && (
            <div className="max-w-3xl mx-auto my-auto text-center space-y-3 sm:space-y-5 z-10 px-2 sm:px-4 py-2 animate-in fade-in duration-200">
              <div className="text-[#2563EB] text-[10px] sm:text-sm font-mono font-bold tracking-[0.25em] uppercase">
                SOLUBILITY
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.25rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Choose the
                right solvent and temperature to test each solute’s solubility
                in 3D!
              </h1>

              <div className="pt-2 sm:pt-4">
                <button
                  type="button"
                  onClick={() => setIntroStep("instructions")}
                  className="px-6 sm:px-8 py-2 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 mx-auto cursor-pointer transition-all transform hover:scale-105 active:scale-95"
                >
                  <span>NEXT</span>
                  <ChevronRight className="w-4 h-4 text-sky-200" />
                </button>
              </div>
            </div>
          )}

          {introStep === "instructions" && (
            <div className="max-w-4xl mx-auto my-auto flex flex-col justify-between z-10 px-2 sm:px-4 py-1 animate-in fade-in duration-200 w-full flex-1">
              <div className="text-center pt-1 pb-2 sm:pb-3">
                <h2 className="text-[#1E293B] text-base sm:text-lg md:text-xl font-black tracking-wide uppercase">
                  INSTRUCTIONS TO PLAY
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-2 gap-3.5 sm:gap-5 w-full mx-auto my-auto items-stretch">
                {/* Card 1 */}
                <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        1
                      </div>
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-800 leading-tight">
                        Pick Solvent &amp; Temperature
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Choose H₂O or C₆H₆ and set 25°C, Heat (↑T), or Cool (↓T)
                      for the target solute.
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[230px]">
                      <div className="grid grid-cols-2 gap-1.5 w-full">
                        <span className="py-1 rounded-full bg-sky-600 text-white text-[10px] font-bold text-center">
                          H₂O (Polar)
                        </span>
                        <span className="py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold text-center">
                          C₆H₆
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 w-full">
                        <span className="py-1 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold text-center">
                          25°C
                        </span>
                        <span className="py-1 rounded-full bg-orange-500 text-white text-[10px] font-bold text-center">
                          Heat ↑T
                        </span>
                        <span className="py-1 rounded-full bg-cyan-600 text-white text-[10px] font-bold text-center">
                          Cool ↓T
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 2 */}
                <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        2
                      </div>
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-800 leading-tight">
                        Mix &amp; Observe in 3D
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Tap Mix &amp; Observe to watch hydration shells,
                      precipitates, or gas bubbles!
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[230px]">
                      <span className="text-[10px] font-black text-[#0284C7] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
                        Target: NaCl (Soluble)
                      </span>
                      <span className="w-full py-1.5 rounded-full bg-[#0284C7] text-white text-[10px] font-bold text-center flex items-center justify-center gap-1">
                        <Play className="w-2.5 h-2.5 fill-white" /> MIX &amp; OBSERVE
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 sm:pt-4 pb-1 flex items-center justify-center gap-3 sm:gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => setIntroStep("mission")}
                  className="px-6 sm:px-8 py-2 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                  <span>BACK</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGameStarted(true)}
                  className="px-7 sm:px-9 py-2 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-sky-600/30 flex items-center gap-2 cursor-pointer transition-all transform hover:scale-105 active:scale-95"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>PLAY</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SCREEN 2: ACTIVE 3D SIMULATION HUD OVERLAY ──────────────────────── */}
      {gameStarted && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-3.5">
          {/* Top Toolbar + Compact Target Pill */}
          <div className="space-y-2 pointer-events-auto">
            <header className="w-full flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleExit}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer shrink-0"
                title="Exit Simulation (Back to App)"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>EXIT</span>
              </button>

              <div className="flex-1" />

              <button
                type="button"
                onClick={() => setShowConceptsModal(true)}
                className="px-4 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition active:scale-95 shadow-md shadow-sky-600/25 cursor-pointer flex items-center gap-1.5 shrink-0"
                title="View Theory & Explanation"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Explanation</span>
              </button>
            </header>

            {/* Compact Single-Line Target Pill */}
            <div className="flex flex-col items-center gap-1.5 pt-0.5">
              <div className="px-3 py-1 rounded-full bg-sky-50/95 border border-sky-200 text-slate-800 shadow-xs flex items-center gap-1.5 whitespace-nowrap select-none max-w-full overflow-hidden">
                <span className="text-[11px] sm:text-xs font-black text-[#0284C7]">
                  Target:
                </span>
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-900 truncate">
                  {stage.soluteFormula} • {stage.targetLabel}
                </span>
                <span className="text-[10px] font-mono font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full shrink-0">
                  {stage.id}/{SOLUBILITY_STAGES.length}
                </span>
              </div>

              {correctBadge && !showCompletionModal && (
                <div className="bg-emerald-600/95 border border-emerald-400 text-white px-3.5 py-1 rounded-full shadow-md flex items-center gap-1.5 select-none whitespace-nowrap animate-in fade-in zoom-in-95 duration-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="text-xs font-bold tracking-wide">
                    {correctBadge}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Control Dock (2 Rows: 2 Dropdowns Row + Mix & Observe Row) */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl space-y-2">
              {/* Row 1: Solvent & Temperature Upward Dropdowns */}
              <div className="grid grid-cols-2 gap-2">
                {/* Solvent Dropdown */}
                <div className="relative">
                  {openMenu === "solvent" && !isAnimating && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-sky-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {(
                        [
                          { id: "H2O", label: "H₂O (Polar)" },
                          { id: "C6H6", label: "C₆H₆ (Non-Polar)" },
                        ] as const
                      ).map((item) => {
                        const isSelected = solvent === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSolvent(item.id);
                              if (outcome !== "idle") setOutcome("idle");
                              setOpenMenu(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? "bg-sky-50 text-sky-700 border border-sky-200"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span>{item.label}</span>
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
                    disabled={isAnimating}
                    onClick={() =>
                      setOpenMenu((prev) => (prev === "solvent" ? null : "solvent"))
                    }
                    className={`w-full py-2 px-2.5 rounded-xl border font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50 ${
                      solvent === "H2O"
                        ? "bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-800"
                        : "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Droplets className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {solvent === "H2O" ? "H₂O (Polar)" : "C₆H₆ (Non-Polar)"}
                      </span>
                    </span>
                    {openMenu === "solvent" ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                  </button>
                </div>

                {/* Temperature Dropdown */}
                <div className="relative">
                  {openMenu === "temp" && !isAnimating && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {(
                        [
                          { id: "25C", label: "25°C" },
                          { id: "HEAT", label: "Heat (↑T)" },
                          { id: "COOL", label: "Cool (↓T)" },
                        ] as const
                      ).map((tItem) => {
                        const isSelected = temp === tItem.id;
                        return (
                          <button
                            key={tItem.id}
                            type="button"
                            onClick={() => {
                              setTemp(tItem.id);
                              if (outcome !== "idle") setOutcome("idle");
                              setOpenMenu(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? "bg-slate-100 text-slate-900 border border-slate-300"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span>{tItem.label}</span>
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isAnimating}
                    onClick={() =>
                      setOpenMenu((prev) => (prev === "temp" ? null : "temp"))
                    }
                    className={`w-full py-2 px-2.5 rounded-xl border font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50 ${
                      temp === "HEAT"
                        ? "bg-orange-50 hover:bg-orange-100 border-orange-200 text-orange-800"
                        : temp === "COOL"
                          ? "bg-cyan-50 hover:bg-cyan-100 border-cyan-200 text-cyan-800"
                          : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Thermometer className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {temp === "25C"
                          ? "25°C"
                          : temp === "HEAT"
                            ? "Heat (↑T)"
                            : "Cool (↓T)"}
                      </span>
                    </span>
                    {openMenu === "temp" ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                  </button>
                </div>
              </div>

              {/* Row 2: Mix & Observe Button */}
              <button
                type="button"
                disabled={isAnimating}
                onClick={() => {
                  setOpenMenu(null);
                  handleMixAndObserve();
                }}
                className={`w-full py-2.5 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 ${
                  isAnimating
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-sky-600/25"
                }`}
              >
                <Play
                  className={`w-3.5 h-3.5 fill-current ${
                    isAnimating ? "animate-pulse" : ""
                  }`}
                />
                <span>{isAnimating ? "MIXING..." : "MIX & OBSERVE"}</span>
              </button>
            </div>
          </div>

          {/* Wrong Prediction Modal */}
          {errorFeedback && (
            <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 pointer-events-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-4 sm:p-5 max-w-sm w-full shadow-2xl space-y-3 text-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span className="text-[11px] font-black font-mono uppercase tracking-wider bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full border border-rose-200">
                      Try Again
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorFeedback(null);
                      setOutcome("idle");
                    }}
                    className="p-1 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs sm:text-sm font-bold text-rose-900 text-center leading-snug">
                  {errorFeedback.reason}
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorFeedback(null);
                      setOutcome("idle");
                    }}
                    className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-full shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setErrorFeedback(null);
                      setShowConceptsModal(true);
                    }}
                    className="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-full shadow-md shadow-sky-600/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Explanation</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SCREEN 3: COMPLETION MODAL ───────────────────────────────────────── */}
      {showCompletionModal && (
        <div className="fixed inset-0 z-[99999] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border-2 border-emerald-500 rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 mx-auto bg-emerald-100 rounded-2xl border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Trophy className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                Target Completed!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                You mastered all 6 solubility tests in 3D!
              </p>
            </div>

            <div className="text-xs font-mono font-bold text-[#2563EB] flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>6 / 6 Verified</span>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleResetGame}
                className="flex-1 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs uppercase tracking-wider transition cursor-pointer active:scale-95"
              >
                Replay
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="flex-1 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-mono font-bold text-xs uppercase tracking-wider transition cursor-pointer active:scale-95"
              >
                Finish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SCREEN 4: EXPLANATION MODAL ──────────────────────────────────────── */}
      {showConceptsModal && (
        <div className="absolute inset-0 z-50 bg-white flex flex-col overflow-hidden text-black animate-in fade-in duration-200 select-text">
          <div className="flex items-center justify-between px-4 sm:px-8 py-3 border-b border-neutral-300 bg-white shrink-0">
            <div>
              <h2 className="text-base sm:text-xl font-bold text-black tracking-tight">
                Solubility Guide
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Like Dissolves Like, Hydration Energy &amp; Temperature Effects
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowConceptsModal(false)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black font-semibold text-xs transition-all cursor-pointer border border-neutral-300 active:scale-95"
            >
              <X className="w-4 h-4 text-black" />
              <span>Close</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5 text-slate-700 text-sm sm:text-base leading-relaxed w-full">
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  1
                </span>
                What is Solubility?
              </h3>
              <p className="text-slate-700">
                <strong>Solubility</strong> is the maximum amount of a{" "}
                <strong>solute</strong> (like salt or gas) that can dissolve in
                a fixed amount of <strong>solvent</strong> (like water) at a
                given temperature. When no more solute can dissolve, the
                solution is called <strong>saturated</strong>.
              </p>
              <div className="pt-2">
                <img
                  src="/images/solutions/solubility/concept-of-solubility.webp"
                  alt="Unsaturated, Saturated, and Supersaturated Solutions"
                  className="w-full max-w-md mx-auto rounded-xl border border-slate-200 shadow-xs bg-white"
                />
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  2
                </span>
                Rule of Thumb: &ldquo;Like Dissolves Like&rdquo;
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-[#0284C7]">
                    Polar &amp; Ionic Solutes → Polar Solvents:
                  </strong>{" "}
                  Water (<strong>H₂O</strong>) has slightly positive and
                  negative ends. It attracts charged ions in salts like{" "}
                  <strong>NaCl</strong> and <strong>KNO₃</strong> and pulls
                  them into solution.
                </li>
                <li>
                  <strong className="text-amber-700">
                    Non-Polar Solutes → Non-Polar Solvents:
                  </strong>{" "}
                  Molecules without charges, like{" "}
                  <strong>Naphthalene (C₁₀H₈)</strong>, do not mix with water.
                  Instead, they dissolve easily in non-polar solvents like{" "}
                  <strong>Benzene (C₆H₆)</strong>.
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  3
                </span>
                Why Do Some Salts Dissolve While Others Don&rsquo;t?
              </h3>
              <p className="text-slate-700">
                Think of dissolving an ionic salt as a{" "}
                <strong>tug-of-war</strong> between two forces:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong>Lattice Energy:</strong> The strength holding the{" "}
                  + and − ions tightly together inside the crystal.
                </li>
                <li>
                  <strong>Hydration Energy:</strong> The energy released when
                  water molecules surround and pull the ions apart (forming{" "}
                  <em>hydration shells</em>).
                </li>
                <li>
                  <strong className="text-emerald-700">Soluble (NaCl):</strong>{" "}
                  Hydration wins → crystal breaks apart and dissolves!
                </li>
                <li>
                  <strong className="text-rose-700">Insoluble (AgCl):</strong>{" "}
                  Lattice wins → water cannot break the crystal, so it settles
                  at the bottom as a white <strong>precipitate</strong>.
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  4
                </span>
                How Temperature Affects Solubility
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-orange-700">
                    Solids that absorb heat (Endothermic, ΔH_sol &gt; 0, e.g., KNO₃):
                  </strong>{" "}
                  Giving heat helps break the crystal, so{" "}
                  <strong>heating (↑T) increases solubility</strong>.
                </li>
                <li>
                  <strong className="text-cyan-700">
                    Solids that release heat (Exothermic, ΔH_sol &lt; 0, e.g., Li₂SO₄):
                  </strong>{" "}
                  They already give off heat when dissolving, so{" "}
                  <strong>cooling (↓T) increases solubility</strong> (heating
                  actually makes less dissolve).
                </li>
                <li>
                  <strong className="text-[#0284C7]">
                    Gases in Liquids (e.g., O₂ in H₂O):
                  </strong>{" "}
                  Dissolving a gas releases heat. Just like a warm soda goes
                  flat faster, <strong>heating pushes gas bubbles out</strong>,
                  while <strong>cooling (↓T) keeps more gas dissolved</strong>!
                </li>
              </ul>
              <div className="pt-2">
                <img
                  src="/images/solutions/solubility/temperature-solubility.webp"
                  alt="Endothermic vs Exothermic Temperature Effects on Solubility"
                  className="w-full max-w-md mx-auto rounded-xl border border-slate-200 shadow-xs bg-white"
                />
              </div>
            </div>
          </div>

          <div className="p-3.5 border-t border-neutral-300 bg-white shrink-0 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setShowConceptsModal(false)}
              className="px-8 py-2.5 rounded-full font-black text-xs uppercase tracking-wider bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer transform hover:scale-105 active:scale-95"
            >
              RESUME CHALLENGE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
