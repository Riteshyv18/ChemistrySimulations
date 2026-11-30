import { create } from "zustand";

export type ReactionOrder = 0 | 1 | 2;
export type HalfLifeRule = "proportional" | "constant" | "inverse";
export type InitialConc = 0.5 | 1.0 | 2.0;

export interface RateLawStageConfig {
  stage: number;
  title: string;
  reactionEquation: string;
  halfLifeClue: string;
  reactantName: string;
  productName: string;
  catalystNote?: string;
  requiredOrder: ReactionOrder;
  requiredHalfLifeRule: HalfLifeRule;
  rateConstant: number;
  rateConstantUnit: string;
  rateLawText: string;
  mathDerivation: {
    title: string;
    concept: string;
    conclusion: string;
    formulas: Array<{
      label: string;
      formula: string;
      explanation: string;
    }>;
    steps: Array<{
      step: number;
      title: string;
      math?: string;
      explanation: string;
    }>;
  };
}

export function computeHalfLife(
  order: ReactionOrder,
  conc: InitialConc,
  k: number
): number {
  if (order === 0) {
    // t1/2 = [A]0 / (2k)
    return conc / (2 * k);
  }
  if (order === 1) {
    // t1/2 = ln(2) / k (independent of [A]0)
    return Math.LN2 / k;
  }
  // 2nd order: t1/2 = 1 / (k * [A]0)
  return 1 / (k * conc);
}

