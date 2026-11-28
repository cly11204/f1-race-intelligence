import { getPredictions, getRaces } from '@/lib/data';
import Predictor from './predictor';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Race Predictor' };
export default async function PredictorPage({searchParams}: {searchParams: Promise<{race?: string | string[]}>}) {
  const params = await searchParams;
  return <Predictor races={getRaces()} predictions={getPredictions()} initialRace={typeof params.race === 'string' ? params.race : undefined} />;
}
