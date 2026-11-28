import { FORECAST_DATASET } from './forecast.generated';
import type { Constructor, Driver, SeasonDataset } from './types';

export * from './types';

export const data: SeasonDataset = FORECAST_DATASET;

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

export interface ConstructorStanding {
  team: Constructor;
  rank: number;
  points: number;
  gap: number;
  wins: number;
  podiums: number;
  drivers: Driver[];
}

export function makeView(data: SeasonDataset) {
const IS_DEMO = data.provenance === 'demo';

const driverMap = new Map(data.drivers.map((d) => [d.id, d]));
const teamMap = new Map(data.constructors.map((c) => [c.id, c]));

const getDriver = (id: string) => driverMap.get(id);
const getTeam = (id: string) => teamMap.get(id)!;
const teamOf = (d: Driver): Constructor => getTeam(d.constructorId);
const driversOf = (teamId: string) => data.drivers.filter((d) => d.constructorId === teamId);
const getCircuit = (round: number) => data.circuits.find((c) => c.round === round)!;
const getForecast = (round: number) => data.forecasts.find((f) => f.round === round)!;
const getHistory = (driverId: string) => data.history.find((h) => h.driverId === driverId);

/* ---------- derived: computed from race forecasts, never stored ---------- */

/** cumulative[driverId][i] = projected points after round i+1 */
const cumulativeByDriver: Record<string, number[]> = (() => {
  const out: Record<string, number[]> = {};
  data.drivers.forEach((d) => (out[d.id] = []));
  const running: Record<string, number> = Object.fromEntries(data.drivers.map((d) => [d.id, 0]));
  [...data.forecasts].sort((a, b) => a.round - b.round).forEach((f) => {
    f.predictions.forEach((p) => (running[p.driverId] += p.predictedPoints));
    data.drivers.forEach((d) => out[d.id].push(running[d.id]));
  });
  return out;
})();



const driverStandings: DriverStanding[] = (() => {
  const rows = data.drivers.map((driver) => {
    const preds = data.forecasts.map((f) => f.predictions.find((p) => p.driverId === driver.id)!);
    return {
      driver,
      team: teamOf(driver),
      points: preds.reduce((s, p) => s + p.predictedPoints, 0),
      wins: preds.reduce((s, p) => s + (p.winFrequency ?? (p.predictedPosition === 1 ? 1 : 0)), 0),
      podiums: preds.reduce((s, p) => s + (p.podiumFrequency ?? (p.predictedPosition <= 3 ? 1 : 0)), 0),
      avgPosition: +(preds.reduce((s, p) => s + (p.expectedFinish ?? p.predictedPosition), 0) / preds.length).toFixed(1),
    };
  });
  rows.sort((a, b) => b.points - a.points || b.wins - a.wins);
  const lead = rows[0].points;
  return rows.map((r, i) => ({ ...r, rank: i + 1, gap: lead - r.points }));
})();



const constructorStandings: ConstructorStanding[] = (() => {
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

const cumulativeByTeam: Record<string, number[]> = Object.fromEntries(
  data.constructors.map((t) => [
    t.id,
    data.forecasts.map((_, i) => driversOf(t.id).reduce((s, d) => s + cumulativeByDriver[d.id][i], 0)),
  ]),
);

const standingOf = (driverId: string) => driverStandings.find((s) => s.driver.id === driverId)!;
const teamStandingOf = (teamId: string) => constructorStandings.find((s) => s.team.id === teamId)!;
const predictionFor = (round: number, driverId: string) =>
  getForecast(round).predictions.find((p) => p.driverId === driverId)!;

const fullName = (d: Driver) => `${d.firstName} ${d.lastName}`;

 return { data, IS_DEMO, getDriver, getTeam, teamOf, driversOf, getCircuit, getForecast, getHistory, cumulativeByDriver, driverStandings, constructorStandings, cumulativeByTeam, standingOf, teamStandingOf, predictionFor, fullName };
}

export const getDriver = (id: string) => data.drivers.find(d => d.id === id);
