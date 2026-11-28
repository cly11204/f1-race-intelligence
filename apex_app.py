from pathlib import Path
import json
import pandas as pd
import streamlit as st
import altair as alt
from strategy_engine import recommend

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
try:
    scenario=json.loads((REPORT/'scenario.json').read_text())
    surface=report('pace_surface.csv')
    if surface is None: raise FileNotFoundError('pace_surface.csv')
except (OSError,ValueError) as e:
    st.error(f'Missing or invalid simulation artifacts: {e}. Run notebooks 08F–10 first.'); st.stop()
N=int(scenario['race_laps'])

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
    ranked=report('ranked_strategies.csv')
    st.subheader('Baseline strategy')
    if ranked is not None and not ranked.empty:
        show_result(ranked.rename(columns={'total_seconds':'remaining_seconds'}).sort_values('remaining_seconds'),0)
    else: st.info('Run Notebook 09 to generate baseline rankings.')
    st.info('This build uses the single exported scenario. Change race or driver upstream and regenerate the pace surface.')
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
    risk=report('strategy_sensitivity.csv')
    if risk is None or risk.empty: st.info('Run Notebook 10 first.')
    else:
        risk=risk.sort_values('mean_regret'); best=risk.iloc[0]
        a,b,c=st.columns(3); a.metric('Mean regret',f'{best.mean_regret:.2f}s'); b.metric('Fastest scenario share',f'{best.best_share:.1%}'); c.metric('95th percentile regret',f'{best.p95_regret:.2f}s')
        st.altair_chart(alt.Chart(risk).mark_circle(size=65).encode(x=alt.X('total_seconds:Q',scale=alt.Scale(zero=False)),y='mean_regret:Q',color='stops:N',tooltip=['pits','compounds','mean_regret','best_share']),use_container_width=True)
        st.dataframe(risk.head(20),hide_index=True,use_container_width=True)
        st.caption('Baseline shortlist only. Illustrative uncertainty assumptions; not race-winning probabilities or updated-state risk.')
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
