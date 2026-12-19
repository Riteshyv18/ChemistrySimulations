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
  Wind,
  Gauge,
  Trophy,
  Sparkles,
  X,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import HenrysLaw3D, {
  GAS_META,
  GasId,
  HenryCondition,
  HenryStage,
} from "./HenrysLaw3D";

export interface HenrysLawLevel1GamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

const HENRY_STAGES: HenryStage[] = [
  {
    id: 1,
    title: "Maximize CO₂ Dissolution",
    targetLabel: "Compress CO₂ (Max χ)",
    conceptTag: "Pressure Scaling (p = K_H · χ)",
    defaultGas: "CO2",
    defaultCondition: "1ATM",
  },
  {
    id: 2,
    title: "Most Soluble Gas at 1 atm",
    targetLabel: "Pick Highest Solubility Gas",
    conceptTag: "Inverse K_H Rule",
    defaultGas: "He",
    defaultCondition: "1ATM",
  },
  {
    id: 3,
    title: "Prevent Scuba 'The Bends'",
    targetLabel: "Lowest Blood Solubility Gas",
    conceptTag: "Heliox (High K_H)",
    defaultGas: "N2",
    defaultCondition: "5ATM",
  },
  {
    id: 4,
    title: "Keep Aquatic O₂ High",
    targetLabel: "Maximize O₂ by Temperature",
    conceptTag: "Cold Water Lowers K_H",
    defaultGas: "O2",
    defaultCondition: "HEAT",
  },
  {
    id: 5,
    title: "Depressurize Soda Bottle",
    targetLabel: "Release Dissolved CO₂",
    conceptTag: "Degassing on Pressure Drop",
    defaultGas: "CO2",
    defaultCondition: "5ATM",
  },
  {
    id: 6,
    title: "Spot Henry's Law Deviation",
    targetLabel: "Gas That Reacts With H₂O",
    conceptTag: "Chemical Reaction Deviation",
    defaultGas: "N2",
    defaultCondition: "1ATM",
  },
];

