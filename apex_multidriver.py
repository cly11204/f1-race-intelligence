import json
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

st.title('APEX / Race Simulator')
st.caption('Experimental historical-context simulation · independent driver pace · dry green-flag assumptions')
bundle,data=inputs()
circuit=st.selectbox('Circuit',sorted(data.circuit_short_name.unique()))
context=data[data.circuit_short_name==circuit]
if context.session_key.nunique()!=1: st.error('Multiple sessions in circuit context; session-aware backend required.'); st.stop()
options=sorted(context.driver_number.unique().tolist())
with st.form('configuration'):
    drivers=st.multiselect('Competing driver numbers',options,default=options[:min(3,len(options))],max_selections=6,format_func=lambda d:f'#{d} · {context.loc[context.driver_number==d,"team_name"].iloc[0]}')
    horizon=int(context.race_lap.max())
    laps=st.number_input('Simulated laps (observed horizon, not official distance)',min_value=6,max_value=horizon,value=horizon)
    loss=st.number_input('Assumed pit loss (seconds)',min_value=0.,max_value=60.,value=22.)
    stops=st.selectbox('Maximum pit stops',[1,2],index=1)
    run=st.form_submit_button('Simulate race')
if run:
    if len(drivers)<2: st.warning('Select at least two drivers.'); st.stop()
    with st.spinner('Predicting pace and optimizing each driver strategy…'):
        try: st.session_state['apex_result']=(circuit,int(laps),simulate(circuit,tuple(drivers),int(laps),float(loss),stops))
        except Exception as e: st.error(str(e)); st.stop()
if 'apex_result' in st.session_state:
    race,n,(df,plans,excluded)=st.session_state['apex_result']
    st.subheader(f'{race} · {n} simulated laps')
    if excluded: st.warning('No supported strategy for: '+', '.join(excluded))
    if df.empty: st.stop()
    lap=st.slider('Replay completed laps',1,n,1,key=f'replay_{race}_{n}')
    current=df[df.lap==lap].sort_values('rank')
    st.dataframe(current[['rank','driver','compound','tyre_age','pace','pit_loss','elapsed','gap']],hide_index=True)
    st.subheader('Gap to simulated leader (seconds)')
    st.line_chart(df.pivot(index='lap',columns='driver',values='gap').loc[:lap])
    st.subheader('Predicted lap pace (seconds, excluding pit loss)')
    st.line_chart(df.pivot(index='lap',columns='driver',values='pace').loc[:lap])
    st.subheader('Projected finishing order and optimized strategies')
    st.dataframe(plans,hide_index=True)
    st.download_button('Download simulated laps',df.to_csv(index=False),'apex_simulated_laps.csv','text/csv')
    st.caption('Equal starting offsets; pit loss charged at end of pit lap. Rankings compare equal completed laps, not physical track position. Historical context and model support are not independent validation. No traffic, overtaking, weather changes or safety cars. Two-compound constraint is not full race-rule compliance.')
