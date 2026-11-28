/**
 * APEX data contract.
 *
 * These types describe what the frontend needs from the prediction pipeline.
 * In the prototype they are filled by `demo.ts` (fictional, clearly-labelled data).
 * In production, `src/data/index.ts` should map the real API / model outputs onto
 * these shapes — no component imports demo data directly.
 */

export type DataProvenance = 'demo' | 'forecast' | 'historical';

export interface Constructor {
  id: string;
  name: string;
  shortName: string;
  base: string;
  /** Primary team colour (hex) */
  color: string;
  /** Secondary/accent colour (hex) */
  accent: string;
  /** Text colour that is legible on `color` */
  ink: string;
}

export interface Driver {
  id: string;
  code: string; // 3-letter abbreviation
  firstName: string;
  lastName: string;
  number: number;
  nationality: string;
  constructorId: string;
}

export type CircuitType = 'street' | 'permanent';

export interface Circuit {
  round: number;
  slug: string;
  grandPrix: string;
  circuit: string;
  locality: string;
  country: string;
  type: CircuitType;
  lengthM: number;
  firstGp: number;
  /** SVG path in a 1000×1000 viewBox */
  path: string;
  /** Start/finish point in the same viewBox */
  start: [number, number];
}

/** One driver's model output for one race. */
export interface RacePrediction {
  driverId: string;
  predictedPosition: number;
  predictedPoints: number;
  /** Simulation frequencies, not calibrated odds; only available for simulated models. */
  winFrequency?: number;
  podiumFrequency?: number;
  expectedFinish?: number;
  inputs?: Record<string, number | null>;
}

export interface RaceForecast {
  round: number;
  status: 'preseason-simulation' | 'pre-race-forecast' | 'completed';
  predictions: RacePrediction[]; // sorted by predictedPosition
}

/** Prior-season reference stats (historical, not predicted). */
export interface DriverHistory {
  driverId: string;
  season: number;
  points: number;
  wins: number;
  podiums: number;
  avgFinish: number;
  dnfs: number;
  /** Average finish at each circuit slug over available seasons */
  circuitAvgFinish: Record<string, number>;
}

export interface FeatureImportance {
  feature: string;
  group: 'driver' | 'constructor' | 'circuit' | 'race';
  importance: number; // 0..1, sums to ~1
}

export interface ModelCard {
  name: string | null;
  algorithm: string | null;
  trainingSeasons: string | null;
  target: string | null;
  features: FeatureImportance[];
  /** Evaluation metrics — null until connected to the real evaluation output. */
  evaluation: { label: string; value: string | null; note: string }[];
}

export interface SeasonDataset {
  season: number;
  provenance: DataProvenance;
  constructors: Constructor[];
  drivers: Driver[];
  circuits: Circuit[];
  forecasts: RaceForecast[];
  history: DriverHistory[];
  model: ModelCard;
}
