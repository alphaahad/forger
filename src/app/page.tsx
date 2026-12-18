import { ForgerGame } from "@/components/game/ForgerGame";
import type { ChallengeParams } from "@/components/screens/SplashScreen";

interface HomePageProps {
  searchParams: Promise<{
    challenge?: string | string[];
    score?: string | string[];
    art?: string | string[];
  }>;
}

function firstParam(value?: string | string[]): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const challenge: ChallengeParams = {
    name: firstParam(params.challenge),
    score: firstParam(params.score),
    artId: firstParam(params.art),
  };

  return <ForgerGame challenge={challenge} />;
}
