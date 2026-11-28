from pathlib import Path
import json
import numpy as np
import pandas as pd
import altair as alt
import streamlit as st
import streamlit.components.v1 as components
from race_simulator import load_inputs, build_surface
from strategy_engine import recommend

ROOT=Path(__file__).resolve().parent
COLORS={'SOFT':'#ff4757','MEDIUM':'#ffd447','HARD':'#e7e9ed'}
st.set_page_config(page_title='APEX / Race Control',layout='wide')
st.markdown('''<style>.stApp{background:#10141c;color:#e8edf5} [data-testid="stSidebar"]{background:#181e28} [data-testid="stMetric"]{background:#1b2432;border:1px solid #303b4c;border-radius:12px;padding:16px} .stButton button{border-radius:6px} h1,h2{letter-spacing:-1px}</style>''',unsafe_allow_html=True)
@st.cache_resource
def inputs(): return load_inputs()
@st.cache_data
def surface_for(circuit,driver,n):
    b,d=inputs(); return build_surface(b,d,circuit,driver,n)
@st.cache_data
def rank(surface,scenario,completed,compound,age,used,stops):
    return recommend(surface,scenario,completed,compound,age,used,stops)

def art(hero=False):
    # Original vector illustration; schematic corner, not telemetry.
    cars=''.join(f'''<g><g><rect x="-12" y="-8" width="7" height="5" rx="1" fill="#111"/><rect x="-12" y="3" width="7" height="5" rx="1" fill="#111"/><rect x="5" y="-8" width="6" height="5" rx="1" fill="#111"/><rect x="5" y="3" width="6" height="5" rx="1" fill="#111"/><path d="M-15 -4H0L8 -2H16V2H8L0 4H-15Z" fill="{c}"/><rect x="-14" y="-7" width="3" height="14" fill="{c}"/><rect x="12" y="-6" width="3" height="12" fill="{c}"/></g><animateMotion dur="9s" begin="-{i*1.1}s" repeatCount="indefinite" rotate="auto" path="M-40 260 C130 260 180 270 260 205 S370 90 490 130 S650 240 940 190"/></g>''' for i,c in enumerate(['#f04452','#ff9f43','#65d9ef','#f5f5f5','#53d5a0']))
    components.html(f'''<html><style>body{{margin:0;background:#10141c;font-family:Arial;color:white}} .scene{{position:relative;overflow:hidden;border-radius:14px}} svg{{display:block;width:100%;height:auto}} .copy{{position:absolute;left:5%;top:7%;text-shadow:0 2px 12px #10141c}} h1{{font-size:clamp(24px,5vw,58px);font-style:italic;line-height:.95;margin:12px 0}} small{{letter-spacing:3px;color:#ff6773}} @media(prefers-reduced-motion:reduce){{svg{{display:none}}.scene{{min-height:180px}}}}</style><div class="scene"><svg viewBox="0 0 900 330" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#18283e"/><stop offset="1" stop-color="#e1a777"/></linearGradient><linearGradient id="shade"><stop stop-color="#10141c" stop-opacity=".85"/><stop offset="1" stop-color="#10141c" stop-opacity="0"/></linearGradient></defs><rect width="900" height="330" fill="url(#sky)"/><circle cx="750" cy="55" r="38" fill="#f7c18a"/><path d="M0 120L110 85 200 125 350 65 490 110 630 80 900 125V330H0Z" fill="#455a55"/><path d="M0 160L900 110V330H0Z" fill="#887c62"/><path d="M490 50L880 80 880 135 490 110Z" fill="#35404c"/>{''.join(f'<path d="M500 {60+i*8}L870 {90+i*8}" stroke="#a8a4a1" stroke-width="3" stroke-dasharray="2 5"/>' for i in range(6))}<path d="M-40 260 C130 260 180 270 260 205 S370 90 490 130 S650 240 940 190" fill="none" stroke="#c63b46" stroke-width="92"/><path d="M-40 260 C130 260 180 270 260 205 S370 90 490 130 S650 240 940 190" fill="none" stroke="#eee" stroke-width="82" stroke-dasharray="12 12"/><path d="M-40 260 C130 260 180 270 260 205 S370 90 490 130 S650 240 940 190" fill="none" stroke="#353b44" stroke-width="70"/>{cars}<rect width="900" height="330" fill="url(#shade)" pointer-events="none"/></svg><div class="copy"><small>APEX / RACE INTELLIGENCE</small><h1>{'EVERY LAP.<br>EVERY DECISION.' if hero else 'RACE CONTROL'}</h1><p>{'Understand the race. Predict the possibilities.' if hero else 'Illustrative animation · not live telemetry'}</p></div></div></html>''',height=350 if hero else 300,scrolling=False)


