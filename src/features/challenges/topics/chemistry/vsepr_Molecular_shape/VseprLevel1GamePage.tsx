"use client";

import React, { useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Play,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { exitSimulation } from "@/lib/mobileBridge";
import VseprLevel1_3D from "./VseprLevel1_3D";
import {
  VSEPR_PAIR_OPTIONS,
  VSEPR_SHAPE_OPTIONS,
  VSEPR_STAGES,
  useVseprLevel1Store,
} from "./VseprLevel1Store";

export default function VseprLevel1GamePage({
  onExit,
}: {
  onExit?: () => void;
}) {
  const [screen, setScreen] = useState<"mission" | "instructions" | "lab">(
    "mission"
  );
  const [showExplanation, setShowExplanation] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<"pairs" | "shape" | null>(
    null
  );

  const currentStage = useVseprLevel1Store((s) => s.currentStage);
  const selectedPairs = useVseprLevel1Store((s) => s.selectedPairs);
  const selectedShape = useVseprLevel1Store((s) => s.selectedShape);
  const isSimulating = useVseprLevel1Store((s) => s.isSimulating);
  const isWon = useVseprLevel1Store((s) => s.isWon);
  const isGameOver = useVseprLevel1Store((s) => s.isGameOver);
  const showResultModal = useVseprLevel1Store((s) => s.showResultModal);
  const failureReason = useVseprLevel1Store((s) => s.failureReason);

  const setSelectedPairs = useVseprLevel1Store((s) => s.setSelectedPairs);
  const setSelectedShape = useVseprLevel1Store((s) => s.setSelectedShape);
  const launchMolecule = useVseprLevel1Store((s) => s.launchMolecule);
  const resetSimulation = useVseprLevel1Store((s) => s.resetSimulation);
  const nextStage = useVseprLevel1Store((s) => s.nextStage);
  const restartAll = useVseprLevel1Store((s) => s.restartAll);

  useEffect(() => {
    restartAll();
  }, [restartAll]);

  const stage = VSEPR_STAGES[currentStage];

  const handleExit = () => {
    if (onExit) {
      onExit();
      return;
    }
    exitSimulation();
  };

  const selectedPairsLabel =
    VSEPR_PAIR_OPTIONS.find((o) => o.id === selectedPairs)?.label ?? "";
  const selectedShapeLabel =
    VSEPR_SHAPE_OPTIONS.find((o) => o.id === selectedShape)?.label ?? "";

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
              <span className="text-[#2563EB]">MISSION:</span> Build CH₄ &amp; NH₃ in 3D by combining Bond Pairs &amp; Lone Pairs to master VSEPR shapes!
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
                      Check Target Molecule
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Read the <strong>Target</strong> pill at the top to see which molecule you need to assemble in 3D.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center">
                  <div className="px-2.5 py-1 rounded-full bg-white border border-slate-200 shadow-xs font-mono text-[10px] flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded-full border border-sky-200/80">
                      Target:
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Build NH₃ (107°)
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Build BP + LP & Shape */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      2
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Pick BP + LP &amp; Shape
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Choose <strong>Bond Pairs + Lone Pairs</strong> to watch the 3D geometry snap live, then pick its <strong>Shape</strong>.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold">
                  <span className="px-2 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-800 flex items-center gap-1 whitespace-nowrap">
                    3 BP + 1 LP <ChevronUp className="w-3 h-3" />
                  </span>
                  <span className="px-2 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-1 whitespace-nowrap">
                    Pyramidal <ChevronUp className="w-3 h-3" />
                  </span>
                </div>
              </div>

              {/* Card 3: Launch */}
              <div className="bg-white rounded-2xl p-3 shadow-md border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      3
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 leading-tight">
                      Launch &amp; Verify
                    </h3>
                  </div>
                  <p className="text-slate-600 font-medium text-xs leading-snug">
                    Click <strong>LAUNCH</strong> to verify your 3D VSEPR molecule and bond angle compression!
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200/90 p-2 mt-2.5 flex items-center justify-center">
                  <span className="px-4 py-1 rounded-full bg-emerald-600 text-white font-mono font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-sm">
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
              <VseprLevel1_3D isModalOpen={showExplanation || showResultModal} />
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
              {/* BP + LP Builder Upward Dropdown (Violet) */}
              <div className="relative">
                {openDropdown === "pairs" && !isSimulating && (
                  <div className="absolute bottom-full left-0 w-44 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-violet-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                    {VSEPR_PAIR_OPTIONS.map((opt) => {
                      const isSelected = selectedPairs === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedPairs(opt.id);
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
                    setOpenDropdown((v) => (v === "pairs" ? null : "pairs"))
                  }
                  className="px-3 py-1.5 rounded-full bg-violet-50 hover:bg-violet-100 border border-violet-200 font-mono text-[11px] font-bold text-violet-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <span>{selectedPairsLabel}</span>
                  {openDropdown === "pairs" ? (
                    <ChevronDown className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  )}
                </button>
              </div>

              {/* Molecular Shape Upward Dropdown (Amber) */}
              <div className="relative">
                {openDropdown === "shape" && !isSimulating && (
                  <div className="absolute bottom-full left-0 w-48 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-amber-200 shadow-xl shadow-slate-900/15 p-1.5 z-50 space-y-1 animate-in fade-in duration-150">
                    {VSEPR_SHAPE_OPTIONS.map((opt) => {
                      const isSelected = selectedShape === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedShape(opt.id);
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
                    setOpenDropdown((v) => (v === "shape" ? null : "shape"))
                  }
                  className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 font-mono text-[11px] font-bold text-amber-800 cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <span>{selectedShapeLabel}</span>
                  {openDropdown === "shape" ? (
                    <ChevronDown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                </button>
              </div>

              {/* LAUNCH Action Button */}
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => {
                  setOpenDropdown(null);
                  launchMolecule();
                }}
                className="px-5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-xs uppercase tracking-wider shadow-md shadow-emerald-600/25 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-55"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>LAUNCH</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 1: EXPLANATION HANDBOOK MODAL (CONCEPTS FIRST)
          ══════════════════════════════════════════════════════════════════ */}
      {showExplanation && (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col animate-in fade-in duration-150 rounded-3xl sm:rounded-[32px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">
                  VSEPR Theory &amp; Lone-Pair Compression Handbook
                </h2>
                <p className="text-xs text-slate-500 font-bold tracking-wider uppercase font-mono">
                  Chemical Bonding • JEE Main Essentials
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
                1. How to Count Bond Pairs (BP) &amp; Lone Pairs (LP)
              </h3>
              <div className="font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-bold text-center">
                Steric Number (SN) = Bond Pairs (BP) + Lone Pairs (LP)
              </div>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  <strong className="text-slate-900">Step 1 (Valence Electrons):</strong> Check the central atom&apos;s group: <strong>Carbon (C) = 4 e⁻</strong>, <strong>Nitrogen (N) = 5 e⁻</strong>, <strong>Oxygen (O) = 6 e⁻</strong>.
                </li>
                <li>
                  <strong className="text-slate-900">Step 2 (Bond Pairs):</strong> Each single bond to Hydrogen (H) uses <strong>1 valence e⁻</strong> from the central atom.
                </li>
                <li>
                  <strong className="text-slate-900">Step 3 (Lone Pairs):</strong> Remaining unbonded electrons ÷ 2 = number of <strong>Lone Pairs (LP)</strong>.
                </li>
              </ul>
            </div>

            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                2. VSEPR Repulsion Order (Why Bond Angles Shrink!)
              </h3>
              <div className="font-mono text-xs bg-amber-50/70 border border-amber-200 rounded-xl p-2.5 text-amber-950 font-bold text-center">
                LP–LP &gt; LP–BP &gt; BP–BP
              </div>
              <p className="text-slate-600">
                A <strong>bond pair (BP)</strong> is pulled tightly between two nuclei, whereas a <strong>lone pair (LP)</strong> belongs to only one nucleus. Because a lone pair spreads out wider, it pushes adjacent bonds closer together and <strong>compresses the bond angle</strong> (~2.5° per lone pair in sp³!).
              </p>
            </div>

            <div className="space-y-2 pb-3.5 border-b border-slate-200">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                3. Electron Geometry vs Molecular Shape (Classic JEE Trap!)
              </h3>
              <p className="text-slate-600">
                <strong>Electron Geometry</strong> counts both BP + LP (all 4 = Tetrahedral, sp³), while <strong>Molecular Shape</strong> only looks at the <strong>bonded atoms</strong> (ignoring lone pairs):
              </p>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                <li>
                  <strong>3 BP + 0 LP (sp²):</strong> Trigonal Planar, <strong>120°</strong> (flat triangle).
                </li>
                <li>
                  <strong>4 BP + 0 LP (CH₄, sp³):</strong> Tetrahedral, <strong>109.5°</strong> (no lone-pair compression).
                </li>
                <li>
                  <strong>3 BP + 1 LP (NH₃, sp³):</strong> Trigonal Pyramidal, <strong>107°</strong> (1 LP pushes 3 N–H bonds down).
                </li>
                <li>
                  <strong>2 BP + 2 LP (H₂O, sp³):</strong> Bent / V-Shape, <strong>104.5°</strong> (2 LPs compress angle even more).
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                4. Step-by-Step Guide to Play &amp; Win
              </h3>
              <div className="font-mono text-[11px] sm:text-xs text-slate-700 bg-sky-50/70 border border-sky-200 rounded-xl p-3 space-y-2">
                <div>
                  <strong className="text-sky-900 font-sans">Stage 1 (Build CH₄):</strong>{" "}
                  Carbon (4 e⁻) + 4 H atoms → <strong>4 BP + 0 LP</strong> (sp³) +{" "}
                  <strong>Tetrahedral</strong> (109.5°) → click <strong>LAUNCH</strong>.
                </div>
                <div>
                  <strong className="text-sky-900 font-sans">Stage 2 (Build NH₃):</strong>{" "}
                  Nitrogen (5 e⁻) uses 3 e⁻ for 3 H bonds and keeps 2 e⁻ (1 LP) →{" "}
                  <strong>3 BP + 1 LP</strong> (sp³) + <strong>Trigonal Pyramidal</strong> (107°) → click <strong>LAUNCH</strong>.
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
          MODAL 2: VICTORY MODAL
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
              {stage.moleculeName} Assembled!
            </h3>

            <p className="text-[11px] text-slate-600 mb-2.5 leading-snug font-medium">
              {stage.successSummary}
            </p>

            <div className="w-full p-2 rounded-xl bg-slate-50 border border-slate-200 text-left font-mono text-[10px] mb-3 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Hybridization:</span>
                <span className="font-bold text-sky-700">
                  {stage.hybridizationLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Shape &amp; Angle:</span>
                <span className="font-bold text-emerald-600">
                  {stage.shapeAngleLabel}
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
          MODAL 3: FAILURE MODAL
          ══════════════════════════════════════════════════════════════════ */}
      {screen === "lab" && !showExplanation && showResultModal && isGameOver && (
        <div className="pointer-events-auto bg-slate-900/60 backdrop-blur-xs fixed inset-0 flex items-center justify-center p-4 z-[110] animate-in fade-in zoom-in-95 duration-200 rounded-3xl sm:rounded-[32px]">
          <div className="bg-white rounded-2xl p-4 text-center max-w-xs w-full shadow-2xl border border-rose-300">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
              <XCircle className="w-5 h-5" />
            </div>

            <span className="text-[10px] font-mono font-bold text-rose-700 uppercase tracking-widest px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200">
              CHECK BP + LP / SHAPE
            </span>

            <h3 className="text-sm font-black text-slate-800 mt-1.5 mb-1">
              Geometry Mismatch!
            </h3>

            <p className="text-[11px] text-slate-600 mb-3 leading-snug font-medium">
              {failureReason}
            </p>

            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={resetSimulation}
                className="flex-1 py-2 px-3 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/20 transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetSimulation();
                  setShowExplanation(true);
                }}
                className="flex-1 py-2 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 font-extrabold text-xs transition-all cursor-pointer active:scale-95"
              >
                Explanation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

