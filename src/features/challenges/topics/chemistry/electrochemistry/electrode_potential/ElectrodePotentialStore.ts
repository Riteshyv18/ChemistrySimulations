import { create } from "zustand";

export type ElectrodeMetal = "zn" | "cu" | "ag";
export type SecondaryChoice = "zn" | "cu" | "ag" | "conc_boost" | "conc_equal" | "conc_drop";

export interface ElectrodeStageConfig {
  stage: 1 | 2 | 3;
  title: string;
  formulaLabel: string;
  targetSummary: string;
  requiredPrimary: ElectrodeMetal;
  requiredSecondary: SecondaryChoice;
  requiresPrimaryChoice: boolean;
  requiresSecondaryChoice: boolean;
  primaryOptions: Array<{ id: ElectrodeMetal; label: string }>;
  secondaryOptions: Array<{ id: SecondaryChoice; label: string }>;
  successSummary: string;
  expectedVoltageLabel: string;
}

export const METAL_SRP: Record<
  ElectrodeMetal,
  { name: string; symbol: string; ion: string; e0: number; color: string; liquidColor: string }
> = {
  zn: {
    name: "Zinc",
    symbol: "Zn",
    ion: "Zn²⁺",
    e0: -0.76,
    color: "#94a3b8",
    liquidColor: "#bae6fd",
  },
  cu: {
    name: "Copper",
    symbol: "Cu",
    ion: "Cu²⁺",
    e0: +0.34,
    color: "#d97706",
    liquidColor: "#38bdf8",
  },
  ag: {
    name: "Silver",
    symbol: "Ag",
    ion: "Ag⁺",
    e0: +0.8,
    color: "#e2e8f0",
    liquidColor: "#e0f2fe",
  },
};

export const ELECTRODE_STAGES: Record<number, ElectrodeStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Standard Cell EMF (E°cell = E°c − E°a)",
    formulaLabel: "E°cell = E°c − E°a",
    targetSummary: "Build +1.10 V Daniell Cell",
    requiredPrimary: "zn",
    requiredSecondary: "cu",
    requiresPrimaryChoice: true,
    requiresSecondaryChoice: true,
    primaryOptions: [
      { id: "zn", label: "Anode: Zn (-0.76 V)" },
      { id: "cu", label: "Anode: Cu (+0.34 V)" },
      { id: "ag", label: "Anode: Ag (+0.80 V)" },
    ],
    secondaryOptions: [
      { id: "ag", label: "Cathode: Ag (+0.80 V)" },
      { id: "cu", label: "Cathode: Cu (+0.34 V)" },
      { id: "zn", label: "Cathode: Zn (-0.76 V)" },
    ],
    successSummary:
      "Zn (-0.76 V) oxidizes at the Anode and Cu²⁺ (+0.34 V) reduces at the Cathode: E°cell = 0.34 − (−0.76) = +1.10 V!",
    expectedVoltageLabel: "+1.10 V",
  },
  2: {
    stage: 2,
    title: "Stage 2: SHE Reference & Acid Displacement (E° = 0.00 V)",
    formulaLabel: "SHE = 0.00 V",
    targetSummary: "Pick Metal that Releases H₂ Gas",
    requiredPrimary: "zn",
    requiredSecondary: "cu",
    requiresPrimaryChoice: true,
    requiresSecondaryChoice: false,
    primaryOptions: [
      { id: "cu", label: "Cu (+0.34 V) vs SHE" },
      { id: "zn", label: "Zn (-0.76 V) vs SHE" },
      { id: "ag", label: "Ag (+0.80 V) vs SHE" },
    ],
    secondaryOptions: [],
    successSummary:
      "Only metals with E°red < 0.00 V (like Zn, -0.76 V) are stronger reducing agents than H₂ and displace H₂ gas from dilute acid!",
    expectedVoltageLabel: "+0.76 V",
  },
  3: {
    stage: 3,
    title: "Stage 3: Nernst Equation (Boost Ecell > +1.10 V)",
    formulaLabel: "E = E° − (0.0591/n)log Q",
    targetSummary: "Boost Daniell Cell to +1.16 V",
    requiredPrimary: "zn",
    requiredSecondary: "conc_boost",
    requiresPrimaryChoice: false,
    requiresSecondaryChoice: true,
    primaryOptions: [],
    secondaryOptions: [
      { id: "conc_equal", label: "[Zn²⁺] = 1.0 M, [Cu²⁺] = 1.0 M" },
      { id: "conc_boost", label: "[Zn²⁺] = 0.01 M, [Cu²⁺] = 1.0 M" },
      { id: "conc_drop", label: "[Zn²⁺] = 1.0 M, [Cu²⁺] = 0.01 M" },
    ],
    successSummary:
      "With Q = [Zn²⁺]/[Cu²⁺] = 0.01/1.0 = 10⁻², log Q = −2, so Ecell = 1.10 − (0.0591/2)(−2) = +1.16 V!",
    expectedVoltageLabel: "+1.16 V",
  },
};