def cinematic():
    components.html("""<style>
    body{margin:0;background:#10141c;font-family:Arial;color:white}.scene{height:420px;position:relative;overflow:hidden;border-radius:15px;perspective:900px;background:#151a23}.photo{position:absolute;inset:-5%;background:url(data:image/jpeg;base64,PHOTO) center 55%/cover;animation:camera 12s ease-in-out infinite alternate;transform-origin:65% 65%}.shade{position:absolute;inset:0;background:linear-gradient(90deg,#090d16e8, #090d1633 75%),linear-gradient(0deg,#090d16aa,transparent 50%)}.copy{position:absolute;left:6%;top:15%;max-width:80%}.eyebrow{color:#ff5364;letter-spacing:4px;font-size:12px}h1{font-size:clamp(32px,6vw,76px);font-style:italic;line-height:.92;margin:22px 0}.hud{position:absolute;bottom:25px;right:25px;border-left:3px solid #ff4054;padding:10px 15px;background:#10141caa;font-size:12px;letter-spacing:2px}.lights{display:flex;gap:8px;margin-top:25px}.lights i{width:15px;height:15px;border-radius:50%;background:#ef3348;box-shadow:0 0 12px #ef3348;animation:lights 5s infinite}.lights i:nth-child(2){animation-delay:.2s}.lights i:nth-child(3){animation-delay:.4s}.lights i:nth-child(4){animation-delay:.6s}.lights i:nth-child(5){animation-delay:.8s}@keyframes camera{from{transform:scale(1.04) rotateZ(-.5deg)}to{transform:scale(1.16) translate(-1%,1%) rotateZ(.5deg)}}@keyframes lights{0%,75%,100%{opacity:.2}25%,65%{opacity:1}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
    </style><div class="scene"><div class="photo"></div><div class="shade"></div><div class="copy"><div class="eyebrow">APEX / THE STARTING GRID</div><h1>EVERY LAP.<br>EVERY DECISION.</h1><p>Understand the race. Predict the possibilities.</p><div class="lights"><i></i><i></i><i></i><i></i><i></i></div></div><div class="hud">AUSTIN / CINEMATIC INTRO<br><small>REFERENCE PHOTO · CAMERA EFFECT</small></div></div>""",height=435)

def circuit_activity(completed,n):
    path='M85 155 L195 155 Q220 155 231 132 L265 57 Q280 28 307 49 L346 81 Q360 95 342 113 L294 160 Q278 178 293 194 L334 224 Q350 243 323 253 L221 267 Q195 272 183 248 L155 203 Q145 187 122 199 L75 220 Q48 232 38 207 L24 180 Q15 155 42 155 Z'
    cars=''.join(f'<circle r="5" fill="{c}"><animateMotion dur="14s" begin="-{i*2.5}s" repeatCount="indefinite" path="{path}"/></circle>' for i,c in enumerate(['#ff4757','#ffd447','#65d9ef','#ffffff','#53d5a0']))
    components.html(f'''<style>body{{margin:0;background:#151b25;color:#e8edf5;font:14px Arial}}.panel{{border:1px solid #303b4c;border-radius:12px;padding:14px}}button{{background:#293341;color:white;border:0;border-radius:5px;padding:9px 15px}}svg{{display:block;margin:auto;width:100%;height:260px}}</style><div class="panel"><b>Circuit activity</b><span style="float:right;color:#9ba6b6;font-size:11px">SCHEMATIC · NOT TELEMETRY</span><svg id="track" viewBox="0 0 380 290"><defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#26303d"/></pattern></defs><rect width="380" height="290" fill="url(#grid)"/><path d="{path}" fill="none" stroke="#414c5b" stroke-width="17"/><path d="{path}" fill="none" stroke="#a1aab6" stroke-dasharray="5 4" stroke-width="1.5"/><path d="M85 155H195Q220 155 231 132L265 57" fill="none" stroke="#ff4757" stroke-width="3"/>{cars}<text x="90" y="141" fill="#d4d4d8" font-size="9">START / FINISH</text></svg><button id="play">Pause animation</button> <span style="color:#a1aab6">Scenario lap {completed}/{n} · decorative motion</span></div><script>const s=document.getElementById('track'),b=document.getElementById('play');if(matchMedia('(prefers-reduced-motion: reduce)').matches){{s.pauseAnimations();b.textContent='Play animation'}}b.onclick=()=>{{if(s.animationsPaused()){{s.unpauseAnimations();b.textContent='Pause animation'}}else{{s.pauseAnimations();b.textContent='Play animation'}}}}</script>''',height=350)

