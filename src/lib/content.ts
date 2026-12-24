import chemistryData from "@/data/chemistry.json";
import { moduleSlug, topicSlug } from "@/lib/theme";

export interface ChemistryTopic {
  topicId: string;
  topicName: string;
  coreConcept: string;
  slug: string;
  keyFormulas?: Array<{ formula: string; label: string }>;
  challenges?: {
    easy?: { title: string; description: string };
    medium?: { title: string; description: string };
    advanced?: { title: string; description: string };
  };
}

export interface ChemistryModule {
  moduleId: string;
  moduleName: string;
  slug: string;
  topics: ChemistryTopic[];
}

export function getModules(): ChemistryModule[] {
  return (chemistryData.modules || []).map((m) => ({
    moduleId: m.moduleId,
    moduleName: m.moduleName,
    slug: moduleSlug(m.moduleName),
    topics: (m.topics || []).map((t) => ({
      topicId: t.topicId,
      topicName: t.topicName,
      coreConcept: (t as any).coreConcept || "",
      slug: topicSlug(t.topicName),
      keyFormulas: (t as any).keyFormulas,
      challenges: (t as any).challenges,
    })),
  }));
}

export function findModule(moduleParam: string): ChemistryModule | null {
  const modules = getModules();
  const norm = moduleParam.toLowerCase().replace(/_/g, "-");

  return (
    modules.find(
      (m) =>
        m.slug === norm ||
        m.moduleId.toLowerCase() === norm ||
        m.moduleId.toLowerCase() === `m${norm}` ||
        norm.replace(/-/g, "") === m.moduleId.toLowerCase() ||
        norm === `module${m.moduleId.replace(/[^0-9]/g, "")}` ||
        norm === "module1" && m.moduleId === "M1"
    ) || modules[0] || null
  );
}

