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
import AlkeneAddition3D from "./AlkeneAddition3D";
import {
  useAlkeneAdditionStore,
  ALKENE_STAGES,
} from "./AlkeneAdditionStore";

export interface AlkeneAdditionGamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

export default function AlkeneAdditionGamePage({
  onExit,
}: AlkeneAdditionGamePageProps) {
  const [screen, setScreen] = useState<"mission" | "instructions" | "lab">(
    "mission"
  );

  // Zustand Store
  const currentStage = useAlkeneAdditionStore((s) => s.currentStage);
  const selectedReagent = useAlkeneAdditionStore((s) => s.selectedReagent);
  const peroxideOn = useAlkeneAdditionStore((s) => s.peroxideOn);
  const targetSite = useAlkeneAdditionStore((s) => s.targetSite);
  const isSimulating = useAlkeneAdditionStore((s) => s.isSimulating);
  const isWon = useAlkeneAdditionStore((s) => s.isWon);
  const isGameOver = useAlkeneAdditionStore((s) => s.isGameOver);
  const failureReason = useAlkeneAdditionStore((s) => s.failureReason);
  const showResultModal = useAlkeneAdditionStore((s) => s.showResultModal);

  const setSelectedReagent = useAlkeneAdditionStore(
    (s) => s.setSelectedReagent
  );
  const togglePeroxide = useAlkeneAdditionStore((s) => s.togglePeroxide);
  const setTargetSite = useAlkeneAdditionStore((s) => s.setTargetSite);
  const react = useAlkeneAdditionStore((s) => s.react);
  const resetSimulation = useAlkeneAdditionStore((s) => s.resetSimulation);
  const nextStage = useAlkeneAdditionStore((s) => s.nextStage);
  const restartAll = useAlkeneAdditionStore((s) => s.restartAll);

  const stage = ALKENE_STAGES[currentStage] || ALKENE_STAGES[1];

  const [showExplanation, setShowExplanation] = useState(false);
  const [showSiteDropdown, setShowSiteDropdown] = useState(false);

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
              <span className="text-[#2563EB]">MISSION:</span> Pick the right reagent, peroxide condition, and carbon site to break the double bond and make the major product!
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
                    Select HBr or HCl in the bottom dock to match the target product.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/alkene_step1_reagent.svg"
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
                      Set ROOR &amp; Carbon Site
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-relaxed mt-2">
                    Toggle Peroxide (ROOR) ON or OFF and pick which carbon gets the halogen.
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/alkene_step2_peroxide.svg"
                    alt="Peroxide and carbon site"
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
                    Press REACT to watch the π-bond break, intermediates form, and addition complete!
                  </p>
                </div>

                <div className="w-full h-14 sm:h-16 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-center p-1.5 mt-2.5 overflow-hidden">
                  <img
                    src="/instructions/alkene_step3_addition.svg"
                    alt="Alkene addition reaction"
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
              <AlkeneAddition3D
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
                {stage.alkeneName}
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
                setShowSiteDropdown(false);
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
              {/* Reagent Selector (HBr / HCl) */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-full border border-slate-200">
                {(["HBr", "HCl"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={isSimulating}
                    onClick={() => setSelectedReagent(r)}
                    className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 ${
                      selectedReagent === r
                        ? r === "HBr"
                          ? "bg-orange-600 text-white shadow-xs"
                          : "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <div className="hidden sm:block w-px h-4 bg-slate-200" />

              {/* Peroxide (ROOR) Toggle */}
              <button
                type="button"
                disabled={isSimulating}
                onClick={togglePeroxide}
                className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50 ${
                  peroxideOn
                    ? "bg-violet-600 text-white border-violet-500 shadow-xs"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{peroxideOn ? "ROOR ON" : "ROOR OFF"}</span>
              </button>

              <div className="hidden sm:block w-px h-4 bg-slate-200" />

              {/* Target Carbon Upward Dropdown */}
              <div className="relative">
                {showSiteDropdown && !isSimulating && (
                  <div className="absolute bottom-full left-0 w-40 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-sky-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                    {stage.allowedSites.map((site) => {
                      const isSelected = targetSite === site.id;
                      return (
                        <button
                          key={site.id}
                          type="button"
                          onClick={() => {
                            setTargetSite(site.id);
                            setShowSiteDropdown(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? "bg-sky-50 text-sky-700 border border-sky-200"
                              : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <span>{site.label}</span>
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
                  onClick={() => setShowSiteDropdown((v) => !v)}
                  className="px-3 py-1 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 font-mono text-[11px] font-bold text-sky-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <span>
                    {
                      stage.allowedSites.find((s) => s.id === targetSite)
                        ?.label
                    }
                  </span>
                  {showSiteDropdown ? (
                    <ChevronDown className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  )}
                </button>
              </div>

              {/* REACT Action Button */}
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => {
                  setShowSiteDropdown(false);
                  react();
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
                <span>{isSimulating ? "REACTING..." : "REACT"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 1: EXPLANATION MODAL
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
                  Module 10 • Alkenes &amp; Electrophilic Addition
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

          <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5 text-slate-700 text-xs sm:text-sm leading-relaxed w-full">
            {/* Section 1: Beginner-Friendly Core Concepts */}
            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                1. The Core Concepts (In Simple Words)
              </h3>
              <ul className="space-y-2 text-slate-600 list-disc pl-5">
                <li>
                  <strong className="text-slate-900">What happens in Alkene Addition?</strong>{" "}
                  A double bond (<span className="font-mono font-bold text-slate-900">C=C</span>) has one strong σ-bond and one weak π-bond. The weak π-bond opens up so <strong>H</strong> and <strong>Br</strong> (or <strong>Cl</strong>) can attach to the two carbons.
                </li>
                <li>
                  <strong className="text-slate-900">How to identify 1°, 2°, 3° Carbon:</strong>{" "}
                  Just count how many <strong>other carbons</strong> are directly bonded to it (1° = 1 carbon, 2° = 2 carbons, 3° = 3 carbons).
                </li>
                <li>
                  <strong className="text-slate-900">Markovnikov&apos;s Rule (ROOR OFF — &ldquo;Rich get Richer&rdquo;):</strong>{" "}
                  Without peroxide, <strong>H⁺</strong> joins the double-bond carbon that already has <strong>more H&apos;s</strong> (<span className="font-mono font-bold">C₁</span>), and <strong>Br⁻</strong> attaches to the <strong>more substituted carbon</strong> (<span className="font-mono font-bold">C₂</span>, 2°) because a 2° carbocation is more stable than 1°.
                </li>
                <li>
                  <strong className="text-slate-900">Peroxide Effect / Kharasch Effect (ROOR ON — Anti-Markovnikov):</strong>{" "}
                  Adding peroxide (<span className="font-mono font-bold text-slate-900">R–O–O–R</span>) splits its weak O–O bond into radicals and flips the addition: <strong>Br</strong> attaches to the <strong>1° carbon</strong> (<span className="font-mono font-bold">C₁</span>). <strong>JEE Trap:</strong> This works <strong>ONLY with HBr</strong>, never HCl or HI!
                </li>
                <li>
                  <strong className="text-slate-900">1,2-Hydride Shift (2° ⟶ 3° Rearrangement):</strong>{" "}
                  If a 2° carbocation (<span className="font-mono font-bold">C₂⁺</span>) is right next to a 3° carbon (<span className="font-mono font-bold">C₃</span>) that has an H atom, that H jumps from C₃ to C₂ so the charge moves to the much more stable <strong>3° carbon</strong> (<span className="font-mono font-bold">C₃⁺</span>), and Br⁻ attacks C₃!
                </li>
              </ul>
            </div>

            {/* Section 2: Short Book Reference — Reactions */}
            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                2. Reactions Summary
              </h3>
              <div className="space-y-2.5 divide-y divide-slate-200 text-slate-600">
                <div className="pt-1">
                  <div className="font-bold text-slate-900">
                    Markovnikov (No Peroxide) — Propene + HBr
                  </div>
                  <div className="font-mono text-xs text-slate-900 my-0.5">
                    CH₃–CH=CH₂ + HBr ⟶ CH₃–CH(Br)–CH₃  (2-Bromopropane, via 2° C₂⁺)
                  </div>
                </div>
                <div className="pt-2.5">
                  <div className="font-bold text-slate-900">
                    Anti-Markovnikov (ROOR ON) — Propene + HBr
                  </div>
                  <div className="font-mono text-xs text-slate-900 my-0.5">
                    CH₃–CH=CH₂ + HBr —ROOR→ CH₃–CH₂–CH₂Br  (1-Bromopropane, via 2° •C₂ radical)
                  </div>
                </div>
                <div className="pt-2.5">
                  <div className="font-bold text-slate-900">
                    1,2-Hydride Shift (No Peroxide) — 3-Methylbut-1-ene + HBr
                  </div>
                  <div className="font-mono text-xs text-slate-900 my-0.5">
                    (CH₃)₂CH–CH=CH₂ + HBr ⟶ (CH₃)₂C(Br)–CH₂–CH₃  (2-Bromo-2-methylbutane, via 3° C₃⁺)
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: How to Play & Win Every Stage */}
            <div className="space-y-3">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                3. How to Play &amp; Win Every Stage
              </h3>
              <p className="text-slate-600">
                Check the <strong>Target</strong> formula in the top bar, set the <strong>Reagent</strong>, <strong>ROOR</strong>, and <strong>Carbon Site</strong>, and click <strong>REACT</strong>:
              </p>

              <div className="space-y-3 divide-y divide-slate-200">
                <div className="pt-1 space-y-1">
                  <div className="font-bold text-slate-900">
                    Stage 1: Target CH₃–CH(Br)–CH₃ (2-Bromopropane)
                  </div>
                  <p className="text-slate-800 font-medium">
                    <strong>To Win:</strong> Reagent → <strong>HBr</strong> &nbsp;|&nbsp; Peroxide → <strong>ROOR OFF</strong> &nbsp;|&nbsp; Site → <strong>C₂ (2°)</strong> &nbsp;|&nbsp; Click <strong>REACT</strong>!
                  </p>
                </div>

                <div className="pt-3 space-y-1">
                  <div className="font-bold text-slate-900">
                    Stage 2: Target CH₃–CH₂–CH₂Br (1-Bromopropane)
                  </div>
                  <p className="text-slate-800 font-medium">
                    <strong>To Win:</strong> Reagent → <strong>HBr</strong> &nbsp;|&nbsp; Peroxide → <strong>ROOR ON</strong> &nbsp;|&nbsp; Site → <strong>C₁ (1°)</strong> &nbsp;|&nbsp; Click <strong>REACT</strong>!
                  </p>
                </div>

                <div className="pt-3 space-y-1">
                  <div className="font-bold text-slate-900">
                    Stage 3: Target (CH₃)₂C(Br)–CH₂–CH₃ (2-Bromo-2-methylbutane)
                  </div>
                  <p className="text-slate-800 font-medium">
                    <strong>To Win:</strong> Reagent → <strong>HBr</strong> &nbsp;|&nbsp; Peroxide → <strong>ROOR OFF</strong> &nbsp;|&nbsp; Site → <strong>C₃ (3° Shift)</strong> &nbsp;|&nbsp; Click <strong>REACT</strong>!
                  </p>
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
              Target Product Formed!
            </h3>

            <p className="text-[11px] text-slate-600 mb-2.5 leading-snug font-medium">
              <strong>{stage.alkeneName}</strong> converted into{" "}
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
                <span className="text-slate-500">Pathway:</span>
                <span className="font-bold text-sky-700">
                  {stage.mechanismType}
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
              STAGE {currentStage} • CHECK PATHWAY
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

