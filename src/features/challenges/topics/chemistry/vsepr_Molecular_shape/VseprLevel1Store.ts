import { create } from "zustand";

export type VseprPairOption =
  | "bp2_lp2"
  | "bp3_lp0"
  | "bp3_lp1"
  | "bp4_lp0";

export type VseprShapeOption =
  | "tetrahedral"
  | "trigonal_planar"
  | "trigonal_pyramidal"
  | "bent";

export interface VseprStageConfig {
  stage: 1 | 2;
  moleculeName: string;
  targetSummary: string;
  requiredPairs: VseprPairOption;
  requiredShape: VseprShapeOption;
  hybridizationLabel: string;
  shapeAngleLabel: string;
  successSummary: string;
}

export const VSEPR_STAGES: Record<1 | 2, VseprStageConfig> = {
  1: {
    stage: 1,
    moleculeName: "CH₄",
    targetSummary: "Build CH₄ (Methane)",
    requiredPairs: "bp4_lp0",
    requiredShape: "tetrahedral",
    hybridizationLabel: "sp³ (4 BP + 0 LP)",
    shapeAngleLabel: "Tetrahedral (109.5°)",
    successSummary:
      "Carbon has 4 valence e⁻ forming 4 C–H bonds (4 BP + 0 LP, sp³). With zero lone-pair repulsion, all angles stay at 109.5° (Tetrahedral)!",
  },
  2: {
    stage: 2,
    moleculeName: "NH₃",
    targetSummary: "Build NH₃ (Ammonia)",
    requiredPairs: "bp3_lp1",
    requiredShape: "trigonal_pyramidal",
    hybridizationLabel: "sp³ (3 BP + 1 LP)",
    shapeAngleLabel: "Trigonal Pyramidal (107°)",
    successSummary:
      "With 3 BP + 1 LP (sp³), the lone pair compresses the H–N–H angle from 109.5° to 107° and creates a Trigonal Pyramidal shape!",
  },
};

export const VSEPR_PAIR_OPTIONS: Array<{
  id: VseprPairOption;
  label: string;
  steric: string;
  angle: string;
}> = [
  { id: "bp2_lp2", label: "2 BP + 2 LP", steric: "SN = 4 (sp³)", angle: "104.5°" },
  { id: "bp3_lp0", label: "3 BP + 0 LP", steric: "SN = 3 (sp²)", angle: "120°" },
  { id: "bp3_lp1", label: "3 BP + 1 LP", steric: "SN = 4 (sp³)", angle: "107°" },
  { id: "bp4_lp0", label: "4 BP + 0 LP", steric: "SN = 4 (sp³)", angle: "109.5°" },
];

export const VSEPR_SHAPE_OPTIONS: Array<{
  id: VseprShapeOption;
  label: string;
}> = [
  { id: "tetrahedral", label: "Tetrahedral" },
  { id: "trigonal_planar", label: "Trigonal Planar" },
  { id: "trigonal_pyramidal", label: "Trigonal Pyramidal" },
  { id: "bent", label: "Bent / V-Shape" },
];

const DEFAULT_PAIRS: Record<1 | 2, VseprPairOption> = {
  1: "bp3_lp0",
  2: "bp4_lp0",
};

const DEFAULT_SHAPE: Record<1 | 2, VseprShapeOption> = {
  1: "trigonal_planar",
  2: "tetrahedral",
};

interface VseprLevel1State {
  currentStage: 1 | 2;
  selectedPairs: VseprPairOption;
  selectedShape: VseprShapeOption;

  isSimulating: boolean;
  simProgress: number;
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  showResultModal: boolean;
  failureReason: string;

  setSelectedPairs: (pairs: VseprPairOption) => void;
  setSelectedShape: (shape: VseprShapeOption) => void;
  launchMolecule: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

export const useVseprLevel1Store = create<VseprLevel1State>((set, get) => ({
  currentStage: 1,
  selectedPairs: DEFAULT_PAIRS[1],
  selectedShape: DEFAULT_SHAPE[1],

  isSimulating: false,
  simProgress: 0,
  reactionSuccess: false,
  pendingFailureReason: "",

  isWon: false,
  isGameOver: false,
  showResultModal: false,
  failureReason: "",

  setSelectedPairs: (pairs) => {
    if (get().isSimulating) return;
    set({ selectedPairs: pairs });
  },

  setSelectedShape: (shape) => {
    if (get().isSimulating) return;
    set({ selectedShape: shape });
  },

  launchMolecule: () => {
    const state = get();
    if (state.isSimulating) return;

    const cfg = VSEPR_STAGES[state.currentStage];
    const success =
      state.selectedPairs === cfg.requiredPairs &&
      state.selectedShape === cfg.requiredShape;

    let failReason = "";
    if (!success) {
      if (state.currentStage === 1) {
        failReason =
          state.selectedPairs !== "bp4_lp0"
            ? "Count Carbon's valence electrons (Group 14) and how many H atoms bond to it — check your Bond Pairs and Lone Pairs!"
            : "Look at the 3D geometry when there are zero lone pairs on the central atom — check the symmetric 3D shape!";
      } else {
        failReason =
          state.selectedPairs !== "bp3_lp1"
            ? "Count Nitrogen's valence electrons (Group 15) and subtract the electrons used in 3 N–H bonds to find the lone pairs!"
            : "Remember: molecular shape only counts the bonded atoms (ignore the lone pair lobe on top)!";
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
      selectedPairs: DEFAULT_PAIRS[next],
      selectedShape: DEFAULT_SHAPE[next],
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
      selectedPairs: DEFAULT_PAIRS[1],
      selectedShape: DEFAULT_SHAPE[1],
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