export function findTopic(
  moduleParam: string,
  topicParam: string
): { module: ChemistryModule; topic: ChemistryTopic } | null {
  const mod = findModule(moduleParam);
  if (!mod) return null;

  const norm = topicParam.toLowerCase().replace(/_/g, "-");

  const topic =
    mod.topics.find((t) => {
      if (t.slug === norm || t.topicId === norm) return true;
      if (norm.includes("vsepr") && (t.slug.includes("vsepr") || t.topicId === "1")) return true;
      if (norm.includes("hybrid") && (t.slug.includes("hybrid") || t.topicId === "2")) return true;
      if (norm.includes("mot") && (t.slug.includes("molecular-orbital") || t.topicId === "3")) return true;
      if (norm === "molecular-orbital-theory" && t.topicId === "3") return true;
      if (norm.includes("bohr") && (t.slug.includes("bohr") || t.topicId === "4")) return true;
      if ((norm === "bohr-model" || norm === "bohr-model-hydrogen-spectrum") && t.topicId === "4") return true;
      if (
        (norm.includes("atomic-orbital") ||
          norm === "atomic-orbitals" ||
          (norm.includes("orbital") && !norm.includes("quantum"))) &&
        t.topicId === "5"
      )
        return true;
      if (
        (norm.includes("electronic") ||
          norm.includes("config") ||
          norm === "electronic-configurations") &&
        t.topicId === "6"
      )
        return true;
      if (
        (norm.includes("dual-nature") ||
          norm.includes("matter-wave") ||
          norm.includes("de-broglie") ||
          norm.includes("double-slit") ||
          norm === "dual-nature-of-matter") &&
        t.topicId === "7"
      )
        return true;
      if (
        (norm.includes("quantum-number") ||
          norm.includes("quantum_number") ||
          norm.includes("quantum") ||
          norm === "quantum-numbers" ||
          norm === "quantum-number") &&
        t.topicId === "8"
      )
        return true;
      if (
        (norm.includes("introduction-to-solution") ||
          norm.includes("intro-solution") ||
          norm === "introduction-to-solution") &&
        t.topicId === "101"
      )
        return true;
      if (
        (norm.includes("types-of-solution") ||
          norm.includes("types_of_solution") ||
          norm === "types-of-solutions") &&
        t.topicId === "102"
      )
        return true;
      if (
        (norm === "solubility" ||
          (norm.includes("solubility") && !norm.includes("product"))) &&
        t.topicId === "103"
      )
        return true;
      if (
        (norm === "henrys-law" ||
          norm === "henry-law" ||
          norm === "henry-laws" ||
          norm.includes("henry")) &&
        t.topicId === "104"
      )
        return true;
      if (
        (norm === "ideal-and-non-ideal-solutions" ||
          norm === "ideal-non-ideal" ||
          norm.includes("ideal-and-non-ideal") ||
          norm.includes("non-ideal")) &&
        t.topicId === "105"
      )
        return true;
      if (
        (norm === "abnormal-molar-masses-vant-hoff-factor-i" ||
          norm === "abnormal-molar-masses-vant-hoff-factor" ||
          norm === "abnormal-molar-masses" ||
          norm.includes("abnormal-molar") ||
          norm.includes("vant-hoff")) &&
        t.topicId === "106"
      )
        return true;
      if ((norm.includes("concentration") || norm === "concentration-terms") && t.topicId === "9") return true;
      if ((norm.includes("raoult") || norm === "raoults-law") && t.topicId === "10") return true;
      if ((norm.includes("colligative") || norm === "colligative-properties") && t.topicId === "11") return true;
      if ((norm.includes("osmotic") || norm.includes("osmosis") || norm === "osmotic-pressure") && t.topicId === "12") return true;
      if ((norm.includes("galvanic") || norm.includes("cell-component") || norm.includes("daniell") || norm === "galvanic-cells-cell-components") && (t.topicId === "13" || t.topicId === "1")) return true;
      if ((norm.includes("anode") || norm.includes("electron-ion-flow") || norm.includes("electron-flow") || norm === "anode-cathode-electron-ion-flow") && (t.topicId === "14" || t.topicId === "2")) return true;
      if ((norm.includes("potential") || norm.includes("cell-emf") || norm.includes("electrode-potential") || norm === "electrode-potential-cell-emf") && (t.topicId === "15" || t.topicId === "3")) return true;
      if ((norm.includes("collision") || norm.includes("effective-collision") || norm === "collision-theory-effective-collisions") && (t.topicId === "17" || t.topicId === "1")) return true;
      if ((norm.includes("reaction-rate") || norm.includes("factors-affecting") || norm === "factors-affecting-reaction-rate") && (t.topicId === "18" || t.topicId === "2")) return true;
      if ((norm.includes("activation") || norm.includes("catalyst") || norm === "activation-energy-catalysts") && (t.topicId === "19" || t.topicId === "3")) return true;
      if ((norm.includes("rate-law") || norm.includes("reaction-order") || norm.includes("half-life") || norm === "rate-law-reaction-order-half-life") && (t.topicId === "20" || t.topicId === "4")) return true;
      if (
        (norm.includes("dimer") ||
          norm.includes("structure-dipole") ||
          norm.includes("nomenclature") ||
          norm === "carbonyl-structure-dipole-carboxylic-dimerization") &&
        (t.topicId === "43" || t.topicId === "1")
      )
        return true;
      if (
        (norm.includes("qualitative") ||
          norm.includes("tollens") ||
          norm.includes("fehling") ||
          norm.includes("iodoform") ||
          norm === "qualitative-tests-chemical-differentiation") &&
        (t.topicId === "44" || t.topicId === "2")
      )
        return true;
      if (
        (norm.includes("nucleophilic") ||
          norm.includes("carbonyl-reactivity") ||
          norm.includes("burgi") ||
          norm === "nucleophilic-addition" ||
          norm === "nucleophilic-addition-carbonyl-reactivity") &&
        (t.topicId === "45" || t.topicId === "3")
      )
        return true;
      if (
        (norm.includes("aldol") ||
          norm.includes("cannizzaro") ||
          norm === "aldol-condensation-cannizzaro-reaction") &&
        (t.topicId === "46" || t.topicId === "4")
      )
        return true;
      if (
        (norm.includes("hvz") ||
          norm.includes("acidity") ||
          norm.includes("carboxylic-acid") ||
          norm === "carboxylic-acid-acidity-hvz-reaction") &&
        (t.topicId === "47" || t.topicId === "5")
      )
        return true;
      return false;
    }) || mod.topics[0];

  return { module: mod, topic };
}
