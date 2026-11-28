import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
export type MetricRow={model:string;[key:string]:string|number|null};
export function readMetrics(file:string):MetricRow[]{
 const lines=fs.readFileSync(path.join(process.cwd(),'public','data',file),'utf8').trim().split(/\r?\n/);
 // Notebook 10 exports simple CSV fields without embedded commas.
 const headers=lines[0].replace(/^\uFEFF/,'').split(',');
 return lines.slice(1).filter(Boolean).map(line=>{const values=line.split(',');const row:MetricRow={model:''};headers.forEach((h,i)=>{const v=(values[i]??'').trim();row[h]=h==='model'?v:v!==''&&Number.isFinite(Number(v))?Number(v):null;});return row;});
}