interface ElectrodePotentialState {
  currentStage: 1 | 2 | 3;
  selectedPrimary: ElectrodeMetal;
  selectedSecondary: SecondaryChoice;

  isSimulating: boolean;
  simProgress: number; // 0 -> 1
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  showResultModal: boolean;
  failureReason: string;

  setSelectedPrimary: (m: ElectrodeMetal) => void;
  setSelectedSecondary: (s: SecondaryChoice) => void;
  launchCell: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

const DEFAULT_PRIMARY: Record<number, ElectrodeMetal> = {
  1: "cu",
  2: "cu",
  3: "zn",
};

const DEFAULT_SECONDARY: Record<number, SecondaryChoice> = {
  1: "ag",
  2: "cu",
  3: "conc_equal",
};

export const useElectrodePotentialStore = create<ElectrodePotentialState>(
  (set, get) => ({
    currentStage: 1,
    selectedPrimary: DEFAULT_PRIMARY[1],
    selectedSecondary: DEFAULT_SECONDARY[1],

    isSimulating: false,
    simProgress: 0,
    reactionSuccess: false,
    pendingFailureReason: "",

    isWon: false,
    isGameOver: false,
    showResultModal: false,
    failureReason: "",

    setSelectedPrimary: (m) => {
      if (get().isSimulating) return;
      set({ selectedPrimary: m });
    },

    setSelectedSecondary: (s) => {
      if (get().isSimulating) return;
      set({ selectedSecondary: s });
    },

    launchCell: () => {
      const state = get();
      if (state.isSimulating) return;

      const cfg = ELECTRODE_STAGES[state.currentStage];
      const primaryOk =
        !cfg.requiresPrimaryChoice ||
        state.selectedPrimary === cfg.requiredPrimary;
      const secondaryOk =
        !cfg.requiresSecondaryChoice ||
        state.selectedSecondary === cfg.requiredSecondary;
      const success = primaryOk && secondaryOk;

      let failReason = "";
      if (!success) {
        if (state.currentStage === 1) {
          const anodeE0 = METAL_SRP[state.selectedPrimary].e0;
          const cathodeMetal =
            state.selectedSecondary === "zn" ||
            state.selectedSecondary === "cu" ||
            state.selectedSecondary === "ag"
              ? state.selectedSecondary
              : "cu";
          const cathodeE0 = METAL_SRP[cathodeMetal].e0;
          const eCell = (cathodeE0 - anodeE0).toFixed(2);
          failReason = `That pair gives E°cell = ${eCell} V, not +1.10 V! Pick Zn (-0.76 V) as Anode and Cu (+0.34 V) as Cathode.`;
        } else if (state.currentStage === 2) {
          failReason = `${METAL_SRP[state.selectedPrimary].name} has E°red = +${METAL_SRP[state.selectedPrimary].e0.toFixed(2)} V (> 0 V), so it cannot reduce H⁺ to H₂! Pick a metal with E°red < 0 V (Zn).`;
        } else {
          failReason =
            "To boost Ecell above +1.10 V via the Nernst equation, Q = [Zn²⁺]/[Cu²⁺] must be < 1: choose [Zn²⁺] = 0.01 M, [Cu²⁺] = 1.0 M!";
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

      const nextProgress = Math.min(1, state.simProgress + delta * 0.42);

      // Stall mid-flight on incorrect setup (~1.7s)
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
      const next = Math.min(3, get().currentStage + 1) as 1 | 2 | 3;
      set({
        currentStage: next,
        selectedPrimary: DEFAULT_PRIMARY[next],
        selectedSecondary: DEFAULT_SECONDARY[next],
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
        selectedPrimary: DEFAULT_PRIMARY[1],
        selectedSecondary: DEFAULT_SECONDARY[1],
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

