export const NAVIGATION = [{label:"Overview",href:"/"},{label:"Race Predictor",href:"/predictor"},{label:"Standings",href:"/standings"},{label:"Methodology",href:"/methodology"}];
export const TEAM_COLORS: Record<string,string> = {red_bull_racing:"#4779FF",mclaren:"#FF8000",ferrari:"#E80020",mercedes:"#27F4D2",aston_martin:"#229971",alpine:"#FF87BC",williams:"#64C4FF",racing_bulls:"#6692FF",haas:"#B6BABD",sauber_audi:"#E53935",audi:"#E53935",cadillac:"#C5A572"};
export const getTeamColor = (id:string) => TEAM_COLORS[id] ?? "#9CA3AF";
