import type { Metadata } from 'next';
import { RaceControl } from '@/components/race/RaceControl';

export const metadata: Metadata = { title: 'Race Control — APEX' };

export default async function Page({ searchParams }: { searchParams: Promise<{ round?: string; driver?: string }> }) {
  const sp = await searchParams;
  return <RaceControl initialRound={Number(sp.round) || 1} initialDriver={sp.driver} />;
}