export const RATE_LAW_STAGES: Record<number, RateLawStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Zero Order — NH₃ Decomposition on Platinum",
    reactionEquation: "2 NH₃(g) ⟶ N₂(g) + 3 H₂(g)",
    halfLifeClue: "[A]₀ ×2 ⇒ t₁/₂: 10s → 20s",
    reactantName: "Ammonia (NH₃)",
    productName: "N₂ + 3 H₂",
    catalystNote: "Pt Surface",
    requiredOrder: 0,
    requiredHalfLifeRule: "proportional",
    rateConstant: 0.05, // mol L^-1 s^-1 -> t1/2 = [A]0 / (2 * 0.05) = 10 * [A]0
    rateConstantUnit: "mol L⁻¹ s⁻¹",
    rateLawText: "Rate = k [NH₃]⁰ = k",
    mathDerivation: {
      title: "Zero-Order Kinetics: Why t₁/₂ Doubles When [A]₀ Doubles",
      concept:
        "At high pressure on a Platinum (Pt) catalyst surface, all active sites are saturated with NH₃ molecules. Because the surface is completely full, adding more NH₃ gas does NOT increase the reaction rate—the rate stays constant (Zero Order)!\n\n" +
        "• Integrated Rate Law: [A] = [A]₀ − kt\n" +
        "• Half-Life (t₁/₂): Setting [A] = [A]₀/2 gives t₁/₂ = [A]₀ / (2k).\n" +
        "• Notice: t₁/₂ is directly proportional to [A]₀! Doubling [NH₃]₀ from 1.0 M to 2.0 M doubles t₁/₂ from 10.0 s to 20.0 s.",
      conclusion:
        "JEE Main Takeaway: For a Zero-Order reaction (like NH₃ on Pt), Rate is independent of [A], and t₁/₂ ∝ [A]₀.",
      formulas: [
        {
          label: "1. DIFFERENTIAL & INTEGRATED RATE LAW",
          formula: "Rate = k [NH₃]⁰ = k   |   [A] = [A]₀ − kt",
          explanation:
            "A plot of [A] vs. t is a straight line with slope = −k.",
        },
        {
          label: "2. HALF-LIFE FORMULA",
          formula: "t₁/₂ = [A]₀ / (2k)   ⟹   t₁/₂ ∝ [A]₀",
          explanation:
            "At k = 0.05 mol L⁻¹ s⁻¹: 0.5 M → 5.0 s, 1.0 M → 10.0 s, 2.0 M → 20.0 s.",
        },
        {
          label: "3. UNITS OF RATE CONSTANT (k)",
          formula: "mol L⁻¹ s⁻¹  (same as Rate)",
          explanation:
            "General formula: (mol L⁻¹)¹⁻ⁿ s⁻¹ with n = 0.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Compare t₁/₂ at Different [A]₀",
          math: "0.5 M → 5.0 s  |  1.0 M → 10.0 s  |  2.0 M → 20.0 s",
          explanation:
            "Switch [A]₀ in the dock and observe that doubling [NH₃]₀ doubles t₁/₂.",
        },
        {
          step: 2,
          title: "Identify the Order (n = 0)",
          math: "t₁/₂ ∝ [A]₀¹⁻ⁿ  ⟹  1 − n = 1  ⟹  n = 0",
          explanation:
            "Direct proportionality to [A]₀ uniquely identifies Zero Order.",
        },
        {
          step: 3,
          title: "Run the 3D Surface Decomposition",
          math: "2 NH₃(g) —Pt→ N₂(g) + 3 H₂(g)",
          explanation:
            "Select 0th Order and ∝ [A]₀ (Doubles), then click RUN.",
        },
      ],
    },
  },
  2: {
    stage: 2,
    title: "Stage 2: First Order — N₂O₅ Decomposition",
    reactionEquation: "2 N₂O₅(g) ⟶ 4 NO₂(g) + O₂(g)",
    halfLifeClue: "[A]₀ ×2 ⇒ t₁/₂: 10s → 10s",
    reactantName: "N₂O₅",
    productName: "4 NO₂ + O₂",
    requiredOrder: 1,
    requiredHalfLifeRule: "constant",
    rateConstant: Math.LN2 / 10, // t1/2 = 10.0 s at all [A]0
    rateConstantUnit: "s⁻¹",
    rateLawText: "Rate = k [N₂O₅]¹",
    mathDerivation: {
      title: "First-Order Kinetics: Why t₁/₂ Is Strictly Constant",
      concept:
        "Thermal decomposition of Dinitrogen Pentoxide (2 N₂O₅ ⟶ 4 NO₂ + O₂) is a classic JEE Main First-Order reaction.\n\n" +
        "• Integrated Rate Law: ln([A]₀/[A]) = kt, or k = (2.303 / t) log([A]₀/[A])\n" +
        "• Half-Life (t₁/₂): Setting [A] = [A]₀/2 cancels [A]₀ completely: t₁/₂ = ln(2) / k = 0.693 / k.\n" +
        "• Whether you start with 0.5 M, 1.0 M, or 2.0 M of N₂O₅, the half-life stays constant at 10.0 s!",
      conclusion:
        "JEE Main Takeaway: Only a First-Order reaction has a constant half-life (t₁/₂ = 0.693/k) completely independent of initial concentration [A]₀.",
      formulas: [
        {
          label: "1. INTEGRATED RATE EQUATION",
          formula: "k = (2.303 / t) log₁₀([A]₀ / [A])",
          explanation:
            "A plot of log₁₀[A] vs. t is linear with slope = −k / 2.303.",
        },
        {
          label: "2. HALF-LIFE FORMULA",
          formula: "t₁/₂ = 0.693 / k   ⟹   Independent of [A]₀",
          explanation:
            "At 0.5 M, 1.0 M, and 2.0 M, t₁/₂ remains fixed at 10.0 s.",
        },
        {
          label: "3. JEE COMPLETION MILESTONES",
          formula: "t₇₅% = 2 t₁/₂   |   t₈₇.₅% = 3 t₁/₂   |   t₉₉.₉% ≈ 10 t₁/₂",
          explanation:
            "Successive half-lives stay equal throughout the entire reaction.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Test [A]₀ = 0.5 M, 1.0 M, and 2.0 M",
          math: "t₁/₂ = 10.0 s at every [A]₀",
          explanation:
            "Notice that changing [N₂O₅]₀ does not change t₁/₂ at all.",
        },
        {
          step: 2,
          title: "Identify the Order (n = 1)",
          math: "t₁/₂ ∝ [A]₀¹⁻ⁿ  ⟹  1 − n = 0  ⟹  n = 1",
          explanation:
            "Zero dependence on [A]₀ proves First-Order kinetics.",
        },
        {
          step: 3,
          title: "Run the 3D Decomposition",
          math: "2 N₂O₅ ⟶ 4 NO₂ + O₂",
          explanation:
            "Select 1st Order and Constant (Indep.), then click RUN.",
        },
      ],
    },
  },
  3: {
    stage: 3,
    title: "Stage 3: Second Order — NO₂ Decomposition",
    reactionEquation: "2 NO₂(g) ⟶ 2 NO(g) + O₂(g)",
    halfLifeClue: "[A]₀ ×2 ⇒ t₁/₂: 10s → 5s",
    reactantName: "NO₂",
    productName: "2 NO + O₂",
    requiredOrder: 2,
    requiredHalfLifeRule: "inverse",
    rateConstant: 0.1, // L mol^-1 s^-1 -> t1/2 = 1 / (0.1 * [A]0) = 10 / [A]0
    rateConstantUnit: "L mol⁻¹ s⁻¹",
    rateLawText: "Rate = k [NO₂]²",
    mathDerivation: {
      title: "Second-Order Kinetics: Why t₁/₂ Halves When [A]₀ Doubles",
      concept:
        "Gas-phase decomposition of Nitrogen Dioxide (2 NO₂ ⟶ 2 NO + O₂) requires a bimolecular collision between two NO₂ molecules, making it Second Order in [NO₂].\n\n" +
        "• Integrated Rate Law: 1/[A] − 1/[A]₀ = kt\n" +
        "• Half-Life (t₁/₂): Setting [A] = [A]₀/2 gives t₁/₂ = 1 / (k[A]₀).\n" +
        "• Because collisions happen much faster at higher concentration, doubling [NO₂]₀ from 1.0 M to 2.0 M cuts t₁/₂ in half (from 10.0 s to 5.0 s)!",
      conclusion:
        "JEE Main Takeaway: For a Second-Order reaction, t₁/₂ ∝ 1/[A]₀ (halves when [A]₀ doubles) and 1/[A] vs. t is linear with slope = +k.",
      formulas: [
        {
          label: "1. INTEGRATED RATE EQUATION",
          formula: "1/[A] = 1/[A]₀ + kt",
          explanation:
            "A plot of 1/[A] vs. t is a straight line with positive slope +k.",
        },
        {
          label: "2. HALF-LIFE FORMULA",
          formula: "t₁/₂ = 1 / (k[A]₀)   ⟹   t₁/₂ ∝ 1/[A]₀",
          explanation:
            "At k = 0.10 L mol⁻¹ s⁻¹: 0.5 M → 20.0 s, 1.0 M → 10.0 s, 2.0 M → 5.0 s.",
        },
        {
          label: "3. GENERAL JEE FORMULA (ALL ORDERS)",
          formula: "t₁/₂ ∝ [A]₀¹⁻ⁿ",
          explanation:
            "n = 0 → ∝ [A]₀ | n = 1 → Constant | n = 2 → ∝ 1/[A]₀.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Compare t₁/₂ at Different [A]₀",
          math: "0.5 M → 20.0 s  |  1.0 M → 10.0 s  |  2.0 M → 5.0 s",
          explanation:
            "Doubling [NO₂]₀ halves the half-life because bimolecular collisions surge.",
        },
        {
          step: 2,
          title: "Identify the Order (n = 2)",
          math: "t₁/₂ ∝ [A]₀¹⁻ⁿ  ⟹  1 − n = −1  ⟹  n = 2",
          explanation:
            "Inverse proportionality to [A]₀ uniquely identifies Second Order.",
        },
        {
          step: 3,
          title: "Run the 3D Bimolecular Collision",
          math: "2 NO₂(g) ⟶ 2 NO(g) + O₂(g)",
          explanation:
            "Select 2nd Order and ∝ 1/[A]₀ (Halves), then click RUN.",
        },
      ],
    },
  },
};

