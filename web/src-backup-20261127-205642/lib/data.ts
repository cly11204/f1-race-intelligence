import "server-only";
import fs from "node:fs";
import path from "node:path";
import type {RacePrediction,Race,DriverStanding,ConstructorStanding,ForecastMetadata} from "@/types/forecast";
function loadJSON<T>(name:string):T {return JSON.parse(fs.readFileSync(path.join(process.cwd(),"public","data",name),"utf8")) as T;}
function rows<T>(name:string, required:string[]):T[] {const data=loadJSON<unknown>(name); if(!Array.isArray(data)||!data.length) throw new Error(`${name}: expected a nonempty JSON array`); for(const row of data){if(!row || typeof row!=="object" || required.some(k=>row[k]===undefined || row[k]===null)) throw new Error(`${name}: missing required fields (${required.join(", ")}). Inspect Notebook 11 export schema.`);} return data as T[];}
export function getPredictions(){return rows<RacePrediction>("race_predictions_2027.json",["race_id","round","circuit_short_name","driver_id","full_name","constructor_id","team_name","predicted_position","predicted_points"]);}
export function getDriverStandings(){return rows<DriverStanding>("driver_standings_2027.json",["full_name","team_name","projected_points","projected_wins","projected_podiums","rank"]).sort((a,b)=>a.rank-b.rank);}
export function getConstructorStandings(){return rows<ConstructorStanding>("constructor_standings_2027.json",["constructor_id","team_name","projected_points","projected_wins","projected_podiums","rank"]).sort((a,b)=>a.rank-b.rank);}
export function getMetadata(){return loadJSON<ForecastMetadata>("forecast_metadata.json");}
export function getRaces():Race[]{return Array.from(new Map(getPredictions().map(r=>[String(r.race_id),{race_id:String(r.race_id),round:r.round,circuit_short_name:r.circuit_short_name}])).values()).sort((a,b)=>a.round-b.round);}
export function getRacePredictions(id:string){return getPredictions().filter(r=>String(r.race_id)===id).sort((a,b)=>a.predicted_position-b.predicted_position);}
