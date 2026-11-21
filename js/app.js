(function(){
"use strict";
/* ---------- shared modules ---------- */
const S=window.PWStorage;
const {esc,todayD,iso,addD,dstr,fmt,fmtL,tm,TODAY}=window.PWUtils;
const $=(s,r)=>(r||document).querySelector(s);
const root=$('#root');
/* ---------- icons ---------- */
const IC={dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.6c2.4.2 4 1.7 4.5 4.4"/>',
cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
plan:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4h6v3H9zM8.5 12h7M8.5 16h5"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
out:'<path d="M14 4h4.5A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5H14M10 16l-4-4 4-4M6 12h10"/>',
chat:'<path d="M4 5.5A1.5 1.5 0 015.5 4h13A1.5 1.5 0 0120 5.5v9a1.5 1.5 0 01-1.5 1.5H10l-4.5 4V16A1.5 1.5 0 014 14.5z"/>',
shield:'<path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
trend:'<path d="M3.5 17l5-5 4 4 7-8"/><path d="M15 8h4.5v4.5"/>',back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0013.5 4h-7A2.5 2.5 0 004 6.5v7A2.5 2.5 0 006.5 16H8"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;
/* ---------- accounts ---------- */
async function hashPw(pw){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('pw1:'+pw));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return 'plain:'+btoa(unescape(encodeURIComponent(pw)))}}
const users=()=>S.get('pw_users')||[];
const saveUsers=u=>S.set('pw_users',u);
const sessionId=()=>S.get('pw_session');
const curUser=()=>users().find(u=>u.id===sessionId())||null;
let DATA=null;
const dataKey=id=>'pw_data_'+id;
function loadData(){const u=curUser();DATA=u?(S.get(dataKey(u.id))||seed()):null;if(u&&!S.get(dataKey(u.id)))save()}
function save(){const u=curUser();if(u&&DATA)S.set(dataKey(u.id),DATA)}
/* ---------- sample data ---------- */
function mkSessions(p,days,pain,rom,mmt,notes,plans){return days.map((d,i)=>({n:i+1,date:dstr(-d),pain:pain[i],rom:rom[i],mmt:mmt[i],tests:i%2?['Palpation']:['SLR negative'],goal:Math.max(0,Math.min(100,Math.round((rom[i]-rom[0])/(p.romTarget-rom[0])*100))),
 s:`Reports pain ${pain[i]}/10 on movement. ${notes[i]}`,o:`${p.romLabel} ${rom[i]}° (target ${p.romTarget}°). Strength ${mmt[i]}/5.`,a:i===days.length-1?((rom[i]-rom[0]>=(p.romTarget-rom[0])*.3)?'Improving steadily; continue current programme.':'Little change so far; review the approach.'):'Early recovery, monitor response.',p:plans[Math.min(i,plans.length-1)]}))}
function seed(){
 const P=[
 {id:'p1',name:'Ayesha Khan',age:34,sex:'Female',phone:'0300-0000001',complaint:'Lower back pain',onset:'12 Aug',romLabel:'Lumbar flexion',romTarget:90,days:[35,28,21,14,7],pain:[8,7,5,4,3],rom:[40,46,52,57,62],mmt:[3,3,4,4,4],notes:['Desk worker, left-sided.','Sleeping better.','Sitting 30 min possible.','Walks daily.','Sitting 45 min near pain-free.'],plans:['Education and gentle mobility.','Core stability started.','Core stability.','Progress loading.','Add loaded core work.'],next:{date:dstr(3),time:'17:00',checklist:[['Re-test lumbar ROM',1],['Progress to loaded core work',1],['Review home exercise compliance',0],['Update goals if pain below 2/10',0]],confirmed:false},ex:[['Bird-dog',3,10,'Daily'],['Glute bridge',3,12,'Daily'],['Cat-camel stretch',2,8,'Twice daily']],prec:'Stop if pain goes above 5/10 or if leg numbness appears.'},
 {id:'p2',name:'Bilal Ahmed',age:27,sex:'Male',phone:'0300-0000002',complaint:'Right knee sprain',onset:'20 Sep',romLabel:'Knee flexion',romTarget:135,days:[21,14,7],pain:[7,5,4],rom:[85,100,112],mmt:[3,4,4],notes:['Swelling after football.','Swelling reduced.','Walking without a limp.'],plans:['RICE and range of motion.','Quad activation.','Closed-chain strengthening.'],next:{date:dstr(1),time:'16:30',checklist:[['Measure knee flexion',0],['Check swelling',0]],confirmed:true},ex:[['Quad sets',3,10,'Daily'],['Heel slides',3,10,'Daily']],prec:'Avoid twisting on a planted foot.'},
 {id:'p3',name:'Sana Memon',age:45,sex:'Female',phone:'0300-0000003',complaint:'Frozen shoulder (left)',onset:'May',romLabel:'Shoulder abduction',romTarget:160,days:[56,49,42,35,28,21,14,7],pain:[8,8,7,7,6,6,5,5],rom:[70,72,76,80,86,90,95,98],mmt:[3,3,3,4,4,4,4,4],notes:['Night pain.','Night pain.','Less stiffness.','Combing hair easier.','Reaching shelf difficult.','Improving.','Improving.','Dressing easier.'],plans:['Pain relief and gentle mobility.','Mobility.','Stretching.','Stretching and strength.','Strengthening.','Strengthening.','Strengthening.','Overhead function.'],next:{date:dstr(5),time:'11:00',checklist:[['Re-test abduction',0],['Review pendulum technique',0]],confirmed:false},ex:[['Pendulum swings',3,15,'Daily'],['Wall slides',3,10,'Daily']],prec:'Stretch to tension, not sharp pain.'},
 {id:'p4',name:'Imran Shaikh',age:52,sex:'Male',phone:'0300-0000004',complaint:'Neck pain',onset:'Sep',romLabel:'Cervical rotation',romTarget:80,days:[24,17,10],pain:[6,6,6],rom:[48,50,50],mmt:[4,4,4],notes:['Long drives.','No change.','Pain unchanged; posture review needed.'],plans:['Posture education.','Mobility.','Review approach.'],next:null,ex:[['Chin tucks',3,10,'Twice daily'],['Neck rotations',2,10,'Twice daily']],prec:'Avoid prolonged phone use looking down.'},
 {id:'p5',name:'Farah Naz',age:61,sex:'Female',phone:'0300-0000005',complaint:'Knee osteoarthritis',onset:'2023',romLabel:'Knee flexion',romTarget:135,days:[30,21,14,7],pain:[6,5,5,4],rom:[95,98,102,104],mmt:[3,3,4,4],notes:['Stairs painful.','Stairs painful.','Walking 15 min.','Walking 20 min.'],plans:['Education and activity pacing.','Strength.','Strength.','Balance work.'],next:{date:dstr(8),time:'12:00',checklist:[['Re-test knee flexion',0],['Check stair climbing',0]],confirmed:false},ex:[['Straight leg raise',3,10,'Daily'],['Calf raises',2,12,'Daily']],prec:'Rest if the knee swells.'},
 {id:'p6',name:'Hamza Ali',age:19,sex:'Male',phone:'0300-0000006',complaint:'Ankle sprain',onset:'Aug',romLabel:'Ankle dorsiflexion',romTarget:20,days:[40,33,26,19],pain:[6,3,1,0],rom:[8,13,18,20],mmt:[3,4,5,5],notes:['Cannot bear weight.','Walking.','Jogging.','Back to sport.'],plans:['Protect and mobilise.','Strengthen.','Return to run.','Discharge.'],next:null,status:'resolved',ex:[['Ankle alphabet',2,10,'Daily']],prec:'Tape ankle for the first matches back.'}];
 const patients=P.map(x=>{const p={id:x.id,name:x.name,age:x.age,sex:x.sex,phone:x.phone,complaint:x.complaint,onset:x.onset,romLabel:x.romLabel,romTarget:x.romTarget,status:x.status||'active',sample:true,
  plan:{exercises:x.ex.map(e=>({name:e[0],sets:e[1],reps:e[2],freq:e[3]})),precautions:x.prec,sentOn:null},
  next:x.next?{date:x.next.date,time:x.next.time,checklist:x.next.checklist.map(c=>({t:c[0],done:!!c[1]})),confirmed:x.next.confirmed}:null};
  p.sessions=mkSessions(p,x.days,x.pain,x.rom,x.mmt,x.notes,x.plans);return p});
 return {patients};
}

function suggest(pid){
 const act=DATA.patients.filter(p=>p.status==='active');
 const head=pid?'<h3>Suggested starting plans</h3>':`<div class="row wrap" style="margin-bottom:6px"><h3 style="margin:0">Suggested starting plans</h3><span class="sp"></span><label class="f" style="min-width:220px"><span class="sr">Apply to patient</span><select class="inp" id="applyto" aria-label="Apply to patient">${act.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label></div>`;
 return `<div class="panel" style="margin-top:16px">${head}<p class="mute" style="margin:0 0 14px">Starting points for you to review and adjust to each patient's findings. Illustrations are schematic.</p><div class="grid g2">${Object.keys(PLANS).map(k=>{const pl=PLANS[k];return `<div class="panel" style="background:var(--bg)"><b style="font-size:16px">${esc(pl.title)}</b><div class="mute" style="font-size:13px;margin-bottom:12px">${esc(pl.who)}</div><div class="thumbs">${pl.ex.map(e=>`<div>${fig1(e[0])}<b>${esc(e[0])}</b><span class="mute">${e[1]} × ${e[2]} · ${esc(e[3].toLowerCase())}</span></div>`).join('')}</div><button class="btn soft sm" data-act="useplan" data-k="${k}" data-p="${pid||''}">Use this plan</button></div>`}).join('')}</div></div>`}
function library(){return `<div class="panel" style="margin-top:16px"><h3>Exercise library</h3><div class="grid g3">${LIB.map(n=>{const E=EXV[n];return `<div class="panel" style="background:var(--bg);padding:12px">${exFig(n)}<b style="display:block;margin-top:10px">${esc(n)}</b><span class="pill grey" style="margin:4px 0">${esc(E.area)}</span><div class="mute" style="font-size:13px">${esc(E.cue)}</div></div>`}).join('')}</div></div>`}

/* ---------- SOAP evaluation (rule-based, supports clinical judgement) ---------- */
function evaluate(p,idx){
 const S=p.sessions,x=S[idx],f=S[0],pr=idx>0?S[idx-1]:null,name=p.name.split(' ')[0];
 const painDrop=f.pain-x.pain,painPct=f.pain?Math.round(painDrop/f.pain*100):0;
 const romPct=Math.round(x.rom/p.romTarget*100),gap=p.romTarget-f.rom,gain=gap>0?Math.round((x.rom-f.rom)/gap*100):100;
 const mm=x.mmt-f.mmt,stalled=!!pr&&idx>=2&&x.pain>=pr.pain&&x.rom<=pr.rom+2;
 let verdict,tone,summary;
 if(idx===0){verdict='Baseline recorded';tone='grey';summary=`${name}'s first session sets the baseline: pain ${x.pain}/10, ${p.romLabel.toLowerCase()} ${x.rom}° (${romPct}% of the ${p.romTarget}° target), strength ${x.mmt}/5.`}
 else if(x.pain<=1&&romPct>=95&&x.mmt>=4){verdict='Ready for discharge review';tone='good';summary=`${name} is nearly symptom-free with ${p.romLabel.toLowerCase()} at ${romPct}% of target. Consider discharge with a maintenance plan.`}
 else if(stalled){verdict='Plateau: review approach';tone='crit';summary=`Pain and range of motion have not moved since the last visit (pain ${x.pain}/10, ${x.rom}°). The current approach may need to change.`}
 else if(painPct>=30||gain>=30){verdict='Improving';tone='good';summary=`Pain is down ${Math.max(0,painPct)}% (${f.pain}→${x.pain}/10) and ${p.romLabel.toLowerCase()} has recovered ${Math.max(0,gain)}% of the gap to target after ${idx+1} sessions.`}
 else{verdict='Slow progress';tone='warn';summary=`Change so far is small: pain ${f.pain}→${x.pain}/10 and ${p.romLabel.toLowerCase()} ${f.rom}→${x.rom}°. Check compliance and dosage.`}
 const rows={
  S:{tone:idx===0?'grey':painDrop>=2?'good':painDrop>0?'warn':'crit',tag:idx===0?'Baseline':painDrop>=2?'Improving':painDrop>0?'Slight change':'No change',text:`Pain ${f.pain}→${x.pain}/10 (${painPct>0?'−':painPct<0?'+':''}${Math.abs(painPct)}%)`},
  O:{tone:romPct>=85?'good':romPct>=65?'warn':'crit',tag:romPct>=85?'Near target':romPct>=65?'Partial':'Limited',text:`${p.romLabel} ${x.rom}° · ${romPct}% of target · Strength ${x.mmt}/5 (${mm>=0?'+':''}${mm})`},
  A:{tone:x.goal>=60?'good':x.goal>=30?'warn':'crit',tag:x.goal>=60?'On track':x.goal>=30?'Partly there':'Early',text:`Goal progress ${x.goal}%`},
  P:{tone:(p.next||p.status!=='active')&&(p.plan.sentOn||!p.plan.exercises.length&&p.status!=='active')?'good':'warn',tag:p.next?'Visit booked':p.status==='active'?'No visit booked':'Closed',text:`${p.plan.exercises.length} home exercise${p.plan.exercises.length===1?'':'s'} · next visit ${p.next?fmtL(p.next.date):'not booked'} · plan ${p.plan.sentOn?'sent':'not sent'}`}};
 const recs=[];
 if(idx===0)recs.push(`Re-test ${p.romLabel.toLowerCase()} and pain at the next visit so progress can be graphed.`);
 else if(tone==='good'&&verdict.startsWith('Ready')){recs.push('Review goals with the patient and plan discharge.');recs.push('Give a maintenance home plan.')}
 else if(stalled){recs.push('Re-check the working diagnosis and exercise technique.');recs.push('Change the loading or add a new intervention.');recs.push('Consider referral if there is no change by the next visit or red flags appear.')}
 else if(tone==='good'){recs.push('Progress loading as tolerated.');recs.push(`Re-test ${p.romLabel.toLowerCase()} at the next visit.`)}
 else{recs.push('Review home exercise compliance with the patient.');recs.push('Consider adjusting sets, reps or the exercise choice.')}
 if(x.pain>=7)recs.unshift('Pain is high. Screen for red flags before progressing.');
 if(p.status==='active'&&!p.next)recs.push('Book the next visit.');
 if(!p.plan.exercises.length)recs.push('Add home exercises to the plan.');else if(!p.plan.sentOn)recs.push('Send the home plan to the patient on WhatsApp.');
 return {verdict,tone,summary,rows,recs}}
function soapPage(p){
 const S=p.sessions;
 if(!S.length)return `<div class="panel"><div class="empty">No sessions yet. Record the first session to get a SOAP evaluation.<br><button class="btn" style="margin-top:12px" data-act="newsession" data-v="${p.id}">${ic('plus')}New session</button></div></div>`;
 const idx=UI.soapSel==null||UI.soapSel>=S.length?S.length-1:UI.soapSel,x=S[idx],E=evaluate(p,idx);
 const cards=[['S','Subjective','var(--s)',x.s],['O','Objective','var(--o)',x.o],['A','Assessment','var(--a)',x.a],['P','Plan','var(--p)',x.p]];
 return `<div class="row wrap" style="margin-bottom:14px"><div class="chips" role="tablist" aria-label="Choose a session">${S.map((y,i)=>`<button class="chip ${i===idx?'on':''}" data-act="soapsel" data-v="${i}" role="tab">Session ${y.n}</button>`).join('')}</div><span class="sp"></span><span class="mute" style="font-size:13px">${esc(fmtL(x.date))}${idx===S.length-1?' · latest':''}</span></div>
 <div class="panel" style="margin-bottom:16px"><div class="row wrap" style="margin-bottom:10px"><h3 style="margin:0">Evaluation</h3><span class="pill ${E.tone}" style="font-size:13px;padding:4px 12px">${esc(E.verdict)}</span></div><p style="font-size:16px;max-width:78ch">${esc(E.summary)}</p></div>
 <div class="grid g2">${cards.map(c=>{const r=E.rows[c[0]];return `<div class="panel" style="border-top:6px solid ${c[2]}"><div class="row" style="margin-bottom:10px"><span style="width:30px;height:30px;border-radius:50%;background:${c[2]};color:#fff;display:grid;place-items:center;font-weight:800">${c[0]}</span><b style="font-size:16px">${c[1]}</b><span class="sp"></span><span class="pill ${r.tone}">${esc(r.tag)}</span></div><p style="margin-bottom:12px">${esc(c[3]||'Not recorded.')}</p><div class="sheet" style="padding:10px 12px;font-size:13.5px"><span class="mute" style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase">${c[0]==='P'?'Right now':'Evaluation'}</span>${esc(r.text)}</div></div>`}).join('')}</div>
 <div class="panel" style="margin-top:16px"><h3>Suggested next steps</h3><div class="list">${E.recs.map(t=>`<div class="li"><span class="pill">${ic('check')}</span><div class="tx" style="white-space:normal"><b style="white-space:normal;font-weight:600">${esc(t)}</b></div></div>`).join('')}</div>
 <div class="row wrap" style="margin-top:14px"><button class="btn soft sm" data-act="ptab" data-v="progress">See progress graphs</button><button class="btn soft sm" data-act="ptab" data-v="plan">Open home plan</button><button class="btn sm" data-act="newsession" data-v="${p.id}">${ic('plus')}New session</button></div>
 <p class="mute" style="font-size:12.5px;margin-top:12px">Rule-based evaluation from the recorded pain, range of motion, strength and goal scores. It supports your clinical judgement and does not replace it.</p></div>`}
/* ---------- helpers ---------- */
const initials=n=>n.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const getP=id=>DATA.patients.find(p=>p.id===id);
const last=p=>p.sessions[p.sessions.length-1];
const activeCount=()=>DATA.patients.filter(p=>p.status==='active').length;
const FREE_LIMIT=10;
const needsAttention=p=>{if(p.status!=='active')return null;const s=p.sessions;if(s.length>=2&&s[s.length-1].pain>=s[s.length-2].pain)return 'Pain not improving';if(!p.next)return 'No next visit booked';if(p.next.date<TODAY())return 'Visit overdue';return null};
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,2600)}
/* ---------- chart module ---------- */
const {lineChart,barChart,spark}=window.PWCharts;
const {LIB,EXV,PLANS,fig1,exFig}=window.PWExercises;
/* ---------- state ---------- */
const UI={ptab:'timeline',metric:'pain',pfilter:'active',q:'',modal:null,confirm:null,errors:{}};
let DRAFT=null,DRAFT_FOR=null;
const route=()=>(location.hash||'').replace(/^#/,'')||'home';
const base=r=>r.split('-')[0];
const PRIV=['dashboard','patients','patient','session','schedule','plans','account'];
/* ---------- views: marketing ---------- */
function logo(){return `<a class="logo" href="#home" aria-label="Physiowell home"><i>P</i>Physiowell</a>`}
function soapTabs(on){return `<div class="soap" role="tablist" aria-label="SOAP sections">${[['S','sbg','Subjective'],['O','obg','Objective'],['A','abg','Assessment'],['P','pbg','Plan']].map(t=>`<button type="button" role="tab" class="${t[1]}${t[0]===on?' on':''}" data-act="demosoap" data-v="${t[0]}" aria-selected="${t[0]===on}" aria-label="${t[2]}">${t[0]}</button>`).join('')}</div>`}
function soapBody(k,kind){
 if(kind==='card')return {S:'<b style="color:var(--s)">Subjective.</b> What the patient reports: pain, changes since last visit, function.',O:'<b style="color:var(--o)">Objective.</b> What you found: range of motion, strength, special tests.',A:'<b style="color:var(--a)">Assessment.</b> Your interpretation and progress toward the goal.',P:'<b style="color:var(--p)">Plan.</b> Treatment today, home exercises and the next visit.'}[k];
 if(k==='S')return `<div class="mute" style="font-size:11.5px;margin-bottom:6px">Pain on movement (VAS)</div><div class="row" style="margin-bottom:6px"><b class="num" style="font-size:26px">3</b><span class="mute">/ 10 · was 8 at start</span></div><div class="meter" style="margin-bottom:12px"><i style="width:30%"></i></div><div class="sheet" style="font-size:12px;padding:10px">“Sitting 45 minutes is near pain-free. Slept better this week.”</div>`;
 if(k==='A')return `<div class="sheet" style="font-size:12.5px;padding:10px;margin-bottom:12px">Mechanical low back pain, improving steadily. Flexion regained; continue the current programme.</div><div class="row" style="font-size:12.5px"><span>Goal progress</span><span class="sp"></span><b class="num">70%</b></div><div class="meter"><i style="width:70%"></i></div><div class="row wrap" style="margin-top:12px"><span class="pill good">Improving</span><span class="pill grey">Case: active</span></div>`;
 if(k==='P')return `<div class="sheet" style="font-size:12.5px;padding:10px;margin-bottom:10px">Add loaded core work. Soft-tissue release today.</div><div class="chips" style="margin-bottom:10px"><span class="chip on" style="padding:3px 9px;font-size:12px">Bird-dog</span><span class="chip on" style="padding:3px 9px;font-size:12px">Glute bridge</span><span class="chip" style="padding:3px 9px;font-size:12px">Cat-camel</span></div><span class="pill">Next visit Thu 5:00 PM</span>`;
 return `${[['Lumbar flexion','62 / 90°',69],['Extension','22 / 30°',73],['Strength (MMT)','4 / 5',80],['Pain (VAS)','3 / 10',30]].map(r=>`<div style="margin-bottom:12px"><div class="row" style="font-size:12.5px"><span>${r[0]}</span><span class="sp"></span><b class="num">${r[1]}</b></div><div class="meter"><i style="width:${r[2]}%"></i></div></div>`).join('')}<span class="pill good">SLR negative</span>`}
function phone(cls,inner,tab){
 const sb='<div class="sb"><span>9:41</span><span class="sbi"><svg viewBox="0 0 18 11" aria-hidden="true"><rect x="0" y="7" width="3" height="4" rx=".8"/><rect x="5" y="5" width="3" height="6" rx=".8"/><rect x="10" y="2.5" width="3" height="8.5" rx=".8"/><rect x="15" y="0" width="3" height="11" rx=".8"/></svg><svg viewBox="0 0 16 11" aria-hidden="true"><path d="M8 10.5l1.9-2.1a2.7 2.7 0 00-3.8 0zM3.7 6.1l1.3 1.4a4.8 4.8 0 016 0l1.3-1.4a6.7 6.7 0 00-8.6 0zM1 3.2l1.3 1.4a8.7 8.7 0 0111.4 0L15 3.2a10.7 10.7 0 00-14 0z"/></svg><svg viewBox="0 0 27 12" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="3.3" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="17" height="8" rx="2"/><rect x="24" y="4" width="2" height="4" rx="1" opacity=".45"/></svg></span></div>';
 return `<div class="phone ${cls}"><i class="pb a"></i><i class="pb v1"></i><i class="pb v2"></i><i class="pb pw"></i><i class="pb cc"></i><div class="bz"><div class="di"></div><div class="scr">${sb}${inner}<div class="pnav">${['users','cal','plan','user'].map((n,i)=>`<span class="${i===tab?'on':''}">${ic(n)}</span>`).join('')}</div><div class="hi"></div></div></div></div>`}
function phones(){
 const L=`<div class="row"><div class="avatar" style="width:34px;height:34px;font-size:12px">AK</div><div><b>Ayesha Khan</b><div class="mute" style="font-size:11.5px">34 y, F · 5 sessions</div></div></div><div data-soapdemo="phone"><div style="margin:14px 0">${soapTabs('O')}</div><div class="soap-body" style="min-height:196px">${soapBody('O','phone')}</div></div>`;
 const C=`<b style="font-size:15px">Progress</b><div class="mute" style="font-size:11.5px;margin-bottom:8px">Lower back pain · pain (VAS)</div>${lineChart({vals:[8,7,5,4,3],labels:['Session 1','Session 2','Session 3','Session 4','Session 5'],short:['S1','S2','S3','S4','S5'],min:0,max:10,ticks:[0,5,10],unit:'/10',name:'Pain'})}<div class="row wrap" style="margin-top:10px"><span class="pill good">8 → 3</span><span class="pill grey">Next: Thu 5:00 PM</span></div>`;
 const R=`<b style="font-size:15px">Home plan</b><div class="mute" style="font-size:11.5px;margin-bottom:6px">Ayesha Khan</div>${[['Bird-dog','3 × 10 · daily'],['Glute bridge','3 × 12 · daily'],['Cat-camel stretch','2 × 8 · twice daily']].map(e=>`<div class="li" style="padding:7px 0"><div style="width:54px;flex:none">${fig1(e[0])}</div><div class="tx"><b style="font-size:13px">${e[0]}</b><span style="font-size:11.5px">${e[1]}</span></div></div>`).join('')}<div class="sheet" style="font-size:11.5px;margin:10px 0;padding:10px">Stop if pain goes above 5/10 or if leg numbness appears.</div><div class="btn sm" style="width:100%">${ic('chat')}Send on WhatsApp</div>`;
 return `<div class="phones">${phone('side',L,0)}${phone('mid',C,0)}${phone('side',R,2)}</div>`}
function viewHome(){
 const u=curUser();
 return `<header class="nav"><div class="in">${logo()}<nav class="links" aria-label="Sections"><a href="#how">How it works</a><a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#about">About</a><a href="#faq">FAQ</a></nav><div class="row" style="justify-self:end">${u?`<a class="btn" href="#dashboard">Open app ${ic('arrow')}</a>`:`<a class="btn quiet sm" href="#login">Log in</a><a class="btn sm" href="#signup">Start free</a>`}</div></div></header>
 <section class="hero"><div class="in">
  <div class="eyebrow">For independent physiotherapists in Hyderabad</div>
  <h1>Patient records that keep up with <em>your clinic</em>.</h1>
  <p class="lead">One place for SOAP notes, progress graphs and home exercise plans you can send on WhatsApp. Find a patient's history in seconds, not in a stack of registers.</p>
  <div class="cta"><a class="btn lg" href="${u?'#dashboard':'#signup'}">${u?'Open your clinic':'Start free'} ${ic('arrow')}</a><button class="btn lg ghost" data-act="demo">Try the demo clinic</button></div>
  <p class="note">Free for up to 10 active patients. Pilot prototype: sample data, stored only in your browser.</p>
  ${phones()}</div></section>
 <section class="band alt" id="problem"><div class="in"><div class="eyebrow">The problem</div><h2>Most clinics still run on paper.</h2>
  <p class="sub">We asked clinicians how they keep records today. Nobody was fully digital, and most lose time finding what they wrote last month.</p>
  <div class="facts"><div class="fact"><b>9 of 9</b><span>keep records on paper, alone or alongside a digital system</span></div><div class="fact"><b>8 of 9</b><span>have struggled to find a patient's previous records</span></div><div class="fact"><b>8 of 9</b><span>want graphs of pain, range of motion and strength</span></div></div>
  <p class="src">Source: Physiowell clinician survey, 9 respondents (8 physiotherapists, 1 nurse). A small sample, so read it as direction, not proof.</p></div></section>
 <section class="band" id="how"><div class="in"><div class="eyebrow">How it works</div><h2>Record, track, send.</h2>
  <div class="steps"><div class="step"><b>STEP 1</b><h3>Record the session</h3><p>Guided Subjective, Objective, Assessment and Plan fields with pain, range of motion and strength built in. You stay in control of every note.</p></div>
  <div class="step"><b>STEP 2</b><h3>See the recovery</h3><p>Every visit adds a point to the patient's graph, so progress, or lack of it, is obvious before the next session starts.</p></div>
  <div class="step"><b>STEP 3</b><h3>Send the home plan</h3><p>Pick exercises, set reps and precautions, and share the plan with the patient on WhatsApp in one tap.</p></div></div></div></section>
 <section class="band alt" id="features"><div class="in"><div class="eyebrow">What's inside</div><h2>Built around the physiotherapy workflow.</h2>
  <div class="feat">
   <div class="fcard"><div class="vis" data-soapdemo="card" style="height:auto;min-height:84px;flex-direction:column;align-items:stretch;justify-content:center;padding:12px 14px;gap:10px">${soapTabs('S')}<div class="soap-body" style="font-size:13.5px">${soapBody('S','card')}</div></div><h3>Guided SOAP notes</h3><p>Prompts and sliders for the findings you record every visit, instead of a blank page.</p></div>
   <div class="fcard"><div class="vis">${spark([8,7,5,4,3],'var(--brand)').replace('width="84" height="26"','width="160" height="56"')}<span class="mute" style="font-size:13px">8 → 3</span></div><h3>Progress graphs</h3><p>Pain, range of motion and strength across visits, with a target line for the goal.</p></div>
   <div class="fcard"><div class="vis"><span class="pill good">${'Bird-dog 3×10'}</span><span class="pill">Glute bridge 3×12</span></div><h3>WhatsApp-ready home plans</h3><p>Sets, reps, frequency and precautions in a message patients already know how to open.</p></div>
   <div class="fcard"><div class="vis"><span class="pill grey">Re-test flexion</span><span class="pill grey">Review exercises</span></div><h3>Next-session checklist</h3><p>Decide what to re-test before the patient leaves, and see it when they return.</p></div>
  </div></div></section>
 <section class="band" id="pricing"><div class="in"><div class="eyebrow">Pricing</div><h2>Start free. Pay when it earns its place.</h2><p class="sub">Pilot prices for clinics in Hyderabad. We are still testing what clinics are willing to pay, so these may change.</p>
  <div class="plans"><div class="plan"><b>Free</b><div class="price">PKR 0</div><ul><li>${ic('check')}Up to 10 active patients</li><li>${ic('check')}Guided SOAP notes</li><li>${ic('check')}Patient timeline</li></ul><a class="btn ghost" href="#signup">Start free</a></div>
  <div class="plan hot"><b>Premium</b><div class="price">PKR 3,000 <small>/ month</small></div><ul><li>${ic('check')}Unlimited patients</li><li>${ic('check')}Progress graphs for pain, range of motion, strength</li><li>${ic('check')}Home plans sent on WhatsApp</li><li>${ic('check')}Next-session checklist</li></ul><a class="btn" href="#signup">Start free, upgrade later</a></div></div></div></section>
 <section class="band alt" id="about"><div class="in"><div class="eyebrow">About us</div><h2>Built by students who asked clinicians first.</h2>
  <p class="sub">Physiowell started as an entrepreneurship project at Sukkur IBA University. Before writing any code we surveyed practising clinicians, and what we heard shaped the product: guided SOAP notes, progress graphs, home plans on WhatsApp, and no AI writing your records.</p>
  <div class="team">${[['Ameer Hamza','AH'],['Ali Hamza','AH'],['Waseem Shareef','WS']].map(([n,i])=>`<div class="tm"><span class="av">${i}</span><b>${n}</b><small>Co-founder</small></div>`).join('')}</div>
  <div class="vals"><div class="val"><b>Our mission</b><p>Make good records the easy part of running a physiotherapy clinic.</p></div><div class="val"><b>Where we start</b><p>Independent clinics in Hyderabad, Sindh, then outward from there.</p></div><div class="val"><b>How we work</b><p>Ask clinicians, build the smallest useful thing, test it in real clinics.</p></div></div>
  <p class="src">A student venture for MGT-430 Entrepreneurship, Sukkur IBA University. Pilot prototype, not yet a registered company.</p></div></section>
 <section class="band" id="faq"><div class="in" style="max-width:820px"><div class="eyebrow">Questions</div><h2>Before you try it.</h2><div style="margin-top:18px">
  <details class="q"><summary>Who is Physiowell for?</summary><p>Independent physiotherapists and small clinics with up to three staff. We start in Hyderabad and are not built for hospitals yet.</p></details>
  <details class="q"><summary>Do my patients need the app?</summary><p>No. You enter the data. Patients receive their home plan as a message on WhatsApp.</p></details>
  <details class="q"><summary>Does the app write my notes with AI?</summary><p>No. Only 1 of 9 clinicians we surveyed wanted automatic notes, so entry is guided and you decide what goes in the record.</p></details>
  <details class="q"><summary>How is patient data protected?</summary><p>This prototype keeps data in your own browser and sends nothing to a server. The full product is planned with patient consent, encryption and role-based access.</p></details>
  <details class="q"><summary>How do you check that users are real physiotherapists?</summary><p>You give your registration number at sign-up, and a person reviews it. Automated tools may assist, but they don't approve accounts.</p></details>
 </div></div></section>
 <footer class="foot"><div class="in">${logo()}<span>Physiotherapy done well.</span><span>Prototype for MGT-430, Sukkur IBA University. All patients shown are sample data.</span></div></footer>`;
}
/* ---------- views: auth ---------- */
function authSide(t,p){return `<div class="side">${logo()}<div><h2>${t}</h2><p>${p}</p></div><span style="font-size:13px;opacity:.85">Physiotherapy done well.</span></div>`}
function viewLogin(){const e=UI.errors;
 return `<div class="auth">${authSide('Welcome back to your clinic.','Pick up where the last session ended: history, graphs and the next-visit checklist.')}
 <div class="main"><form data-form="login" novalidate><a class="logo logo-sm" href="#home"><i>P</i>Physiowell</a><h1>Log in</h1>
  <div class="demo"><b>Demo only.</b> Data stays in this browser. Use the demo clinic, or create an account with a throwaway password.</div>
  <label class="f">Email<input class="inp" id="l-email" name="email" type="email" autocomplete="username" placeholder="you@clinic.pk" value="${esc(e.v_email||'')}">${e.email?`<span class="err">${esc(e.email)}</span>`:''}</label>
  <label class="f">Password<input class="inp" id="l-pass" name="password" type="password" autocomplete="current-password">${e.password?`<span class="err">${esc(e.password)}</span>`:''}</label>
  ${e.form?`<span class="err">${esc(e.form)}</span>`:''}
  <button class="btn lg" type="submit">Log in</button><button class="btn ghost" type="button" data-act="demo">Use the demo clinic</button>
  <p class="mute" style="font-size:14px">New here? <a href="#signup">Create a free account</a></p></form></div></div>`}
function viewSignup(){const e=UI.errors,v=k=>esc(e['v_'+k]||'');
 return `<div class="auth">${authSide('Set up your clinic in two minutes.','Free for up to 10 active patients. Your registration number is reviewed by a person before your account is marked verified.')}
 <div class="main"><form data-form="signup" novalidate><a class="logo logo-sm" href="#home"><i>P</i>Physiowell</a><h1>Create your account</h1>
  <div class="demo"><b>Demo only.</b> Nothing is sent to a server. Don't use a real password.</div>
  <div class="two"><label class="f">Your name<input class="inp" id="s-name" name="name" autocomplete="name" value="${v('name')}">${e.name?`<span class="err">${esc(e.name)}</span>`:''}</label>
  <label class="f">Clinic name<input class="inp" id="s-clinic" name="clinic" value="${v('clinic')}">${e.clinic?`<span class="err">${esc(e.clinic)}</span>`:''}</label></div>
  <div class="two"><label class="f">City<select class="inp" id="s-city" name="city"><option>Hyderabad</option><option>Karachi</option><option>Other</option></select></label>
  <label class="f">Registration no.<small>PMDC / PPTA / provincial</small><input class="inp" id="s-reg" name="reg" value="${v('reg')}">${e.reg?`<span class="err">${esc(e.reg)}</span>`:''}</label></div>
  <label class="f">Email<input class="inp" id="s-email" name="email" type="email" autocomplete="username" value="${v('email')}">${e.email?`<span class="err">${esc(e.email)}</span>`:''}</label>
  <div class="two"><label class="f">Password<small>At least 8 characters</small><input class="inp" id="s-pass" name="password" type="password" autocomplete="new-password">${e.password?`<span class="err">${esc(e.password)}</span>`:''}</label>
  <label class="f">Confirm password<small>&nbsp;</small><input class="inp" id="s-pass2" name="password2" type="password" autocomplete="new-password">${e.password2?`<span class="err">${esc(e.password2)}</span>`:''}</label></div>
  <label class="f">Licence or ID photo <small>Optional. Only the file name is kept in this demo.</small><input class="inp" id="s-file" name="file" type="file" accept="image/*,.pdf"></label>
  <label class="chk"><input id="s-ok" name="ok" type="checkbox"><span>I am a practising physiotherapist and agree to the terms and privacy policy. ${e.ok?`<span class="err">${esc(e.ok)}</span>`:''}</span></label>
  <button class="btn lg" type="submit">Create account</button>
  <p class="mute" style="font-size:14px">Already registered? <a href="#login">Log in</a></p></form></div></div>`}
/* ---------- views: app ---------- */
const NAV=[['dashboard','Dashboard','dash'],['patients','Patients','users'],['schedule','Schedule','cal'],['plans','Home plans','plan'],['account','Account','user']];
function shell(active,title,body){
 const u=curUser();
 const links=NAV.map(n=>`<a class="nl ${active===n[0]?'on':''}" href="#${n[0]}">${ic(n[2])}${n[1]}</a>`).join('');
 const bn=NAV.map(n=>`<a class="${active===n[0]?'on':''}" href="#${n[0]}">${ic(n[2])}${n[1].replace('Home plans','Plans')}</a>`).join('');
 return `<div class="shell"><aside class="side-nav" aria-label="Main">${logo()}${links}<div class="who"><div class="avatar" style="width:36px;height:36px;font-size:13px">${esc(initials(u.name))}</div><div style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name)}</b><span class="mute" style="font-size:12px">${u.plan==='premium'?'Premium':'Free plan'}</span></div></div></aside>
 <div class="main"><div class="top"><div class="bar"><a class="logo logo-sm" href="#dashboard"><i>P</i></a><label class="srch"><span class="sr">Search patients</span>${ic('search')}<input class="inp" id="gsearch" data-q placeholder="Search patients" value="${esc(UI.q)}" autocomplete="off"></label><span class="sp"></span><button class="btn sm" data-act="addpatient">${ic('plus')}<span class="hide-sm">New patient</span></button></div></div>
 <main class="page" id="page">${body}</main></div></div><nav class="bnav" aria-label="Main">${bn}</nav>`;
}
function weeklySessions(){
 const out=[],labels=[];const now=todayD();const dow=(now.getDay()+6)%7;
 for(let w=5;w>=0;w--){const start=new Date(now);start.setDate(now.getDate()-dow-7*w);const end=new Date(start);end.setDate(start.getDate()+6);
  const s=iso(start),e=iso(end);let c=0;DATA.patients.forEach(p=>p.sessions.forEach(x=>{if(x.date>=s&&x.date<=e)c++}));out.push(c);labels.push('Week of '+fmt(s))}
 return {out,labels};
}
function viewDashboard(){
 const u=curUser(),P=DATA.patients,act=activeCount();
 const appts=P.filter(p=>p.next&&p.status==='active').sort((a,b)=>(a.next.date+a.next.time).localeCompare(b.next.date+b.next.time));
 const week=appts.filter(p=>p.next.date<=dstr(7));
 const att=P.map(p=>[p,needsAttention(p)]).filter(x=>x[1]);
 const ws=weeklySessions();const month=P.reduce((n,p)=>n+p.sessions.filter(s=>s.date>=dstr(-30)).length,0);
 const free=u.plan!=='premium';
 const hr=new Date().getHours();const greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
 return shell('dashboard','Dashboard',`
 <div class="head"><div><div class="mute" style="font-weight:600">${esc(fmt(TODAY(),{weekday:'long',day:'numeric',month:'long'}))}</div><h1>${greet}, ${esc(u.name.split(' ')[0])}</h1></div></div>
 ${u.verified!=='verified'?`<div class="banner info" style="margin-bottom:16px">${ic('shield')}<span><b>Verification pending.</b> A person will review your registration number. You can use everything meanwhile.</span></div>`:''}
 <div class="grid g4" style="margin-bottom:16px">
  <div class="tile"><small>Active patients</small><b class="num">${act}</b>${free?`<div class="meter" aria-label="${act} of ${FREE_LIMIT} free-plan patients"><i style="width:${Math.min(100,act/FREE_LIMIT*100)}%"></i></div><em>${act} of ${FREE_LIMIT} on the free plan</em>`:'<em>Premium: no limit</em>'}</div>
  <div class="tile"><small>Sessions in 30 days</small><b class="num">${month}</b><em>across all patients</em></div>
  <div class="tile"><small>Visits this week</small><b class="num">${week.length}</b><em>${week[0]?'Next: '+esc(week[0].name)+', '+esc(fmtL(week[0].next.date)):'None booked'}</em></div>
  <div class="tile"><small>Need attention</small><b class="num" style="color:${att.length?'var(--warn)':'var(--good)'}">${att.length}</b><em>${att.length?'See list below':'All on track'}</em></div></div>
 <div class="grid g2">
  <div class="panel"><h3>Sessions per week</h3>${barChart(ws.out,ws.labels)}</div>
  <div class="panel"><h3>Coming up</h3><div class="list">${week.length?week.slice(0,5).map(p=>`<div class="li click" data-go="patient-${p.id}"><div class="avatar" style="width:38px;height:38px;font-size:13px">${esc(initials(p.name))}</div><div class="tx"><b>${esc(p.name)}</b><span>${esc(fmtL(p.next.date))} · ${tm(p.next.time)} · Session ${p.sessions.length+1}</span></div>${p.next.confirmed?'<span class="pill good">Confirmed</span>':'<span class="pill grey">Unconfirmed</span>'}</div>`).join(''):'<div class="empty">No visits booked this week.</div>'}</div></div></div>
 <div class="panel" style="margin-top:16px"><h3>Patients who need attention</h3>${att.length?`<div class="list">${att.map(([p,why])=>`<div class="li click" data-go="patient-${p.id}"><div class="avatar" style="width:38px;height:38px;font-size:13px">${esc(initials(p.name))}</div><div class="tx"><b>${esc(p.name)}</b><span>${esc(p.complaint)}</span></div><span class="pill warn">${esc(why)}</span></div>`).join('')}</div>`:'<div class="empty">Everyone is improving and has a visit booked.</div>'}</div>`);
}
function patientRow(p){const l=last(p)||{};const att=needsAttention(p);
 return `<div class="li click" data-go="patient-${p.id}"><div class="avatar">${esc(initials(p.name))}</div><div class="tx"><b>${esc(p.name)} ${p.sample?'<span class="pill grey" style="margin-left:6px">Sample</span>':''}</b><span>${esc(p.age)} y, ${esc(p.sex)} · ${esc(p.complaint)}</span></div><span class="hide-sm">${spark(p.sessions.map(s=>s.pain),'var(--brand)')}</span><div style="text-align:right;min-width:76px"><b class="num">${l.pain!=null?l.pain+'/10':'–'}</b><span class="mute" style="font-size:12px;display:block">${p.sessions.length} session${p.sessions.length===1?'':'s'}</span></div>${p.status==='resolved'?'<span class="pill grey">Resolved</span>':att?`<span class="pill warn">${esc(att)}</span>`:'<span class="pill">Active</span>'}</div>`}
function viewPatients(){
 const q=UI.q.trim().toLowerCase();
 let L=DATA.patients.filter(p=>UI.pfilter==='all'||p.status===UI.pfilter);
 if(q)L=L.filter(p=>(p.name+' '+p.complaint+' '+p.phone).toLowerCase().includes(q));
 const cnt=f=>DATA.patients.filter(p=>f==='all'||p.status===f).length;
 return shell('patients','Patients',`<div class="head"><h1>Patients</h1><span class="sp"></span><button class="btn" data-act="addpatient">${ic('plus')}New patient</button></div>
 <div class="tabs" role="tablist">${[['active','Active'],['resolved','Resolved'],['all','All']].map(t=>`<button class="tab ${UI.pfilter===t[0]?'on':''}" data-act="pfilter" data-v="${t[0]}" role="tab">${t[1]} <span class="mute">${cnt(t[0])}</span></button>`).join('')}</div>
 <div class="panel"><div class="list" id="plist">${L.length?L.map(patientRow).join(''):`<div class="empty">${q?'No patient matches “'+esc(UI.q)+'”.':'No patients here yet. Add your first with “New patient”.'}</div>`}</div></div>`);
}
function metricCfg(p,m){
 const s=p.sessions;const labels=s.map(x=>'Session '+x.n+' · '+fmt(x.date));const short=s.map(x=>'S'+x.n);
 if(m==='pain')return {vals:s.map(x=>x.pain),labels,short,min:0,max:10,ticks:[0,2,4,6,8,10],unit:'/10',name:'Pain (VAS)',note:'Lower is better'};
 if(m==='rom'){const mx=Math.ceil(Math.max(p.romTarget,...s.map(x=>x.rom))/20)*20;const step=mx/4;return {vals:s.map(x=>x.rom),labels,short,min:0,max:mx,ticks:[0,step,step*2,step*3,mx],unit:'°',name:p.romLabel,target:p.romTarget,note:'Higher is better'}}
 return {vals:s.map(x=>x.mmt),labels,short,min:0,max:5,ticks:[0,1,2,3,4,5],unit:'/5',name:'Strength (MMT)',note:'Higher is better'};
}
function viewPatient(id){
 const p=getP(id);if(!p)return shell('patients','Patients','<div class="empty">Patient not found. <a href="#patients">Back to patients</a></div>');
 const s=p.sessions,l=last(p),f=s[0],att=needsAttention(p);
 const tabs=[['timeline','Timeline'],['soap','SOAP'],['progress','Progress'],['plan','Home plan']];
 let body='';
 if(UI.ptab==='timeline'){
  body=`<div class="grid g2"><div class="panel"><h3>Session timeline</h3>${s.length?`<div class="tl">${s.slice().reverse().map(x=>`<div><div class="row wrap"><b>Session ${x.n}</b><span class="mute">${esc(fmtL(x.date))}</span><span class="pill grey">Pain ${x.pain}/10</span></div><div class="soapl"><div><b style="color:var(--s)">S</b>${esc(x.s)}</div><div><b style="color:var(--o)">O</b>${esc(x.o)}</div><div><b style="color:var(--a)">A</b>${esc(x.a)}</div><div><b style="color:var(--p)">P</b>${esc(x.p)}</div></div></div>`).join('')}</div>`:'<div class="empty">No sessions yet. Start the first with “New session”.</div>'}</div>
  <div class="grid" style="align-content:start"><div class="panel"><h3>Next visit</h3>${p.next?`<div class="row" style="margin-bottom:10px"><div><b style="font-size:17px">${esc(fmtL(p.next.date))}, ${tm(p.next.time)}</b><div class="mute" style="font-size:13px">Session ${s.length+1}</div></div><span class="sp"></span><button class="btn sm ${p.next.confirmed?'soft':''}" data-act="confirm" data-v="${p.id}">${p.next.confirmed?'Confirmed':'Confirm'}</button></div>
   <h3 style="margin-top:14px">Review at this visit</h3>${p.next.checklist.map((c,i)=>`<label class="chk" style="margin-bottom:8px"><input type="checkbox" data-act="tick" data-p="${p.id}" data-i="${i}" ${c.done?'checked':''}><span>${esc(c.t)}</span></label>`).join('')}`:'<div class="empty" style="padding:10px 0">No visit booked.<br><button class="btn sm soft" style="margin-top:10px" data-act="newsession" data-v="'+p.id+'">Record a session and book one</button></div>'}</div>
  <div class="panel"><h3>Details</h3><div class="list"><div class="li"><span class="mute">Phone</span><span class="sp"></span><span class="mono">${esc(p.phone||'–')}</span></div><div class="li"><span class="mute">Onset</span><span class="sp"></span><b>${esc(p.onset||'–')}</b></div><div class="li"><span class="mute">Status</span><span class="sp"></span><b style="text-transform:capitalize">${esc(p.status)}</b></div></div></div></div></div>`;
 } else if(UI.ptab==='progress'){
  const c=metricCfg(p,UI.metric);const d=c.vals.length>1?c.vals[c.vals.length-1]-c.vals[0]:0;
  body=`<div class="panel"><div class="row wrap" style="margin-bottom:12px"><div class="chips" role="tablist">${[['pain','Pain'],['rom','Range of motion'],['mmt','Strength']].map(m=>`<button class="chip ${UI.metric===m[0]?'on':''}" data-act="metric" data-v="${m[0]}">${m[1]}</button>`).join('')}</div><span class="sp"></span><span class="mute" style="font-size:13px">${c.note}</span></div>
  ${s.length?lineChart(c):'<div class="empty">Record a session to start the graph.</div>'}
  ${s.length>1?`<div class="row wrap" style="margin-top:14px"><span class="pill ${(UI.metric==='pain'?d<0:d>0)?'good':d===0?'grey':'warn'}">${c.name}: ${c.vals[0]}${c.unit} → ${c.vals[c.vals.length-1]}${c.unit} (${d>0?'+':''}${d})</span><span class="mute" style="font-size:13px">Hover a point for the session details.</span></div>`:''}</div>
  <div class="panel scroll" style="margin-top:16px"><h3>All measurements</h3><table class="t"><thead><tr><th>Session</th><th>Date</th><th>Pain</th><th>${esc(p.romLabel)}</th><th>Strength</th></tr></thead><tbody>${s.map(x=>`<tr><td>${x.n}</td><td>${esc(fmt(x.date))}</td><td class="num">${x.pain}/10</td><td class="num">${x.rom}°</td><td class="num">${x.mmt}/5</td></tr>`).join('')}</tbody></table></div>`;
 } else if(UI.ptab==='soap')body=soapPage(p);else body=planEditor(p);
 return shell('patients','Patients',`<div class="row" style="margin-bottom:14px"><a class="btn sm quiet" href="#patients">${ic('back')}Patients</a></div>
 <div class="head"><div class="avatar" style="width:56px;height:56px;font-size:19px">${esc(initials(p.name))}</div><div><h1>${esc(p.name)} ${p.sample?'<span class="pill grey" style="vertical-align:middle">Sample</span>':''}</h1><div class="mute">${esc(p.age)} y, ${esc(p.sex)} · ${esc(p.complaint)} ${att?`· <span style="color:var(--warn);font-weight:700">${esc(att)}</span>`:''}</div></div><span class="sp"></span><button class="btn" data-act="newsession" data-v="${p.id}">${ic('plus')}New session</button></div>
 <div class="grid g4" style="margin-bottom:16px"><div class="tile"><small>Sessions</small><b class="num">${s.length}</b></div><div class="tile"><small>Pain now</small><b class="num">${l?l.pain+'/10':'–'}</b><em>${f&&l&&s.length>1?'from '+f.pain+'/10 at start':''}</em></div><div class="tile"><small>${esc(p.romLabel)}</small><b class="num">${l?l.rom+'°':'–'}</b><em>target ${p.romTarget}°</em></div><div class="tile"><small>Goal progress</small><b class="num">${l?l.goal+'%':'–'}</b><div class="meter"><i style="width:${l?l.goal:0}%"></i></div></div></div>
 <div class="tabs" role="tablist">${tabs.map(t=>`<button class="tab ${UI.ptab===t[0]?'on':''}" data-act="ptab" data-v="${t[0]}" role="tab">${t[1]}</button>`).join('')}</div>${body}`);
}
function planText(p){
 const u=curUser();const ex=p.plan.exercises;
 let t=`Hello ${p.name.split(' ')[0]}, here is your home exercise plan from ${u.clinic}:\n\n`;
 t+=ex.length?ex.map((e,i)=>`${i+1}. ${e.name}: ${e.sets} sets × ${e.reps} reps, ${e.freq.toLowerCase()}`).join('\n'):'(No exercises added yet)';
 if(p.plan.precautions)t+=`\n\nPrecautions: ${p.plan.precautions}`;
 if(p.next)t+=`\n\nNext visit: ${fmtL(p.next.date)}, ${tm(p.next.time)}`;
 return t;
}
function waLink(p){let n=(p.phone||'').replace(/\D/g,'');if(n.startsWith('0'))n='92'+n.slice(1);return 'https://wa.me/'+n+'?text='+encodeURIComponent(planText(p))}
function planEditor(p){
 const ex=p.plan.exercises;
 return `<div class="grid g2"><div class="panel"><h3>Exercises</h3>${ex.length?`<div class="list">${ex.map((e,i)=>`<div class="li exrow"><div class="hide-sm" style="width:178px;flex:none">${exFig(e.name)}</div><div class="tx"><b>${esc(e.name)}</b><span>${esc((EXV[e.name]||{}).cue||'')}</span></div>
  <label class="f" style="width:64px"><span class="sr">Sets</span><input class="inp" type="number" min="1" max="10" value="${e.sets}" data-ex="${i}" data-k="sets" data-p="${p.id}" aria-label="Sets for ${esc(e.name)}"></label>×
  <label class="f" style="width:64px"><span class="sr">Reps</span><input class="inp" type="number" min="1" max="50" value="${e.reps}" data-ex="${i}" data-k="reps" data-p="${p.id}" aria-label="Reps for ${esc(e.name)}"></label>
  <label class="f hide-sm" style="width:128px"><span class="sr">Frequency</span><select class="inp" data-ex="${i}" data-k="freq" data-p="${p.id}" aria-label="Frequency for ${esc(e.name)}">${['Daily','Twice daily','Every other day','3 times a week'].map(o=>`<option ${o===e.freq?'selected':''}>${o}</option>`).join('')}</select></label>
  <button class="btn sm quiet" data-act="rmex" data-p="${p.id}" data-i="${i}" aria-label="Remove ${esc(e.name)}">Remove</button></div>`).join('')}</div>`:'<div class="empty">No exercises yet.</div>'}
  <div class="row" style="margin-top:12px"><label class="f sp"><span class="sr">Add exercise</span><select class="inp" id="addex">${LIB.filter(n=>!ex.some(e=>e.name===n)).map(n=>`<option>${n}</option>`).join('')}</select></label><button class="btn soft" data-act="addex" data-p="${p.id}">${ic('plus')}Add</button></div>
  <label class="f" style="margin-top:16px">Precautions<textarea class="inp" id="prec" data-prec="${p.id}">${esc(p.plan.precautions||'')}</textarea></label></div>
  <div class="panel" style="align-self:start"><h3>Send to ${esc(p.name.split(' ')[0])}</h3><p class="mute" style="margin-bottom:12px">Preview the message, then send it on WhatsApp or copy it.</p>
  <div class="sheet" style="white-space:pre-wrap">${esc(planText(p))}</div>
  <div class="row wrap" style="margin-top:12px"><a class="btn" href="${esc(waLink(p))}" target="_blank" rel="noopener" data-act="sent" data-p="${p.id}">${ic('chat')}Send on WhatsApp</a><button class="btn quiet" data-act="copyplan" data-p="${p.id}">${ic('copy')}Copy text</button></div>
  ${p.plan.sentOn?`<p class="mute" style="margin-top:10px;font-size:13px">Last sent ${esc(fmtL(p.plan.sentOn))}.</p>`:''}
  <p class="mute" style="margin-top:10px;font-size:12.5px">A downloadable PDF arrives in the full version. The WhatsApp link opens in a new tab.</p></div></div>${suggest(p.id)}`;
}
function viewSession(id){
 const p=getP(id);if(!p)return shell('patients','Patients','<div class="empty">Patient not found.</div>');
 if(DRAFT_FOR!==id){const l=last(p)||{pain:5,rom:Math.round(p.romTarget/2),mmt:3,goal:0};
  DRAFT={tab:'S',pain:l.pain,rom:l.rom,mmt:l.mmt,goal:l.goal,s:'',o:'',a:'',p:'',tests:[],ex:p.plan.exercises.map(e=>e.name),status:p.status,nextDate:dstr(7),nextTime:'17:00',check:'Re-test '+p.romLabel.toLowerCase()+'\nReview home exercise compliance'};DRAFT_FOR=id}
 const d=DRAFT,n=p.sessions.length+1;
 const T=[['S','Subjective','sbg'],['O','Objective','obg'],['A','Assessment','abg'],['P','Plan','pbg']];
 let f='';
 if(d.tab==='S')f=`<h3 style="color:var(--s)">What the patient reports</h3>
  <label class="f">Pain on movement (VAS): <b class="num" id="v-pain">${d.pain}/10</b><input class="range" type="range" min="0" max="10" step="1" value="${d.pain}" data-bind="pain" data-out="v-pain" data-suf="/10" aria-label="Pain score"></label>
  <label class="f">Patient's own account<small>Complaint, changes since last visit, function</small><textarea class="inp" id="d-s" data-bind="s" placeholder="e.g. Sitting 45 minutes is near pain-free. Slept better this week.">${esc(d.s)}</textarea></label>`;
 if(d.tab==='O')f=`<h3 style="color:var(--o)">What you found</h3><div class="field-row">
  <label class="f">${esc(p.romLabel)} (°)<small>Target ${p.romTarget}°</small><input class="inp" id="d-rom" type="number" min="0" max="200" value="${d.rom}" data-bind="rom"></label>
  <label class="f">Strength (MMT 0 to 5)<select class="inp" id="d-mmt" data-bind="mmt">${[0,1,2,3,4,5].map(v=>`<option ${+d.mmt===v?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="f"><span style="font-weight:600;font-size:13.5px">Special tests</span><div class="chips" style="margin-top:6px">${['SLR negative','SLR positive','Palpation tender','Slump','Empty can','McMurray','Lachman'].map(t=>`<button type="button" class="chip ${d.tests.includes(t)?'on':''}" data-act="dtest" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
  <label class="f">Observation and palpation<textarea class="inp" id="d-o" data-bind="o" placeholder="Posture, swelling, tenderness, movement quality">${esc(d.o)}</textarea></label>`;
 if(d.tab==='A')f=`<h3 style="color:var(--a)">Your interpretation</h3>
  <label class="f">Assessment<textarea class="inp" id="d-a" data-bind="a" placeholder="e.g. Mechanical low back pain improving. Flexion regained.">${esc(d.a)}</textarea></label>
  <label class="f">Progress toward the goal: <b class="num" id="v-goal">${d.goal}%</b><input class="range" type="range" min="0" max="100" step="5" value="${d.goal}" data-bind="goal" data-out="v-goal" data-suf="%" aria-label="Goal progress"></label>
  <label class="f">Case status<select class="inp" id="d-status" data-bind="status"><option value="active" ${d.status==='active'?'selected':''}>Active</option><option value="resolved" ${d.status==='resolved'?'selected':''}>Resolved, discharge</option></select></label>`;
 if(d.tab==='P')f=`<h3 style="color:var(--p)">What happens next</h3>
  <label class="f">Treatment today<textarea class="inp" id="d-p" data-bind="p" placeholder="e.g. Core stability progression, soft-tissue release">${esc(d.p)}</textarea></label>
  <div class="f"><span style="font-weight:600;font-size:13.5px">Home exercises</span><div class="chips" style="margin-top:6px">${LIB.map(t=>`<button type="button" class="chip ${d.ex.includes(t)?'on':''}" data-act="dex" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
  <div class="field-row"><label class="f">Next visit<input class="inp" id="d-nd" type="date" value="${d.nextDate}" min="${TODAY()}" data-bind="nextDate"></label><label class="f">Time<input class="inp" id="d-nt" type="time" value="${d.nextTime}" data-bind="nextTime"></label></div>
  <label class="f">Review at next visit<small>One item per line. Leave the date empty for no next visit.</small><textarea class="inp" id="d-check" data-bind="check">${esc(d.check)}</textarea></label>`;
 const idx=T.findIndex(t=>t[0]===d.tab);
 return shell('patients','Patients',`<div class="row" style="margin-bottom:14px"><a class="btn sm quiet" href="#patient-${p.id}">${ic('back')}${esc(p.name)}</a></div>
 <div class="head"><div><h1>Session ${n}</h1><div class="mute">${esc(p.name)} · ${esc(fmtL(TODAY()))}</div></div></div>
 <div class="panel" style="max-width:760px"><div class="stabs" role="tablist">${T.map(t=>`<button class="stab ${t[2]} ${d.tab===t[0]?'on':''}" data-act="stab" data-v="${t[0]}" role="tab"><span style="font-size:17px">${t[0]}</span><small>${t[1]}</small></button>`).join('')}</div>
 <div class="grid" style="gap:16px">${f}</div>
 <div class="row" style="margin-top:20px">${idx>0?`<button class="btn quiet" data-act="stab" data-v="${T[idx-1][0]}">Back</button>`:''}<span class="sp"></span>${idx<3?`<button class="btn" data-act="stab" data-v="${T[idx+1][0]}">Next: ${T[idx+1][1]} ${ic('arrow')}</button>`:`<button class="btn" data-act="savesession" data-v="${p.id}">${ic('check')}Save session</button>`}</div></div>`);
}
function viewSchedule(){
 const A=DATA.patients.filter(p=>p.next&&p.status==='active').sort((a,b)=>(a.next.date+a.next.time).localeCompare(b.next.date+b.next.time));
 const t=TODAY();const groups=[['Overdue',A.filter(p=>p.next.date<t)],['Today',A.filter(p=>p.next.date===t)],['Next 7 days',A.filter(p=>p.next.date>t&&p.next.date<=dstr(7))],['Later',A.filter(p=>p.next.date>dstr(7))]];
 const row=p=>`<div class="li"><div style="min-width:78px"><b class="num">${tm(p.next.time)}</b><span class="mute" style="font-size:12px;display:block">${esc(fmtL(p.next.date))}</span></div><div class="tx click" data-go="patient-${p.id}" style="cursor:pointer"><b>${esc(p.name)}</b><span>Session ${p.sessions.length+1} · ${esc(p.complaint)}</span></div>
  <label class="f hide-sm" style="width:150px"><span class="sr">Reschedule</span><input class="inp" type="date" value="${p.next.date}" data-resched="${p.id}" aria-label="Reschedule ${esc(p.name)}"></label>
  <button class="btn sm ${p.next.confirmed?'soft':''}" data-act="confirm" data-v="${p.id}">${p.next.confirmed?'Confirmed':'Confirm'}</button></div>`;
 return shell('schedule','Schedule',`<div class="head"><h1>Schedule</h1><span class="mute">Visits come from the “next visit” you set at the end of each session.</span></div>
 ${A.length?groups.filter(g=>g[1].length).map(g=>`<div class="panel" style="margin-bottom:16px"><h3>${g[0]} ${g[0]==='Overdue'?'<span class="pill crit">'+g[1].length+'</span>':'<span class="pill grey">'+g[1].length+'</span>'}</h3><div class="list">${g[1].map(row).join('')}</div></div>`).join(''):'<div class="panel"><div class="empty">No visits booked. End a session with a next-visit date to see it here.</div></div>'}`);
}
function viewPlans(){
 const L=DATA.patients.filter(p=>p.status==='active');
 return shell('plans','Home plans',`<div class="head"><h1>Home plans</h1><span class="mute">Open a patient's plan to edit exercises and send it on WhatsApp.</span></div>
 <div class="panel"><div class="list">${L.length?L.map(p=>`<div class="li click" data-go="patient-${p.id}" data-tab="plan"><div class="avatar">${esc(initials(p.name))}</div><div class="tx"><b>${esc(p.name)}</b><span>${p.plan.exercises.length?p.plan.exercises.map(e=>esc(e.name)).join(', '):'No exercises yet'}</span></div>${p.plan.sentOn?`<span class="pill good">Sent ${esc(fmt(p.plan.sentOn))}</span>`:'<span class="pill grey">Not sent</span>'}</div>`).join(''):'<div class="empty">No active patients.</div>'}</div></div>${L.length?suggest(null):''}${library()}`);
}
function viewAccount(){
 const u=curUser();const theme=S.get('pw_theme')||'system';const hasSample=DATA.patients.some(p=>p.sample);
 return shell('account','Account',`<div class="head"><h1>Account</h1></div>
 <div class="grid g2" style="align-items:start"><div class="grid">
 <div class="panel"><h3>Profile</h3><div class="list"><div class="li"><span class="mute">Name</span><span class="sp"></span><b>${esc(u.name)}</b></div><div class="li"><span class="mute">Clinic</span><span class="sp"></span><b>${esc(u.clinic)}</b></div><div class="li"><span class="mute">City</span><span class="sp"></span><b>${esc(u.city)}</b></div><div class="li"><span class="mute">Email</span><span class="sp"></span><b>${esc(u.email)}</b></div><div class="li"><span class="mute">Registration no.</span><span class="sp"></span><span class="mono">${esc(u.reg)}</span></div>
 <div class="li"><span class="mute">Verification</span><span class="sp"></span>${u.verified==='verified'?'<span class="pill good">Verified</span>':'<span class="pill warn">Pending human review</span>'}</div></div></div>
 <div class="panel"><h3>Plan</h3><p class="mute" style="margin-bottom:12px">${u.plan==='premium'?'Premium: unlimited patients, graphs and WhatsApp plans.':`Free plan: ${activeCount()} of ${FREE_LIMIT} active patients used.`} This is a demo, so no payment is taken.</p>
 <div class="row wrap"><button class="btn ${u.plan==='free'?'':'quiet'}" data-act="setplan" data-v="free" ${u.plan==='free'?'disabled':''}>Free</button><button class="btn ${u.plan==='premium'?'':'quiet'}" data-act="setplan" data-v="premium" ${u.plan==='premium'?'disabled':''}>Premium · PKR 3,000 / month</button></div></div></div>
 <div class="grid"><div class="panel"><h3>Data in this browser</h3><p class="mute" style="margin-bottom:12px">Everything is stored locally. Nothing leaves this device.</p><div class="row wrap">
 ${hasSample?`<button class="btn quiet" data-act="clearsample">${UI.confirm==='clearsample'?'Tap again to remove sample patients':'Remove sample patients'}</button>`:`<button class="btn quiet" data-act="restoresample">Add sample patients</button>`}
 <button class="btn quiet" data-act="copydata">${ic('copy')}Copy data as JSON</button></div></div>
 <div class="panel"><h3>Session</h3><div class="row wrap"><button class="btn" data-act="logout">${ic('out')}Log out</button><button class="btn danger" data-act="delacct">${UI.confirm==='delacct'?'Tap again to delete account':'Delete account'}</button></div></div></div></div>`);
}
function modalHTML(){
 if(UI.modal==='addpatient'){const e=UI.errors;return `<div class="modal-bg" data-act="closemodal"><form class="modal" data-form="addpatient" novalidate role="dialog" aria-modal="true" aria-label="New patient"><h2>New patient</h2>
  <label class="f">Full name<input class="inp" id="n-name" name="name" autofocus>${e.name?`<span class="err">${esc(e.name)}</span>`:''}</label>
  <div class="two"><label class="f">Age<input class="inp" id="n-age" name="age" type="number" min="0" max="120"></label><label class="f">Sex<select class="inp" id="n-sex" name="sex"><option>Female</option><option>Male</option><option>Other</option></select></label></div>
  <label class="f">Phone (for WhatsApp)<input class="inp" id="n-phone" name="phone" type="tel" placeholder="03xx-xxxxxxx"></label>
  <label class="f">Main complaint<input class="inp" id="n-comp" name="complaint">${e.complaint?`<span class="err">${esc(e.complaint)}</span>`:''}</label>
  <div class="two"><label class="f">Joint or movement to track<input class="inp" id="n-rom" name="romLabel" value="Range of motion"></label><label class="f">Target (°)<input class="inp" id="n-tgt" name="romTarget" type="number" min="1" max="200" value="90"></label></div>
  <div class="row"><span class="sp"></span><button class="btn quiet" type="button" data-act="closemodal">Cancel</button><button class="btn" type="submit">Add patient</button></div></form></div>`}
 return '';
}
/* ---------- render ---------- */
function render(){
 const r=route(),b=base(r),u=curUser();
 if(PRIV.includes(b)&&!u){location.hash='login';return}
 if((r==='login'||r==='signup')&&u){location.hash='dashboard';return}
 if(u&&!DATA)loadData();
 let h;
 if(r==='login')h=viewLogin();else if(r==='signup')h=viewSignup();
 else if(PRIV.includes(b)){
  if(b==='dashboard')h=viewDashboard();else if(b==='patients')h=viewPatients();
  else if(b==='patient')h=viewPatient(r.slice(8));else if(b==='session')h=viewSession(r.slice(8));
  else if(b==='schedule')h=viewSchedule();else if(b==='plans')h=viewPlans();else h=viewAccount();
 } else h=viewHome();
 const keep=document.activeElement&&document.activeElement.id==='gsearch'?document.activeElement.selectionStart:null;
 root.innerHTML=h+modalHTML();
 if(keep!==null){const g=$('#gsearch');if(g){g.focus();g.setSelectionRange(keep,keep)}}
 if(UI.modal){const f=$('.modal input');if(f)f.focus()}
}
let lastRoute=null;
function onRoute(){const r=route();if(['how','features','pricing','faq','problem'].includes(r)){UI.errors={};render();const el=document.getElementById(r);if(el)el.scrollIntoView({block:'start'});lastRoute='home';return}
 if(r!==lastRoute){UI.errors={};UI.confirm=null;UI.modal=null;if(base(r)==='patient'){UI.ptab=UI.nextTab||'timeline';UI.nextTab=null;UI.metric='pain';UI.soapSel=null}
  window.scrollTo(0,0)}
 lastRoute=r;render()}
/* ---------- actions ---------- */
function openPatient(id,tab){UI.nextTab=tab||null;location.hash='patient-'+id}
async function doLogin(f){
 const em=f.email.value.trim().toLowerCase(),pw=f.password.value;const e={v_email:em};
 if(!em)e.email='Enter your email.';if(!pw)e.password='Enter your password.';
 if(!e.email&&!e.password){const u=users().find(x=>x.email===em);const hs=await hashPw(pw);if(!u||u.hash!==hs)e.form='That email and password don’t match. Check them, or create an account.';else{S.set('pw_session',u.id);DATA=null;UI.errors={};location.hash='dashboard';toast('Welcome back, '+u.name.split(' ')[0]);return}}
 UI.errors=e;render();
}
async function doSignup(f){
 const g=n=>f[n].value.trim();const e={};const v={name:g('name'),clinic:g('clinic'),reg:g('reg'),email:g('email').toLowerCase()};
 Object.keys(v).forEach(k=>e['v_'+k]=v[k]);
 if(!v.name)e.name='Enter your name.';if(!v.clinic)e.clinic='Enter your clinic name.';if(!v.reg)e.reg='Enter your registration number.';
 if(!/^\S+@\S+\.\S+$/.test(v.email))e.email='Enter a valid email address.';else if(users().some(u=>u.email===v.email))e.email='An account with this email exists. Log in instead.';
 if(f.password.value.length<8)e.password='Use at least 8 characters.';
 if(f.password2.value!==f.password.value)e.password2='The passwords don’t match.';
 if(!f.ok.checked)e.ok='Please confirm to continue.';
 if(Object.keys(e).some(k=>!k.startsWith('v_'))){UI.errors=e;render();const first=$('.err');if(first)first.scrollIntoView({block:'center'});return}
 const id='u'+Date.now().toString(36);const u={id,name:v.name,clinic:v.clinic,city:f.city.value,reg:v.reg,email:v.email,hash:await hashPw(f.password.value),plan:'free',verified:'pending',file:f.file.files[0]?f.file.files[0].name:'',created:TODAY()};
 saveUsers(users().concat(u));S.set('pw_session',id);DATA=null;UI.errors={};location.hash='dashboard';toast('Account created. Your clinic is ready with sample patients.');
}
async function demoLogin(){
 let u=users().find(x=>x.email==='demo@physiowell.pk');
 if(!u){u={id:'udemo',name:'Demo Clinician',clinic:'Demo Physio Clinic',city:'Hyderabad',reg:'DEMO-0000',email:'demo@physiowell.pk',hash:await hashPw('demo1234'),plan:'free',verified:'verified',created:TODAY()};saveUsers(users().concat(u))}
 S.set('pw_session',u.id);DATA=null;location.hash='dashboard';toast('Signed in to the demo clinic');
}
function addPatient(f){
 const e={};const name=f.name.value.trim(),comp=f.complaint.value.trim();
 if(!name)e.name='Enter the patient’s name.';if(!comp)e.complaint='Enter the main complaint.';
 if(!e.name&&!e.complaint&&curUser().plan==='free'&&activeCount()>=FREE_LIMIT)e.complaint='The free plan holds 10 active patients. Resolve one or switch to Premium in Account.';
 if(Object.keys(e).length){UI.errors=e;render();return}
 const id='p'+Date.now().toString(36);
 DATA.patients.unshift({id,name,age:f.age.value||'–',sex:f.sex.value,phone:f.phone.value.trim(),complaint:comp,onset:fmt(TODAY()),romLabel:f.romLabel.value.trim()||'Range of motion',romTarget:+f.romTarget.value||90,status:'active',sample:false,sessions:[],plan:{exercises:[],precautions:'',sentOn:null},next:null});
 save();UI.modal=null;UI.errors={};toast(name+' added. Record the first session.');location.hash='patient-'+id;
}
function saveSession(id){
 const p=getP(id),d=DRAFT;
 if(!d.s.trim()&&!d.o.trim()){toast('Add a note under Subjective or Objective first.');return}
 const n=p.sessions.length+1;
 p.sessions.push({n,date:TODAY(),pain:+d.pain,rom:+d.rom,mmt:+d.mmt,tests:d.tests.slice(),goal:+d.goal,s:d.s.trim()||'No subjective note.',o:(d.o.trim()||'')+(d.o.trim()?' ':'')+`${p.romLabel} ${d.rom}° (target ${p.romTarget}°). Strength ${d.mmt}/5.${d.tests.length?' Tests: '+d.tests.join(', ')+'.':''}`,a:d.a.trim()||'Not recorded.',p:d.p.trim()||'Not recorded.'});
 p.status=d.status;
 const old=Object.fromEntries(p.plan.exercises.map(e=>[e.name,e]));
 p.plan.exercises=d.ex.map(nm=>old[nm]||{name:nm,sets:3,reps:10,freq:'Daily'});
 if(d.nextDate&&d.status==='active'){const items=d.check.split('\n').map(x=>x.trim()).filter(Boolean);p.next={date:d.nextDate,time:d.nextTime||'17:00',checklist:items.map(t=>({t,done:false})),confirmed:false}}else p.next=null;
 save();DRAFT=null;DRAFT_FOR=null;toast('Session '+n+' saved for '+p.name);UI.nextTab='soap';location.hash='patient-'+id;
}
function copyText(t,msg){const done=()=>toast(msg);
 const fb=()=>{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();ok?done():toast('Select the text and copy it manually.')};
 try{navigator.clipboard.writeText(t).then(done,fb)}catch(e){fb()}}
function applyTheme(){const t=S.get('pw_theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme')}
const ACT={
 demo:demoLogin,
 addpatient(){if(curUser().plan==='free'&&activeCount()>=FREE_LIMIT){toast('Free plan holds 10 active patients. Switch to Premium in Account.');return}UI.modal='addpatient';UI.errors={};render()},
 closemodal(el,e){if(el.classList.contains('modal-bg')&&e.target!==el)return;UI.modal=null;UI.errors={};render()},
 pfilter(el){UI.pfilter=el.dataset.v;render()},
 ptab(el){UI.ptab=el.dataset.v;render()},
 metric(el){UI.metric=el.dataset.v;render()},
 confirm(el){const p=getP(el.dataset.v);p.next.confirmed=!p.next.confirmed;save();toast(p.next.confirmed?'Visit confirmed':'Confirmation removed');render()},
 tick(el){const p=getP(el.dataset.p);p.next.checklist[+el.dataset.i].done=el.checked;save()},
 newsession(el){DRAFT_FOR=null;location.hash='session-'+el.dataset.v},
 stab(el){DRAFT.tab=el.dataset.v;render();window.scrollTo(0,0)},
 dtest(el){const v=el.dataset.v,a=DRAFT.tests,i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);render()},
 dex(el){const v=el.dataset.v,a=DRAFT.ex,i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);render()},
 savesession(el){saveSession(el.dataset.v)},
 rmex(el){const p=getP(el.dataset.p);p.plan.exercises.splice(+el.dataset.i,1);save();render()},
 addex(el){const p=getP(el.dataset.p),s=$('#addex');if(!s||!s.value)return;p.plan.exercises.push({name:s.value,sets:3,reps:10,freq:'Daily'});save();render()},
 sent(el){const p=getP(el.dataset.p);p.plan.sentOn=TODAY();save();setTimeout(render,50)},
 copyplan(el){copyText(planText(getP(el.dataset.p)),'Plan copied. Paste it into WhatsApp.')},
 useplan(el){const pid=el.dataset.p||(($('#applyto')||{}).value);const p=getP(pid);if(!p){toast('Choose a patient first.');return}const pl=PLANS[el.dataset.k];p.plan.exercises=pl.ex.map(e=>({name:e[0],sets:e[1],reps:e[2],freq:e[3]}));p.plan.precautions=pl.prec;p.plan.sentOn=null;save();toast(pl.title+' plan applied to '+p.name.split(' ')[0]);render()},
 demosoap(el){const box=el.closest('[data-soapdemo]');if(!box)return;box.querySelectorAll('.soap button').forEach(b=>{const on=b===el;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});box.querySelector('.soap-body').innerHTML=soapBody(el.dataset.v,box.dataset.soapdemo)},
 soapsel(el){UI.soapSel=+el.dataset.v;render()},
 setplan(el){const us=users(),u=us.find(x=>x.id===sessionId());u.plan=el.dataset.v;saveUsers(us);toast(u.plan==='premium'?'Premium on (demo, no payment)':'Back on the free plan');render()},
 theme(el){S.set('pw_theme',el.dataset.v);applyTheme();render()},
 clearsample(){if(UI.confirm!=='clearsample'){UI.confirm='clearsample';render();return}DATA.patients=DATA.patients.filter(p=>!p.sample);save();UI.confirm=null;toast('Sample patients removed');render()},
 restoresample(){const s=seed().patients.filter(p=>!DATA.patients.some(x=>x.id===p.id));DATA.patients=DATA.patients.concat(s);save();toast('Sample patients added');render()},
 copydata(){copyText(JSON.stringify(DATA,null,2),'Data copied as JSON')},
 logout(){S.del('pw_session');DATA=null;DRAFT=null;DRAFT_FOR=null;location.hash='home';toast('Logged out');render()},
 delacct(){if(UI.confirm!=='delacct'){UI.confirm='delacct';render();return}const id=sessionId();saveUsers(users().filter(u=>u.id!==id));S.del(dataKey(id));S.del('pw_session');DATA=null;UI.confirm=null;location.hash='home';toast('Account deleted');render()}
};
document.addEventListener('click',e=>{
 const go=e.target.closest('[data-go]');
 const el=e.target.closest('[data-act]');
 if(el&&!(go&&go.contains(el)&&!el.contains(go)&&false)){
  const a=el.dataset.act;if(a==='sent'){ACT.sent(el);return}
  if(ACT[a]){if(el.tagName==='A'&&a!=='sent')e.preventDefault();ACT[a](el,e);return}}
 if(go){const id=go.dataset.go;if(id.startsWith('patient-'))openPatient(id.slice(8),go.dataset.tab);else location.hash=id}
});
document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();const k=f.dataset.form;if(k==='login')doLogin(f);else if(k==='signup')doSignup(f);else if(k==='addpatient')addPatient(f)});
document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset.q!==undefined){UI.q=t.value;if(base(route())!=='patients')location.hash='patients';else render();return}
 if(t.dataset.bind&&DRAFT){DRAFT[t.dataset.bind]=t.value;if(t.dataset.out){const o=document.getElementById(t.dataset.out);if(o)o.textContent=t.value+(t.dataset.suf||'')}}
 if(t.dataset.prec){const p=getP(t.dataset.prec);p.plan.precautions=t.value;save();const sh=$('.sheet');if(sh)sh.textContent=planText(p)}
 if(t.dataset.ex!==undefined&&t.dataset.p){const p=getP(t.dataset.p),ex=p.plan.exercises[+t.dataset.ex];const k=t.dataset.k;ex[k]=(k==='freq')?t.value:Math.max(1,+t.value||1);save();const sh=$('.sheet');if(sh)sh.textContent=planText(p)}
 if(t.dataset.resched){const p=getP(t.dataset.resched);if(t.value){p.next.date=t.value;p.next.confirmed=false;save()}}
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.bind&&DRAFT)DRAFT[t.dataset.bind]=t.value;if(t.dataset.resched)render()});
const tip=$('#tip');
document.addEventListener('pointermove',e=>{const h=e.target.closest&&e.target.closest('[data-tip]');if(!h){tip.hidden=true;return}
 const [a,b]=h.dataset.tip.split('|');tip.innerHTML='<b>'+esc(a)+'</b><span>'+esc(b)+'</span>';tip.hidden=false;
 const w=tip.offsetWidth;let x=e.clientX+14,y=e.clientY-54;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y<8)y=e.clientY+18;tip.style.left=x+'px';tip.style.top=y+'px'});
document.addEventListener('pointerleave',()=>tip.hidden=true,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.modal){UI.modal=null;render()}});
window.addEventListener('hashchange',onRoute);
applyTheme();
if(sessionId()&&!curUser())S.del('pw_session');
if(curUser())loadData();
const hideCSS=document.createElement('style');hideCSS.textContent='@media(max-width:700px){.hide-sm{display:none!important}}';document.head.appendChild(hideCSS);
onRoute();
})();
