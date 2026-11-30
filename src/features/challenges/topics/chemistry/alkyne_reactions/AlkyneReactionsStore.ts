import { create } from "zustand";

export type AlkyneReagent = "lindlar" | "birch" | "pd_c" | "kucherov";
export type AlkynePathway = "cis_syn" | "trans_anti" | "alkane" | "ketone_enol";

export interface AlkyneStageConfig {
  stage: number;
  title: string;
  alkyneName: string;
  alkyneFormula: string;
  targetProductName: string;
  targetProductFormula: string;
  requiredReagent: AlkyneReagent;
  requiredPathway: AlkynePathway;
  mathDerivation: {
    title: string;
    conclusion: string;
  };
}

export const REAGENT_OPTIONS: Array<{ id: AlkyneReagent; label: string }> = [
  { id: "lindlar", label: "H₂ / Lindlar" },
  { id: "birch", label: "Na / liq. NH₃" },
  { id: "pd_c", label: "H₂ / Pd-C" },
  { id: "kucherov", label: "HgSO₄ / H₂SO₄" },
];

export const PATHWAY_OPTIONS: Array<{ id: AlkynePathway; label: string }> = [
  { id: "cis_syn", label: "cis (Syn-Add.)" },
  { id: "trans_anti", label: "trans (Anti-Add.)" },
  { id: "alkane", label: "Alkane (Full)" },
  { id: "ketone_enol", label: "Ketone via Enol" },
];

export const ALKYNE_STAGES: Record<number, AlkyneStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Lindlar's Catalyst — cis-2-Butene (Syn-Addition)",
    alkyneName: "2-Butyne",
    alkyneFormula: "CH₃–C≡C–CH₃",
    targetProductName: "cis-2-Butene",
    targetProductFormula: "cis-CH₃–CH=CH–CH₃",
    requiredReagent: "lindlar",
    requiredPathway: "cis_syn",
    mathDerivation: {
      title: "Lindlar's Catalyst (Syn) vs. Birch Reduction (Anti) vs. Kucherov",
      conclusion:
        "JEE Main Takeaway: Lindlar's catalyst (Pd/CaCO₃ + quinoline) gives cis-alkene (syn), Na/liq. NH₃ gives trans-alkene (anti), and HgSO₄/H₂SO₄ hydrates propyne to acetone via enol tautomerism.",
    },
  },
  2: {
    stage: 2,
    title: "Stage 2: Birch Reduction — trans-2-Butene (Anti-Addition)",
    alkyneName: "2-Butyne",
    alkyneFormula: "CH₃–C≡C–CH₃",
    targetProductName: "trans-2-Butene",
    targetProductFormula: "trans-CH₃–CH=CH–CH₃",
    requiredReagent: "birch",
    requiredPathway: "trans_anti",
    mathDerivation: {
      title: "Lindlar's Catalyst (Syn) vs. Birch Reduction (Anti) vs. Kucherov",
      conclusion:
        "JEE Main Takeaway: Na/liq. NH₃ reduces internal alkynes via a trans-vinyl radical anion intermediate to give the trans (E) alkene selectively.",
    },
  },
  3: {
    stage: 3,
    title: "Stage 3: Kucherov Hydration & Keto–Enol Tautomerism",
    alkyneName: "Propyne",
    alkyneFormula: "CH₃–C≡CH",
    targetProductName: "Propanone (Acetone)",
    targetProductFormula: "CH₃–CO–CH₃",
    requiredReagent: "kucherov",
    requiredPathway: "ketone_enol",
    mathDerivation: {
      title: "Lindlar's Catalyst (Syn) vs. Birch Reduction (Anti) vs. Kucherov",
      conclusion:
        "JEE Main Takeaway: Hg²⁺/H⁺ hydration adds H₂O across C≡C by Markovnikov's rule to form an unstable enol, which rapidly tautomerizes to Acetone.",
    },
  },
};

interface AlkyneReactionsState {
  currentStage: number;
  selectedReagent: AlkyneReagent;
  selectedPathway: AlkynePathway;

  isSimulating: boolean;
  step1Progress: number; // Triple bond -> double bond + addition (0 -> 1)
  tautomerProgress: number; // Stage 3: Enol -> Ketone tautomerism (0 -> 1)
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  failureReason: string;
  showResultModal: boolean;

