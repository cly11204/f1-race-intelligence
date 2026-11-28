import json, numpy as np, pandas as pd
import itertools

def recommend(surface, scenario, completed=0, compound=None, age=0, used=(), max_stops=2, min_stint=3, pace_adjustment=0.0):
    """Rank remaining green-flag time; completed laps are sunk costs."""
    N=int(scenario['race_laps']); loss=float(scenario['pit_loss'])
    if not 0<=completed<N: raise ValueError('Invalid completed laps')
    if completed and (compound not in ('SOFT','MEDIUM','HARD') or not 1<=age<=completed): raise ValueError('Supply current compound and age')
    if max_stops not in (0,1,2): raise ValueError('max_stops must be 0, 1 or 2')
    cost={}
    for (start,c),g in surface.groupby(['start','compound']):
        g=g.sort_values('race_lap'); valid=g.supported.astype(str).str.lower().isin(['true','1']); vals=g.pace.to_numpy(); laps=g.race_lap.to_numpy()
        for i in range(len(g)):
            if laps[i]<completed+1: continue
            total=0
            for j in range(i,len(g)):
                if not valid.iloc[j] or not np.isfinite(vals[j]) or laps[j]!=laps[i]+j-i: break
                total+=vals[j]; cost[(int(start),int(laps[i]),int(laps[j]),c)]=total
    results=[]; compounds=('SOFT','MEDIUM','HARD')
    for immediate in ([False,True] if completed else [False]):
        for k in range(max_stops-int(immediate)+1):
            for pits in itertools.combinations(range(completed+1,N),k):
                bounds=(completed,)+pits+(N,)
                for cs in itertools.product(compounds,repeat=k+1):
                    if completed and not immediate and cs[0]!=compound: continue
                    if len(set(used)|set(cs))<2: continue
                    values=[]
                    for i,(a,b,c) in enumerate(zip(bounds[:-1],bounds[1:],cs)):
                        continuing=completed and i==0 and not immediate
                        if not continuing and b-a<min_stint: break
                        start=completed-age+1 if continuing else a+1
                        v=cost.get((start,a+1,b,c),np.inf)
                        if not np.isfinite(v): break
                        values.append(v)
                    if len(values)!=len(cs): continue
                    stops=k+int(immediate)
                    total=sum(values)+stops*loss+pace_adjustment*(N-completed)
                    results.append({'pits':json.dumps(([completed] if immediate else [])+list(pits)),'compounds':json.dumps(cs),'stops':stops,'remaining_seconds':total})
    return pd.DataFrame(results,columns=['pits','compounds','stops','remaining_seconds']).sort_values('remaining_seconds').reset_index(drop=True)
