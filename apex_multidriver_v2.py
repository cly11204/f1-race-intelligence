import json
import html
import altair as alt
import pandas as pd
import numpy as np
import streamlit as st
from race_simulator import load_inputs, build_surface
from strategy_engine import recommend

st.set_page_config(page_title='APEX | Race Simulator',layout='wide')
@st.cache_resource
def inputs(): return load_inputs()
@st.cache_data(show_spinner=False)
def simulate(circuit, drivers, laps, loss, stops):
    bundle,data=inputs()
    frames=[]; plans=[]; excluded=[]
    for driver in drivers:
        surface,scenario=build_surface(bundle,data,circuit,driver,laps,loss)
        ranked=recommend(surface,scenario,max_stops=stops)
        if ranked.empty:
            excluded.append(str(driver)); continue
        plan=ranked.iloc[0]; pits=json.loads(plan.pits); compounds=json.loads(plan.compounds)
        bounds=[0]+pits+[laps]; elapsed=0; rows=[]
        for a,b,c in zip(bounds[:-1],bounds[1:],compounds):
            stint=surface[(surface.start==a+1)&(surface.compound==c)&(surface.race_lap.between(a+1,b))].sort_values('race_lap')
            if len(stint)!=b-a or not stint.supported.all(): raise ValueError('Unsupported stint')
            for r in stint.itertuples():
                pit=loss if r.race_lap in pits else 0.0
                elapsed+=r.pace+pit
                rows.append(dict(driver=str(driver),lap=r.race_lap,compound=c,tyre_age=r.tyre_age,pace=r.pace,pit_loss=pit,elapsed=elapsed))
        if not np.isclose(elapsed,plan.remaining_seconds): raise ValueError('Strategy accounting mismatch')
        frames.append(pd.DataFrame(rows)); plans.append(dict(driver=str(driver),strategy=' → '.join(compounds),pit_after_laps=', '.join(map(str,pits)),total_seconds=elapsed))
    if not frames: return pd.DataFrame(),pd.DataFrame(),excluded
    result=pd.concat(frames,ignore_index=True)
    result['gap']=result.elapsed-result.groupby('lap').elapsed.transform('min')
    result['rank']=result.groupby('lap').elapsed.rank(method='min').astype(int)
    return result,pd.DataFrame(plans).sort_values('total_seconds'),excluded


COLORS={'Red Bull Racing':'#668cff','McLaren':'#ff8700','Ferrari':'#f34c57','Mercedes':'#35c9b5','Kick Sauber':'#62d85b','Williams':'#64aaff','Aston Martin':'#159b80','Alpine':'#e98bc5','Haas F1 Team':'#b7bbc4','Racing Bulls':'#8ca8ff'}
TIRES={'SOFT':'#f34c57','MEDIUM':'#f4ce45','HARD':'#e7e9ed'}
def clock(t):
    return f'{int(t//3600):02d}:{int(t%3600//60):02d}:{t%60:06.3f}'
st.markdown("""<style>.block-container{max-width:1400px;padding-top:2rem} [data-testid=stMetric]{background:#20252e;padding:16px;border-radius:10px} .apexhero{background:linear-gradient(110deg,#921b2b,#20252e 70%);padding:26px;border-radius:12px;color:white;margin-bottom:18px}.apexhero h1{margin:0;font-size:36px}.race-row{display:flex;align-items:center;gap:14px;padding:13px 10px;border-bottom:1px solid #7774}.race-row small{opacity:.75}.race-row b{font-size:18px}</style><div class="apexhero"><small>APEX / RACE INTELLIGENCE</small><h1>Every lap. Every decision.</h1>Compare drivers and discover the fastest supported strategy.</div>""",unsafe_allow_html=True)
bundle,data=inputs()
with st.sidebar:
    st.header('Race setup')
    circuit=st.selectbox('Circuit',sorted(data.circuit_short_name.unique()))
    context=data[data.circuit_short_name==circuit]
    if context.session_key.nunique()!=1: st.error('Multiple sessions in circuit context.'); st.stop()
    options=sorted(context.driver_number.unique().tolist())
    teams={str(d):str(context.loc[context.driver_number==d,'team_name'].iloc[0]) for d in options}
    with st.form('configuration'):
        drivers=st.multiselect('Competing drivers',options,default=options[:min(3,len(options))],max_selections=6,format_func=lambda d:f'#{d} · {teams[str(d)]}')
        horizon=int(context.race_lap.max())
        laps=st.number_input('Simulated laps',min_value=6,max_value=horizon,value=horizon,help='Observed data horizon, not official race distance.')
        loss=st.number_input('Pit-stop time loss (s)',min_value=0.,max_value=60.,value=22.)
        stops=st.selectbox('Maximum pit stops',[1,2],index=1)
        run=st.form_submit_button('Simulate race',type='primary')
if run:
    if len(drivers)<2: st.warning('Select at least two drivers.'); st.stop()
    with st.spinner('Predicting pace and optimizing strategies…'):
        try: st.session_state['apex_result_v2']=(circuit,int(laps),teams,simulate(circuit,tuple(drivers),int(laps),float(loss),stops))
        except Exception as e: st.error(str(e)); st.stop()