def timeline(rows,completed,n):
    rec=[]
    for i,r in enumerate(rows.itertuples(),1):
        pits=json.loads(r.pits); cs=json.loads(r.compounds)
        bounds=[completed]+[p for p in pits if p>completed]+[n]
        for a,b,c in zip(bounds[:-1],bounds[1:],cs): rec.append(dict(plan=f'Plan {i}',start=a,end=b,tire=c,laps=b-a))
    if rec:
        st.altair_chart(alt.Chart(pd.DataFrame(rec)).mark_bar(size=26).encode(x=alt.X('start:Q',title='Race lap',scale=alt.Scale(domain=[0,n])),x2='end:Q',y=alt.Y('plan:N',sort=None,title=None),color=alt.Color('tire:N',scale=alt.Scale(domain=list(COLORS),range=list(COLORS.values()))),tooltip=['plan','tire','start','end','laps']).properties(height=max(100,40*len(rows))),use_container_width=True)

def timefmt(s): return f'{int(s//60)}m {s%60:05.2f}s'

def academy():
    st.title('F1 Academy'); st.caption('Learn the decisions behind the race.')
    cols=st.columns(3)
    for col,(t,c) in zip(cols,COLORS.items()):
        with col:
            st.markdown(f'<div style="text-align:center;padding:18px"><div style="margin:auto;width:84px;height:84px;border:10px solid {c};border-radius:50%;background:#20242b;display:grid;place-items:center;font-size:30px;font-weight:bold">{t[0]}</div><h3>{t}</h3></div>',unsafe_allow_html=True)
            st.write({'SOFT':'More potential grip, often shorter useful life.','MEDIUM':'A balance between pace and durability.','HARD':'Often useful for longer stints; warm-up can be slower.'}[t])
    lessons={'The dry tire rule':'In a standard dry Grand Prix, drivers generally must use at least two different dry compounds. Event-specific rules and wet-weather exceptions can apply. This simulator uses the basic two-compound constraint, not every regulation.', 'Pit stops and pit loss':'A pit stop changes tires. Pit loss includes the time lost slowing down, driving through the pit lane, stopping and returning to race speed. It is not just the stationary tire change.', 'One stop vs two stops':'One stop saves pit-lane time; two stops can gain time on fresher tires. The best choice depends on whether the pace gain exceeds the extra pit loss.', 'Undercut vs overcut':'An undercut means pitting before a rival to gain time on fresh tires. An overcut means staying out longer to gain time before stopping. Traffic and warm-up matter. APEX does not model rival positions.', 'Flags and rain':'Yellow flags warn of danger; safety car and virtual safety car neutralize racing pace; red flags suspend a session. Intermediates and wets are used in wet conditions. These events are not simulated here.', 'What changes lap pace?':'Tire age, compound, race lap, circuit, temperature, humidity and historical driver/team pace are model inputs. Fuel burn and tire wear are not separately identified by this model.'}
    for title,body in lessons.items():
        with st.expander(title): st.write(body)
    answer=st.radio('Quick quiz: what does a second stop need to achieve?', ['Choose an answer','Save more driving time than the extra pit loss','Always use soft tires'])
    if answer!='Choose an answer':
        if answer.startswith('Save'): st.success('Correct. Compare the pace gain against the extra time in the pits.')
        else: st.info('Not quite. The fastest compound is not necessarily the fastest overall strategy.')