  setSelectedReagent: (reagent: AlkyneReagent) => void;
  setSelectedPathway: (pathway: AlkynePathway) => void;
  react: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

export const useAlkyneReactionsStore = create<AlkyneReactionsState>(
  (set, get) => ({
    currentStage: 1,
    // Start Stage 1 on INCORRECT defaults
    selectedReagent: "birch",
    selectedPathway: "trans_anti",

    isSimulating: false,
    step1Progress: 0,
    tautomerProgress: 0,
    reactionSuccess: false,
    pendingFailureReason: "",

    isWon: false,
    isGameOver: false,
    failureReason: "",
    showResultModal: false,

    setSelectedReagent: (reagent) => {
      if (get().isSimulating) return;
      set({ selectedReagent: reagent });
    },

    setSelectedPathway: (pathway) => {
      if (get().isSimulating) return;
      set({ selectedPathway: pathway });
    },

    react: () => {
      const s = get();
      if (s.isSimulating) return;

      const stage = ALKYNE_STAGES[s.currentStage];
      const reagentOk = s.selectedReagent === stage.requiredReagent;
      const pathwayOk = s.selectedPathway === stage.requiredPathway;
      const isOk = reagentOk && pathwayOk;

      let failMsg = "";
      if (!reagentOk) {
        if (s.selectedReagent === "pd_c") {
          failMsg = `Over-Reduction! Unpoisoned H₂ / Pd-C reduces ${stage.alkyneName} all the way to a saturated alkane instead of stopping at ${stage.targetProductName}.`;
        } else if (s.currentStage === 1) {
          failMsg = `Wrong Reagent! To get cis-2-butene selectively, use poisoned H₂ / Lindlar (Pd/CaCO₃ + quinoline).`;
        } else if (s.currentStage === 2) {
          failMsg = `Wrong Reagent! To get trans-2-butene via anti-addition, use Birch reduction (Na / liq. NH₃).`;
        } else {
          failMsg = `Wrong Reagent! Hydration of Propyne to Acetone requires HgSO₄ / H₂SO₄ (Kucherov reaction).`;
        }
      } else if (!pathwayOk) {
        failMsg = `Incorrect Pathway/Geometry! ${
          REAGENT_OPTIONS.find((r) => r.id === s.selectedReagent)?.label
        } proceeds via ${
          PATHWAY_OPTIONS.find((p) => p.id === stage.requiredPathway)?.label
        }.`;
      }

      set({
        isSimulating: true,
        step1Progress: 0,
        tautomerProgress: 0,
        reactionSuccess: isOk,
        pendingFailureReason: failMsg,
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },

    tickSimulation: (delta: number) => {
      const s = get();
      if (!s.isSimulating) return;

      if (!s.reactionSuccess) {
        // Freeze mid-reaction on incorrect setup (0 -> 0.42)
        const next = Math.min(0.42, s.step1Progress + delta * 0.6);
        if (next < 0.42) {
          set({ step1Progress: next });
          return;
        }
        set({
          step1Progress: 0.42,
          isSimulating: false,
          isGameOver: true,
          failureReason: s.pendingFailureReason,
        });
        setTimeout(() => {
          if (get().isGameOver && !get().isSimulating) {
            set({ showResultModal: true });
          }
        }, 1000);
        return;
      }

      // Success animation
      if (s.step1Progress < 1.0) {
        set({ step1Progress: Math.min(1.0, s.step1Progress + delta * 0.9) });
        return;
      }

      if (s.currentStage === 3 && s.tautomerProgress < 1.0) {
        set({
          tautomerProgress: Math.min(1.0, s.tautomerProgress + delta * 0.85),
        });
        return;
      }

      set({
        isSimulating: false,
        isWon: true,
      });
      setTimeout(() => {
        if (get().isWon && !get().isSimulating) {
          set({ showResultModal: true });
        }
      }, 1600);
    },

    resetSimulation: () => {
      set({
        isSimulating: false,
        step1Progress: 0,
        tautomerProgress: 0,
        reactionSuccess: false,
        pendingFailureReason: "",
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },

    nextStage: () => {
      const next = Math.min(3, get().currentStage + 1);
      set({
        currentStage: next,
        // Start next stage on incorrect defaults
        selectedReagent: next === 2 ? "lindlar" : "pd_c",
        selectedPathway: next === 2 ? "cis_syn" : "alkane",
        isSimulating: false,
        step1Progress: 0,
        tautomerProgress: 0,
        reactionSuccess: false,
        pendingFailureReason: "",
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },

    restartAll: () => {
      set({
        currentStage: 1,
        selectedReagent: "birch",
        selectedPathway: "trans_anti",
        isSimulating: false,
        step1Progress: 0,
        tautomerProgress: 0,
        reactionSuccess: false,
        pendingFailureReason: "",
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },
  })
);

