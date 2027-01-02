import React from "react";
import Link from "next/link";
import { Gamepad2, Play, Target, Sparkles, Star, ClipboardList } from "lucide-react";
import { PageShell } from "@/components/ui/PageShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { StatStrip } from "@/components/ui/StatStrip";
import { findTopic } from "@/lib/content";

interface PageProps {
  params: Promise<{
    module: string;
    topic: string;
  }>;
}

export default async function TopicPage({ params }: PageProps) {
  const { module: moduleParam, topic: topicParam } = await params;
  const result = findTopic(moduleParam, topicParam);

  if (!result) {
    return (
      <PageShell accent="emerald">
        <div className="glass-panel rounded-3xl p-12 text-center border border-white/10">
          <h2 className="text-2xl font-bold text-white mb-2">Topic not found</h2>
          <Link href="/" className="sim-btn-primary mt-4">
            Return to Modules
          </Link>
        </div>
      </PageShell>
    );
  }

  const { module: mod, topic } = result;
  const base = `/challenge/${mod.slug}/${topic.slug}`;

  return (
    <PageShell accent="emerald">
      <Breadcrumbs
        items={[
          { label: "Modules", href: "/" },
          { label: mod.moduleName, href: `/challenge/${mod.slug}` },
          { label: topic.topicName },
        ]}
      />

      <PageHeader
        accent="emerald"
        badge={`Topic ${topic.topicId.length === 1 ? `0${topic.topicId}` : topic.topicId}`}
        badgeIcon={Sparkles}
        title={topic.topicName}
        description={topic.coreConcept}
        actions={
          <div className="glass-panel px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-300">
            <span className="text-emerald-400">Topic mastery: </span>
            <span className="text-white font-bold">{mod.moduleId === 'M3' ? '0%' : '100%'}</span>
          </div>
        }
      />

      {topic.topicId === "11" ||
      topic.topicId === "106" ||
      topic.topicId === "12" ||
      topic.topicId === "101" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 mb-8">
          {(topic.topicId === "106"
            ? [
                {
                  slug: "vant-hoff-balance",
                  title: "Molar Mass Balance & van't Hoff (i)",
                  description:
                    "Weigh calculated vs. observed molar mass on a 3D dual-pan scale as solutes dissociate into ions or dimerize in solution.",
                },
              ]
            : topic.topicId === "12"
            ? [
                {
                  slug: "osmosis-and-reverse-osmosis",
                  title: "Osmosis & Reverse Osmosis",
                  description:
                    "Adjust Applied Pressure (P) and Solute Concentration (C) on a 3D U-tube semipermeable membrane to observe Osmosis, Equilibrium, and Reverse Osmosis.",
                },
              ]
            : topic.topicId === "101"
            ? [
                {
                  slug: "solute-and-solvent",
                  title: "Solute vs. Solvent in Solutions",
                  description:
                    "Identify the Solvent and Solute in binary mixtures, or drag the Ethanol–Water ratio slider live to watch their roles flip at 50%.",
                },
              ]
            : [
                {
                  slug: "boiling-and-freezing-point",
                  title: "Boiling & Freezing Point Shift",
                  description:
                    "Adjust non-electrolyte solute (glucose) and water mass to observe Freezing Point Depression (ΔTf) and Boiling Point Elevation (ΔTb) in 3D.",
                },
              ]
          ).map((sim) => (
            <div
              key={sim.slug}
              className="glass-card rounded-3xl p-6 border-2 border-cyan-400/50 shadow-[0_0_30px_rgba(0,240,255,0.14)] flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shadow-[0_0_20px_rgba(0,240,255,0.3)]">
                  <Gamepad2 className="w-6 h-6" strokeWidth={1.75} />
                </div>
                <h2 className="text-xl font-extrabold text-white leading-snug">
                  {sim.title}
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  {sim.description}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <Link
                  href={`${base}/${sim.slug}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_18px_rgba(16,185,129,0.35)] transition-all hover:scale-[1.02]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Launch Simulation</span>
                </Link>
                <Link
                  href={`${base}/${sim.slug}/auto`}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_18px_rgba(245,158,11,0.3)] transition-all hover:scale-[1.02]"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Auto Simulation</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Main 3D Challenge Card (Topcoaching Aesthetic) */
        <div className="glass-card rounded-3xl p-6 sm:p-10 border-2 border-cyan-400/50 shadow-[0_0_40px_rgba(0,240,255,0.18)] mb-8 flex flex-col items-center text-center">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-4 text-cyan-300 shadow-[0_0_25px_rgba(0,240,255,0.4)]">
            <Gamepad2 className="w-9 h-9 sm:w-12 sm:h-12" strokeWidth={1.5} />
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold text-white mb-2">
            3D Simulation Challenge
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mb-6">
            Apply your knowledge in an interactive real-time 3D simulation. Select a challenge level below to begin.
          </p>

          {/* Launch Challenge Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4 justify-center w-full max-w-3xl mt-2 mb-2">
            <Link
              href={`${base}/level1`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all hover:scale-105"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Level 1 Challenge</span>
            </Link>
            <Link
              href={`${base}/level2`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all hover:scale-105"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Level 2 Challenge</span>
            </Link>
            <Link
              href={`${base}/level3`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-600 hover:brightness-110 text-white font-black text-xs sm:text-sm shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all hover:scale-105"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Level 3 Challenge</span>
            </Link>
          </div>
        </div>
      )}

      <StatStrip
        items={[
          { icon: Target, label: "Interactive 3D", value: "Ready", accent: "emerald" },
          {
            icon: ClipboardList,
            label:
              topic.topicId === "11" || topic.topicId === "106"
                ? "Simulations"
                : "Tiers",
            value:
              topic.topicId === "11" || topic.topicId === "106"
                ? "1 Concept"
                : "3 Levels",
            accent: "cyan",
          },
          { icon: Star, label: "Simulation Engine", value: "WebGL", accent: "yellow" },
        ]}
      />
    </PageShell>
  );
}