if 'apex_result_v2' not in st.session_state:
    st.info('Choose your drivers in Race setup, then select Simulate race.'); st.stop()
race,n,teams,(df,plans,excluded)=st.session_state['apex_result_v2']
if excluded: st.warning('No supported strategy for: '+', '.join(excluded))
if df.empty: st.stop()
labels={d:f'#{d} · {teams.get(d,"Unknown team")}' for d in df.driver.unique()}
colors=[COLORS.get(teams.get(d),'#a3a3a3') for d in labels]
st.subheader(f'{race} / Race control')
st.caption('Historical-context simulation · Dry conditions · Independent driver pace')
lap=st.slider('Replay — completed laps',1,n,1,key=f'replay_v2_{race}_{n}')
current=df[df.lap==lap].sort_values('rank'); leader=current.iloc[0]; winner=plans.iloc[0]
a,b,c=st.columns(3); a.metric('Race progress',f'{lap} / {n}'); b.metric('Current leader',f'#{leader.driver}'); c.metric('Projected winner',f'#{winner.driver}')
st.progress(lap/n)
left,right=st.columns([1,1])
with left:
    st.subheader('Leaderboard')
    for r in current.itertuples():
        color=COLORS.get(teams.get(r.driver),'#aaa'); tire=TIRES.get(r.compound,'#aaa'); gap='LEADER' if r.rank==1 else f'+{r.gap:.2f}s'
        st.markdown(f'<div class="race-row"><b>P{r.rank}</b><div style="width:4px;height:42px;background:{color}"></div><div style="flex:1"><b>#{html.escape(r.driver)}</b><br><small>{html.escape(teams.get(r.driver,""))}</small></div><div style="text-align:right"><b>{gap}</b><br><small><span style="color:{tire}">●</span> {html.escape(r.compound.title())} · {r.tyre_age} laps</small></div></div>',unsafe_allow_html=True)
with right:
    st.subheader('Projected finish')
    for i,r in enumerate(plans.itertuples(),1):
        gap=r.total_seconds-winner.total_seconds
        st.markdown(f'**P{i} · {labels[r.driver]}** — {clock(r.total_seconds)}'+(f' (+{gap:.2f}s)' if i>1 else ''))
    if len(plans)>1: st.info(f'Driver #{winner.driver} is projected to finish {plans.iloc[1].total_seconds-winner.total_seconds:.2f} seconds ahead of the next driver, under the selected assumptions.')
st.subheader('Tire strategy timeline')
for r in plans.itertuples():
    pits=[int(x.strip()) for x in r.pit_after_laps.split(',') if x.strip()]; bounds=[0]+pits+[n]; compounds=r.strategy.split(' → ')
    bars=''.join(f'<div style="flex:{b-a};background:{TIRES.get(c,"#aaa")};color:#111;padding:8px 3px;text-align:center;border-radius:4px;font-size:12px;font-weight:bold">{html.escape(c.title())} · {b-a}L</div>' for a,b,c in zip(bounds[:-1],bounds[1:],compounds))
    st.markdown(f'**{labels[r.driver]}**')
    st.markdown(f'<div style="display:flex;gap:3px">{bars}</div>',unsafe_allow_html=True)
    st.caption('Pit after lap(s): '+(r.pit_after_laps or 'None'))
st.caption('Red = soft · Yellow = medium · White = hard. Each segment represents a stint on one tire compound.')
st.subheader('Race performance')
chartdata=df.assign(Driver=df.driver.map(labels))
def chart(field,title):
    base=alt.Chart(chartdata).mark_line(point=False).encode(x=alt.X('lap:Q',title='Completed lap',scale=alt.Scale(domain=[1,n]),axis=alt.Axis(tickMinStep=1)),y=alt.Y(field+':Q',title=title,scale=alt.Scale(zero=field=='gap')),color=alt.Color('Driver:N',scale=alt.Scale(domain=list(labels.values()),range=colors),legend=alt.Legend(orient='bottom')),tooltip=['Driver','lap',alt.Tooltip(field+':Q',format='.2f')])
    marker=alt.Chart(pd.DataFrame({'lap':[lap]})).mark_rule(color='#a0a0a0',strokeDash=[5,4]).encode(x='lap:Q')
    st.altair_chart((base+marker).properties(height=290),use_container_width=True)
chart('gap','Gap to leader (seconds)'); st.caption('Lower is better. A pit stop can temporarily increase the gap. Dashed line = selected replay lap.')
chart('pace','Predicted lap time (seconds)'); st.caption('Lower is faster. Pit-stop loss is excluded. The full forecast remains visible at every replay lap.')
with st.expander('Detailed data and assumptions'):
    st.dataframe(current[['rank','driver','compound','tyre_age','pace','pit_loss','elapsed','gap']].round(3),hide_index=True)
    st.dataframe(plans.round(3),hide_index=True)
    st.caption('Equal starting offsets; pit loss charged at end of pit lap. Rankings compare equal completed laps, not physical track position. Historical context is not independent validation. No traffic, overtaking, weather changes or safety cars. Two-compound constraint is not full race-rule compliance.')
st.download_button('Download simulated laps',df.to_csv(index=False),'apex_simulated_laps.csv','text/csv')