if 'entered' not in st.session_state: st.session_state.entered=False
if not st.session_state.entered:
    cinematic()
    art(True)
    st.markdown('<div style="background:linear-gradient(120deg,#10141c,#501b29);border-radius:12px;padding:24px"><div style="font-size:28px;font-style:italic;font-weight:900">APEX <span style="color:#ff4757">/</span></div><div style="letter-spacing:3px;color:#ff6773;font-size:12px;margin-top:18px">THE STRATEGY STARTS HERE</div><h2>EVERY LAP. EVERY DECISION.</h2><p>Predict the possibilities before the race unfolds.</p></div>',unsafe_allow_html=True)
    st.subheader('Your seat on the pit wall')
    st.write('Explore a race, learn the rules, and compare tire decisions with a machine-learning strategy optimizer.')
    st.caption('Offline historical-context simulations · not a live feed or a validated future-race forecast.')
    if st.button('Enter race control →',type='primary'): st.session_state.entered=True; st.rerun()
    st.stop()
page=st.sidebar.radio('APEX / Navigation',['Race Control','Strategy Playground','F1 Academy','Behind the Model'])
if st.sidebar.button('Return to starting grid'): st.session_state.entered=False; st.rerun()
if page=='F1 Academy': academy(); st.stop()
if page=='Behind the Model':
    st.title('Behind the model'); st.write('Historical F1 observations → engineered features → lap-time model → supported pace surface → strategy enumeration.')
    st.write('The model uses historical driver and team context, weather and tire features. It predicts absolute lap duration. Strategy rankings minimize predicted remaining time, not finishing position.')
    for name in ['08e/refined_metrics.csv','strategy/historical_race_metrics.csv']:
        p=ROOT/'reports'/name
        if p.exists(): st.subheader(name); st.dataframe(pd.read_csv(p),use_container_width=True)
    st.warning('Training-context simulations are not independent validation. Future seasons, traffic, safety cars, wet races and live timing are not supported.'); st.stop()
try:
    bundle,data=inputs()
    circuits=sorted(data.circuit_short_name.unique()); circuit=st.sidebar.selectbox('Race context · 2025',circuits)
    ctx=data[data.circuit_short_name==circuit]; drivers=sorted(ctx.driver_number.unique())
    driver=st.sidebar.selectbox('Driver',drivers,format_func=lambda d:f'#{d} · {ctx.loc[ctx.driver_number==d,"team_name"].iloc[0]}')
    observed=int(ctx.race_lap.max()); n=st.sidebar.number_input('Simulated laps',3,100,observed,key=f'n_{circuit}')
    st.sidebar.caption('Observed horizon, not verified official distance.')
    surface,scenario=surface_for(circuit,driver,n)
except Exception as e: st.error(f'Could not load race: {e}'); st.stop()
st.title(f'{circuit} / #{driver}')
st.caption('2025 historical context · hypothetical dry, green-flag race · not live')
mode=st.radio('Experience',['Beginner','Expert'],horizontal=True)
if page=='Race Control':
    completed=0; compound=None; age=0; used=[]
    st.write('Explore a full simulated race before the start. The optimizer chooses the starting tire and pit windows.')
