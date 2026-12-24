import React from "react";
import ChallengeDispatcher from "@/components/ChallengeDispatcher";

interface PageProps {
  params: Promise<{
    module: string;
    topic: string;
    difficulty: string;
    mode: string;
  }>;
}

export default async function ChallengeModeRoutePage({ params }: PageProps) {
  const { module, topic, difficulty, mode } = await params;
  const normMode = (mode || "").toLowerCase();
  const resolvedDifficulty =
    normMode === "auto" || normMode === "autoplay" ? "autoplay" : difficulty;

  return (
    <ChallengeDispatcher
      module={module}
      topic={topic}
      difficulty={resolvedDifficulty}
    />
  );
}

