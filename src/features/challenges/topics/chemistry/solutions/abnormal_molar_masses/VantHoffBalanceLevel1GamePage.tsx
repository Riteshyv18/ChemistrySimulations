"use client";

import React, { useEffect, useRef, useState } from "react";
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
  Scale,
  Beaker,
  Trophy,
  Sparkles,
  X,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import VantHoffBalance3D, {
  ConditionChoice,
  SOLUTE_MCALC,
  SoluteChoice,
  VantHoffStage,
  computeActualI,
} from "./VantHoffBalance3D";
import VantHoffReactionArena3D from "./VantHoffReactionArena3D";

export interface VantHoffBalanceLevel1GamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

const SOLUTE_OPTIONS: { id: SoluteChoice; label: string }[] = [
  { id: "Urea", label: "Urea (NH₂CONH₂)" },
  { id: "NaCl", label: "NaCl" },
  { id: "CaCl2", label: "CaCl₂" },
  { id: "K4[Fe(CN)6]", label: "K₄[Fe(CN)₆]" },
  { id: "CH3COOH", label: "CH₃COOH" },
];

const CONDITION_OPTIONS: { id: ConditionChoice; label: string }[] = [
  { id: "water_100", label: "Water (100% α)" },
  { id: "water_50", label: "Water (50% α)" },
  { id: "benzene_dimer", label: "Benzene (Dimer)" },
];

const VANT_HOFF_STAGES: VantHoffStage[] = [
  {
    id: 1,
    targetLabel: "i = 1.0",
    conceptTag: "Non-Electrolyte (i = 1)",
    correctSolute: "Urea",
    correctCondition: "water_100",
    defaultSolute: "NaCl",
    defaultCondition: "water_100",
    expectedI: 1.0,
    mCalc: 60,
    successNote:
      "Urea is a non-electrolyte (i = 1), so M_obs = M_calc = 60 g/mol and the balance stays level!",
  },
  {
    id: 2,
    targetLabel: "i = 2.0",
    conceptTag: "1:1 Electrolyte (i = 2)",
    correctSolute: "NaCl",
    correctCondition: "water_100",
    defaultSolute: "Urea",
    defaultCondition: "water_100",
    expectedI: 2.0,
    mCalc: 58.5,
    successNote:
      "NaCl splits into Na⁺ + Cl⁻ (i = 2), cutting observed molar mass in half to 29.3 g/mol!",
  },
  {
    id: 3,
    targetLabel: "i = 5.0",
    conceptTag: "Coordination Complex (i = 5)",
    correctSolute: "K4[Fe(CN)6]",
    correctCondition: "water_100",
    defaultSolute: "CaCl2",
    defaultCondition: "water_100",
    expectedI: 5.0,
    mCalc: 368,
    successNote:
      "K₄[Fe(CN)₆] dissociates into 4 K⁺ + [Fe(CN)₆]⁴⁻ = 5 ions (not 11!), giving i = 5.",
  },
  {
    id: 4,
    targetLabel: "i = 0.5",
    conceptTag: "Association in Benzene (i = 0.5)",
    correctSolute: "CH3COOH",
    correctCondition: "benzene_dimer",
    defaultSolute: "CH3COOH",
    defaultCondition: "water_100",
    expectedI: 0.5,
    mCalc: 60,
    successNote:
      "Acetic acid forms H-bonded dimers in benzene (i = 0.5), doubling M_obs to 120 g/mol!",
  },
  {
    id: 5,
    targetLabel: "i = 1.5",
    conceptTag: "Degree of Dissociation (α = 50%)",
    correctSolute: "NaCl",
    correctCondition: "water_50",
    defaultSolute: "NaCl",
    defaultCondition: "water_100",
    expectedI: 1.5,
    mCalc: 58.5,
    successNote:
      "At α = 0.50, i = 1 + (2 − 1)(0.50) = 1.50, giving M_obs = 58.5 / 1.5 = 39.0 g/mol!",
  },
  {
    id: 6,
    targetLabel: "i = 3.0",
    conceptTag: "1:2 Electrolyte (i = 3)",
    correctSolute: "CaCl2",
    correctCondition: "water_100",
    defaultSolute: "NaCl",
    defaultCondition: "water_100",
    expectedI: 3.0,
    mCalc: 111,
    successNote:
      "CaCl₂ yields Ca²⁺ + 2 Cl⁻ (3 ions, i = 3), lowering observed molar mass to 37.0 g/mol!",
  },
];

