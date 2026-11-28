/**
 * Data access layer — THE swap point.
 *
 * Components only import from here. To connect the real APEX pipeline, replace
 * `DEMO_DATASET` with an adapter that maps the repo's prediction files / API
 * responses onto `SeasonDataset` (see types.ts). Everything else is derived.
 */
import { FORECAST_DATASET } from './forecast.generated';
import type { Constructor, Driver, SeasonDataset } from './types';

export * from './types';

export const data: SeasonDataset = FORECAST_DATASET;
export const IS_DEMO = data.provenance === 'demo';

const driverMap = new Map(data.drivers.map((d) => [d.id, d]));
const teamMap = new Map(data.constructors.map((c) => [c.id, c]));

export const getDriver = (id: string) => driverMap.get(id);
export const getTeam = (id: string) => teamMap.get(id)!;
export const teamOf = (d: Driver): Constructor => getTeam(d.constructorId);
export const driversOf = (teamId: string) => data.drivers.filter((d) => d.constructorId === teamId);
export const getCircuit = (round: number) => data.circuits.find((c) => c.round === round)!;
export const getForecast = (round: number) => data.forecasts.find((f) => f.round === round)!;
export const getHistory = (driverId: string) => data.history.find((h) => h.driverId === driverId);

/* ---------- derived: computed from race forecasts, never stored ---------- */

/** cumulative[driverId][i] = projected points after round i+1 */
export const cumulativeByDriver: Record<string, number[]> = (() => {
  const out: Record<string, number[]> = {};
  data.drivers.forEach((d) => (out[d.id] = []));
  const running: Record<string, number> = Object.fromEntries(data.drivers.map((d) => [d.id, 0]));
  [...data.forecasts].sort((a, b) => a.round - b.round).forEach((f) => {
    f.predictions.forEach((p) => (running[p.driverId] += p.predictedPoints));
    data.drivers.forEach((d) => out[d.id].push(running[d.id]));
  });
  return out;
})();

export interface DriverStanding {
  driver: Driver;
  team: Constructor;
  rank: number;
  points: number;
  gap: number;
  wins: number;
  podiums: number;
  avgPosition: number;
}

export const driverStandings: DriverStanding[] = (() => {
  const rows = data.drivers.map((driver) => {
    const preds = data.forecasts.map((f) => f.predictions.find((p) => p.driverId === driver.id)!);
    return {
      driver,
      team: teamOf(driver),
      points: preds.reduce((s, p) => s + p.predictedPoints, 0),
      wins: preds.filter((p) => p.predictedPosition === 1).length,
      podiums: preds.filter((p) => p.predictedPosition <= 3).length,
      avgPosition: +(preds.reduce((s, p) => s + p.predictedPosition, 0) / preds.length).toFixed(1),
    };
  });
  rows.sort((a, b) => b.points - a.points || b.wins - a.wins);
  const lead = rows[0].points;
  return rows.map((r, i) => ({ ...r, rank: i + 1, gap: lead - r.points }));
})();

export interface ConstructorStanding {
  team: Constructor;
  rank: number;
  points: number;
  gap: number;
  wins: number;
  podiums: number;
  drivers: Driver[];
}

export const constructorStandings: ConstructorStanding[] = (() => {
  const rows = data.constructors.map((team) => {
    const ds = driverStandings.filter((s) => s.team.id === team.id);
    return {
      team,
      points: ds.reduce((s, r) => s + r.points, 0),
      wins: ds.reduce((s, r) => s + r.wins, 0),
      podiums: ds.reduce((s, r) => s + r.podiums, 0),
      drivers: driversOf(team.id),
    };
  });
  rows.sort((a, b) => b.points - a.points);
  const lead = rows[0].points;
  return rows.map((r, i) => ({ ...r, rank: i + 1, gap: lead - r.points }));
})();

export const cumulativeByTeam: Record<string, number[]> = Object.fromEntries(
  data.constructors.map((t) => [
    t.id,
    data.forecasts.map((_, i) => driversOf(t.id).reduce((s, d) => s + cumulativeByDriver[d.id][i], 0)),
  ]),
);

export const standingOf = (driverId: string) => driverStandings.find((s) => s.driver.id === driverId)!;
export const teamStandingOf = (teamId: string) => constructorStandings.find((s) => s.team.id === teamId)!;
export const predictionFor = (round: number, driverId: string) =>
  getForecast(round).predictions.find((p) => p.driverId === driverId)!;

export const fullName = (d: Driver) => `${d.firstName} ${d.lastName}`;
