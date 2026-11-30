import { create } from "zustand";

export type EasReagent = "nitration" | "chlorination" | "friedel_crafts";
export type RingPosition = "ortho_para" | "meta";

export interface AromaticStageConfig {
  stage: number;
  title: string;
  substrateName: string;
  substrateFormula: string;
  targetProductName: string;
  targetProductFormula: string;
  requiredReagent: EasReagent;
  requiredPosition?: RingPosition; // undefined in Stage 1 (symmetric benzene)
  requiresPositionChoice: boolean;
  mathDerivation: {
    title: string;
    conclusion: string;
  };
}

export const EAS_REAGENT_OPTIONS: Array<{
  id: EasReagent;
  label: string;
  electrophile: string;
}> = [
  { id: "nitration", label: "HNO₃ / H₂SO₄", electrophile: "NO₂⁺" },
  { id: "chlorination", label: "Cl₂ / FeCl₃", electrophile: "Cl⁺" },
  { id: "friedel_crafts", label: "CH₃Cl / AlCl₃", electrophile: "CH₃⁺" },
];

export const POSITION_OPTIONS: Array<{ id: RingPosition; label: string }> = [
  { id: "ortho_para", label: "Ortho / Para" },
  { id: "meta", label: "Meta" },
];

export const AROMATIC_STAGES: Record<number, AromaticStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Benzene Nitration — Wheland σ-Complex",
    substrateName: "Benzene",
    substrateFormula: "C₆H₆",
    targetProductName: "Nitrobenzene",
    targetProductFormula: "C₆H₅–NO₂",
    requiredReagent: "nitration",
    requiresPositionChoice: false,
    mathDerivation: {
      title: "Electrophilic Aromatic Substitution (EAS) & Directing Effects",
      conclusion:
        "JEE Main Takeaway: Benzene undergoes substitution (not addition) to preserve its 6π Hückel aromatic sextet; +I/+M groups direct ortho/para, while −M groups direct meta.",
    },
  },
  2: {
    stage: 2,
    title: "Stage 2: Toluene Nitration — Ortho / Para Direction",
    substrateName: "Toluene",
    substrateFormula: "C₆H₅–CH₃",
    targetProductName: "p-Nitrotoluene",
    targetProductFormula: "p-O₂N–C₆H₄–CH₃",
    requiredReagent: "nitration",
    requiredPosition: "ortho_para",
    requiresPositionChoice: true,
    mathDerivation: {
      title: "Electrophilic Aromatic Substitution (EAS) & Directing Effects",
      conclusion:
        "JEE Main Takeaway: Methyl (–CH₃) is electron-donating (+I / hyperconjugation), stabilizing the ortho/para Wheland σ-complex.",
    },
  },
  3: {
    stage: 3,
    title: "Stage 3: Nitrobenzene Chlorination — Meta Direction",
    substrateName: "Nitrobenzene",
    substrateFormula: "C₆H₅–NO₂",
    targetProductName: "m-Chloronitrobenzene",
    targetProductFormula: "m-Cl–C₆H₄–NO₂",
    requiredReagent: "chlorination",
    requiredPosition: "meta",
    requiresPositionChoice: true,
    mathDerivation: {
      title: "Electrophilic Aromatic Substitution (EAS) & Directing Effects",
      conclusion:
        "JEE Main Takeaway: –NO₂ is a strong −M deactivator that destabilizes ortho/para positions, forcing Cl⁺ to attack meta—and completely prevents Friedel–Crafts reactions!",
    },
  },
};

interface AromaticEasState {
  currentStage: number;
  selectedReagent: EasReagent;
  selectedPosition: RingPosition;

  isSimulating: boolean;
  attackProgress: number; // Electrophile approaches & forms sigma-complex (0 -> 1)
  deprotonationProgress: number; // H+ ejected & aromaticity restored (0 -> 1)
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  failureReason: string;
  showResultModal: boolean;

  setSelectedReagent: (reagent: EasReagent) => void;
  setSelectedPosition: (pos: RingPosition) => void;
  react: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

export const useAromaticEasStore = create<AromaticEasState>((set, get) => ({
  currentStage: 1,
  // Start Stage 1 on INCORRECT default
  selectedReagent: "chlorination",
  selectedPosition: "meta",

  isSimulating: false,
  attackProgress: 0,
  deprotonationProgress: 0,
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

  setSelectedPosition: (pos) => {
    if (get().isSimulating) return;
    set({ selectedPosition: pos });
  },

  react: () => {
    const s = get();
    if (s.isSimulating) return;

    const stage = AROMATIC_STAGES[s.currentStage];
    const reagentOk = s.selectedReagent === stage.requiredReagent;
    const posOk =
      !stage.requiresPositionChoice ||
      s.selectedPosition === stage.requiredPosition;
    const isOk = reagentOk && posOk;

    let failMsg = "";
    if (!reagentOk) {
      if (s.currentStage === 3 && s.selectedReagent === "friedel_crafts") {
        failMsg =
          "JEE Trap! Nitrobenzene is so strongly deactivated by –NO₂ (–M) that Friedel–Crafts alkylation/acylation does NOT occur at all! Use Cl₂ / FeCl₃.";
      } else {
        const reqLabel = EAS_REAGENT_OPTIONS.find(
          (r) => r.id === stage.requiredReagent
        )?.label;
        failMsg = `Wrong Reagent! Target product is ${stage.targetProductName} (${stage.targetProductFormula}), which requires ${reqLabel}.`;
      }
    } else if (!posOk) {
      failMsg =
        s.currentStage === 2
          ? "Wrong Ring Position! –CH₃ is an activating +I / hyperconjugation group that stabilizes the Ortho / Para σ-complex."
          : "Wrong Ring Position! –NO₂ is a strong –M deactivator that destabilizes ortho/para, forcing Cl⁺ to attack Meta.";
    }

    set({
      isSimulating: true,
      attackProgress: 0,
      deprotonationProgress: 0,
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
      // Freeze mid-approach (0 -> 0.42) on incorrect setup
      const next = Math.min(0.42, s.attackProgress + delta * 0.6);
      if (next < 0.42) {
        set({ attackProgress: next });
        return;
      }
      set({
        attackProgress: 0.42,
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

    // Success: Step 1 (E+ forms sigma-complex) -> Step 2 (H+ leaves, aromaticity restored)
    if (s.attackProgress < 1.0) {
      set({ attackProgress: Math.min(1.0, s.attackProgress + delta * 0.9) });
      return;
    }

    if (s.deprotonationProgress < 1.0) {
      set({
        deprotonationProgress: Math.min(
          1.0,
          s.deprotonationProgress + delta * 0.9
        ),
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
      attackProgress: 0,
      deprotonationProgress: 0,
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
      selectedReagent: next === 2 ? "chlorination" : "friedel_crafts",
      selectedPosition: next === 2 ? "meta" : "ortho_para",
      isSimulating: false,
      attackProgress: 0,
      deprotonationProgress: 0,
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
      selectedReagent: "chlorination",
      selectedPosition: "meta",
      isSimulating: false,
      attackProgress: 0,
      deprotonationProgress: 0,
      reactionSuccess: false,
      pendingFailureReason: "",
      isWon: false,
      isGameOver: false,
      failureReason: "",
      showResultModal: false,
    });
  },
}));

