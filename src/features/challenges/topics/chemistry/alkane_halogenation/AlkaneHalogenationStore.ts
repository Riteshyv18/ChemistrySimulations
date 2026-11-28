import { create } from "zustand";

export type HalogenType = "Cl2" | "Br2";
export type TargetSite = "1°" | "2°" | "3°";
export type StoichRatio = "1:1" | "excess_X2";

export type ReactionOutcome =
  | "none"
  | "success"
  | "no_uv"
  | "insufficient_uv"
  | "wrong_halogen"
  | "overhalogenation"
  | "poor_selectivity"
  | "wrong_site";

export interface AlkaneStageConfig {
  stage: number;
  title: string;
  subtitle: string;
  alkaneName: string;
  alkaneFormula: string;
  targetProductName: string;
  targetProductFormula: string;
  requiredHalogen: HalogenType;
  requiredSite: TargetSite;
  requiresMonoStoich?: boolean;
  allowedSites: TargetSite[];
  minUvEnergy: number; // kJ/mol
  maxUvEnergy: number;
  defaultUvEnergy: number;
  targetDescription: string;
  // Relative reactivity ratios (3° : 2° : 1°)
  // Cl• = 5.0 : 3.8 : 1.0 ; Br• = 1600 : 82 : 1
  counts: { h1: number; h2: number; h3: number };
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

export const HALOGEN_BDE: Record<HalogenType, number> = {
  Cl2: 243, // kJ/mol (λ <= 492 nm)
  Br2: 193, // kJ/mol (λ <= 620 nm)
};

export const REACTIVITY_RATIOS: Record<
  HalogenType,
  { r1: number; r2: number; r3: number }
> = {
  Cl2: { r1: 1.0, r2: 3.8, r3: 5.0 },
  Br2: { r1: 1.0, r2: 82.0, r3: 1600.0 },
};

export function computeSelectivityYields(
  stageNum: number,
  halogen: HalogenType
): {
  p1: number;
  p2: number;
  p3: number;
  majorSite: TargetSite;
  majorYield: number;
} {
  const stage = ALKANE_STAGES[stageNum] || ALKANE_STAGES[1];
  const { h1, h2, h3 } = stage.counts;
  const { r1, r2, r3 } = REACTIVITY_RATIOS[halogen];
  const w1 = h1 * r1;
  const w2 = h2 * r2;
  const w3 = h3 * r3;
  const total = w1 + w2 + w3 || 1;
  const p1 = (w1 / total) * 100;
  const p2 = (w2 / total) * 100;
  const p3 = (w3 / total) * 100;

  let majorSite: TargetSite = "1°";
  let majorYield = p1;
  if (p2 > majorYield) {
    majorSite = "2°";
    majorYield = p2;
  }
  if (p3 > majorYield) {
    majorSite = "3°";
    majorYield = p3;
  }
  return { p1, p2, p3, majorSite, majorYield };
}

export const ALKANE_STAGES: Record<number, AlkaneStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: UV Initiation & Methane Monochlorination",
    subtitle:
      "Supply UV energy (hν ≥ 243 kJ/mol) to homolytically cleave Cl–Cl and control stoichiometry to form Chloromethane (CH₃Cl)",
    alkaneName: "Methane",
    alkaneFormula: "CH₄",
    targetProductName: "Chloromethane (CH₃Cl)",
    targetProductFormula: "CH₃Cl",
    requiredHalogen: "Cl2",
    requiredSite: "1°",
    requiresMonoStoich: true,
    allowedSites: ["1°"],
    minUvEnergy: 0,
    maxUvEnergy: 300,
    defaultUvEnergy: 0,
    targetDescription:
      "Select Cl₂, keep 1:1 CH₄:Cl₂ stoichiometry, and set UV Energy ≥ 243 kJ/mol.",
    counts: { h1: 4, h2: 0, h3: 0 },
    mathDerivation: {
      title: "Free-Radical Substitution: Initiation, Propagation & sp² Radical",
      concept:
        "Alkanes are saturated hydrocarbons (paraffins) with strong, non-polar C–H and C–C σ-bonds. In the dark at room temperature, CH₄ and Cl₂ simply bounce off each other with zero reaction.\n\n" +
        "1. Initiation (hν ≥ 243 kJ/mol)\n" +
        "UV light supplies enough energy to break the weak Cl–Cl bond symmetrically (homolytic cleavage), producing two reactive chlorine free radicals (Cl•).\n\n" +
        "2. Propagation & sp³ ⟶ sp² Flattening\n" +
        "Cl• abstracts a hydrogen atom from tetrahedral CH₄ (109.5°) to form HCl and a trigonal planar sp² methyl radical (•CH₃, 120°). The •CH₃ radical then attacks a second Cl₂ molecule, forming CH₃Cl (re-tetrahedralizing to 109.5°) and regenerating Cl• to sustain the chain!\n\n" +
        "3. Stoichiometry Control (JEE Trap)\n" +
        "Using excess Cl₂ pushes further substitution into CH₂Cl₂, CHCl₃, and CCl₄. Excess CH₄ (or 1:1 controlled feed) maximizes monochlorination to CH₃Cl.",
      conclusion:
        "Key Takeaway: Free-radical halogenation requires UV light (hν ≥ BDE of X–X) to initiate, proceeds through a planar sp² alkyl radical intermediate, and needs controlled stoichiometry for monohalogenation.",
      formulas: [
        {
          label: "1. INITIATION (HOMOLYTIC CLEAVAGE)",
          formula: "Cl–Cl  +  hν (≥ 243 kJ/mol)  ⟶  2 Cl•",
          explanation:
            "Each chlorine atom keeps one bonding electron; no ions are formed.",
        },
        {
          label: "2. PROPAGATION STEP 1 (H-ABSTRACTION)",
          formula: "CH₄ (sp³, 109.5°)  +  Cl•  ⟶  •CH₃ (sp², 120°)  +  HCl",
          explanation:
            "Rate-determining step: carbon flattens from tetrahedral sp³ to trigonal planar sp².",
        },
        {
          label: "3. PROPAGATION STEP 2 (HALOGEN ABSTRACTION)",
          formula: "•CH₃  +  Cl₂  ⟶  CH₃Cl (sp³, 109.5°)  +  Cl•",
          explanation:
            "Forms chloromethane and regenerates Cl• to continue the chain reaction.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Supply UV Initiation Energy",
          math: "hν ≥ BDE(Cl–Cl) = 243 kJ/mol",
          explanation:
            "In the dark (0 kJ/mol), Cl₂ remains intact and no chain reaction starts.",
        },
        {
          step: 2,
          title: "Select 1:1 Controlled Stoichiometry",
          math: "CH₄ : Cl₂ = 1 : 1  ⟶  CH₃Cl (major)",
          explanation:
            "Excess Cl₂ causes multiple substitutions (CH₂Cl₂ → CHCl₃ → CCl₄).",
        },
        {
          step: 3,
          title: "Observe sp³ ⟶ sp² ⟶ sp³ Inversion",
          math: "109.5° ⟶ 120° (•CH₃) ⟶ 109.5°",
          explanation:
            "Watch the methyl carbon flatten during the radical intermediate before snapping back to tetrahedral.",
        },
      ],
    },
  },
  2: {
    stage: 2,
    title: "Stage 2: Propane Bromination & 2° Regioselectivity",
    subtitle:
      "Achieve ≥ 95% regioselective monobromination of Propane to 2-Bromopropane using Br₂ selectivity (2° : 1° = 82 : 1)",
    alkaneName: "Propane",
    alkaneFormula: "CH₃–CH₂–CH₃",
    targetProductName: "2-Bromopropane (96.5%)",
    targetProductFormula: "CH₃–CH(Br)–CH₃",
    requiredHalogen: "Br2",
    requiredSite: "2°",
    allowedSites: ["1°", "2°"],
    minUvEnergy: 0,
    maxUvEnergy: 300,
    defaultUvEnergy: 100,
    targetDescription:
      "Choose Br₂ (BDE 193 kJ/mol), target the 2° Carbon, and irradiate with UV ≥ 193 kJ/mol.",
    counts: { h1: 6, h2: 2, h3: 0 },
    mathDerivation: {
      title: "Why Bromination Is Selective (96.5% 2-Bromopropane vs 55.9% Cl₂)",
      concept:
        "Propane (CH₃–CH₂–CH₃) has two types of C–H bonds: 6 primary (1°) hydrogens on the terminal methyls and 2 secondary (2°) hydrogens on the central carbon.\n\n" +
        "Which halogen gives a clean single major isomer (>95%)?\n" +
        "• Chlorine (Cl•) is hyper-reactive and unselective (3° : 2° : 1° = 5 : 3.8 : 1). It gives 55.9% 2-chloropropane and 44.1% 1-chloropropane—a messy mixture!\n" +
        "• Bromine (Br•) has an endothermic H-abstraction transition state (Hammond's Postulate), making it highly sensitive to radical stability (3° : 2° : 1° = 1600 : 82 : 1). The 2° isopropyl radical is stabilized by 6 hyperconjugating α-H atoms, yielding 96.5% 2-bromopropane!",
      conclusion:
        "Key Takeaway: Bromination (Br₂/hν) is 82× faster at a 2° C–H bond than a 1° C–H bond, giving 96.5% 2-Bromopropane from propane.",
      formulas: [
        {
          label: "1. RELATIVE REACTIVITY OF Br• (127 °C)",
          formula: "3° : 2° : 1°  =  1600 : 82 : 1",
          explanation:
            "Br–Br BDE is 193 kJ/mol; Br• selectively abstracts the weaker 2° C–H bond.",
        },
        {
          label: "2. PROPANE STATISTICAL × REACTIVITY WEIGHT",
          formula: "2° = 2 × 82 = 164   |   1° = 6 × 1 = 6",
          explanation:
            "Total statistical weight = 164 + 6 = 170.",
        },
        {
          label: "3. PERCENTAGE YIELD CALCULATION",
          formula: "% (2-Bromopropane) = (164 / 170) × 100 = 96.5%",
          explanation:
            "1-Bromopropane accounts for only (6 / 170) × 100 = 3.5%.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Compare Cl₂ vs Br₂ Selectivity",
          math: "Cl₂: (2×3.8)/(7.6+6) = 55.9%  vs  Br₂: 96.5%",
          explanation:
            "Use Br₂ when you need regioselective substitution at the more substituted carbon.",
        },
        {
          step: 2,
          title: "Target the 2° Central Carbon",
          math: "CH₃–•CH–CH₃  (6 α-H hyperconjugation)",
          explanation:
            "The 2° radical is much more stable than the 1° propyl radical (2 α-H).",
        },
        {
          step: 3,
          title: "Supply Br–Br Dissociation Energy",
          math: "hν ≥ BDE(Br–Br) = 193 kJ/mol",
          explanation:
            "Br₂ requires less initiation energy than Cl₂ (193 vs 243 kJ/mol).",
        },
      ],
    },
  },
  3: {
    stage: 3,
    title: "Stage 3: Isobutane (3° vs 1°) — The Classic JEE Selectivity Trap",
    subtitle:
      "Synthesize 2-Bromo-2-methylpropane (99.4%) from Isobutane by avoiding the Chlorination 9:1 statistical trap",
    alkaneName: "Isobutane",
    alkaneFormula: "(CH₃)₃CH",
    targetProductName: "tert-Butyl Bromide (99.4%)",
    targetProductFormula: "(CH₃)₃C–Br",
    requiredHalogen: "Br2",
    requiredSite: "3°",
    allowedSites: ["1°", "3°"],
    minUvEnergy: 0,
    maxUvEnergy: 300,
    defaultUvEnergy: 120,
    targetDescription:
      "Select Br₂, target the 3° Carbon, and irradiate with UV ≥ 193 kJ/mol to get 99.4% tert-butyl bromide.",
    counts: { h1: 9, h2: 0, h3: 1 },
    mathDerivation: {
      title: "Isobutane: Why Cl₂ Gives 1° Major (64.3%) While Br₂ Gives 3° Major (99.4%)",
      concept:
        "Isobutane ((CH₃)₃CH) has 9 primary (1°) hydrogens and only 1 tertiary (3°) hydrogen. This is one of the most frequently tested JEE Main questions!\n\n" +
        "• With Cl₂ (3° : 1° = 5 : 1):\n" +
        "  1° weight = 9 × 1 = 9  |  3° weight = 1 × 5 = 5.\n" +
        "  Isobutyl chloride (1°) = 9/14 = 64.3% (MAJOR!) even though the 3° radical is more stable—because 9 primary hydrogens outnumber the single 3° hydrogen!\n\n" +
        "• With Br₂ (3° : 1° = 1600 : 1):\n" +
        "  3° weight = 1 × 1600 = 1600  |  1° weight = 9 × 1 = 9.\n" +
        "  tert-Butyl bromide (3°) = 1600/1609 = 99.4% (OVERWHELMINGLY MAJOR) via the 9 α-H hyperconjugated planar sp² tert-butyl radical!",
      conclusion:
        "Key Takeaway: Always check BOTH statistical probability (number of H atoms) AND relative reactivity (Br• = 1600:1 vs Cl• = 5:1) when predicting the major haloalkane.",
      formulas: [
        {
          label: "1. BROMINATION OF ISOBUTANE (SELECTIVE)",
          formula: "% (3° Br) = (1 × 1600) / (1600 + 9) = 99.4%",
          explanation:
            "Reactivity factor (1600:1) completely dominates the 9:1 statistical factor.",
        },
        {
          label: "2. CHLORINATION OF ISOBUTANE (JEE TRAP!)",
          formula: "% (1° Cl) = (9 × 1) / (9 + 5) = 64.3%  (MAJOR)",
          explanation:
            "9 primary H atoms statistically beat 1 tertiary H × 5 reactivity.",
        },
        {
          label: "3. RADICAL STABILITY (HYPERCONJUGATION)",
          formula: "3° (CH₃)₃C• (9 α-H)  >  2° (6 α-H)  >  1° (3 α-H)",
          explanation:
            "The central carbon flattens to a planar sp² tert-butyl radical before C–Br bond formation.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Avoid the Cl₂ Statistical Trap",
          math: "Cl₂ gives 64.3% 1° isobutyl chloride",
          explanation:
            "To isolate the 3° tertiary halide cleanly, Cl₂ fails—you must use Br₂.",
        },
        {
          step: 2,
          title: "Target the Single 3° Hydrogen",
          math: "1 × 1600 = 1600  vs  9 × 1 = 9",
          explanation:
            "Select the 3° central carbon site to abstract the sole tertiary hydrogen.",
        },
        {
          step: 3,
          title: "Initiate with UV ≥ 193 kJ/mol",
          math: "Br₂ + hν ⟶ 2 Br•  ⟶  (CH₃)₃C–Br (99.4%)",
          explanation:
            "Watch the central carbon flatten to sp² (120°) and then form the C–Br bond.",
        },
      ],
    },
  },
};