else:
    completed=st.slider('How many laps have been completed?',0,n-1,min(n-1,n//2),key=f'lap_{circuit}_{n}')
    st.progress(completed/n,text=f'{completed} of {n} simulated laps completed')
    compound=st.selectbox('Current tires',list(COLORS),index=2,disabled=not completed)
    age=st.number_input('Laps on these tires',1,max(1,completed),max(1,completed),key=f'age_{circuit}_{n}_{completed}',disabled=not completed)
    used=st.multiselect('Other tire types already used',[c for c in COLORS if c!=compound],disabled=not completed)
    used=list(set(used+[compound])) if completed else []
    if not completed: compound=None; age=0
    if mode=='Beginner' and completed: st.info('Tires lose or change grip as they age. The optimizer compares staying out against changing tires. In this dry simulation, two different compounds must be used.')
a,b,c=st.columns(3)
a.metric('Scenario lap',f'{completed}/{n}'); b.metric('Current tires',compound or 'Not started'); c.metric('Track condition','Dry')
circuit_activity(completed,n)
with st.expander('Strategy assumptions',expanded=mode=='Expert'):
    stops=st.slider('Maximum remaining pit stops',0,2,2,help='The optimizer may choose fewer stops.')
    loss=st.number_input('Time lost per pit stop (seconds)',0.,60.,22.,help='Illustrative total pit-lane time loss, not just tire change time.')
    st.caption('Only compound/age pairs with local training support are eligible. Minimum new stint: 3 laps (model constraint, not a racing rule).')
scenario=dict(scenario,pit_loss=loss)
if st.button('Find the fastest supported strategy',type='primary'):
    try:
        with st.spinner('Comparing pit windows and tire choices…'): rank(surface,scenario,completed,compound,age,tuple(sorted(used)),stops)
        st.session_state['evaluated']=(circuit,driver,n,completed,compound,age,tuple(sorted(used)),stops,loss)
    except Exception as e: st.error(str(e))
key=(circuit,driver,n,completed,compound,age,tuple(sorted(used)),stops,loss)
if st.session_state.get('evaluated')==key:
    result=rank(surface,scenario,completed,compound,age,tuple(sorted(used)),stops)
    if result.empty: st.warning('No supported strategy for this state. Try another tire, earlier race lap or a larger stop budget.')
    else:
        best=result.iloc[0]; pits=json.loads(best.pits); cs=json.loads(best.compounds)
        a,b,c=st.columns(3); a.metric('Predicted remaining time',timefmt(best.remaining_seconds)); b.metric('Pit stops',int(best.stops)); c.metric('Next stop',f'After lap {pits[0]}' if pits else 'Stay out')
        st.subheader('Recommended plan'); st.write(' → '.join(cs)); timeline(result.head(1),completed,n)
        st.subheader('Compare strategies by stop count')
        alternatives=result.groupby('stops',sort=True).head(1).sort_values('remaining_seconds'); timeline(alternatives,completed,n)
        table=alternatives.copy(); table['extra_seconds']=table.remaining_seconds-best.remaining_seconds; st.dataframe(table,hide_index=True,use_container_width=True)
        st.caption('Lower predicted time is better. Extra stops trade pit loss for predicted pace gains.')
        st.subheader('Challenge the optimizer')
        choices=result.head(100).reset_index(drop=True)
        pick=st.selectbox('Choose a supported alternative',list(choices.index),format_func=lambda i:f"{' → '.join(json.loads(choices.iloc[i].compounds))} | pit after {choices.iloc[i].pits}")
        chosen=choices.iloc[pick]; st.metric('Your predicted time',timefmt(chosen.remaining_seconds),f'+{chosen.remaining_seconds-best.remaining_seconds:.2f}s vs best',delta_color='inverse')
        st.caption('Choose among the top 100 feasible plans, not an arbitrary custom strategy.')
        with st.expander('Uncertainty: what if pace or pit loss changes?'):
            ranked=result.head(30).copy(); rng=np.random.default_rng(42); shocks=rng.normal(0,.25,(5000,3)); pit=rng.normal(0,2,5000); counts=[]
            for r in ranked.itertuples():
                lengths=np.diff([completed]+[p for p in json.loads(r.pits) if p>completed]+[n]); compounds=json.loads(r.compounds)
                counts.append([sum(l for l,c in zip(lengths,compounds) if c==t) for t in COLORS])
            times=ranked.remaining_seconds.to_numpy()[None,:]+shocks@np.array(counts).T+pit[:,None]*ranked.stops.to_numpy()[None,:]; regret=times-times.min(axis=1,keepdims=True)
            ranked['mean_extra_seconds']=regret.mean(axis=0); ranked['p95_extra_seconds']=np.quantile(regret,.95,axis=0); st.dataframe(ranked.sort_values('mean_extra_seconds').head(10),hide_index=True,use_container_width=True)
            st.caption('Illustrative 5,000 trials; shared compound shocks SD 0.25 s/lap and pit-loss shocks SD 2 s/stop. Top 30 plans only; not calibrated probabilities.')
with st.expander('Explore predicted tire pace'):
    start=st.selectbox('Stint begins on lap',sorted(surface.start.unique()))
    d=surface[(surface.start==start)&surface.supported.astype(str).str.lower().isin(['true','1'])]
    st.altair_chart(alt.Chart(d).mark_line(point=True).encode(x=alt.X('tyre_age:Q',title='Tire age (laps)'),y=alt.Y('pace:Q',title='Predicted lap time (s)',scale=alt.Scale(zero=False)),color=alt.Color('compound:N',scale=alt.Scale(domain=list(COLORS),range=list(COLORS.values()))),tooltip=['compound','tyre_age','pace']),use_container_width=True)
    st.caption('Includes race-lap effects; not an isolated measurement of tire wear.')
