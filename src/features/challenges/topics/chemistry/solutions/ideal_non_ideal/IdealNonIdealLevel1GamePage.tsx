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
  FlaskConical,
  Activity,
  Trophy,
  Sparkles,
  X,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import IdealNonIdeal3D, {
  DeviationChoice,
  IdealStage,
  LiquidBId,
} from "./IdealNonIdeal3D";

export interface IdealNonIdealLevel1GamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

const LIQUID_B_OPTIONS: LiquidBId[] = [
  "Toluene",
  "Cyclohexane",
  "Chloroform",
  "Water",
  "CS2",
];

const IDEAL_STAGES: IdealStage[] = [
  {
    id: 1,
    liquidA: "Benzene",
    targetLabel: "Ideal Solution",
    conceptTag: "Ideal Solution (Raoult's Law)",
    correctLiquidB: "Toluene",
    correctDeviation: "ideal",
    defaultLiquidB: "Water",
    defaultDeviation: "ideal",
    successNote:
      "Benzene + Toluene have matching dispersion forces, so ΔH_mix = 0 and ΔV_mix = 0!",
  },
  {
    id: 2,
    liquidA: "Ethanol",
    targetLabel: "Positive Deviation",
    conceptTag: "Positive Deviation",
    correctLiquidB: "Cyclohexane",
    correctDeviation: "positive",
    defaultLiquidB: "Toluene",
    defaultDeviation: "positive",
    successNote:
      "Nonpolar Cyclohexane breaks Ethanol H-bonds, expanding volume and raising vapour pressure!",
  },
  {
    id: 3,
    liquidA: "Acetone",
    targetLabel: "Negative Deviation",
    conceptTag: "Negative Deviation",
    correctLiquidB: "Chloroform",
    correctDeviation: "negative",
    defaultLiquidB: "CS2",
    defaultDeviation: "negative",
    successNote:
      "Chloroform forms a new H-bond with Acetone, releasing heat (ΔH < 0) and contracting volume!",
  },
  {
    id: 4,
    liquidA: "Ethanol",
    targetLabel: "Min-Boiling Azeotrope (95.6%)",
    conceptTag: "Min-Boiling Azeotrope",
    correctLiquidB: "Water",
    correctDeviation: "positive",
    defaultLiquidB: "Chloroform",
    defaultDeviation: "ideal",
    successNote:
      "95.6% Ethanol + Water shows positive deviation and forms a minimum-boiling azeotrope!",
  },
  {
    id: 5,
    liquidA: "HNO₃",
    targetLabel: "Max-Boiling Azeotrope (68%)",
    conceptTag: "Max-Boiling Azeotrope",
    correctLiquidB: "Water",
    correctDeviation: "negative",
    defaultLiquidB: "Cyclohexane",
    defaultDeviation: "positive",
    successNote:
      "68% HNO₃ + Water shows strong negative deviation and forms a maximum-boiling azeotrope!",
  },
  {
    id: 6,
    liquidA: "Acetone",
    targetLabel: "Positive Deviation",
    conceptTag: "Positive Deviation (Acetone + CS₂)",
    correctLiquidB: "CS2",
    correctDeviation: "positive",
    defaultLiquidB: "Chloroform",
    defaultDeviation: "negative",
    successNote:
      "Acetone + CS₂ weakens dipolar attractions, raising vapour pressure above Raoult's law!",
  },
];

