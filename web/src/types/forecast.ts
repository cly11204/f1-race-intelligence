export interface RacePrediction { race_id: string; round: number; circuit_key?: number; circuit_short_name: string; driver_id: string; full_name: string; constructor_id: string; team_name: string; predicted_position: number; predicted_points: number; }
export interface Race { race_id: string; round: number; circuit_short_name: string; }
export interface DriverStanding { driver_id: string; full_name: string; team_name: string; constructor_id?: string; projected_points: number; projected_wins: number; projected_podiums: number; rank: number; }
export interface ConstructorStanding { constructor_id: string; team_name: string; projected_points: number; projected_wins: number; projected_podiums: number; rank: number; }
export interface ForecastMetadata { forecast_year: number; historical_races?: number; forecast_races?: number; forecast_drivers?: number; forecast_observations?: number; limitations?: string[]; }