export default function VantHoffBalanceLevel1GamePage({
  difficulty = "level1",
  onExit,
}: VantHoffBalanceLevel1GamePageProps) {
  const isAutoplay = difficulty === "autoplay" || difficulty === "auto";

  const [gameStarted, setGameStarted] = useState(isAutoplay);
  const [introStep, setIntroStep] = useState<"mission" | "instructions">(
    "mission"
  );

  const [stageIndex, setStageIndex] = useState(0);
  const [solute, setSolute] = useState<SoluteChoice>(
    isAutoplay ? "NaCl" : VANT_HOFF_STAGES[0].defaultSolute
  );
  const [condition, setCondition] = useState<ConditionChoice>(
    isAutoplay ? "water_100" : VANT_HOFF_STAGES[0].defaultCondition
  );
  const [observedI, setObservedI] = useState<number | null>(
    isAutoplay ? 2.0 : null
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const [openMenu, setOpenMenu] = useState<"solute" | "condition" | null>(null);

  const [correctBadge, setCorrectBadge] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<{ reason: string } | null>(
    null
  );
  const [showConceptsModal, setShowConceptsModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  // Interactive Slider Sandbox state (used when isAutoplay is true)
  const [autoMode, setAutoMode] = useState<"dissociation" | "dimerization">(
    "dissociation"
  );
  const [ionCountN, setIonCountN] = useState<number>(2);
  const [alphaPct, setAlphaPct] = useState<number>(0);
  const [betaPct, setBetaPct] = useState<number>(0);

  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stage = VANT_HOFF_STAGES[stageIndex] || VANT_HOFF_STAGES[0];
  const isFinalStage = stageIndex === VANT_HOFF_STAGES.length - 1;

  // Compute live values for Option 1 Slider Sandbox
  const autoSolute: SoluteChoice =
    autoMode === "dimerization"
      ? "CH3COOH"
      : ionCountN === 2
        ? "NaCl"
        : ionCountN === 3
          ? "CaCl2"
          : "K4[Fe(CN)6]";
  const autoCondition: ConditionChoice =
    autoMode === "dimerization" ? "benzene_dimer" : "water_100";
  const autoI =
    autoMode === "dissociation"
      ? 1 + (ionCountN - 1) * (alphaPct / 100)
      : 1 - 0.5 * (betaPct / 100);
  const autoFraction =
    autoMode === "dissociation" ? alphaPct / 100 : betaPct / 100;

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

  const handleWeighAndObserve = () => {
    if (isAnimating) return;
    clearAutoAdvance();
    setOpenMenu(null);
    setErrorFeedback(null);
    setCorrectBadge(null);
    setIsAnimating(true);

    const actualI = computeActualI(solute, condition);
    setObservedI(actualI);

    const won =
      solute === stage.correctSolute && condition === stage.correctCondition;

    let reason = "";
    if (!won) {
      const mObs = (SOLUTE_MCALC[solute] / actualI).toFixed(1);
      reason = `Your selection gave i = ${actualI.toFixed(2)} (M_obs = ${mObs} g/mol), which doesn't match "${stage.targetLabel}". Try another solute or condition!`;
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
            const next = VANT_HOFF_STAGES[stageIndex + 1];
            setStageIndex((prev) => prev + 1);
            setSolute(next.defaultSolute);
            setCondition(next.defaultCondition);
            setObservedI(null);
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
    setSolute(VANT_HOFF_STAGES[0].defaultSolute);
    setCondition(VANT_HOFF_STAGES[0].defaultCondition);
    setObservedI(null);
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

  const displaySolute =
    SOLUTE_OPTIONS.find((s) => s.id === solute)?.label || solute;
  const displayCond =
    CONDITION_OPTIONS.find((c) => c.id === condition)?.label || condition;

  return (
    <div
      className={`w-full bg-[#F8FAFC] text-[#1E293B] relative overflow-hidden select-none font-sans flex flex-col ${
        isAutoplay
          ? "min-h-[737px] h-full"
          : "h-full min-h-0 rounded-3xl border border-slate-200 shadow-xl"
      }`}
    >
      {/* ── FULL-SCREEN 3D CANVAS ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#F8FAFC]">
        {isAutoplay ? (
          <VantHoffReactionArena3D
            mode={autoMode}
            ionCountN={ionCountN}
            alphaPct={alphaPct}
            betaPct={betaPct}
          />
        ) : (
          <VantHoffBalance3D
            stage={stage}
            solute={solute}
            condition={condition}
            observedI={observedI}
            isAnimating={isAnimating}
            showLabels={show3DLabels}
          />
        )}
      </div>

      {/* ── SCREEN 1: INTRO MISSION & INSTRUCTIONS OVERLAY ───────────────────── */}
      {!isAutoplay && !gameStarted && (
        <div className="absolute inset-0 z-40 flex flex-col justify-between p-2 sm:p-4 bg-white/95 backdrop-blur-md overflow-y-auto rounded-3xl">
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

          {introStep === "mission" && (
            <div className="max-w-3xl mx-auto my-auto text-center space-y-3 sm:space-y-5 z-10 px-2 sm:px-4 py-2 animate-in fade-in duration-200">
              <div className="text-[#2563EB] text-[10px] sm:text-sm font-mono font-bold tracking-[0.25em] uppercase">
                ABNORMAL MOLAR MASSES &amp; VAN&apos;T HOFF FACTOR
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-[3.1rem] font-extrabold text-[#1E293B] tracking-tight leading-tight drop-shadow-sm">
                <span className="text-[#2563EB]">MISSION:</span> Match the
                solute and solvent to hit the target van&apos;t Hoff factor
                (i)!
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
            <div className="w-full max-w-4xl mx-auto my-auto flex flex-col justify-center z-10 px-2 sm:px-4 py-2 animate-in fade-in slide-in-from-right-4 duration-200">
              <h2 className="text-center text-base sm:text-xl font-black text-slate-800 uppercase tracking-wider mb-3 sm:mb-4 shrink-0">
                INSTRUCTIONS TO PLAY
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-stretch">
                {/* Card 1 */}
                <div className="bg-white rounded-3xl p-3.5 sm:p-4 shadow-md border border-slate-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        1
                      </div>
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-800 leading-tight">
                        Pick Solute &amp; Solvent Condition
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2">
                      Choose a solute and solvent condition using the two
                      dropdowns in the bottom dock.
                    </p>
                  </div>

                  <div className="w-full h-24 sm:h-28 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-2.5 mt-2.5">
                    <div className="grid grid-cols-2 gap-2 w-full max-w-[230px]">
                      <span className="py-2 px-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 font-bold text-[10px] text-center">
                        Solute
                      </span>
                      <span className="py-2 px-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 font-bold text-[10px] text-center">
                        Condition
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card 2 */}
                <div className="bg-white rounded-3xl p-3.5 sm:p-4 shadow-md border border-slate-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        2
                      </div>
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-800 leading-tight">
                        Weigh &amp; Observe the Balance
                      </h3>
                    </div>
                    <p className="text-slate-600 font-medium text-xs sm:text-sm leading-snug mt-2">
                      Tap Weigh &amp; Observe to see if the right pan rises
                      lighter or drops heavier!
                    </p>
                  </div>

                  <div className="w-full h-24 sm:h-28 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-2.5 mt-2.5">
                    <div className="bg-white rounded-xl p-2.5 shadow-md flex flex-col items-center gap-1.5 w-full max-w-[230px]">
                      <span className="text-[10px] font-black text-[#0284C7] bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
                        M_obs = M_calc / i
                      </span>
                      <span className="w-full py-1.5 rounded-full bg-[#0284C7] text-white text-[10px] font-bold text-center flex items-center justify-center gap-1">
                        <Play className="w-2.5 h-2.5 fill-white" /> WEIGH &amp;
                        OBSERVE
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-5 sm:pt-6 pb-2 flex items-center justify-center gap-3 sm:gap-4 shrink-0">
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
      {gameStarted && !isAutoplay && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-3.5">
          <div className="space-y-2 pointer-events-auto">
            <header className="w-full flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleExit}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white font-mono font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition active:scale-95 shadow-md cursor-pointer shrink-0"
                title="Exit Simulation"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>EXIT</span>
              </button>

              <div className="flex-1" />

              <button
                type="button"
                onClick={() => setShowConceptsModal(true)}
                className="px-4 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition active:scale-95 shadow-md shadow-sky-600/25 cursor-pointer flex items-center gap-1.5 shrink-0"
                title="View Explanation"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Explanation</span>
              </button>
            </header>

            <div className="flex flex-col items-center gap-1.5 pt-0.5">
              <div className="px-3 py-1 rounded-2xl bg-sky-50/95 border border-sky-200 text-slate-800 shadow-xs flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 select-none max-w-full text-center">
                <span className="text-[11px] sm:text-xs font-black text-[#0284C7] shrink-0">
                  Target:
                </span>
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-900">
                  {stage.targetLabel}
                </span>
                <span className="text-[10px] font-mono font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full shrink-0">
                  {stage.id}/{VANT_HOFF_STAGES.length}
                </span>
              </div>

              <p className="text-[11px] font-medium text-slate-500 text-center px-2 select-none">
                Pick the matching Solute &amp; Condition, then tap Weigh &amp; Observe
              </p>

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

          {/* Bottom 2-Row Control Dock */}
          <div className="w-full max-w-md mx-auto pointer-events-auto">
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-xl space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {/* Solute Dropdown */}
                <div className="relative">
                  {openMenu === "solute" && !isAnimating && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-sky-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {SOLUTE_OPTIONS.map((opt) => {
                        const isSelected = solute === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSolute(opt.id);
                              setObservedI(null);
                              setOpenMenu(null);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-between ${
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
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isAnimating}
                    onClick={() =>
                      setOpenMenu((prev) =>
                        prev === "solute" ? null : "solute"
                      )
                    }
                    className="w-full py-2 px-2.5 rounded-xl border bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-800 font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Scale className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{displaySolute}</span>
                    </span>
                    {openMenu === "solute" ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                  </button>
                </div>

                {/* Condition Dropdown */}
                <div className="relative">
                  {openMenu === "condition" && !isAnimating && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {CONDITION_OPTIONS.map((cItem) => {
                        const isSelected = condition === cItem.id;
                        return (
                          <button
                            key={cItem.id}
                            type="button"
                            onClick={() => {
                              setCondition(cItem.id);
                              setObservedI(null);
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
                    disabled={isAnimating}
                    onClick={() =>
                      setOpenMenu((prev) =>
                        prev === "condition" ? null : "condition"
                      )
                    }
                    className="w-full py-2 px-2.5 rounded-xl border bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800 font-bold text-xs cursor-pointer flex items-center justify-between gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Beaker className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{displayCond}</span>
                    </span>
                    {openMenu === "condition" ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={isAnimating}
                onClick={handleWeighAndObserve}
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
                <span>{isAnimating ? "WEIGHING..." : "WEIGH & OBSERVE"}</span>
              </button>
            </div>
          </div>

          {/* Wrong Prediction Modal */}
          {errorFeedback && (
            <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 pointer-events-auto animate-in fade-in zoom-in-95 duration-200 rounded-3xl">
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
                      setObservedI(null);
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
                      setObservedI(null);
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

      {/* ── INTERACTIVE SLIDER SANDBOX (/auto) ───────────────────────────────── */}
      {isAutoplay && (
        <>
          <header className="absolute top-3 left-0 right-0 z-20 px-3 flex justify-center pointer-events-auto">
            <div className="inline-flex items-center p-1 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-sm gap-1">
              <button
                type="button"
                onClick={() => setAutoMode("dissociation")}
                className={`px-3 py-1 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                  autoMode === "dissociation"
                    ? "bg-[#0284C7] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Dissociation (Water)
              </button>
              <button
                type="button"
                onClick={() => setAutoMode("dimerization")}
                className={`px-3 py-1 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                  autoMode === "dimerization"
                    ? "bg-violet-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Dimerization (Benzene)
              </button>
            </div>
          </header>

          <footer className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 pointer-events-auto w-[94%] max-w-2xl">
            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl rounded-3xl px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
              {autoMode === "dissociation" ? (
                <>
                  {/* Slider 1: Ions (n = 2..5) */}
                  <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black tracking-wider text-sky-700 whitespace-nowrap">
                        IONS (n)
                      </span>
                      <span className="text-xs font-mono font-black text-sky-900 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                        n = {ionCountN} (
                        {ionCountN === 2
                          ? "NaCl"
                          : ionCountN === 3
                            ? "CaCl₂"
                            : ionCountN === 4
                              ? "AlCl₃"
                              : "K₄[Fe(CN)₆]"}
                        )
                      </span>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="5"
                      step="1"
                      value={ionCountN}
                      onChange={(e) => {
                        setIonCountN(parseInt(e.target.value, 10));
                        setAlphaPct(0);
                      }}
                      className="w-full h-2 bg-sky-100 accent-[#0284C7] rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  <div className="hidden sm:block h-8 w-px bg-slate-200 shrink-0" />

                  {/* Slider 2: Degree of Dissociation α */}
                  <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black tracking-wider text-emerald-700 whitespace-nowrap">
                        DISSOCIATION (α)
                      </span>
                      <span className="text-xs font-mono font-black text-emerald-900 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                        {alphaPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={alphaPct}
                      onChange={(e) => setAlphaPct(parseInt(e.target.value, 10))}
                      className="w-full h-2 bg-emerald-100 accent-emerald-600 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </>
              ) : (
                /* Dimerization Mode: 1 Slider (β = 0% -> 100%) */
                <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black tracking-wider text-violet-700 whitespace-nowrap">
                      ASSOCIATION (β)
                    </span>
                    <span className="text-xs font-mono font-black text-violet-900 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                      {betaPct}% (CH₃COOH)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={betaPct}
                    onChange={(e) => setBetaPct(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-violet-100 accent-violet-600 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              )}
            </div>
          </footer>
        </>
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
                You mastered Abnormal Molar Masses &amp; van&apos;t Hoff Factor
                in 3D!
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
        <div className="absolute inset-0 z-50 bg-white flex flex-col overflow-hidden text-black animate-in fade-in duration-200 select-text rounded-3xl">
          <div className="flex items-center justify-between px-4 sm:px-8 py-3 border-b border-neutral-300 bg-white shrink-0">
            <div>
              <h2 className="text-base sm:text-xl font-bold text-black tracking-tight">
                Abnormal Molar Mass &amp; van&apos;t Hoff Guide
              </h2>
              <p className="text-xs text-neutral-600 font-normal">
                Dissociation (i &gt; 1), Association (i &lt; 1) &amp; M_obs =
                M_calc / i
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
                Why Molar Mass Appears Abnormal (i = M_calc / M_obs)
              </h3>
              <p className="text-slate-700">
                Colligative properties depend on the{" "}
                <strong>actual number of particles</strong> in solution. Since{" "}
                <strong>ΔT ∝ 1 / M_obs</strong>, splitting into more ions lowers
                observed molar mass, while pairing into dimers raises it.
              </p>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  2
                </span>
                Dissociation (i &gt; 1, Right Pan Rises Lighter)
              </h3>
              <p className="text-slate-700">
                Electrolytes like <strong>NaCl (i = 2)</strong>,{" "}
                <strong>CaCl₂ (i = 3)</strong>, and{" "}
                <strong>K₄[Fe(CN)₆] (i = 5)</strong> split into ions in water:{" "}
                <strong>i = 1 + (n − 1)α</strong>, making{" "}
                <strong>M_obs &lt; M_calc</strong>.
              </p>
              <div className="pt-1">
                <div className="w-full max-w-md mx-auto rounded-2xl border border-sky-200 bg-white p-3.5 shadow-xs space-y-2">
                  <svg
                    viewBox="0 0 380 155"
                    className="w-full h-auto block"
                    role="img"
                    aria-label="Dissociation Diagram"
                  >
                    <text
                      x="190"
                      y="18"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="800"
                      fill="#0369A1"
                    >
                      Dissociation: 1 Formula Unit → n Ions (i &gt; 1)
                    </text>
                    <circle cx="72" cy="78" r="18" fill="#334155" />
                    <circle cx="104" cy="78" r="18" fill="#0284C7" />
                    <text
                      x="88"
                      y="115"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#334155"
                    >
                      1 NaCl (58.5)
                    </text>
                    <line
                      x1="142"
                      y1="78"
                      x2="196"
                      y2="78"
                      stroke="#0284C7"
                      strokeWidth="3"
                    />
                    <polygon points="204,78 193,72 193,84" fill="#0284C7" />
                    <text
                      x="170"
                      y="66"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#0284C7"
                    >
                      H₂O
                    </text>
                    <circle cx="242" cy="78" r="17" fill="#0EA5E9" />
                    <text
                      x="242"
                      y="82"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#FFF"
                    >
                      Na⁺
                    </text>
                    <circle cx="308" cy="78" r="19" fill="#10B981" />
                    <text
                      x="308"
                      y="82"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#FFF"
                    >
                      Cl⁻
                    </text>
                    <text
                      x="275"
                      y="115"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#0369A1"
                    >
                      2 Ions → M_obs = 29.3
                    </text>
                  </svg>
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-black text-xs shrink-0">
                  3
                </span>
                Association / Dimerization (i &lt; 1, Right Pan Drops Heavier)
              </h3>
              <p className="text-slate-700">
                In nonpolar solvents like <strong>Benzene</strong>, acetic acid
                (<strong>CH₃COOH</strong>) forms H-bonded dimers:{" "}
                <strong>i = 1 − (1 − 1/n)β ≈ 0.5</strong>, doubling{" "}
                <strong>M_obs</strong> from 60 to 120 g/mol.
              </p>
              <div className="pt-1">
                <div className="w-full max-w-md mx-auto rounded-2xl border border-violet-200 bg-white p-3.5 shadow-xs space-y-2">
                  <svg
                    viewBox="0 0 380 155"
                    className="w-full h-auto block"
                    role="img"
                    aria-label="Dimerization Diagram"
                  >
                    <text
                      x="190"
                      y="18"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="800"
                      fill="#7E22CE"
                    >
                      Dimerization: 2 Molecules → 1 Dimer (i = 0.5)
                    </text>
                    <circle cx="62" cy="78" r="16" fill="#9333EA" />
                    <circle cx="110" cy="78" r="16" fill="#9333EA" />
                    <text
                      x="86"
                      y="115"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#334155"
                    >
                      2 CH₃COOH (60)
                    </text>
                    <line
                      x1="144"
                      y1="78"
                      x2="196"
                      y2="78"
                      stroke="#7E22CE"
                      strokeWidth="3"
                    />
                    <polygon points="204,78 193,72 193,84" fill="#7E22CE" />
                    <text
                      x="172"
                      y="66"
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="800"
                      fill="#7E22CE"
                    >
                      Benzene
                    </text>
                    <circle cx="258" cy="78" r="18" fill="#7E22CE" />
                    <line
                      x1="276"
                      y1="78"
                      x2="294"
                      y2="78"
                      stroke="#C084FC"
                      strokeWidth="3"
                      strokeDasharray="4,3"
                    />
                    <circle cx="312" cy="78" r="18" fill="#7E22CE" />
                    <text
                      x="285"
                      y="115"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#7E22CE"
                    >
                      1 Dimer → M_obs = 120
                    </text>
                  </svg>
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