export default function IdealNonIdealLevel1GamePage({
  onExit,
}: IdealNonIdealLevel1GamePageProps) {
  const [gameStarted, setGameStarted] = useState(false);
  const [introStep, setIntroStep] = useState<"mission" | "instructions">(
    "mission"
  );

  const [stageIndex, setStageIndex] = useState(0);
  const [liquidB, setLiquidB] = useState<LiquidBId>(
    IDEAL_STAGES[0].defaultLiquidB
  );
  const [deviation, setDeviation] = useState<DeviationChoice>(
    IDEAL_STAGES[0].defaultDeviation
  );
  const [observedDeviation, setObservedDeviation] = useState<
    DeviationChoice | "idle"
  >("idle");
  const [isAnimating, setIsAnimating] = useState(false);
  const [openMenu, setOpenMenu] = useState<"liquid" | "deviation" | null>(null);

  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(
    null
  );
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stage = IDEAL_STAGES[stageIndex] || IDEAL_STAGES[0];
  const isFinalStage = stageIndex === IDEAL_STAGES.length - 1;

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
    setOpenMenu(null);
    setErrorFeedback(null);
    setCorrectBadge(null);
    setIsAnimating(true);

    // Show actual physical behaviour of chosen pair if known, else chosen deviation
    let actualBehavior: DeviationChoice = deviation;
    if (stage.liquidA === "Benzene" && liquidB === "Toluene") {
      actualBehavior = "ideal";
    } else if (
      (stage.liquidA === "Ethanol" &&
        (liquidB === "Cyclohexane" || liquidB === "Water")) ||
      (stage.liquidA === "Acetone" && liquidB === "CS2")
    ) {
      actualBehavior = "positive";
    } else if (
      (stage.liquidA === "Acetone" && liquidB === "Chloroform") ||
      (stage.liquidA === "HNO₃" && liquidB === "Water")
    ) {
      actualBehavior = "negative";
    }

    setObservedDeviation(actualBehavior);

    const won =
      liquidB === stage.correctLiquidB &&
      deviation === stage.correctDeviation;

    let reason = "";
    if (!won) {
      if (liquidB !== stage.correctLiquidB) {
        const displayB = liquidB === "CS2" ? "CS₂" : liquidB;
        reason = `Mixing ${stage.liquidA} with ${displayB} does not match "${stage.targetLabel}". Try another liquid!`;
      } else {
        const displayB = liquidB === "CS2" ? "CS₂" : liquidB;
        reason = `${stage.liquidA} + ${displayB} is right, but check the deviation type for "${stage.targetLabel}"!`;
      }
    }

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
            const next = IDEAL_STAGES[stageIndex + 1];
            setStageIndex((prev) => prev + 1);
            setLiquidB(next.defaultLiquidB);
            setDeviation(next.defaultDeviation);
            setObservedDeviation("idle");
            setCorrectBadge(null);
          }, 1450);
        }
      } else {
        autoAdvanceTimerRef.current = setTimeout(() => {
          setErrorFeedback({ reason });
        }, 1500);
      }
    }, 1000);
  };

  const handleResetGame = () => {
    clearAutoAdvance();
    setStageIndex(0);
    setLiquidB(IDEAL_STAGES[0].defaultLiquidB);
    setDeviation(IDEAL_STAGES[0].defaultDeviation);
    setObservedDeviation("idle");
    setIsAnimating(false);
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

  const deviationLabel =
    deviation === "ideal"
      ? "Ideal"
      : deviation === "positive"
        ? "Positive"
        : "Negative";

  return (
    <div className="w-full h-full min-h-0 bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans rounded-3xl border border-slate-200 shadow-xl flex flex-col">
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        <IdealNonIdeal3D
          stage={stage}
          liquidB={liquidB}
          observedDeviation={observedDeviation}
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
                IDEAL &amp; NON-IDEAL SOLUTIONS
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.25rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Pair the right
                liquids and spot Ideal, Positive, or Negative deviations!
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
                        Pick Liquid B &amp; Deviation
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Choose the second liquid and whether mixing is Ideal,
                      Positive (+ΔH), or Negative (−ΔH).
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md grid grid-cols-2 gap-1.5 w-full max-w-[230px]">
                      <span className="py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-bold text-center">
                        Chloroform ▾
                      </span>
                      <span className="py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-800 text-[10px] font-bold text-center">
                        Negative ▾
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
                        Mix &amp; Observe in 3D
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2.5">
                      Tap Mix &amp; Observe to see the meniscus expand or shrink
                      and the thermometer glow!
                    </p>
                  </div>

                  <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-3 mt-3">
                    <div className="bg-white rounded-xl p-3 shadow-md flex flex-col items-center gap-2 w-full max-w-[230px]">
                      <span className="text-[10px] font-black text-[#0284C7] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
                        Target: Acetone + ?
                      </span>
                      <span className="w-full py-1.5 rounded-full bg-[#0284C7] text-white text-[10px] font-bold text-center flex items-center justify-center gap-1">
                        <Play className="w-2.5 h-2.5 fill-white" /> MIX &amp;
                        OBSERVE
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
                  {stage.liquidA} + ? → {stage.targetLabel}
                </span>
                <span className="text-[10px] font-mono font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full shrink-0">
                  {stage.id}/{IDEAL_STAGES.length}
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

          {/* Bottom Control Dock (2 Rows: 2 Dropdowns + Mix & Observe) */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl space-y-2">
              {/* Row 1: Liquid B & Deviation Upward Dropdowns */}
              <div className="grid grid-cols-2 gap-2">
                {/* Liquid B Dropdown */}
                <div className="relative">
                  {openMenu === "liquid" && !isAnimating && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-sky-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {LIQUID_B_OPTIONS.map((opt) => {
                        const isSelected = liquidB === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setLiquidB(opt);
                              setObservedDeviation("idle");
                              setOpenMenu(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? "bg-sky-50 text-sky-700 border border-sky-200"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span>{opt === "CS2" ? "CS₂" : opt}</span>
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
                      setOpenMenu((prev) =>
                        prev === "liquid" ? null : "liquid"
                      )
                    }
                    className="w-full py-2 px-2.5 rounded-xl border bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-800 font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        + {liquidB === "CS2" ? "CS₂" : liquidB}
                      </span>
                    </span>
                    {openMenu === "liquid" ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                  </button>
                </div>

                {/* Deviation Dropdown */}
                <div className="relative">
                  {openMenu === "deviation" && !isAnimating && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {(
                        [
                          { id: "ideal", label: "Ideal Solution" },
                          { id: "positive", label: "Positive Deviation" },
                          { id: "negative", label: "Negative Deviation" },
                        ] as const
                      ).map((dItem) => {
                        const isSelected = deviation === dItem.id;
                        return (
                          <button
                            key={dItem.id}
                            type="button"
                            onClick={() => {
                              setDeviation(dItem.id);
                              setOpenMenu(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? "bg-slate-100 text-slate-900 border border-slate-300"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span>{dItem.label}</span>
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
                      setOpenMenu((prev) =>
                        prev === "deviation" ? null : "deviation"
                      )
                    }
                    className={`w-full py-2 px-2.5 rounded-xl border font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50 ${
                      deviation === "positive"
                        ? "bg-cyan-50 hover:bg-cyan-100 border-cyan-200 text-cyan-800"
                        : deviation === "negative"
                          ? "bg-violet-50 hover:bg-violet-100 border-violet-200 text-violet-800"
                          : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Activity className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{deviationLabel}</span>
                    </span>
                    {openMenu === "deviation" ? (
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
                onClick={handleMixAndObserve}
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
                      setObservedDeviation("idle");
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
                      setObservedDeviation("idle");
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
                You mastered Ideal &amp; Non-Ideal Solutions in 3D!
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
                Ideal &amp; Non-Ideal Solutions Guide
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Raoult&apos;s Law Deviations, ΔH_mix, ΔV_mix &amp; Azeotropes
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
                Ideal Solutions (ΔH_mix = 0, ΔV_mix = 0)
              </h3>
              <p className="text-slate-700">
                When A–B attractions match A–A and B–B attractions (like{" "}
                <strong>Benzene + Toluene</strong> or{" "}
                <strong>n-Hexane + n-Heptane</strong>), there is no heat change
                and no volume expansion or contraction. Vapour pressure obeys
                Raoult&apos;s law exactly.
              </p>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  2
                </span>
                Positive Deviation (P_obs &gt; P_ideal)
              </h3>
              <p className="text-slate-700">
                When A–B forces are <strong>weaker</strong> (e.g.,{" "}
                <strong>Ethanol + Cyclohexane</strong> or{" "}
                <strong>Acetone + CS₂</strong>), molecules escape more easily:
                volume expands (<strong>ΔV_mix &gt; 0</strong>), the flask cools
                (<strong>ΔH_mix &gt; 0</strong>), and large positive deviations
                form <strong>minimum-boiling azeotropes</strong> (e.g., 95.6%
                Ethanol + Water).
              </p>
              <div className="pt-2">
                <div className="w-full max-w-md mx-auto rounded-2xl border border-sky-200 shadow-xs bg-white p-3.5 space-y-2">
                  <svg
                    viewBox="0 0 400 220"
                    className="w-full h-auto block"
                    role="img"
                    aria-label="Simple Positive Deviation Graph"
                  >
                    <text
                      x="200"
                      y="18"
                      textAnchor="middle"
                      fontSize="13.5"
                      fontWeight="800"
                      fill="#0369A1"
                    >
                      Positive Deviation: Curve Bows UP (P_obs &gt; P_ideal)
                    </text>

                    {/* Axes */}
                    <line x1="55" y1="38" x2="55" y2="185" stroke="#334155" strokeWidth="2" />
                    <line x1="55" y1="185" x2="365" y2="185" stroke="#334155" strokeWidth="2" />

                    {/* Shaded area between ideal and positive curve */}
                    <path
                      d="M 55 140 Q 200 42 365 65 L 55 140 Z"
                      fill="#E0F2FE"
                      opacity="0.7"
                    />

                    {/* Ideal dashed line */}
                    <line
                      x1="55"
                      y1="140"
                      x2="365"
                      y2="65"
                      stroke="#94A3B8"
                      strokeWidth="2.2"
                      strokeDasharray="6,5"
                    />

                    {/* Positive deviation curve */}
                    <path
                      d="M 55 140 Q 200 42 365 65"
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="3.5"
                    />

                    {/* Upward arrow showing higher pressure */}
                    <line x1="210" y1="101" x2="210" y2="73" stroke="#0369A1" strokeWidth="2.2" />
                    <polygon points="210,66 205,75 215,75" fill="#0369A1" />

                    {/* Labels */}
                    <text x="195" y="54" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0284C7">
                      Observed (Higher P)
                    </text>
                    <text x="235" y="122" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#64748B">
                      Ideal (Raoult&apos;s Law)
                    </text>

                    <text x="46" y="144" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#334155">p°B</text>
                    <text x="373" y="69" textAnchor="start" fontSize="11.5" fontWeight="700" fill="#334155">p°A</text>
                    <text x="55" y="203" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">0</text>
                    <text x="365" y="203" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">1</text>
                    <text x="210" y="213" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
                      Mole Fraction
                    </text>
                    <text
                      x="18"
                      y="112"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#475569"
                      transform="rotate(-90 18 112)"
                    >
                      Vapour Pressure
                    </text>
                  </svg>
                  <div className="bg-sky-50 border border-sky-100 rounded-xl px-3 py-1.5 text-center text-xs font-bold text-sky-900">
                    Weaker A–B forces → more molecules escape → ΔH_mix &gt; 0, ΔV_mix &gt; 0
                  </div>
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  3
                </span>
                Negative Deviation (P_obs &lt; P_ideal)
              </h3>
              <p className="text-slate-700">
                When A–B forces are <strong>stronger</strong> (e.g., new H-bond
                in <strong>Chloroform + Acetone</strong>, or{" "}
                <strong>HNO₃ + Water</strong>), molecules are held tightly:
                volume contracts (<strong>ΔV_mix &lt; 0</strong>), the flask
                warms (<strong>ΔH_mix &lt; 0</strong>), and large negative
                deviations form <strong>maximum-boiling azeotropes</strong>{" "}
                (e.g., 68% HNO₃ + Water).
              </p>
              <div className="pt-2">
                <div className="w-full max-w-md mx-auto rounded-2xl border border-violet-200 shadow-xs bg-white p-3.5 space-y-2">
                  <svg
                    viewBox="0 0 400 220"
                    className="w-full h-auto block"
                    role="img"
                    aria-label="Simple Negative Deviation Graph"
                  >
                    <text
                      x="200"
                      y="18"
                      textAnchor="middle"
                      fontSize="13.5"
                      fontWeight="800"
                      fill="#7E22CE"
                    >
                      Negative Deviation: Curve Bows DOWN (P_obs &lt; P_ideal)
                    </text>

                    {/* Axes */}
                    <line x1="55" y1="38" x2="55" y2="185" stroke="#334155" strokeWidth="2" />
                    <line x1="55" y1="185" x2="365" y2="185" stroke="#334155" strokeWidth="2" />

                    {/* Shaded area between ideal and negative curve */}
                    <path
                      d="M 55 130 Q 220 175 365 60 L 55 130 Z"
                      fill="#F3E8FF"
                      opacity="0.8"
                    />

                    {/* Ideal dashed line */}
                    <line
                      x1="55"
                      y1="130"
                      x2="365"
                      y2="60"
                      stroke="#94A3B8"
                      strokeWidth="2.2"
                      strokeDasharray="6,5"
                    />

                    {/* Negative deviation curve */}
                    <path
                      d="M 55 130 Q 220 175 365 60"
                      fill="none"
                      stroke="#9333EA"
                      strokeWidth="3.5"
                    />

                    {/* Downward arrow showing lower pressure */}
                    <line x1="210" y1="96" x2="210" y2="128" stroke="#7E22CE" strokeWidth="2.2" />
                    <polygon points="210,135 205,126 215,126" fill="#7E22CE" />

                    {/* Labels */}
                    <text x="180" y="76" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#64748B">
                      Ideal (Raoult&apos;s Law)
                    </text>
                    <text x="215" y="156" textAnchor="middle" fontSize="12" fontWeight="800" fill="#7E22CE">
                      Observed (Lower P)
                    </text>

                    <text x="46" y="134" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#334155">p°B</text>
                    <text x="373" y="64" textAnchor="start" fontSize="11.5" fontWeight="700" fill="#334155">p°A</text>
                    <text x="55" y="203" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">0</text>
                    <text x="365" y="203" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">1</text>
                    <text x="210" y="213" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
                      Mole Fraction
                    </text>
                    <text
                      x="18"
                      y="112"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#475569"
                      transform="rotate(-90 18 112)"
                    >
                      Vapour Pressure
                    </text>
                  </svg>
                  <div className="bg-violet-50 border border-violet-100 rounded-xl px-3 py-1.5 text-center text-xs font-bold text-violet-900">
                    Stronger A–B forces → fewer molecules escape → ΔH_mix &lt; 0, ΔV_mix &lt; 0
                  </div>
                </div>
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

