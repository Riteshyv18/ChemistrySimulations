import { create } from "zustand";

export type ParticleType = "electron" | "proton" | "alpha";
export type WaveCondition =
  | "longer_lambda"
  | "shorter_lambda"
  | "ratio_2root2_to_1"
  | "ratio_2_to_1"
  | "ratio_4_to_1"
  | "n_2"
  | "n_3"
  | "n_4";

export interface DualNatureStageConfig {
  stage: 1 | 2 | 3;
  title: string;
  formulaLabel: string;
  targetSummary: string;
  requiredParticle: ParticleType;
  requiredCondition: WaveCondition;
  requiresParticleChoice: boolean;
  requiresConditionChoice: boolean;
  particleOptions: Array<{ id: ParticleType; label: string }>;
  conditionOptions: Array<{ id: WaveCondition; label: string }>;
  successSummary: string;
  keyTakeaway: string;
}

export const DUAL_NATURE_STAGES: Record<number, DualNatureStageConfig> = {
  1: {
    stage: 1,
    title: "Stage 1: Velocity & Mass (λ = h / mv)",
    formulaLabel: "λ = h / mv",
    targetSummary: "Longest λ at Same v",
    requiredParticle: "electron",
    requiredCondition: "longer_lambda",
    requiresParticleChoice: true,
    requiresConditionChoice: false,
    particleOptions: [
      { id: "electron", label: "Electron (e⁻)" },
      { id: "proton", label: "Proton (p⁺)" },
      { id: "alpha", label: "α-Particle (He²⁺)" },
    ],
    conditionOptions: [
      { id: "longer_lambda", label: "Longest λ (Lightest)" },
      { id: "shorter_lambda", label: "Shortest λ (Heaviest)" },
    ],
    successSummary:
      "At equal speed v, the Electron (e⁻) has the smallest mass (m_e ≪ m_p), giving it a ~1836× longer de Broglie wavelength than a proton!",
    keyTakeaway: "At constant speed v, λ ∝ 1/m (lighter particle = longer matter-wave).",
  },
  2: {
    stage: 2,
    title: "Stage 2: Accelerating Potential (λ = h / √(2mqV))",
    formulaLabel: "λ = h / √(2mqV)",
    targetSummary: "λ Ratio for p⁺ & α (Same V)",
    requiredParticle: "alpha",
    requiredCondition: "ratio_2root2_to_1",
    requiresParticleChoice: false,
    requiresConditionChoice: true,
    particleOptions: [
      { id: "alpha", label: "p⁺ vs α (He²⁺)" },
    ],
    conditionOptions: [
      { id: "ratio_2_to_1", label: "λₚ : λα = 2 : 1" },
      { id: "ratio_2root2_to_1", label: "λₚ : λα = 2√2 : 1" },
      { id: "ratio_4_to_1", label: "λₚ : λα = 4 : 1" },
    ],
    successSummary:
      "Since m_α = 4m_p and q_α = 2q_p, √(m_α·q_α) = √(4 × 2) = 2√2, so λ_p : λ_α = 2√2 : 1!",
    keyTakeaway: "Across the same voltage V, λ ∝ 1 / √(m·q) — remember BOTH mass and charge!",
  },
  3: {
    stage: 3,
    title: "Stage 3: Bohr Standing Wave (2πr = nλ)",
    formulaLabel: "2πr = nλ",
    targetSummary: "3rd Orbit Standing Wave",
    requiredParticle: "electron",
    requiredCondition: "n_3",
    requiresParticleChoice: true,
    requiresConditionChoice: true,
    particleOptions: [
      { id: "electron", label: "Electron (e⁻)" },
      { id: "proton", label: "Proton (p⁺)" },
    ],
    conditionOptions: [
      { id: "n_2", label: "n = 2 (2 Waves)" },
      { id: "n_3", label: "n = 3 (3 Waves)" },
      { id: "n_4", label: "n = 4 (4 Waves)" },
    ],
    successSummary:
      "In the n = 3 Bohr orbit, the circumference 2πr equals exactly 3 full de Broglie wavelengths (3λ), forming a stable constructive standing wave!",
    keyTakeaway: "Only orbits with an integer number of wavelengths (2πr = nλ) are stable.",
  },
};