export default function HenrysLawLevel1GamePage({
  onExit,
}: HenrysLawLevel1GamePageProps) {
  const [gameStarted, setGameStarted] = useState(false);
  const [introStep, setIntroStep] = useState<"mission" | "instructions">(
    "mission"
  );

  const [stageIndex, setStageIndex] = useState(0);
  const [gas, setGas] = useState<GasId>(HENRY_STAGES[0].defaultGas);
  const [condition, setCondition] = useState<HenryCondition>(
    HENRY_STAGES[0].defaultCondition
  );
  const [isTesting, setIsTesting] = useState(false);
  const [openMenu, setOpenMenu] = useState<"gas" | "condition" | null>(null);

  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(
    null
  );
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stage = HENRY_STAGES[stageIndex] || HENRY_STAGES[0];
  const isFinalStage = stageIndex === HENRY_STAGES.length - 1;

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

  const handleTestEquilibrium = () => {
    if (isTesting) return;
    clearAutoAdvance();
    setOpenMenu(null);
    setErrorFeedback(null);
    setCorrectBadge(null);
    setIsTesting(true);

    let won = false;
    let reason = "";

    if (stage.id === 1) {
      if (gas === "CO2" && condition === "5ATM") {
        won = true;
      } else if (gas !== "CO2") {
        reason = "Keep CO₂ selected and increase the piston pressure to 5 atm!";
      } else {
        reason =
          "By Henry's Law (χ = p / K_H), select 5 atm to compress the piston and dissolve the maximum CO₂!";
      }
    } else if (stage.id === 2) {
      if (gas === "CO2" && condition === "1ATM") {
        won = true;
      } else if (condition !== "1ATM") {
        reason = "Compare the non-reacting gases at 1 atm.";
      } else {
        reason =
          "At fixed pressure, solubility is inversely proportional to K_H (χ = p / K_H). CO₂ has the lowest K_H among CO₂, O₂, N₂, and He!";
      }
    } else if (stage.id === 3) {
      if (gas === "He") {
        won = true;
      } else {
        reason =
          "Nitrogen (N₂) dissolves too much at high pressure and causes 'the bends' on ascent. Pick Helium (He), which has the highest K_H and lowest blood solubility!";
      }
    } else if (stage.id === 4) {
      if (gas === "O2" && condition === "COOL") {
        won = true;
      } else if (gas !== "O2") {
        reason = "Select Oxygen (O₂) and test which temperature keeps more O₂ dissolved.";
      } else {
        reason =
          "Gas dissolution is exothermic (ΔH_sol < 0). Heating raises K_H and drives O₂ out — select Cool (↓T) to keep aquatic O₂ high!";
      }
    } else if (stage.id === 5) {
      if (gas === "CO2" && condition === "1ATM") {
        won = true;
      } else if (gas !== "CO2") {
        reason = "Keep CO₂ selected to test soda depressurization.";
      } else {
        reason =
          "Drop the pressure from 5 atm down to 1 atm to pop the cap and release dissolved CO₂ bubbles!";
      }
    } else if (stage.id === 6) {
      if (gas === "NH3") {
        won = true;
      } else {
        reason =
          "O₂, N₂, He, and CO₂ mostly follow Henry's Law at low/moderate pressure. Select NH₃, which reacts chemically with water (NH₃ + H₂O ⇌ NH₄⁺ + OH⁻)!";
      }
    }

    autoAdvanceTimerRef.current = setTimeout(() => {
      setIsTesting(false);
      if (won) {
        setCorrectBadge(`Correct! ${stage.conceptTag}`);
        if (isFinalStage) {
          autoAdvanceTimerRef.current = setTimeout(() => {
            setShowCompletionModal(true);
          }, 1100);
        } else {
          autoAdvanceTimerRef.current = setTimeout(() => {
            const next = HENRY_STAGES[stageIndex + 1];
            setStageIndex((prev) => prev + 1);
            setGas(next.defaultGas);
            setCondition(next.defaultCondition);
            setCorrectBadge(null);
          }, 1450);
        }
      } else {
        setErrorFeedback({ reason });
      }
    }, 950);
  };

  const handleResetGame = () => {
    clearAutoAdvance();
    setStageIndex(0);
    setGas(HENRY_STAGES[0].defaultGas);
    setCondition(HENRY_STAGES[0].defaultCondition);
    setIsTesting(false);
    setOpenMenu(null);
    setCorrectBadge(null);
    setErrorFeedback(null);
    setShowCompletionModal(false);
  };

  const show3DLabels =
    gameStarted &&
    !showConceptsModal &&
    !showCompletionModal &&
    !errorFeedback;

  const conditionLabel =
    condition === "1ATM"
      ? "1 atm"
      : condition === "3ATM"
        ? "3 atm"
        : condition === "5ATM"
          ? "5 atm"
          : condition === "COOL"
            ? "Cool (↓T)"
            : "Heat (↑T)";

  return (
    <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans rounded-3xl border border-slate-200 shadow-xl flex flex-col">
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        <HenrysLaw3D
          stage={stage}
          gas={gas}
          condition={condition}
          isTesting={isTesting}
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
                HENRY&apos;S LAW
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.25rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Control the 3D
                piston, pick the right gas and condition, and test gas
                solubility!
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
                        Pick Gas &amp; Condition
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Use the two bottom dropdowns to choose the gas and
                      pressure or temperature.
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md grid grid-cols-2 gap-1.5 w-full max-w-[230px]">
                      <span className="py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-bold text-center">
                        CO₂ ▾
                      </span>
                      <span className="py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 text-[10px] font-bold text-center">
                        5 atm ▾
                      </span>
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
                        Test Equilibrium in 3D
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Tap Test Equilibrium to watch the piston compress gas
                      into the liquid!
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[230px]">
                      <span className="text-[10px] font-black text-[#0284C7] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
                        Target: Compress CO₂
                      </span>
                      <span className="w-full py-1.5 rounded-full bg-[#0284C7] text-white text-[10px] font-bold text-center flex items-center justify-center gap-1">
                        <Play className="w-2.5 h-2.5 fill-white" /> TEST
                        EQUILIBRIUM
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
                  {stage.targetLabel}
                </span>
                <span className="text-[10px] font-mono font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full shrink-0">
                  {stage.id}/{HENRY_STAGES.length}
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

          {/* Bottom Control Dock (2 Rows: 2 Dropdowns + Test Equilibrium) */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl space-y-2">
              {/* Row 1: Gas & Condition Upward Dropdowns */}
              <div className="grid grid-cols-2 gap-2">
                {/* Gas Dropdown */}
                <div className="relative">
                  {openMenu === "gas" && !isTesting && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-sky-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {(["CO2", "O2", "N2", "He", "NH3"] as GasId[]).map(
                        (gId) => {
                          const isSelected = gas === gId;
                          return (
                            <button
                              key={gId}
                              type="button"
                              onClick={() => {
                                setGas(gId);
                                setOpenMenu(null);
                              }}
                              className={`w-full text-left px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-between ${
                                isSelected
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : "text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <span>{GAS_META[gId].label}</span>
                              <span className="text-[10px] font-mono text-slate-500">
                                {GAS_META[gId].khLabel.replace("K_H = ", "")}
                              </span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isTesting}
                    onClick={() =>
                      setOpenMenu((prev) => (prev === "gas" ? null : "gas"))
                    }
                    className="w-full py-2 px-2.5 rounded-xl border bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-800 font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Wind className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        Gas: {GAS_META[gas].label}
                      </span>
                    </span>
                    {openMenu === "gas" ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                  </button>
                </div>

                {/* Condition Dropdown */}
                <div className="relative">
                  {openMenu === "condition" && !isTesting && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {(
                        [
                          { id: "1ATM", label: "1 atm" },
                          { id: "3ATM", label: "3 atm" },
                          { id: "5ATM", label: "5 atm" },
                          { id: "COOL", label: "Cool (↓T)" },
                          { id: "HEAT", label: "Heat (↑T)" },
                        ] as const
                      ).map((cItem) => {
                        const isSelected = condition === cItem.id;
                        return (
                          <button
                            key={cItem.id}
                            type="button"
                            onClick={() => {
                              setCondition(cItem.id);
                              setOpenMenu(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? "bg-slate-100 text-slate-900 border border-slate-300"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span>{cItem.label}</span>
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
                    disabled={isTesting}
                    onClick={() =>
                      setOpenMenu((prev) =>
                        prev === "condition" ? null : "condition"
                      )
                    }
                    className={`w-full py-2 px-2.5 rounded-xl border font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50 ${
                      condition === "HEAT"
                        ? "bg-orange-50 hover:bg-orange-100 border-orange-200 text-orange-800"
                        : condition === "COOL"
                          ? "bg-cyan-50 hover:bg-cyan-100 border-cyan-200 text-cyan-800"
                          : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Gauge className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{conditionLabel}</span>
                    </span>
                    {openMenu === "condition" ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                  </button>
                </div>
              </div>

              {/* Row 2: Test Equilibrium Button */}
              <button
                type="button"
                disabled={isTesting}
                onClick={handleTestEquilibrium}
                className={`w-full py-2.5 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 ${
                  isTesting
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-sky-600/25"
                }`}
              >
                <Play
                  className={`w-3.5 h-3.5 fill-current ${
                    isTesting ? "animate-pulse" : ""
                  }`}
                />
                <span>
                  {isTesting ? "TESTING..." : "TEST EQUILIBRIUM"}
                </span>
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
                    onClick={() => setErrorFeedback(null)}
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
                    onClick={() => setErrorFeedback(null)}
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
                You mastered all 6 Henry&apos;s Law experiments in 3D!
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
                Henry&apos;s Law Guide
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Gas Solubility, Pressure, K_H &amp; Temperature Effects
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
                What is Henry&apos;s Law?
              </h3>
              <p className="text-slate-700">
                At constant temperature, the solubility of a gas in a liquid is
                directly proportional to its partial pressure above the liquid:{" "}
                <strong>p = K_H · χ_gas</strong> (or{" "}
                <strong>C = k · p</strong>). Pressing a piston down compresses
                the gas, doubles the pressure, and doubles the amount of gas
                dissolved in the liquid.
              </p>
              <p className="text-slate-700">
                If you plot <strong>partial pressure (p)</strong> against{" "}
                <strong>mole fraction (χ)</strong>, you get a straight line
                passing through the origin whose slope equals{" "}
                <strong>K_H</strong>.
              </p>
              <div className="pt-2">
                <img
                  src="/images/solutions/henrys_law/pressure-piston.webp"
                  alt="Effect of Low Pressure vs High Pressure on Gas Solubility"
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
                What Does K_H Tell Us?
              </h3>
              <p className="text-slate-700">
                Since <strong>χ = p / K_H</strong>, a{" "}
                <strong>higher K_H</strong> means{" "}
                <strong>lower solubility</strong> at the same pressure. Every
                gas–solvent pair has its own K_H value (for example, at 298 K in
                water: <strong>CO₂</strong> = 1.67 kbar, <strong>O₂</strong> =
                34.9 kbar, <strong>N₂</strong> = 76.5 kbar,{" "}
                <strong>He</strong> = 145 kbar).
              </p>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  3
                </span>
                Real-Life Applications
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-[#0284C7]">Soda Bottles:</strong>{" "}
                  Sealed under high CO₂ pressure to keep more CO₂ dissolved;
                  opening the cap drops pressure and releases fizzy bubbles.
                </li>
                <li>
                  <strong className="text-amber-700">
                    Scuba Diving (The Bends):
                  </strong>{" "}
                  Deep underwater, high pressure forces N₂ into blood; rising too
                  fast forms painful N₂ bubbles. Tanks add{" "}
                  <strong>Helium (He)</strong> because its very high K_H keeps
                  it from dissolving much.
                </li>
                <li>
                  <strong className="text-rose-700">
                    High-Altitude Anoxia:
                  </strong>{" "}
                  Low O₂ partial pressure in the mountains lowers dissolved O₂
                  in blood, causing weakness.
                </li>
              </ul>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  4
                </span>
                Temperature &amp; Limitations
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>
                  <strong className="text-cyan-700">
                    Temperature (ΔH_sol &lt; 0):
                  </strong>{" "}
                  Cooling lowers K_H and keeps more <strong>O₂</strong>{" "}
                  dissolved for aquatic life. Heating raises K_H and pushes gas
                  bubbles out.
                </li>
                <li>
                  <strong className="text-violet-700">
                    When Henry&apos;s Law Fails:
                  </strong>{" "}
                  It does not hold at very high pressure, very low temperature,
                  or when a gas reacts chemically with the solvent (e.g.,{" "}
                  <strong>NH₃ + H₂O ⇌ NH₄⁺ + OH⁻</strong> or{" "}
                  <strong>HCl</strong> in water).
                </li>
              </ul>
              <div className="pt-2">
                <img
                  src="/images/solutions/henrys_law/temperature-gas.webp"
                  alt="Effect of Cold vs Warm Temperature on Gas Solubility"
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

