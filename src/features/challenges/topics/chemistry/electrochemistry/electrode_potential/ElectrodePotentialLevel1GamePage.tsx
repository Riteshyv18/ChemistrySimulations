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
import ElectrodePotential3D from "./ElectrodePotential3D";
import {
  useElectrodePotentialStore,
  ELECTRODE_STAGES,
} from "./ElectrodePotentialStore";

export interface ElectrodePotentialLevel1GamePageProps {
  difficulty?: string;
  onExit?: () => void;
}

export default function ElectrodePotentialLevel1GamePage({
  onExit,
}: ElectrodePotentialLevel1GamePageProps) {
  const [screen, setScreen] = useState<"mission" | "instructions" | "lab">(
    "mission"
  );

  // Zustand Store
  const currentStage = useElectrodePotentialStore((s) => s.currentStage);
  const selectedPrimary = useElectrodePotentialStore((s) => s.selectedPrimary);
  const selectedSecondary = useElectrodePotentialStore(
    (s) => s.selectedSecondary
  );
  const isSimulating = useElectrodePotentialStore((s) => s.isSimulating);
  const isWon = useElectrodePotentialStore((s) => s.isWon);
  const isGameOver = useElectrodePotentialStore((s) => s.isGameOver);
  const failureReason = useElectrodePotentialStore((s) => s.failureReason);
  const showResultModal = useElectrodePotentialStore((s) => s.showResultModal);

  const setSelectedPrimary = useElectrodePotentialStore(
    (s) => s.setSelectedPrimary
  );
  const setSelectedSecondary = useElectrodePotentialStore(
    (s) => s.setSelectedSecondary
  );
  const launchCell = useElectrodePotentialStore((s) => s.launchCell);
  const resetSimulation = useElectrodePotentialStore(
    (s) => s.resetSimulation
  );
  const nextStage = useElectrodePotentialStore((s) => s.nextStage);
  const restartAll = useElectrodePotentialStore((s) => s.restartAll);

  const stage = ELECTRODE_STAGES[currentStage] || ELECTRODE_STAGES[1];

  const [showExplanation, setShowExplanation] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<
    "primary" | "secondary" | null
  >(null);

  const handleExit = () => {
    if (onExit) {
      onExit();
    } else {
      exitSimulation();
    }
  };

  const selectedPrimaryLabel =
    stage.primaryOptions.find((p) => p.id === selectedPrimary)?.label ??
    stage.primaryOptions[0]?.label ??
    "";

  const selectedSecondaryLabel =
    stage.secondaryOptions.find((s) => s.id === selectedSecondary)?.label ??
    stage.secondaryOptions[0]?.label ??
    "";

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
              <span className="text-[#2563EB]">MISSION:</span> Pair electrodes, compare against SHE, and tune Nernst concentrations to power the 3D Galvanic Cell!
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
                    Check the <strong>Target</strong> pill at the top to see the voltage, SHE reaction, or Nernst boost required.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center">
                  <div className="px-2.5 py-1 rounded-full bg-white border border-slate-200 shadow-xs font-mono text-[10px] flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded-full border border-sky-200/80">
                      Target:
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Build +1.10 V Daniell Cell
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Use Formula & Pick Electrodes */}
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
                    Use the <strong>formula pill</strong> on the bottom-left, then pick the matching <strong>Anode / Cathode</strong> or <strong>Concentration</strong>.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold">
                  <span className="px-2 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 whitespace-nowrap">
                    E°cell = E°c − E°a
                  </span>
                  <span className="px-2 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-800 flex items-center gap-1 whitespace-nowrap">
                    <span>Zn (-0.76 V)</span>
                    <ChevronUp className="w-3 h-3 text-violet-500" />
                  </span>
                </div>
              </div>

              {/* Card 3: Launch 3D Cell */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      3
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Measure Cell EMF
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Press <strong>LAUNCH</strong> to watch electrons flow along the wire and read the live 3D Voltmeter!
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
              <ElectrodePotential3D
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

              {/* Primary Upward Dropdown (Stages 1 & 2, Violet) */}
              {stage.requiresPrimaryChoice && (
                <div className="relative">
                  {openDropdown === "primary" && !isSimulating && (
                    <div className="absolute bottom-full left-0 w-48 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-violet-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {stage.primaryOptions.map((opt) => {
                        const isSelected = selectedPrimary === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedPrimary(opt.id);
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
                        v === "primary" ? null : "primary"
                      )
                    }
                    className="px-3 py-1.5 rounded-full bg-violet-50 hover:bg-violet-100 border border-violet-200 font-mono text-[11px] font-bold text-violet-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span>{selectedPrimaryLabel}</span>
                    {openDropdown === "primary" ? (
                      <ChevronDown className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                    )}
                  </button>
                </div>
              )}

              {/* Secondary Upward Dropdown (Stages 1 & 3, Amber) */}
              {stage.requiresSecondaryChoice && (
                <div className="relative">
                  {openDropdown === "secondary" && !isSimulating && (
                    <div className="absolute bottom-full left-0 w-56 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-amber-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                      {stage.secondaryOptions.map((opt) => {
                        const isSelected = selectedSecondary === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedSecondary(opt.id);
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
                        v === "secondary" ? null : "secondary"
                      )
                    }
                    className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 font-mono text-[11px] font-bold text-amber-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <span>{selectedSecondaryLabel}</span>
                    {openDropdown === "secondary" ? (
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
                  launchCell();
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
                  Electrode Potential, SHE &amp; Nernst Equation
                </h2>
                <p className="text-xs text-slate-500 font-bold tracking-wider uppercase font-mono">
                  Electrochemistry • Cell EMF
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
            {/* Section 1: Standard Cell EMF */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                1. Standard Cell EMF (E°cell = E°cathode − E°anode)
              </h3>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  <strong className="text-slate-900">Always use Reduction Potentials (SRP):</strong>{" "}
                  The half-cell with the <strong>higher E°red</strong> acts as the <strong>Cathode</strong> (reduction), while the lower E°red acts as the <strong>Anode</strong> (oxidation).
                </li>
                <li>
                  <strong className="text-slate-900">Spontaneity Rule:</strong>{" "}
                  For a working galvanic cell, <span className="font-mono font-bold text-emerald-700">E°cell &gt; 0</span> (so ΔG° = −nFE°cell &lt; 0).
                </li>
                <li>
                  <strong className="text-slate-900">Daniell Cell (Zn–Cu):</strong>{" "}
                  <span className="font-mono font-bold">0.34 − (−0.76) = +1.10 V</span>.
                </li>
              </ul>
            </div>

            {/* Section 2: SHE Reference & Acid Displacement */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                2. Standard Hydrogen Electrode (SHE = 0.00 V)
              </h3>
              <p className="text-slate-600">
                All electrode potentials are measured relative to <strong>SHE (H⁺ / H₂, 0.00 V)</strong>:
              </p>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  <strong>Metals with E°red &lt; 0</strong> (like <strong>Zn = -0.76 V</strong>) give electrons to H⁺ and <strong>liberate H₂ gas</strong> from dilute acid.
                </li>
                <li>
                  <strong>Metals with E°red &gt; 0</strong> (like <strong>Cu = +0.34 V</strong>, <strong>Ag = +0.80 V</strong>) cannot displace H₂ from dilute HCl/H₂SO₄.
                </li>
              </ul>
            </div>

            {/* Section 3: Nernst Equation */}
            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                3. Nernst Equation (Concentration Effect at 298 K)
              </h3>
              <div className="font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-bold text-center">
                Ecell = E°cell − (0.0591 / n) log₁₀([Zn²⁺] / [Cu²⁺])
              </div>
              <p className="text-slate-600">
                To <strong>increase</strong> Ecell above +1.10 V, make <strong>[Cu²⁺] &gt; [Zn²⁺]</strong> so <span className="font-mono">Q &lt; 1</span> and <span className="font-mono">log Q</span> is negative! With <span className="font-mono">[Zn²⁺]=0.01 M, [Cu²⁺]=1.0 M</span>, <span className="font-mono">Ecell = 1.10 − (0.0591/2)(−2) = +1.16 V</span>.
              </p>
            </div>

            {/* Section 4: How to Play & Win */}
            <div className="space-y-2">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                4. How to Play &amp; Win Every Stage
              </h3>
              <div className="space-y-1.5 font-mono text-[11px] sm:text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <strong className="text-slate-900 font-sans">Stage 1 (+1.10 V Daniell Cell):</strong>{" "}
                  Anode <strong>Zn (-0.76 V)</strong> + Cathode <strong>Cu (+0.34 V)</strong> → <strong>LAUNCH</strong>
                </div>
                <div>
                  <strong className="text-slate-900 font-sans">Stage 2 (Displace H₂ vs SHE):</strong>{" "}
                  Select <strong>Zn (-0.76 V) vs SHE</strong> → <strong>LAUNCH</strong>
                </div>
                <div>
                  <strong className="text-slate-900 font-sans">Stage 3 (Boost to +1.16 V):</strong>{" "}
                  Select <strong>[Zn²⁺] = 0.01 M, [Cu²⁺] = 1.0 M</strong> → <strong>LAUNCH</strong>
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
              Cell EMF Verified!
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
                <span className="text-slate-500">Measured EMF:</span>
                <span className="font-bold text-emerald-600">
                  {stage.expectedVoltageLabel}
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
              STAGE {currentStage} • CHECK POTENTIALS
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
