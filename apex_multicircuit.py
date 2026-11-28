from pathlib import Path
import json
import pandas as pd
import streamlit as st
import altair as alt
from strategy_engine import recommend
from race_simulator import load_inputs, build_surface

ROOT = Path(__file__).resolve().parent
REPORT = ROOT / 'reports' / 'strategy'
COLORS = {'SOFT':'#ef4444','MEDIUM':'#eab308','HARD':'#e5e7eb'}
st.set_page_config(page_title='APEX | Race Intelligence', layout='wide')
st.markdown('''<style>.stApp {background:#10141c;color:#e5e7eb} [data-testid="stMetric"] {background:#1c2430;padding:16px;border-radius:10px} </style>''',unsafe_allow_html=True)
@st.cache_data
def load_csv(name, stamp):
    return pd.read_csv(REPORT / name)
def report(name):
    p=REPORT/name
    return load_csv(name,p.stat().st_mtime_ns) if p.exists() else None
@st.cache_resource
def inputs():
    return load_inputs()
@st.cache_data
def surface_for(circuit, driver, distance):
    bundle, data = inputs()
    return build_surface(bundle, data, circuit, driver, distance)
@st.cache_data
def baseline(surface, scenario):
    return recommend(surface, scenario)
try:
    bundle, data = inputs()
    circuit = st.sidebar.selectbox('2025 race context', sorted(data.circuit_short_name.unique()))
    context = data[data.circuit_short_name == circuit]
    driver = st.sidebar.selectbox('Driver number', sorted(context.driver_number.unique()), format_func=lambda d: f'{d} · {context.loc[context.driver_number==d,"team_name"].iloc[0]}')
    observed = int(context.race_lap.max())
    N = st.sidebar.number_input('Simulation horizon (laps)', 3, 100, observed, key=f'distance_{circuit}')
    st.sidebar.caption('Default is maximum observed lap, not verified official race distance.')
    surface, scenario = surface_for(circuit, driver, N)
except Exception as e:
    st.error(f'Unable to load race context: {e}'); st.stop()

def timeline(rows, completed=0):
    records=[]
    for i,r in enumerate(rows.head(8).itertuples(),1):
        pits=json.loads(r.pits); cs=json.loads(r.compounds)
        bounds=[completed]+[p for p in pits if p>completed]+[N]
        for a,b,c in zip(bounds[:-1],bounds[1:],cs):
            records.append(dict(strategy=f'P{i}',start=a,end=b,compound=c,laps=b-a))
    if records:
        st.altair_chart(alt.Chart(pd.DataFrame(records)).mark_bar(size=22).encode(x=alt.X('start:Q',title='Completed laps',scale=alt.Scale(domain=[0,N])),x2='end:Q',y=alt.Y('strategy:N',title='Rank',sort=None),color=alt.Color('compound:N',scale=alt.Scale(domain=list(COLORS),range=list(COLORS.values()))),tooltip=['strategy','compound','start','end','laps']).properties(height=260),use_container_width=True)

def show_result(result,completed):
    if result.empty:
        st.warning('No supported strategy for these inputs.'); return
    best=result.iloc[0]; seconds=float(best.remaining_seconds)
    a,b,c=st.columns(3)
    a.metric('Predicted remaining time',f'{int(seconds//60)}m {seconds%60:05.2f}s')
    b.metric('Remaining stops',int(best.stops))
    c.metric('First pit after lap',str(json.loads(best.pits)[0]) if best.stops else 'None')
    st.subheader('Recommended compounds'); st.write(' → '.join(json.loads(best.compounds)))
    timeline(result,completed)
    table=result.head(20).copy(); table['delta_seconds']=table.remaining_seconds-seconds
    st.dataframe(table,use_container_width=True,hide_index=True)

st.sidebar.title('APEX / 01')
page=st.sidebar.radio('Navigation',['Race Overview','Strategy Lab','Race Replay','Tire Intelligence','Risk Analysis','Model Analytics'])
st.sidebar.caption('Offline simulation · Dry / green flag')
st.title('APEX | Race Intelligence')
st.caption(f"{scenario['circuit']} · {N} simulated laps · Experimental decision support")
if page=='Race Overview':
    st.subheader('Baseline strategy')
    show_result(baseline(surface, scenario), 0)
    st.caption('Historical training context; fixed earliest available driver/weather features. Only locally supported compound/age pairs are eligible.')