interface DualNatureState {
  currentStage: 1 | 2 | 3;
  selectedParticle: ParticleType;
  selectedCondition: WaveCondition;

  isSimulating: boolean;
  waveProgress: number; // 0 -> 1
  reactionSuccess: boolean;
  pendingFailureReason: string;

  isWon: boolean;
  isGameOver: boolean;
  showResultModal: boolean;
  failureReason: string;

  setSelectedParticle: (p: ParticleType) => void;
  setSelectedCondition: (c: WaveCondition) => void;
  launchWave: () => void;
  tickSimulation: (delta: number) => void;
  resetSimulation: () => void;
  nextStage: () => void;
  restartAll: () => void;
}

const DEFAULT_PARTICLE: Record<number, ParticleType> = {
  1: "proton",
  2: "alpha",
  3: "electron",
};

const DEFAULT_CONDITION: Record<number, WaveCondition> = {
  1: "shorter_lambda",
  2: "ratio_2_to_1",
  3: "n_2",
};

export const useDualNatureStore = create<DualNatureState>((set, get) => ({
  currentStage: 1,
  selectedParticle: DEFAULT_PARTICLE[1],
  selectedCondition: DEFAULT_CONDITION[1],

  isSimulating: false,
  waveProgress: 0,
  reactionSuccess: false,
  pendingFailureReason: "",

  isWon: false,
  isGameOver: false,
  showResultModal: false,
  failureReason: "",

  setSelectedParticle: (p) => {
    if (get().isSimulating) return;
    set({ selectedParticle: p });
  },

  setSelectedCondition: (c) => {
    if (get().isSimulating) return;
    set({ selectedCondition: c });
  },

  launchWave: () => {
    const state = get();
    if (state.isSimulating) return;

    const cfg = DUAL_NATURE_STAGES[state.currentStage];
    const particleOk =
      !cfg.requiresParticleChoice ||
      state.selectedParticle === cfg.requiredParticle;
    const conditionOk =
      !cfg.requiresConditionChoice ||
      state.selectedCondition === cfg.requiredCondition;
    const success = particleOk && conditionOk;

    let failReason = "";
    if (!success) {
      if (state.currentStage === 1) {
        failReason =
          "At equal velocity v, λ = h / mv is largest for the lightest particle: Electron (e⁻) with Longest λ!";
      } else if (state.currentStage === 2) {
        failReason =
          "Across equal voltage V, λ = h / √(2mqV). With m_α = 4m_p and q_α = 2q_p, the ratio is λ_p : λ_α = 2√2 : 1!";
      } else {
        failReason =
          "For the 3rd Bohr orbit, the electron needs n = 3 full wavelengths (2πr = 3λ) for constructive standing-wave closure!";
      }
    }

    set({
      isSimulating: true,
      waveProgress: 0,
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

    const nextProgress = Math.min(1, state.waveProgress + delta * 0.3846);

    // Stages 1 & 2: stall mid-flight on incorrect setup (0.808 / 0.3846 ≈ 2.1s)
    // Stage 3: complete at least 1 full round around the standing wave before showing modal
    if (!state.reactionSuccess && state.currentStage !== 3 && nextProgress >= 0.808) {
      set({
        waveProgress: 0.808,
        isSimulating: false,
        isGameOver: true,
        showResultModal: true,
        failureReason: state.pendingFailureReason,
      });
      return;
    }

    if (nextProgress >= 1) {
      set({
        waveProgress: 1,
        isSimulating: false,
        isWon: state.reactionSuccess,
        isGameOver: !state.reactionSuccess,
        showResultModal: true,
        failureReason: state.reactionSuccess ? "" : state.pendingFailureReason,
      });
      return;
    }

    set({ waveProgress: nextProgress });
  },

  resetSimulation: () => {
    set({
      isSimulating: false,
      waveProgress: 0,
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
      selectedParticle: DEFAULT_PARTICLE[next],
      selectedCondition: DEFAULT_CONDITION[next],
      isSimulating: false,
      waveProgress: 0,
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
      selectedParticle: DEFAULT_PARTICLE[1],
      selectedCondition: DEFAULT_CONDITION[1],
      isSimulating: false,
      waveProgress: 0,
      reactionSuccess: false,
      pendingFailureReason: "",
      isWon: false,
      isGameOver: false,
      showResultModal: false,
      failureReason: "",
    });
  },
}));