interface AlkaneHalogenationState {
  currentStage: number;
  selectedHalogen: HalogenType;
  uvEnergy: number;
  targetSite: TargetSite;
  stoichRatio: StoichRatio;

  // 3D Animation trackers (0 -> 1)
  isSimulating: boolean;
  initiationProgress: number; // X-X cleavage
  abstractionProgress: number; // X• abstracts H, C flattens sp3 -> sp2
  propagationProgress: number; // •R + X2 -> R-X (sp2 -> sp3)
  deflectionProgress: number; // Bounce/fail animation when UV < BDE

  reactionOutcome: ReactionOutcome;
  pendingFailureReason: string;
  computedYieldSummary: string;

  // Game lifecycle
  isWon: boolean;
  isGameOver: boolean;
  failureReason: string;
  showResultModal: boolean;

  // Actions
  setSelectedHalogen: (halogen: HalogenType) => void;
  setUvEnergy: (energy: number) => void;
  setTargetSite: (site: TargetSite) => void;
  setStoichRatio: (ratio: StoichRatio) => void;
  irradiate: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

export const useAlkaneHalogenationStore = create<AlkaneHalogenationState>(
  (set, get) => ({
    currentStage: 1,
    selectedHalogen: "Br2",
    uvEnergy: ALKANE_STAGES[1].defaultUvEnergy,
    targetSite: ALKANE_STAGES[1].requiredSite,
    stoichRatio: "excess_X2",

    isSimulating: false,
    initiationProgress: 0,
    abstractionProgress: 0,
    propagationProgress: 0,
    deflectionProgress: 0,

    reactionOutcome: "none",
    pendingFailureReason: "",
    computedYieldSummary: "",

    isWon: false,
    isGameOver: false,
    failureReason: "",
    showResultModal: false,

    setSelectedHalogen: (halogen) => {
      if (get().isSimulating) return;
      set({ selectedHalogen: halogen });
    },

    setUvEnergy: (energy) => {
      if (get().isSimulating) return;
      const stage = ALKANE_STAGES[get().currentStage];
      const clamped = Math.max(
        stage.minUvEnergy,
        Math.min(stage.maxUvEnergy, energy)
      );
      set({ uvEnergy: clamped });
    },

    setTargetSite: (site) => {
      if (get().isSimulating) return;
      set({ targetSite: site });
    },

    setStoichRatio: (ratio) => {
      if (get().isSimulating) return;
      set({ stoichRatio: ratio });
    },

    irradiate: () => {
      const s = get();
      if (s.isSimulating) return;

      const stage = ALKANE_STAGES[s.currentStage];
      const bde = HALOGEN_BDE[s.selectedHalogen];
      const yields = computeSelectivityYields(s.currentStage, s.selectedHalogen);

      let outcome: ReactionOutcome = "success";
      let failReason = "";

      if (s.uvEnergy === 0) {
        outcome = "no_uv";
        failReason = `No UV Light (Dark Condition)! Free-radical halogenation cannot initiate without hν. ${s.selectedHalogen === "Cl2" ? "Cl–Cl requires ≥ 243 kJ/mol" : "Br–Br requires ≥ 193 kJ/mol"} for homolytic cleavage.`;
      } else if (s.uvEnergy < bde) {
        outcome = "insufficient_uv";
        failReason = `Insufficient Photon Energy (${s.uvEnergy.toFixed(0)} kJ/mol)! ${s.selectedHalogen === "Cl2" ? "Cl–Cl bond dissociation energy is 243 kJ/mol" : "Br–Br bond dissociation energy is 193 kJ/mol"}. Increase UV Energy to cleave the halogen bond.`;
      } else if (stage.requiresMonoStoich && s.stoichRatio === "excess_X2") {
        outcome = "overhalogenation";
        failReason =
          "Over-Halogenation! Excess Cl₂ drives successive substitutions (CH₃Cl ⟶ CH₂Cl₂ ⟶ CHCl₃ ⟶ CCl₄). Use 1:1 (excess CH₄) stoichiometry to isolate Chloromethane.";
      } else if (s.selectedHalogen !== stage.requiredHalogen) {
        if (s.currentStage === 1) {
          outcome = "wrong_halogen";
          failReason =
            "Wrong Halogen! Stage 1 targets Chloromethane (CH₃Cl). Switch from Br₂ to Cl₂ (BDE = 243 kJ/mol).";
        } else {
          outcome = "poor_selectivity";
          const pctStr =
            s.currentStage === 2
              ? `55.9% 2-chloropropane and 44.1% 1-chloropropane`
              : `64.3% 1° isobutyl chloride (statistical 9:1 trap!) and only 35.7% 3° tert-butyl chloride`;
          failReason = `Poor Regioselectivity with Cl₂! Because Cl• is unselective (3°:2°:1° = 5:3.8:1), ${stage.alkaneName} chlorination yields ${pctStr}. Switch to Br₂ (1600:82:1) for >96% selectivity!`;
        }
      } else if (s.targetSite !== stage.requiredSite) {
        outcome = "wrong_site";
        failReason = `Minor Product Selected! Targeting the ${s.targetSite} C–H bond in ${stage.alkaneName} with Br₂ gives only ${
          s.targetSite === "1°" ? yields.p1.toFixed(1) : yields.p2.toFixed(1)
        }% yield. Select the ${stage.requiredSite} carbon (${yields.majorYield.toFixed(1)}% major product)!`;
      }

      const summary =
        s.currentStage === 1
          ? "100% Monochlorination (CH₃Cl + HCl)"
          : s.currentStage === 2
            ? `2°: ${yields.p2.toFixed(1)}%  |  1°: ${yields.p1.toFixed(1)}%`
            : `3°: ${yields.p3.toFixed(1)}%  |  1°: ${yields.p1.toFixed(1)}%`;

      set({
        isSimulating: true,
        initiationProgress: 0,
        abstractionProgress: 0,
        propagationProgress: 0,
        deflectionProgress: 0,
        reactionOutcome: outcome,
        pendingFailureReason: failReason,
        computedYieldSummary: summary,
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },

    tickSimulation: (delta: number) => {
      const s = get();
      if (!s.isSimulating) return;

      // Failure path 1: No UV or Insufficient UV -> elastic bounce animation
      if (
        s.reactionOutcome === "no_uv" ||
        s.reactionOutcome === "insufficient_uv"
      ) {
        const nextDeflect = Math.min(1.0, s.deflectionProgress + delta * 1.15);
        if (nextDeflect >= 1.0) {
          set({
            deflectionProgress: 1.0,
            isSimulating: false,
            isGameOver: true,
            failureReason: s.pendingFailureReason,
          });
          setTimeout(() => {
            if (get().isGameOver && !get().isSimulating) {
              set({ showResultModal: true });
            }
          }, 1600);
        } else {
          set({ deflectionProgress: nextDeflect });
        }
        return;
      }

      // Otherwise, UV >= BDE so initiation, abstraction, and propagation animate!
      // Step 1: Homolytic cleavage of X2 -> 2X•
      if (s.initiationProgress < 1.0) {
        const nextInit = Math.min(1.0, s.initiationProgress + delta * 1.1);
        set({ initiationProgress: nextInit });
        return;
      }

      // Step 2: X• abstracts H -> planar sp2 alkyl radical + HX
      if (s.abstractionProgress < 1.0) {
        const nextAbs = Math.min(1.0, s.abstractionProgress + delta * 0.9);
        set({ abstractionProgress: nextAbs });
        return;
      }

      // Step 3: •R reacts with X2 -> R-X (sp2 -> sp3) + X•
      if (s.propagationProgress < 1.0) {
        const nextProp = Math.min(1.0, s.propagationProgress + delta * 0.95);
        set({ propagationProgress: nextProp });
        return;
      }

      // Animation complete -> evaluate win vs pedagogical failure
      if (s.reactionOutcome === "success") {
        set({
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
        initiationProgress: 0,
        abstractionProgress: 0,
        propagationProgress: 0,
        deflectionProgress: 0,
        reactionOutcome: "none",
        pendingFailureReason: "",
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },

    nextStage: () => {
      const next = Math.min(3, get().currentStage + 1);
      const cfg = ALKANE_STAGES[next];
      set({
        currentStage: next,
        selectedHalogen: next === 1 ? "Br2" : "Cl2",
        uvEnergy: cfg.defaultUvEnergy,
        targetSite: cfg.allowedSites[0],
        stoichRatio: "excess_X2",
        isSimulating: false,
        initiationProgress: 0,
        abstractionProgress: 0,
        propagationProgress: 0,
        deflectionProgress: 0,
        reactionOutcome: "none",
        pendingFailureReason: "",
        computedYieldSummary: "",
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },

    restartAll: () => {
      const cfg = ALKANE_STAGES[1];
      set({
        currentStage: 1,
        selectedHalogen: "Br2",
        uvEnergy: cfg.defaultUvEnergy,
        targetSite: cfg.requiredSite,
        stoichRatio: "excess_X2",
        isSimulating: false,
        initiationProgress: 0,
        abstractionProgress: 0,
        propagationProgress: 0,
        deflectionProgress: 0,
        reactionOutcome: "none",
        pendingFailureReason: "",
        computedYieldSummary: "",
        isWon: false,
        isGameOver: false,
        failureReason: "",
        showResultModal: false,
      });
    },
  })
);