interface RateLawHalfLifeState {
  currentStage: number;
  initialConc: InitialConc;
  selectedOrder: ReactionOrder;
  selectedHalfLifeRule: HalfLifeRule;

  isSimulating: boolean;
  reactionProgress: number; // 0 -> 1
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  failureReason: string;
  showResultModal: boolean;

  setInitialConc: (conc: InitialConc) => void;
  setSelectedOrder: (order: ReactionOrder) => void;
  setSelectedHalfLifeRule: (rule: HalfLifeRule) => void;
  runReaction: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

const ORDER_LABELS: Record<ReactionOrder, string> = {
  0: "0th Order",
  1: "1st Order",
  2: "2nd Order",
};

const RULE_LABELS: Record<HalfLifeRule, string> = {
  proportional: "∝ [A]₀ (Doubles)",
  constant: "Constant (Indep.)",
  inverse: "∝ 1/[A]₀ (Halves)",
};

export const useRateLawHalfLifeStore = create<RateLawHalfLifeState>(
  (set, get) => ({
    currentStage: 1,
    // Start on INCORRECT defaults so students must deduce the answer
    initialConc: 1.0,
    selectedOrder: 1,
    selectedHalfLifeRule: "constant",

    isSimulating: false,
    reactionProgress: 0,
    reactionSuccess: false,
    pendingFailureReason: "",

    isWon: false,
    isGameOver: false,
    failureReason: "",
    showResultModal: false,

    setInitialConc: (conc) => {
      if (get().isSimulating) return;
      set({ initialConc: conc });
    },

    setSelectedOrder: (order) => {
      if (get().isSimulating) return;
      set({ selectedOrder: order });
    },

    setSelectedHalfLifeRule: (rule) => {
      if (get().isSimulating) return;
      set({ selectedHalfLifeRule: rule });
    },

    runReaction: () => {
      const s = get();
      if (s.isSimulating) return;

      const stage = RATE_LAW_STAGES[s.currentStage];
      const isOk = s.selectedOrder === stage.requiredOrder;

      const failMsg = isOk
        ? ""
        : `Incorrect Reaction Order (${ORDER_LABELS[s.selectedOrder]})! Check the top bar clue (${stage.halfLifeClue}) using t₁/₂ ∝ [A]₀¹⁻ⁿ.`;

      set({
        isSimulating: true,
        reactionProgress: 0,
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

      const targetMax = s.reactionSuccess ? 1.0 : 0.42;
      const speed = s.reactionSuccess ? 0.65 : 0.55;
      const next = Math.min(targetMax, s.reactionProgress + delta * speed);

      if (next < targetMax) {
        set({ reactionProgress: next });
        return;
      }

      if (s.reactionSuccess) {
        set({
          reactionProgress: 1.0,
          isSimulating: false,
          isWon: true,
        });
        setTimeout(() => {
          if (get().isWon && !get().isSimulating) {
            set({ showResultModal: true });
          }
        }, 1600);
      } else {
        set({
          reactionProgress: 0.42,
          isSimulating: false,
          isGameOver: true,
          failureReason: s.pendingFailureReason,
        });
        setTimeout(() => {
          if (get().isGameOver && !get().isSimulating) {
            set({ showResultModal: true });
          }
        }, 1600);
      }
    },

    resetSimulation: () => {
      set({
        isSimulating: false,
        reactionProgress: 0,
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
      // Always start next stage on incorrect defaults
      const wrongOrder: ReactionOrder = next === 2 ? 0 : 1;
      const wrongRule: HalfLifeRule = next === 2 ? "proportional" : "constant";
      set({
        currentStage: next,
        initialConc: 1.0,
        selectedOrder: wrongOrder,
        selectedHalfLifeRule: wrongRule,
        isSimulating: false,
        reactionProgress: 0,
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
        initialConc: 1.0,
        selectedOrder: 1,
        selectedHalfLifeRule: "constant",
        isSimulating: false,
        reactionProgress: 0,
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

