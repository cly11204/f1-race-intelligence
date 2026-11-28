from pathlib import Path
import json
import pandas as pd
import streamlit as st
from strategy_engine import recommend
ROOT=Path(__file__).resolve().parent
REPORT=ROOT/'reports'/'strategy'
st.set_page_config(page_title='F1 Race Intelligence',layout='wide')
st.title('F1 Race Intelligence')
st.caption('Experimental dry, green-flag strategy replay — not a live feed or race-winning probability.')
@st.cache_data
def load():
    return pd.read_csv(REPORT/'pace_surface.csv'),json.loads((REPORT/'scenario.json').read_text()),pd.read_csv(REPORT/'strategy_sensitivity.csv')
surface,scenario,risk=load()
st.subheader(scenario['circuit'])
with st.form('race_state'):
    completed=st.number_input('Completed laps',0,int(scenario['race_laps'])-1,0)
    compound=st.selectbox('Current compound',['HARD','MEDIUM','SOFT'])
    age=st.number_input('Current tire age',1,int(scenario['race_laps']),1)
    used=st.multiselect('Compounds already used',['HARD','MEDIUM','SOFT'],default=['HARD'])
    stops=st.slider('Remaining stop budget',0,2,2)
    loss=st.number_input('Pit loss assumption (seconds)',0.,60.,float(scenario['pit_loss']))
    run=st.form_submit_button('Evaluate strategies')
if run:
    try:
        result=recommend(surface,dict(scenario,pit_loss=loss),completed,compound,age, list(set(used+[compound])) if completed else [],stops)
        if result.empty: st.warning('No supported strategy for this state.')
        else:
            best=result.iloc[0]; st.metric('Predicted remaining time (s)',f'{best.remaining_seconds:.2f}'); st.write('Pit after laps:',json.loads(best.pits)); st.dataframe(result.head(20))
    except ValueError as e: st.error(str(e))
st.subheader('Baseline uncertainty analysis'); st.dataframe(risk.head(10)); st.caption('Baseline scenario only; not recalculated for the edited state.')