elif page in ('Strategy Lab','Race Replay'):
    st.subheader('Configure race state' if page=='Strategy Lab' else 'Manual race-state replay')
    if page=='Race Replay': st.caption('Enter a historical or hypothetical state manually; actual telemetry is not loaded.')
    completed=st.slider('Completed laps',0,N-1,15 if page=='Race Replay' and N>15 else 0)
    compound=st.selectbox('Current compound',list(COLORS),index=2,disabled=completed==0)
    age=st.number_input('Completed laps on current tires',1,max(1,completed),max(1,completed),disabled=completed==0)
    used=st.multiselect('Other compounds previously used',[c for c in COLORS if c!=compound],disabled=completed==0)
    stops=st.slider('Remaining stop budget',0,2,2)
    loss=st.number_input('Pit loss (seconds)',0.,60.,float(scenario['pit_loss']))
    st.caption('At lap zero the optimizer chooses the starting compound. Pit loss is an assumption.')
    if st.button('Evaluate strategies',type='primary'):
        try:
            with st.spinner('Evaluating feasible strategies…'):
                result=recommend(surface,dict(scenario,pit_loss=loss),completed,compound if completed else None,age if completed else 0,list(set(used+[compound])) if completed else [],stops)
            show_result(result,completed)
        except ValueError as e: st.error(str(e))
elif page=='Tire Intelligence':
    st.subheader('Predicted stint pace')
    starts=sorted(surface.start.unique().tolist()); start=st.selectbox('Stint start lap',starts)
    data=surface[(surface.start==start)&surface.supported.astype(str).str.lower().isin(['true','1'])].copy()
    data['tire_age']=data.race_lap-data.start+1
    st.altair_chart(alt.Chart(data).mark_line(point=True).encode(x='tire_age:Q',y=alt.Y('pace:Q',title='Predicted lap time (s)',scale=alt.Scale(zero=False)),color=alt.Color('compound:N',scale=alt.Scale(domain=list(COLORS),range=list(COLORS.values()))),tooltip=['compound','tire_age','pace']).interactive(),use_container_width=True)
    st.caption('Supported model predictions only; fuel and race-lap effects are not isolated from tire degradation.')
elif page=='Risk Analysis':
    st.caption('Illustrative uncertainty for the selected baseline scenario, not a calibrated probability.')
    import numpy as np
    ranked = baseline(surface, scenario).head(30).copy()
    if ranked.empty:
        st.warning('No supported strategies for this context.')
    else:
        rng = np.random.default_rng(42)
        shocks = rng.normal(0, .25, (5000, 3))
        pit_shock = rng.normal(0, 2, 5000)
        counts = []
        for r in ranked.itertuples():
            lengths = np.diff([0]+json.loads(r.pits)+[N])
            cs = json.loads(r.compounds)
            counts.append([sum(l for l,c in zip(lengths,cs) if c==t) for t in COLORS])
        times = ranked.remaining_seconds.to_numpy()[None,:] + shocks @ np.array(counts).T + pit_shock[:,None]*ranked.stops.to_numpy()[None,:]
        regret = times-times.min(axis=1,keepdims=True)
        ranked['mean_regret'] = regret.mean(axis=0)
        ranked['p95_regret'] = np.quantile(regret,.95,axis=0)
        # Split ties per trial.
        winners = times==times.min(axis=1,keepdims=True)
        ranked['best_share'] = (winners/winners.sum(axis=1,keepdims=True)).mean(axis=0)
        st.dataframe(ranked.sort_values('mean_regret'),hide_index=True,use_container_width=True)
        st.caption('5,000 trials; shared compound pace shocks SD 0.25 s/lap and shared pit-loss shock SD 2 s/stop; top 30 baseline strategies only.')

else:
    st.subheader('Historical pace validation')
    metrics=report('historical_race_metrics.csv')
    if metrics is None: st.info('Run Notebook 11 first.')
    else:
        st.altair_chart(alt.Chart(metrics).mark_bar().encode(x='session_key:N',y='mae:Q',color='model:N',xOffset='model:N',tooltip=['model','session_key','n','mae','rmse','bias']),use_container_width=True)
        st.dataframe(metrics,hide_index=True,use_container_width=True)
    ages=report('historical_age_metrics.csv')
    if ages is not None: st.subheader('Errors by tire age'); st.dataframe(ages,hide_index=True,use_container_width=True)
    st.caption('Retrospective pace validation, not causal validation of alternative race strategies.')
