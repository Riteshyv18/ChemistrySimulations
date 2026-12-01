import { create } from "zustand";

export type EqRuleOption =
  | "dng_pos2"
  | "dng_0"
  | "dng_neg2"
  | "qc_lt_kc"
  | "qc_eq_kc"
  | "qc_gt_kc";

export type EqValueOption =
  | "kp_gt_kc"
  | "kp_eq_kc"
  | "kp_lt_kc"
  | "qc_1_0"
  | "qc_2_0"
  | "qc_4_0";

export interface EqStageConfig {
  stage: 1 | 2;
  title: string;
  formulaLabel: string;
  targetSummary: string;
  requiredRule: EqRuleOption;
  requiredValue: EqValueOption;
  ruleOptions: Array<{ id: EqRuleOption; label: string }>;
  valueOptions: Array<{ id: EqValueOption; label: string }>;
  successSummary: string;
  expectedResultLabel: string;
}

export const EQ_STAGES: Record<1 | 2, EqStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Kp vs Kc (N₂ + 3H₂ ⇌ 2NH₃)",
    formulaLabel: "Kp = Kc(RT)^Δng",
    targetSummary: "Compare Kp & Kc (4 → 2 mol)",
    requiredRule: "dng_neg2",
    requiredValue: "kp_lt_kc",
    ruleOptions: [
      { id: "dng_pos2", label: "Δng = +2" },
      { id: "dng_0", label: "Δng = 0" },
      { id: "dng_neg2", label: "Δng = -2" },
    ],
    valueOptions: [
      { id: "kp_gt_kc", label: "Kp > Kc" },
      { id: "kp_eq_kc", label: "Kp = Kc" },
      { id: "kp_lt_kc", label: "Kp < Kc" },
    ],
    successSummary:
      "Δng = 2 − (1 + 3) = −2. So Kp = Kc(RT)⁻² = Kc / (RT)². At 500 K (RT > 1), Kp < Kc!",
    expectedResultLabel: "Kp < Kc (Δng = -2)",
  },
  2: {
    stage: 2,
    title: "Stage 2: Reaction Quotient (Qc vs Kc)",
    formulaLabel: "Qc = [PCl₃][Cl₂] / [PCl₅]",
    targetSummary: "Find Qc & Shift (Kc = 2.0)",
    requiredRule: "qc_gt_kc",
    requiredValue: "qc_4_0",
    ruleOptions: [
      { id: "qc_lt_kc", label: "Qc < Kc (Forward →)" },
      { id: "qc_eq_kc", label: "Qc = Kc (Balanced)" },
      { id: "qc_gt_kc", label: "Qc > Kc (Backward ←)" },
    ],
    valueOptions: [
      { id: "qc_1_0", label: "Qc = 1.0" },
      { id: "qc_2_0", label: "Qc = 2.0" },
      { id: "qc_4_0", label: "Qc = 4.0" },
    ],
    successSummary:
      "Qc = (2.0 × 1.0) / 0.5 = 4.0. Since Qc (4.0) > Kc (2.0), the reaction shifts Backward (←) to form more PCl₅!",
    expectedResultLabel: "Qc = 4.0 (Backward ←)",
  },
};

interface EquilibriumConstantState {
  currentStage: 1 | 2;
  selectedRule: EqRuleOption;
  selectedValue: EqValueOption;

  isSimulating: boolean;
  simProgress: number;
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  showResultModal: boolean;
  failureReason: string;

  setSelectedRule: (rule: EqRuleOption) => void;
  setSelectedValue: (val: EqValueOption) => void;
  launchChamber: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

const DEFAULT_RULE: Record<1 | 2, EqRuleOption> = {
  1: "dng_pos2",
  2: "qc_lt_kc",
};

const DEFAULT_VALUE: Record<1 | 2, EqValueOption> = {
  1: "kp_gt_kc",
  2: "qc_1_0",
};

export const useEquilibriumConstantStore = create<EquilibriumConstantState>(
  (set, get) => ({
    currentStage: 1,
    selectedRule: DEFAULT_RULE[1],
    selectedValue: DEFAULT_VALUE[1],

    isSimulating: false,
    simProgress: 0,
    reactionSuccess: false,
    pendingFailureReason: "",

    isWon: false,
    isGameOver: false,
    showResultModal: false,
    failureReason: "",

    setSelectedRule: (rule) => {
      if (get().isSimulating) return;
      set({ selectedRule: rule });
    },

    setSelectedValue: (val) => {
      if (get().isSimulating) return;
      set({ selectedValue: val });
    },

    launchChamber: () => {
      const state = get();
      if (state.isSimulating) return;

      const cfg = EQ_STAGES[state.currentStage];
      const success =
        state.selectedRule === cfg.requiredRule &&
        state.selectedValue === cfg.requiredValue;

      let failReason = "";
      if (!success) {
        if (state.currentStage === 1) {
          failReason =
            "Check Δng = n(gaseous products) − n(gaseous reactants) = 2 − (1 + 3) = −2. Since Δng < 0 and RT > 1, Kp = Kc(RT)⁻² < Kc!";
        } else {
          failReason =
            "Compute Qc = ([PCl₃][Cl₂]) / [PCl₅] = (2.0 × 1.0) / 0.5 = 4.0. Since Qc (4.0) > Kc (2.0), the system shifts Backward (←)!";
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
        selectedRule: DEFAULT_RULE[next],
        selectedValue: DEFAULT_VALUE[next],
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
        selectedRule: DEFAULT_RULE[1],
        selectedValue: DEFAULT_VALUE[1],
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
  })
);

