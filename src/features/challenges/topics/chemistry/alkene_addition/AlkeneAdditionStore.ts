import { create } from "zustand";

export type ReagentType = "HBr" | "HCl";
export type TargetCarbon = "C1" | "C2" | "C3";

export type AlkeneReactionOutcome =
  | "none"
  | "success"
  | "hcl_peroxide_trap"
  | "wrong_reagent"
  | "wrong_peroxide"
  | "wrong_site";

export interface AlkeneStageConfig {
  stage: number;
  title: string;
  alkeneName: string;
  alkeneFormula: string;
  targetProductName: string;
  targetProductFormula: string;
  requiredReagent: ReagentType;
  requiredPeroxide: boolean;
  requiredSite: TargetCarbon;
  allowedSites: Array<{ id: TargetCarbon; label: string }>;
  mechanismType: string;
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

export const ALKENE_STAGES: Record<number, AlkeneStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Markovnikov Addition to Propene",
    alkeneName: "Propene",
    alkeneFormula: "CH₃–CH=CH₂",
    targetProductName: "2-Bromopropane",
    targetProductFormula: "CH₃–CH(Br)–CH₃",
    requiredReagent: "HBr",
    requiredPeroxide: false,
    requiredSite: "C2",
    allowedSites: [
      { id: "C1", label: "C₁ (1°)" },
      { id: "C2", label: "C₂ (2°)" },
    ],
    mechanismType: "2° Carbocation (Ionic)",
    mathDerivation: {
      title: "Markovnikov's Rule & Carbocation Stability (2° > 1°)",
      concept:
        "In an unsymmetrical alkene like Propene (CH₃–CH=CH₂), the loosely held π-electrons attack the electrophile H⁺ from HBr.\n\n" +
        "• Where does H⁺ attach?\n" +
        "  H⁺ bonds to C₁ (the carbon with MORE hydrogens, =CH₂) so that the positive charge lands on C₂, forming a 2° isopropyl carbocation (CH₃–C⁺H–CH₃), stabilized by 6 hyperconjugating α-hydrogens (vs only 2 α-H in a 1° carbocation)!\n\n" +
        "• Final Step:\n" +
        "  Nucleophilic Br⁻ attacks the planar sp² carbocation at C₂, rehybridizing it to sp³ to yield 2-Bromopropane as the major product.",
      conclusion:
        "JEE Main Takeaway: Without peroxides, HX adds to unsymmetrical alkenes via the most stable carbocation (3° > 2° > 1°), placing X on the more substituted carbon.",
      formulas: [
        {
          label: "1. PROTONATION (RATE-DETERMINING STEP)",
          formula: "CH₃–CH=CH₂ + H⁺  ⟶  CH₃–C⁺H–CH₃ (2°, 6 α-H)",
          explanation:
            "2° carbocation is ~45 kJ/mol more stable than the 1° propyl carbocation.",
        },
        {
          label: "2. NUCLEOPHILIC CAPTURE",
          formula: "CH₃–C⁺H–CH₃ (sp²) + Br⁻  ⟶  CH₃–CH(Br)–CH₃ (sp³)",
          explanation:
            "Br⁻ attacks the planar sp² carbocation to form 2-Bromopropane.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Choose HBr (Target is Bromide)",
          math: "Reagent = HBr",
          explanation: "HCl would form 2-chloropropane instead of 2-bromopropane.",
        },
        {
          step: 2,
          title: "Keep Peroxide OFF (Ionic Pathway)",
          math: "ROOR = OFF  ⟹  Markovnikov",
          explanation:
            "Ionic electrophilic addition proceeds via the 2° carbocation.",
        },
        {
          step: 3,
          title: "Target C₂ (2° Carbon)",
          math: "Br⁻ attaches to C₂",
          explanation:
            "Watch H⁺ add to C₁, C₂ flatten to sp², and Br⁻ bond at C₂.",
        },
      ],
    },
  },
  2: {
    stage: 2,
    title: "Stage 2: Kharasch Peroxide Effect (Anti-Markovnikov)",
    alkeneName: "Propene",
    alkeneFormula: "CH₃–CH=CH₂",
    targetProductName: "1-Bromopropane",
    targetProductFormula: "CH₃–CH₂–CH₂Br",
    requiredReagent: "HBr",
    requiredPeroxide: true,
    requiredSite: "C1",
    allowedSites: [
      { id: "C1", label: "C₁ (1°)" },
      { id: "C2", label: "C₂ (2°)" },
    ],
    mechanismType: "2° Free Radical (Kharasch)",
    mathDerivation: {
      title: "Why Peroxide Effect Works ONLY with HBr (Not HCl or HI)",
      concept:
        "In the presence of organic peroxide (ROOR), HBr switches from an ionic carbocation mechanism to a FREE-RADICAL chain mechanism (Kharasch Effect)!\n\n" +
        "• Why Anti-Markovnikov?\n" +
        "  The Br• radical adds first to C₁ (the less hindered 1° carbon) so that the unpaired electron sits on C₂, forming the much more stable 2° radical (CH₃–•CH–CH₂Br, 5 α-H).\n\n" +
        "• Classic JEE Trap — Why NOT HCl or HI?\n" +
        "  - HCl: The H–Cl bond is too strong (431 kJ/mol), so H-abstraction is endothermic and chain propagation fails.\n" +
        "  - HI: Addition of I• to C=C is endothermic; I• radicals preferentially dimerize to I₂.",
      conclusion:
        "JEE Main Takeaway: ROOR + HBr gives Anti-Markovnikov 1-Bromopropane via a 2° carbon radical. HCl + ROOR still gives Markovnikov (no peroxide effect)!",
      formulas: [
        {
          label: "1. RADICAL ADDITION TO C₁",
          formula: "CH₃–CH=CH₂ + Br•  ⟶  CH₃–•CH–CH₂Br (2° Radical)",
          explanation:
            "Br• attacks C₁ to generate the more stable 2° carbon radical at C₂.",
        },
        {
          label: "2. H-ABSTRACTION FROM HBr",
          formula: "CH₃–•CH–CH₂Br + H–Br  ⟶  CH₃–CH₂–CH₂Br + Br•",
          explanation:
            "Exothermic propagation step that yields 1-Bromopropane and regenerates Br•.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Select HBr (Avoid HCl Trap!)",
          math: "Only HBr works with ROOR",
          explanation: "HCl fails radical propagation due to strong H–Cl bond.",
        },
        {
          step: 2,
          title: "Turn Peroxide (ROOR) ON",
          math: "ROOR ⟶ 2 RO•  (+ HBr ⟶ Br•)",
          explanation: "Initiates the anti-Markovnikov free-radical chain.",
        },
        {
          step: 3,
          title: "Target C₁ (1° Terminal Carbon)",
          math: "Br• attaches to C₁",
          explanation:
            "Produces 1-Bromopropane via the 2° radical intermediate on C₂.",
        },
      ],
    },
  },
  3: {
    stage: 3,
    title: "Stage 3: Carbocation Rearrangement (1,2-Hydride Shift)",
    alkeneName: "3-Methylbut-1-ene",
    alkeneFormula: "(CH₃)₂CH–CH=CH₂",
    targetProductName: "2-Bromo-2-methylbutane",
    targetProductFormula: "(CH₃)₂C(Br)–CH₂–CH₃",
    requiredReagent: "HBr",
    requiredPeroxide: false,
    requiredSite: "C3",
    allowedSites: [
      { id: "C1", label: "C₁ (1°)" },
      { id: "C2", label: "C₂ (2°)" },
      { id: "C3", label: "C₃ (3° Shift)" },
    ],
    mechanismType: "1,2-H⁻ Shift (2° ⟶ 3°)",
    mathDerivation: {
      title: "1,2-Hydride Shift: Why 3-Methylbut-1-ene Forms a 3° Bromide",
      concept:
        "When 3-methylbut-1-ene reacts with HBr (no peroxide), protonation at C₁ initially creates a 2° carbocation at C₂:\n" +
        "  (CH₃)₂CH–C⁺H–CH₃  (2° carbocation)\n\n" +
        "• Why does it rearrange?\n" +
        "  Right next door at C₃ there is a tertiary hydrogen (–CH(CH₃)₂). Before Br⁻ can attack, a rapid 1,2-hydride shift (H:⁻ moves from C₃ to C₂) converts the 2° carbocation into a far more stable 3° carbocation at C₃ (8 α-H hyperconjugation)!\n\n" +
        "• Major Product:\n" +
        "  Br⁻ attacks C₃ to yield 2-Bromo-2-methylbutane as the major product!",
      conclusion:
        "JEE Main Takeaway: Always check adjacent carbons after forming a 1° or 2° carbocation—if a 1,2-hydride or 1,2-methyl shift produces a 3° carbocation, rearrangement dominates!",
      formulas: [
        {
          label: "1. INITIAL PROTONATION AT C₁",
          formula: "(CH₃)₂CH–CH=CH₂ + H⁺  ⟶  (CH₃)₂CH–C⁺H–CH₃ (2°)",
          explanation: "Forms a secondary carbocation on C₂.",
        },
        {
          label: "2. 1,2-HYDRIDE SHIFT (2° ⟶ 3°)",
          formula: "(CH₃)₂CH–C⁺H–CH₃  ⟶  (CH₃)₂C⁺–CH₂–CH₃ (3°, 8 α-H)",
          explanation:
            "H⁻ migrates from C₃ to C₂, dramatically stabilizing the cation.",
        },
        {
          label: "3. NUCLEOPHILIC ATTACK AT C₃",
          formula: "(CH₃)₂C⁺–CH₂–CH₃ + Br⁻  ⟶  (CH₃)₂C(Br)–CH₂–CH₃",
          explanation: "Yields 2-Bromo-2-methylbutane as the major product.",
        },
      ],
      steps: [
        {
          step: 1,
          title: "Use HBr with Peroxide OFF",
          math: "Ionic carbocation pathway",
          explanation:
            "Rearrangement occurs in carbocation reactions (not free-radical ROOR).",
        },
        {
          step: 2,
          title: "Select C₃ (3° Shift Site)",
          math: "2° (C₂) —1,2-H⁻ shift→ 3° (C₃)",
          explanation:
            "Watch the H atom jump from C₃ to C₂ before Br⁻ attacks C₃!",
        },
      ],
    },
  },
};

