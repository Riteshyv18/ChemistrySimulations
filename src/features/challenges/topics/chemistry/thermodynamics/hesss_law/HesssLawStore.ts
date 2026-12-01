import { create } from "zustand";

export type HessOperation =
  | "reverse_add"
  | "add_directly"
  | "reactants_minus_products"
  | "products_minus_reactants";

export type HessResultOption =
  | "-110.5"
  | "-676.5"
  | "+110.5"
  | "-183"
  | "+183"
  | "-247";

export interface HessStageConfig {
  stage: 1 | 2;
  title: string;
  formulaLabel: string;
  targetSummary: string;
  requiredOperation: HessOperation;
  requiredResult: HessResultOption;
  operationOptions: Array<{ id: HessOperation; label: string }>;
  resultOptions: Array<{ id: HessResultOption; label: string }>;
  successSummary: string;
  expectedDeltaHLabel: string;
}

export const HESS_STAGES: Record<number, HessStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Flip & Add Equations (C → CO)",
    formulaLabel: "ΔH = ΔH₁ − ΔH₂",
    targetSummary: "Find ΔH°f of CO",
    requiredOperation: "reverse_add",
    requiredResult: "-110.5",
    operationOptions: [
      { id: "add_directly", label: "Add (ΔH₁ + ΔH₂)" },
      { id: "reverse_add", label: "Reverse Eq 2 (ΔH₁ − ΔH₂)" },
    ],
    resultOptions: [
      { id: "-676.5", label: "-676.5 kJ/mol" },
      { id: "-110.5", label: "-110.5 kJ/mol" },
      { id: "+110.5", label: "+110.5 kJ/mol" },
    ],
    successSummary:
      "Reversing CO + ½O₂ → CO₂ (-283.0 kJ) flips its sign to +283.0 kJ. Adding -393.5 + 283.0 gives ΔH°f(CO) = -110.5 kJ/mol!",
    expectedDeltaHLabel: "-110.5 kJ/mol",
  },
  2: {
    stage: 2,
    title: "Stage 2: Bond Enthalpy (H₂ + Cl₂ → 2HCl)",
    formulaLabel: "ΣBE(R) − ΣBE(P)",
    targetSummary: "H₂ + Cl₂ → 2HCl",
    requiredOperation: "reactants_minus_products",
    requiredResult: "-183",
    operationOptions: [
      { id: "products_minus_reactants", label: "BE(Prod) − BE(React)" },
      { id: "reactants_minus_products", label: "BE(React) − BE(Prod)" },
    ],
    resultOptions: [
      { id: "+183", label: "+183 kJ/mol" },
      { id: "-183", label: "-183 kJ/mol" },
      { id: "-247", label: "-247 kJ/mol" },
    ],
    successSummary:
      "Breaking H–H (436) + Cl–Cl (243) costs +679 kJ; forming 2 H–Cl releases 2 × 431 = 862 kJ. ΔH = 679 − 862 = -183 kJ/mol!",
    expectedDeltaHLabel: "-183 kJ/mol",
  },
};

interface HesssLawState {
  currentStage: 1 | 2;
  selectedOperation: HessOperation;
  selectedResult: HessResultOption;

  isSimulating: boolean;
  simProgress: number; // 0 -> 1
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  showResultModal: boolean;
  failureReason: string;

  setSelectedOperation: (op: HessOperation) => void;
  setSelectedResult: (res: HessResultOption) => void;
  launchCycle: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

const DEFAULT_OP: Record<number, HessOperation> = {
  1: "add_directly",
  2: "products_minus_reactants",
};

const DEFAULT_RESULT: Record<number, HessResultOption> = {
  1: "-676.5",
  2: "+183",
};

export const useHesssLawStore = create<HesssLawState>((set, get) => ({
  currentStage: 1,
  selectedOperation: DEFAULT_OP[1],
  selectedResult: DEFAULT_RESULT[1],

  isSimulating: false,
  simProgress: 0,
  reactionSuccess: false,
  pendingFailureReason: "",

  isWon: false,
  isGameOver: false,
  showResultModal: false,
  failureReason: "",

  setSelectedOperation: (op) => {
    if (get().isSimulating) return;
    set({ selectedOperation: op });
  },

  setSelectedResult: (res) => {
    if (get().isSimulating) return;
    set({ selectedResult: res });
  },

  launchCycle: () => {
    const state = get();
    if (state.isSimulating) return;

    const cfg = HESS_STAGES[state.currentStage];
    const opOk = state.selectedOperation === cfg.requiredOperation;
    const resOk = state.selectedResult === cfg.requiredResult;
    const success = opOk && resOk;

    let failReason = "";
    if (!success) {
      if (state.currentStage === 1) {
        failReason =
          "Reverse Eq 2 so CO₂ cancels out! Flipping its sign gives +283.0 kJ, and -393.5 + 283.0 = -110.5 kJ/mol.";
      } else {
        failReason =
          "For Bond Enthalpies, always use ΣBE(Reactants) − ΣBE(Products): (436 + 243) − (2 × 431) = 679 − 862 = -183 kJ/mol!";
      }
    }

    set({
      isSimulating: true,
      simProgress: 0,
      reactionSuccess: success,
      pendingFailureReason: failReason,
      isWon: false,
      isGameOver: false,
      showResultModal: false,
      failureReason: "",
    });
  },

  tickSimulation: (delta) => {
    const state = get();
    if (!state.isSimulating) return;

    // 2.6s to reach 1.0 on success; 2.2s to reach 0.72 stall point on failure
    const rate = state.reactionSuccess ? 1 / 2.6 : 0.72 / 2.2;
    const nextProgress = Math.min(1, state.simProgress + delta * rate);

    if (!state.reactionSuccess && nextProgress >= 0.72) {
      set({
        simProgress: 0.72,
        isSimulating: false,
        isGameOver: true,
        showResultModal: true,
        failureReason: state.pendingFailureReason,
      });
      return;
    }

    if (nextProgress >= 1) {
      set({
        simProgress: 1,
        isSimulating: false,
        isWon: true,
        showResultModal: true,
      });
      return;
    }

    set({ simProgress: nextProgress });
  },

  resetSimulation: () => {
    set({
      isSimulating: false,
      simProgress: 0,
      reactionSuccess: false,
      pendingFailureReason: "",
      isWon: false,
      isGameOver: false,
      showResultModal: false,
      failureReason: "",
    });
  },

  nextStage: () => {
    const next = Math.min(2, get().currentStage + 1) as 1 | 2;
    set({
      currentStage: next,
      selectedOperation: DEFAULT_OP[next],
      selectedResult: DEFAULT_RESULT[next],
      isSimulating: false,
      simProgress: 0,
      reactionSuccess: false,
      pendingFailureReason: "",
      isWon: false,
      isGameOver: false,
      showResultModal: false,
      failureReason: "",
    });
  },

  restartAll: () => {
    set({
      currentStage: 1,
      selectedOperation: DEFAULT_OP[1],
      selectedResult: DEFAULT_RESULT[1],
      isSimulating: false,
      simProgress: 0,
      reactionSuccess: false,
      pendingFailureReason: "",
      isWon: false,
      isGameOver: false,
      showResultModal: false,
      failureReason: "",
    });
  },
}));