interface AlkeneAdditionState {
  currentStage: number;
  selectedReagent: ReagentType;
  peroxideOn: boolean;
  targetSite: TargetCarbon;

  isSimulating: boolean;
  step1Progress: number; // H+ or Br• approaches & pi bond breaks (0 -> 1)
  shiftProgress: number; // Stage 3: 1,2-hydride shift C3 -> C2 (0 -> 1)
  step2Progress: number; // Final atom attaches (0 -> 1)
  deflectionProgress: number; // Bounce/fail animation for HCl + ROOR trap

  reactionOutcome: AlkeneReactionOutcome;
  pendingFailureReason: string;
  isWon: boolean;
  isGameOver: boolean;
  failureReason: string;
  showResultModal: boolean;

  setSelectedReagent: (reagent: ReagentType) => void;
  togglePeroxide: () => void;
  setTargetSite: (site: TargetCarbon) => void;
  react: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

export const useAlkeneAdditionStore = create<AlkeneAdditionState>((set, get) => ({
  currentStage: 1,
  // Start Stage 1 on INCORRECT defaults
  selectedReagent: "HCl",
  peroxideOn: true,
  targetSite: "C1",

  isSimulating: false,
  step1Progress: 0,
  shiftProgress: 0,
  step2Progress: 0,
  deflectionProgress: 0,

  reactionOutcome: "none",
  pendingFailureReason: "",
  isWon: false,
  isGameOver: false,
  failureReason: "",
  showResultModal: false,

  setSelectedReagent: (reagent) => {
    if (get().isSimulating) return;
    set({ selectedReagent: reagent });
  },

  togglePeroxide: () => {
    if (get().isSimulating) return;
    set((s) => ({ peroxideOn: !s.peroxideOn }));
  },

  setTargetSite: (site) => {
    if (get().isSimulating) return;
    set({ targetSite: site });
  },

  react: () => {
    const s = get();
    if (s.isSimulating) return;

    const stage = ALKENE_STAGES[s.currentStage];
    let outcome: AlkeneReactionOutcome = "success";
    let failMsg = "";

    if (s.selectedReagent === "HCl" && s.peroxideOn) {
      outcome = "hcl_peroxide_trap";
      failMsg =
        "JEE Trap! The Kharasch Peroxide Effect (ROOR) works ONLY with HBr—never HCl or HI! The H–Cl bond (431 kJ/mol) is too strong for radical chain propagation.";
    } else if (s.selectedReagent !== stage.requiredReagent) {
      outcome = "wrong_reagent";
      failMsg = `Wrong Reagent! Target product is ${stage.targetProductName} (${stage.targetProductFormula}), which requires HBr instead of HCl.`;
    } else if (s.peroxideOn !== stage.requiredPeroxide) {
      outcome = "wrong_peroxide";
      failMsg = stage.requiredPeroxide
        ? `Peroxide (ROOR) is OFF! Without ROOR, HBr follows Markovnikov's rule (2-Bromopropane). Turn ROOR ON for Anti-Markovnikov addition!`
        : `Peroxide (ROOR) is ON! ROOR switches HBr to an anti-Markovnikov radical pathway and skips carbocation formation. Turn ROOR OFF!`;
    } else if (s.targetSite !== stage.requiredSite) {
      outcome = "wrong_site";
      failMsg =
        s.currentStage === 3
          ? `Minor Unrearranged Site! After H⁺ adds to C₁, a rapid 1,2-hydride shift moves the positive charge from C₂ (2°) to C₃ (3°). Select C₃ (3° Shift)!`
          : `Incorrect Attachment Site! Check the intermediate stability: ${stage.mechanismType} directs halogen attachment to ${stage.requiredSite}.`;
    }

    set({
      isSimulating: true,
      step1Progress: 0,
      shiftProgress: 0,
      step2Progress: 0,
      deflectionProgress: 0,
      reactionOutcome: outcome,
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

    // Bounce animation for HCl + ROOR trap
    if (s.reactionOutcome === "hcl_peroxide_trap") {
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
        }, 1000);
      } else {
        set({ deflectionProgress: nextDeflect });
      }
      return;
    }

    // Step 1: Electrophile/radical approaches & pi bond breaks
    if (s.step1Progress < 1.0) {
      set({ step1Progress: Math.min(1.0, s.step1Progress + delta * 1.0) });
      return;
    }

    // Stage 3 Shift: 1,2-hydride shift C3 -> C2 when ionic (ROOR OFF)
    if (s.currentStage === 3 && !s.peroxideOn && s.shiftProgress < 1.0) {
      set({ shiftProgress: Math.min(1.0, s.shiftProgress + delta * 0.95) });
      return;
    }

    // Step 2: Final bond formation
    if (s.step2Progress < 1.0) {
      set({ step2Progress: Math.min(1.0, s.step2Progress + delta * 1.0) });
      return;
    }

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
      }, 1000);
    }
  },

  resetSimulation: () => {
    set({
      isSimulating: false,
      step1Progress: 0,
      shiftProgress: 0,
      step2Progress: 0,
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
    // Start next stage on incorrect defaults
    set({
      currentStage: next,
      selectedReagent: "HCl",
      peroxideOn: next === 2 ? false : true,
      targetSite: next === 2 ? "C2" : "C1",
      isSimulating: false,
      step1Progress: 0,
      shiftProgress: 0,
      step2Progress: 0,
      deflectionProgress: 0,
      reactionOutcome: "none",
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
      selectedReagent: "HCl",
      peroxideOn: true,
      targetSite: "C1",
      isSimulating: false,
      step1Progress: 0,
      shiftProgress: 0,
      step2Progress: 0,
      deflectionProgress: 0,
      reactionOutcome: "none",
      pendingFailureReason: "",
      isWon: false,
      isGameOver: false,
      failureReason: "",
      showResultModal: false,
    });
  },
}));

