(function(){
"use strict";
/* ---------- shared modules ---------- */
const S=window.PWStorage;
const API=window.PWApi;
const CFG=window.PWConfig||{};
const {esc,todayD,iso,addD,dstr,fmt,fmtL,tm,TODAY}=window.PWUtils;
const {lineChart,barChart,spark}=window.PWCharts;
const {LIB,EXV,PLANS,BASE_LIB,fig1,exFig,registerCustomExercise,syncCustomData}=window.PWExercises;
const CLIN=window.PWClinical;
const $=(s,r)=>(r||document).querySelector(s);
const root=$('#root');

/* ---------- icons ---------- */
const IC={
 dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.6c2.4.2 4 1.7 4.5 4.4"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 plan:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4h6v3H9zM8.5 12h7M8.5 16h5"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 out:'<path d="M14 4h4.5A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5H14M10 16l-4-4 4-4M6 12h10"/>',
 chat:'<path d="M4 5.5A1.5 1.5 0 015.5 4h13A1.5 1.5 0 0120 5.5v9a1.5 1.5 0 01-1.5 1.5H10l-4.5 4V16A1.5 1.5 0 014 14.5z"/>',
 shield:'<path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
 trend:'<path d="M3.5 17l5-5 4 4 7-8"/><path d="M15 8h4.5v4.5"/>',
 back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0013.5 4h-7A2.5 2.5 0 004 6.5v7A2.5 2.5 0 006.5 16H8"/>',
 edit:'<path d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z"/><path d="M13.5 6.5l4 4"/>',
 print:'<path d="M6 9V4h12v5M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="6"/>',
 insta:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>'
};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;

/* ---------- app state & demo seed ---------- */
let USER=null;
let DATA=null;
let LOADING=true;
let BUSY=false;
const FREE_LIMIT=10;
const UI={ptab:'timeline',asec:'context',pinterval:'7',metric:'pain',pfilter:'active',q:'',modal:null,modalData:null,confirm:null,errors:{},info:''};
let DRAFT=null,DRAFT_FOR=null;
const PRIV=['dashboard','patients','patient','session','editsession','schedule','plans','account'];

const isDemo=()=>!!(USER&&USER.isDemo);
const curUser=()=>USER;
const saveDemo=()=>{if(isDemo()&&DATA)S.set('pw_demo_data',DATA)};

function mkSessions(p,days,pain,rom,mmt,notes,plans){
 return days.map((d,i)=>({
  id:'ds_'+p.id+'_'+(i+1),n:i+1,date:dstr(-d),pain:pain[i],rom:rom[i],mmt:mmt[i],
  tests:i%2?['Palpation']:['SLR negative'],
  goal:Math.max(0,Math.min(100,Math.round((rom[i]-rom[0])/(p.romTarget-rom[0])*100))),
  s:`Reports pain ${pain[i]}/10 on movement. ${notes[i]}`,
  o:`${p.romLabel} ${rom[i]}° (target ${p.romTarget}°). Strength ${mmt[i]}/5.`,
  a:i===days.length-1?((rom[i]-rom[0]>=(p.romTarget-rom[0])*.3)?'Improving steadily; continue current programme.':'Little change so far; review the approach.'):'Early recovery, monitor response.',
  p:plans[Math.min(i,plans.length-1)]
 }));
}

function seed(){
 const P=[
  {id:'p1',name:'Ayesha Khan',age:34,sex:'Female',phone:'0300-0000001',complaint:'Lower back pain',onset:'12 Aug',romLabel:'Lumbar flexion',romTarget:90,days:[35,28,21,14,7],pain:[8,7,5,4,3],rom:[40,46,52,57,62],mmt:[3,3,4,4,4],notes:['Desk worker, left-sided.','Sleeping better.','Sitting 30 min possible.','Walks daily.','Sitting 45 min near pain-free.'],plans:['Education and gentle mobility.','Core stability started.','Core stability.','Progress loading.','Add loaded core work.'],next:{date:dstr(3),time:'17:00',checklist:[['Re-test lumbar ROM',1],['Progress to loaded core work',1],['Review home exercise compliance',0],['Update goals if pain below 2/10',0]],confirmed:false},ex:[['Bird-dog',3,10,'Daily'],['Glute bridge',3,12,'Daily'],['Cat-camel stretch',2,8,'Twice daily']],prec:'Stop if pain goes above 5/10 or if leg numbness appears.'},
  {id:'p2',name:'Bilal Ahmed',age:27,sex:'Male',phone:'0300-0000002',complaint:'Right knee sprain',onset:'20 Sep',romLabel:'Knee flexion',romTarget:135,days:[21,14,7],pain:[7,5,4],rom:[85,100,112],mmt:[3,4,4],notes:['Swelling after football.','Swelling reduced.','Walking without a limp.'],plans:['RICE and range of motion.','Quad activation.','Closed-chain strengthening.'],next:{date:dstr(1),time:'16:30',checklist:[['Measure knee flexion',0],['Check swelling',0]],confirmed:true},ex:[['Quad sets',3,10,'Daily'],['Heel slides',3,10,'Daily']],prec:'Avoid twisting on a planted foot.'},
  {id:'p3',name:'Sana Memon',age:45,sex:'Female',phone:'0300-0000003',complaint:'Frozen shoulder (left)',onset:'May',romLabel:'Shoulder abduction',romTarget:160,days:[56,49,42,35,28,21,14,7],pain:[8,8,7,7,6,6,5,5],rom:[70,72,76,80,86,90,95,98],mmt:[3,3,3,4,4,4,4,4],notes:['Night pain.','Night pain.','Less stiffness.','Combing hair easier.','Reaching shelf difficult.','Improving.','Improving.','Dressing easier.'],plans:['Pain relief and gentle mobility.','Mobility.','Stretching.','Stretching and strength.','Strengthening.','Strengthening.','Strengthening.','Overhead function.'],next:{date:dstr(5),time:'11:00',checklist:[['Re-test abduction',0],['Review pendulum technique',0]],confirmed:false},ex:[['Pendulum swings',3,15,'Daily'],['Wall slides',3,10,'Daily']],prec:'Stretch to tension, not sharp pain.'},
  {id:'p4',name:'Imran Shaikh',age:52,sex:'Male',phone:'0300-0000004',complaint:'Neck pain',onset:'Sep',romLabel:'Cervical rotation',romTarget:80,days:[24,17,10],pain:[6,6,6],rom:[48,50,50],mmt:[4,4,4],notes:['Long drives.','No change.','Pain unchanged; posture review needed.'],plans:['Posture education.','Mobility.','Review approach.'],next:null,ex:[['Chin tucks',3,10,'Twice daily'],['Neck rotations',2,10,'Twice daily']],prec:'Avoid prolonged phone use looking down.'},
  {id:'p5',name:'Farah Naz',age:61,sex:'Female',phone:'0300-0000005',complaint:'Knee osteoarthritis',onset:'2023',romLabel:'Knee flexion',romTarget:135,days:[30,21,14,7],pain:[6,5,5,4],rom:[95,98,102,104],mmt:[3,3,4,4],notes:['Stairs painful.','Stairs painful.','Walking 15 min.','Walking 20 min.'],plans:['Education and activity pacing.','Strength.','Strength.','Balance work.'],next:{date:dstr(8),time:'12:00',checklist:[['Re-test knee flexion',0],['Check stair climbing',0]],confirmed:false},ex:[['Straight leg raise',3,10,'Daily'],['Calf raises',2,12,'Daily']],prec:'Rest if the knee swells.'},
  {id:'p6',name:'Hamza Ali',age:19,sex:'Male',phone:'0300-0000006',complaint:'Ankle sprain',onset:'Aug',romLabel:'Ankle dorsiflexion',romTarget:20,days:[40,33,26,19],pain:[6,3,1,0],rom:[8,13,18,20],mmt:[3,4,5,5],notes:['Cannot bear weight.','Walking.','Jogging.','Back to sport.'],plans:['Protect and mobilise.','Strengthen.','Return to run.','Discharge.'],next:null,status:'resolved',ex:[['Ankle alphabet',2,10,'Daily']],prec:'Tape ankle for the first matches back.'}
 ];
 const patients=P.map(x=>{
  const p={id:x.id,name:x.name,age:x.age,sex:x.sex,phone:x.phone,complaint:x.complaint,onset:x.onset,romLabel:x.romLabel,romTarget:x.romTarget,medicalHistory:'',consentRecordedAt:new Date().toISOString(),status:x.status||'active',sample:true,
   plan:{exercises:x.ex.map(e=>({name:e[0],sets:e[1],reps:e[2],freq:e[3]})),precautions:x.prec,sentOn:null},
   next:x.next?{id:'da_'+x.id,date:x.next.date,time:x.next.time,checklist:x.next.checklist.map(c=>({t:c[0],done:!!c[1]})),confirmed:x.next.confirmed}:null};
  p.sessions=mkSessions(p,x.days,x.pain,x.rom,x.mmt,x.notes,x.plans);
  return p;
 });
 return {patients};
}

/* ---------- helpers ---------- */
const initials=n=>(n||'P').split(/\s+/).filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase()||'P';
const getP=id=>DATA&&DATA.patients?DATA.patients.find(p=>p.id===id):null;
const last=p=>p.sessions[p.sessions.length-1];
const activeCount=()=>DATA&&DATA.patients?DATA.patients.filter(p=>p.status==='active').length:0;
const needsAttention=p=>{if(p.status!=='active')return null;const s=p.sessions;if(s.length>=2&&s[s.length-1].pain>=s[s.length-2].pain)return 'Pain not improving';if(!p.next)return 'No next visit booked';if(p.next.date<TODAY())return 'Visit overdue';return null};
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3200)}
const USE_HIST=location.protocol!=='file:';
const SECTIONS=['how','features','pricing','about','faq','problem'];
function route(){
 if(USE_HIST){
  const p=location.pathname.replace(/^\/+|\/+$/g,'');
  if(p&&p!=='index.html')return p;
  const h=(location.hash||'').replace(/^#/,'');
  if(h&&!h.includes('=')&&h!=='home')return h;
  return 'home';
 }
 return (location.hash||'').replace(/^#/,'')||'home';
}
const base=r=>r.split('/')[0].split('-')[0];
function navigate(r,replace){
 const clean=(!r||r==='home')?'':String(r).replace(/^\/+/,'');
 if(USE_HIST){
  const url=clean?'/'+clean:'/';
  if(replace)history.replaceState(null,'',url);
  else if(location.pathname!==url||location.hash)history.pushState(null,'',url);
  onRoute();
 }else{
  location.hash=clean||'home';
 }
}
function upgradeLink(){
 const num=(CFG.SUPPORT_WHATSAPP||'923000000000').replace(/\D/g,'');
 const u=curUser();
 const msg=`Hello Physiowell, I would like to upgrade my clinic (${u?u.clinic+' · '+u.email:''}) to the Premium plan (PKR 2,000/month).`;
 return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
}

/* ---------- SOAP evaluation (rule-based) ---------- */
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
  P:{tone:(p.next||p.status!=='active')&&(p.plan.sentOn||!p.plan.exercises.length&&p.status!=='active')?'good':'warn',tag:p.next?'Visit booked':p.status==='active'?'No visit booked':'Closed',text:`${p.plan.exercises.length} home exercise${p.plan.exercises.length===1?'':'s'} · next visit ${p.next?fmtL(p.next.date):'not booked'} · plan ${p.plan.sentOn?'sent':'not sent'}`}
 };
 const recs=[];
 if(idx===0)recs.push(`Re-test ${p.romLabel.toLowerCase()} and pain at the next visit so progress can be graphed.`);
 else if(tone==='good'&&verdict.startsWith('Ready')){recs.push('Review goals with the patient and plan discharge.');recs.push('Give a maintenance home plan.')}
 else if(stalled){recs.push('Re-check the working diagnosis and exercise technique.');recs.push('Change the loading or add a new intervention.');recs.push('Consider referral if there is no change by the next visit or red flags appear.')}
 else if(tone==='good'){recs.push('Progress loading as tolerated.');recs.push(`Re-test ${p.romLabel.toLowerCase()} at the next visit.`)}
 else{recs.push('Review home exercise compliance with the patient.');recs.push('Consider adjusting sets, reps or the exercise choice.')}
 if(x.pain>=7)recs.unshift('Pain is high. Screen for red flags before progressing.');
 if(p.status==='active'&&!p.next)recs.push('Book the next visit.');
 if(!p.plan.exercises.length)recs.push('Add home exercises to the plan.');else if(!p.plan.sentOn)recs.push('Send the home plan to the patient on WhatsApp.');
 return {verdict,tone,summary,rows,recs};
}

function suggest(pid){
 const act=DATA.patients.filter(p=>p.status==='active');
 const head=pid?'<h3>Suggested starting plans</h3>':`<div class="row wrap" style="margin-bottom:6px"><h3 style="margin:0">Suggested starting plans</h3><span class="sp"></span><label class="f" style="min-width:220px"><span class="sr">Apply to patient</span><select class="inp" id="applyto" aria-label="Apply to patient">${act.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label></div>`;
 return `<div class="panel" style="margin-top:16px">${head}<p class="mute" style="margin:0 0 14px">Starting points for you to review and adjust to each patient's findings. Illustrations are schematic.</p><div class="grid g2">${Object.keys(PLANS).map(k=>{const pl=PLANS[k];return `<div class="panel" style="background:var(--bg)"><b style="font-size:16px">${esc(pl.title)}</b><div class="mute" style="font-size:13px;margin-bottom:12px">${esc(pl.who)}</div><div class="thumbs">${pl.ex.map(e=>`<div>${fig1(e[0])}<b>${esc(e[0])}</b><span class="mute">${e[1]} × ${e[2]} · ${esc(e[3].toLowerCase())}</span></div>`).join('')}</div><button class="btn soft sm" data-act="useplan" data-k="${k}" data-p="${pid||''}">Use this plan</button></div>`}).join('')}</div></div>`;
}
function library(){
 return `<div class="panel" style="margin-top:16px"><h3>Exercise library</h3><div class="grid g3">${LIB.map(n=>{const E=EXV[n];return `<div class="panel" style="background:var(--bg);padding:12px">${exFig(n)}<b style="display:block;margin-top:10px">${esc(n)}</b><span class="pill grey" style="margin:4px 0">${esc(E.area)}</span><div class="mute" style="font-size:13px">${esc(E.cue)}</div></div>`}).join('')}</div></div>`;
}

function soapPage(p){
 const S=p.sessions;
 if(!S.length)return `<div class="panel"><div class="empty">No sessions yet. Record the first session to get a SOAP evaluation.<br><button class="btn" style="margin-top:12px" data-act="newsession" data-v="${p.id}">${ic('plus')}New session</button></div></div>`;
 const idx=UI.soapSel==null||UI.soapSel>=S.length?S.length-1:UI.soapSel,x=S[idx],E=evaluate(p,idx);
 const cards=[['S','Subjective','var(--s)',x.s],['O','Objective','var(--o)',x.o],['A','Assessment','var(--a)',x.a],['P','Plan','var(--p)',x.p]];
 return `<div class="row wrap" style="margin-bottom:14px"><div class="chips" role="tablist" aria-label="Choose a session">${S.map((y,i)=>`<button class="chip ${i===idx?'on':''}" data-act="soapsel" data-v="${i}" role="tab">Session ${y.n}</button>`).join('')}</div><span class="sp"></span><span class="mute" style="font-size:13px">${esc(fmtL(x.date))}${idx===S.length-1?' · latest':''}</span><button class="btn sm quiet" data-act="editsession" data-p="${p.id}" data-s="${x.id}">${ic('edit')}Edit session</button></div>
 <div class="panel" style="margin-bottom:16px"><div class="row wrap" style="margin-bottom:10px"><h3 style="margin:0">Evaluation</h3><span class="pill ${E.tone}" style="font-size:13px;padding:4px 12px">${esc(E.verdict)}</span></div><p style="font-size:16px;max-width:78ch">${esc(E.summary)}</p></div>
 <div class="grid g2">${cards.map(c=>{const r=E.rows[c[0]];return `<div class="panel" style="border-top:6px solid ${c[2]}"><div class="row" style="margin-bottom:10px"><span style="width:30px;height:30px;border-radius:50%;background:${c[2]};color:#fff;display:grid;place-items:center;font-weight:800">${c[0]}</span><b style="font-size:16px">${c[1]}</b><span class="sp"></span><span class="pill ${r.tone}">${esc(r.tag)}</span></div><p style="margin-bottom:12px">${esc(c[3]||'Not recorded.')}</p><div class="sheet" style="padding:10px 12px;font-size:13.5px"><span class="mute" style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase">${c[0]==='P'?'Right now':'Evaluation'}</span>${esc(r.text)}</div></div>`}).join('')}</div>
 <div class="panel" style="margin-top:16px"><h3>Suggested next steps</h3><div class="list">${E.recs.map(t=>`<div class="li"><span class="pill">${ic('check')}</span><div class="tx" style="white-space:normal"><b style="white-space:normal;font-weight:600">${esc(t)}</b></div></div>`).join('')}</div>
 <div class="row wrap" style="margin-top:14px"><button class="btn soft sm" data-act="ptab" data-v="progress">See progress graphs</button><button class="btn soft sm" data-act="ptab" data-v="plan">Open home plan</button><button class="btn sm" data-act="newsession" data-v="${p.id}">${ic('plus')}New session</button></div>
 <p class="mute" style="font-size:12.5px;margin-top:12px">Rule-based evaluation from the recorded pain, range of motion, strength and goal scores. It supports your clinical judgement and does not replace it.</p></div>`;
}

/* ---------- views: marketing & legal ---------- */
const LOGO_MARK='<img class="logo-mark" src="/favicon.svg" alt="" aria-hidden="true">';
function logo(){return `<a class="logo" href="/" aria-label="Physiowell home">${LOGO_MARK}Physiowell</a>`}
function soapTabs(on){return `<div class="soap" role="tablist" aria-label="SOAP sections">${[['S','sbg','Subjective'],['O','obg','Objective'],['A','abg','Assessment'],['P','pbg','Plan']].map(t=>`<button type="button" role="tab" class="${t[1]}${t[0]===on?' on':''}" data-act="demosoap" data-v="${t[0]}" aria-selected="${t[0]===on}" aria-label="${t[2]}">${t[0]}</button>`).join('')}</div>`}
function soapBody(k,kind){
 if(kind==='card')return {S:'<b style="color:var(--s)">Subjective.</b> What the patient reports: pain, changes since last visit, function.',O:'<b style="color:var(--o)">Objective.</b> What you found: range of motion, strength, special tests.',A:'<b style="color:var(--a)">Assessment.</b> Your interpretation and progress toward the goal.',P:'<b style="color:var(--p)">Plan.</b> Treatment today, home exercises and the next visit.'}[k];
 if(k==='S')return `<div class="mute" style="font-size:11.5px;margin-bottom:6px">Pain on movement (VAS)</div><div class="row" style="margin-bottom:6px"><b class="num" style="font-size:26px">3</b><span class="mute">/ 10 · was 8 at start</span></div><div class="meter" style="margin-bottom:12px"><i style="width:30%"></i></div><div class="sheet" style="font-size:12px;padding:10px">“Sitting 45 minutes is near pain-free. Slept better this week.”</div>`;
 if(k==='A')return `<div class="sheet" style="font-size:12.5px;padding:10px;margin-bottom:12px">Mechanical low back pain, improving steadily. Flexion regained; continue the current programme.</div><div class="row" style="font-size:12.5px"><span>Goal progress</span><span class="sp"></span><b class="num">70%</b></div><div class="meter"><i style="width:70%"></i></div><div class="row wrap" style="margin-top:12px"><span class="pill good">Improving</span><span class="pill grey">Case: active</span></div>`;
 if(k==='P')return `<div class="sheet" style="font-size:12.5px;padding:10px;margin-bottom:10px">Add loaded core work. Soft-tissue release today.</div><div class="chips" style="margin-bottom:10px"><span class="chip on" style="padding:3px 9px;font-size:12px">Bird-dog</span><span class="chip on" style="padding:3px 9px;font-size:12px">Glute bridge</span><span class="chip" style="padding:3px 9px;font-size:12px">Cat-camel</span></div><span class="pill">Next visit Thu 5:00 PM</span>`;
 return `${[['Lumbar flexion','62 / 90°',69],['Extension','22 / 30°',73],['Strength (MMT)','4 / 5',80],['Pain (VAS)','3 / 10',30]].map(r=>`<div style="margin-bottom:12px"><div class="row" style="font-size:12.5px"><span>${r[0]}</span><span class="sp"></span><b class="num">${r[1]}</b></div><div class="meter"><i style="width:${r[2]}%"></i></div></div>`).join('')}<span class="pill good">SLR negative</span>`;
}
function phone(cls,inner,tab){
 const sb='<div class="sb"><span>9:41</span><span class="sbi"><svg viewBox="0 0 18 11" aria-hidden="true"><rect x="0" y="7" width="3" height="4" rx=".8"/><rect x="5" y="5" width="3" height="6" rx=".8"/><rect x="10" y="2.5" width="3" height="8.5" rx=".8"/><rect x="15" y="0" width="3" height="11" rx=".8"/></svg><svg viewBox="0 0 16 11" aria-hidden="true"><path d="M8 10.5l1.9-2.1a2.7 2.7 0 00-3.8 0zM3.7 6.1l1.3 1.4a4.8 4.8 0 016 0l1.3-1.4a6.7 6.7 0 00-8.6 0zM1 3.2l1.3 1.4a8.7 8.7 0 0111.4 0L15 3.2a10.7 10.7 0 00-14 0z"/></svg><svg viewBox="0 0 27 12" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="3.3" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="17" height="8" rx="2"/><rect x="24" y="4" width="2" height="4" rx="1" opacity=".45"/></svg></span></div>';
 return `<div class="phone ${cls}"><i class="pb a"></i><i class="pb v1"></i><i class="pb v2"></i><i class="pb pw"></i><i class="pb cc"></i><div class="bz"><div class="di"></div><div class="scr">${sb}${inner}<div class="pnav">${['users','cal','plan','user'].map((n,i)=>`<span class="${i===tab?'on':''}">${ic(n)}</span>`).join('')}</div><div class="hi"></div></div></div></div>`;
}
function phones(){
 const L=`<div class="row"><div class="avatar" style="width:34px;height:34px;font-size:12px">AK</div><div><b>Ayesha Khan</b><div class="mute" style="font-size:11.5px">34 y, F · 5 sessions</div></div></div><div data-soapdemo="phone"><div style="margin:14px 0">${soapTabs('O')}</div><div class="soap-body" style="min-height:196px">${soapBody('O','phone')}</div></div>`;
 const C=`<b style="font-size:15px">Progress</b><div class="mute" style="font-size:11.5px;margin-bottom:8px">Lower back pain · pain (VAS)</div>${lineChart({vals:[8,7,5,4,3],labels:['Session 1','Session 2','Session 3','Session 4','Session 5'],short:['S1','S2','S3','S4','S5'],min:0,max:10,ticks:[0,5,10],unit:'/10',name:'Pain'})}<div class="row wrap" style="margin-top:10px"><span class="pill good">8 → 3</span><span class="pill grey">Next: Thu 5:00 PM</span></div>`;
 const R=`<b style="font-size:15px">Home plan</b><div class="mute" style="font-size:11.5px;margin-bottom:6px">Ayesha Khan</div>${[['Bird-dog','3 × 10 · daily'],['Glute bridge','3 × 12 · daily'],['Cat-camel stretch','2 × 8 · twice daily']].map(e=>`<div class="li" style="padding:7px 0"><div style="width:54px;flex:none">${fig1(e[0])}</div><div class="tx"><b style="font-size:13px">${e[0]}</b><span style="font-size:11.5px">${e[1]}</span></div></div>`).join('')}<div class="sheet" style="font-size:11.5px;margin:10px 0;padding:10px">Stop if pain goes above 5/10 or if leg numbness appears.</div><div class="btn sm" style="width:100%">${ic('chat')}Send on WhatsApp</div>`;
 return `<div class="phones">${phone('side',L,0)}${phone('mid',C,0)}${phone('side',R,2)}</div><p class="phones-hint">Swipe to preview SOAP notes, progress graphs &amp; home plans →</p>`;
}

function viewHome(){
 const u=curUser();
 return `<header class="nav"><div class="in">${logo()}<nav class="links" aria-label="Sections"><a href="#how">How it works</a><a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#about">About</a><a href="#faq">FAQ</a></nav><div class="row" style="justify-self:end">${u?`<a class="btn" href="/dashboard">Open app ${ic('arrow')}</a>`:`<a class="btn quiet sm" href="/login">Log in</a><a class="btn sm" href="/signup">Start free</a>`}</div></div></header>
 <section class="hero"><div class="in">
  <div class="eyebrow">For independent physiotherapists</div>
  <h1>Patient records that keep up with <em>your clinic</em>.</h1>
  <p class="lead">One place for SOAP notes, progress graphs and home exercise plans you can print or send on WhatsApp. Find a patient's history in seconds, not in a stack of registers.</p>
  <div class="cta"><a class="btn lg" href="${u?'/dashboard':'/signup'}">${u?'Open your clinic':'Start free'} ${ic('arrow')}</a><button class="btn lg ghost" data-act="demo">Try the demo clinic</button></div>
  <p class="note">Free for up to 10 active patients. Encrypted cloud storage with clinic-level access control.</p>
  ${phones()}</div></section>
 <section class="band alt" id="problem"><div class="in"><div class="eyebrow">The problem</div><h2>Most clinics still run on paper.</h2>
  <p class="sub">We asked clinicians how they keep records today. Nobody was fully digital, and most lose time finding what they wrote last month.</p>
  <div class="facts"><div class="fact"><b>9 of 9</b><span>keep records on paper, alone or alongside a digital system</span></div><div class="fact"><b>8 of 9</b><span>have struggled to find a patient's previous records</span></div><div class="fact"><b>8 of 9</b><span>want graphs of pain, range of motion and strength</span></div></div>
  <p class="src">Source: Physiowell clinician survey, 9 respondents (8 physiotherapists, 1 nurse). A small sample, so read it as direction, not proof.</p></div></section>
 <section class="band" id="how"><div class="in"><div class="eyebrow">How it works</div><h2>Record, track, send.</h2>
  <div class="steps"><div class="step"><b>STEP 1</b><h3>Record the session</h3><p>Guided Subjective, Objective, Assessment and Plan fields with pain, range of motion and strength built in. You stay in control of every note.</p></div>
  <div class="step"><b>STEP 2</b><h3>See the recovery</h3><p>Every visit adds a point to the patient's graph, so progress, or lack of it, is obvious before the next session starts.</p></div>
  <div class="step"><b>STEP 3</b><h3>Send the home plan</h3><p>Pick exercises, set reps and precautions, and share the plan on WhatsApp or download a printable PDF.</p></div></div></div></section>
 <section class="band alt" id="features"><div class="in"><div class="eyebrow">What's inside</div><h2>Built around the physiotherapy workflow.</h2>
  <div class="feat">
   <div class="fcard"><div class="vis" data-soapdemo="card" style="height:auto;min-height:84px;flex-direction:column;align-items:stretch;justify-content:center;padding:12px 14px;gap:10px">${soapTabs('S')}<div class="soap-body" style="font-size:13.5px">${soapBody('S','card')}</div></div><h3>Guided SOAP notes</h3><p>Prompts and sliders for the findings you record every visit, instead of a blank page.</p></div>
   <div class="fcard"><div class="vis">${spark([8,7,5,4,3],'var(--brand)').replace('width="84" height="26"','width="160" height="56"')}<span class="mute" style="font-size:13px">8 → 3</span></div><h3>Progress graphs</h3><p>Pain, range of motion and strength across visits, with a target line for the goal.</p></div>
   <div class="fcard"><div class="vis"><span class="pill good">Bird-dog 3×10</span><span class="pill">Glute bridge 3×12</span></div><h3>WhatsApp &amp; PDF home plans</h3><p>Sets, reps, frequency and illustrated exercise guides you can print or send on WhatsApp.</p></div>
   <div class="fcard"><div class="vis"><span class="pill grey">Re-test flexion</span><span class="pill grey">Review exercises</span></div><h3>Next-session checklist</h3><p>Decide what to re-test before the patient leaves, and see it when they return.</p></div>
  </div></div></section>
 <section class="band" id="pricing"><div class="in"><div class="eyebrow">Pricing</div><h2>Start free. Pay when it earns its place.</h2><p class="sub">Simple clinic pricing in PKR, built for independent physiotherapists.</p>
  <div class="plans"><div class="plan"><b>Free</b><div class="price">PKR 0</div><ul><li>${ic('check')}Up to 10 active patients</li><li>${ic('check')}Guided SOAP notes</li><li>${ic('check')}Patient timeline &amp; schedule</li></ul><a class="btn ghost" href="/signup">Start free</a></div>
  <div class="plan hot"><b>Premium</b><div class="price">PKR 2,000 <small>/ month</small></div><ul><li>${ic('check')}Unlimited active patients</li><li>${ic('check')}Progress graphs for pain, range of motion, strength</li><li>${ic('check')}Home plans via WhatsApp &amp; PDF</li><li>${ic('check')}Next-session checklist</li></ul><a class="btn" href="/signup">Start free, upgrade later</a></div></div></div></section>
 <section class="band alt" id="about"><div class="in"><div class="eyebrow">About us</div><h2>Built by students who asked clinicians first.</h2>
  <p class="sub">Physiowell started at Sukkur IBA University after surveying practising clinicians. What we heard shaped every screen: guided SOAP notes, progress graphs, home plans on WhatsApp, and no AI writing your clinical records.</p>
  <div class="team">${[['Ameer Hamza','AH'],['Ali Hamza','AH'],['Waseem Shareef','WS']].map(([n,i])=>`<div class="tm"><span class="av">${i}</span><b>${n}</b><small>Co-founder</small></div>`).join('')}</div>
  <div class="vals"><div class="val"><b>Our mission</b><p>Make good records the easy part of running a physiotherapy clinic.</p></div><div class="val"><b>Where we start</b><p>Independent clinics in Hyderabad, Sindh, then outward across Pakistan.</p></div><div class="val"><b>How we work</b><p>Ask clinicians, build the smallest useful thing, and keep patient data private.</p></div></div>
 </div></section>
 <section class="band" id="faq"><div class="in" style="max-width:820px"><div class="eyebrow">Questions</div><h2>Before you try it.</h2><div style="margin-top:18px">
  <details class="q"><summary>Who is Physiowell for?</summary><p>Independent physiotherapists and small clinics. Every clinic gets its own isolated workspace.</p></details>
  <details class="q"><summary>Do my patients need the app?</summary><p>No. You enter the data. Patients receive their home plan as a WhatsApp message or a printed PDF.</p></details>
  <details class="q"><summary>Does the app write my notes with AI?</summary><p>No. Only 1 of 9 clinicians we surveyed wanted automatic notes, so entry is guided and you decide what goes in the record.</p></details>
  <details class="q"><summary>How is patient data protected?</summary><p>Data is transmitted over HTTPS, stored in PostgreSQL with Row-Level Security so each clinic can only access its own records, and licence files are stored in private encrypted buckets.</p></details>
  <details class="q"><summary>How do you check that users are real physiotherapists?</summary><p>You provide your registration number (PMDC / PPTA / provincial) and optional licence document at sign-up for manual verification.</p></details>
 </div></div></section>
 <footer class="foot"><div class="in">${logo()}<span>Physiotherapy done well.</span><span class="row wrap" style="justify-content:center;gap:14px"><a href="https://instagram.com/physiowell.online" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;font-weight:600;text-decoration:none">${ic('insta')}@physiowell.online</a><span>·</span><a href="/privacy">Privacy Policy</a><span>·</span><a href="/terms">Terms of Service</a></span></div></footer>`;
}

function viewLegal(kind){
 const isPriv=kind==='privacy';
 return `<header class="nav"><div class="in">${logo()}<span></span><div class="row" style="justify-self:end"><a class="btn quiet sm" href="/">Back to home</a></div></div></header>
 <main class="page" style="max-width:780px;margin:0 auto">
  <h1>${isPriv?'Privacy Policy':'Terms of Service'}</h1>
  <p class="mute" style="margin:8px 0 22px">Last updated: November 2026</p>
  <div class="panel" style="display:grid;gap:14px">
   ${isPriv?`
   <p><b>1. Clinic Ownership:</b> Patient records, SOAP notes, appointments, and home exercise plans entered into Physiowell belong to the respective clinic and practitioner.</p>
   <p><b>2. Access &amp; Isolation:</b> All clinical records are stored in PostgreSQL with Row-Level Security (RLS) scoped to your clinic ID. Practitioner licence/ID documents are stored in private storage buckets.</p>
   <p><b>3. Patient Consent:</b> Practitioners are responsible for obtaining verbal or written patient consent before recording clinical data and logging consent in the patient profile.</p>
   <p><b>4. Data Export &amp; Retention:</b> You may export your clinic data in JSON format at any time from Account settings.</p>`:`
   <p><b>1. Intended Users:</b> Physiowell is designed for qualified, practising physiotherapists and rehabilitation clinics.</p>
   <p><b>2. Clinical Responsibility:</b> Rule-based SOAP evaluations and suggested exercise templates support clinical judgement and do not replace professional medical diagnosis or treatment decisions.</p>
   <p><b>3. Account Verification:</b> Practitioners must provide accurate registration details. Unverified accounts may be restricted if registration details cannot be confirmed.</p>
   <p><b>4. Plans:</b> The Free plan supports up to 10 active patients. Premium (PKR 2,000/month) unlocks unlimited active patients. You may cancel anytime and export your clinic data.</p>`}
  </div>
 </main>`;
}

/* ---------- views: auth ---------- */
function authSide(t,p){return `<div class="side">${logo()}<div><h2>${t}</h2><p>${p}</p></div><span style="font-size:13px;opacity:.85">Physiotherapy done well.</span></div>`}

function viewLogin(){
 const e=UI.errors;
 return `<div class="auth">${authSide('Welcome back to your clinic.','Pick up where the last session ended: history, graphs and the next-visit checklist.')}
 <div class="main"><form data-form="login" novalidate><a class="logo logo-sm" href="/">${LOGO_MARK}Physiowell</a><h1>Log in</h1>
  ${UI.info?`<div class="banner info">${ic('shield')}<span>${esc(UI.info)}</span></div>`:''}
  <label class="f">Email<input class="inp" id="l-email" name="email" type="email" autocomplete="username" placeholder="you@clinic.pk" value="${esc(e.v_email||'')}">${e.email?`<span class="err">${esc(e.email)}</span>`:''}</label>
  <label class="f">Password<input class="inp" id="l-pass" name="password" type="password" autocomplete="current-password">${e.password?`<span class="err">${esc(e.password)}</span>`:''}</label>
  ${e.form?`<span class="err">${esc(e.form)}</span>`:''}
  <div class="row"><a href="/forgot" style="font-size:13.5px;font-weight:600">Forgot password?</a></div>
  <button class="btn lg" type="submit" ${BUSY?'disabled':''}>${BUSY?'Signing in…':'Log in'}</button>
  <button class="btn ghost" type="button" data-act="demo">Try the demo clinic (offline preview)</button>
  <p class="mute" style="font-size:14px">New here? <a href="/signup">Create a free account</a></p></form></div></div>`;
}

function viewSignup(){
 const e=UI.errors,v=k=>esc(e['v_'+k]||'');
 return `<div class="auth">${authSide('Set up your clinic in two minutes.','Free for up to 10 active patients. Your registration number is reviewed before your account is marked verified.')}
 <div class="main"><form data-form="signup" novalidate><a class="logo logo-sm" href="/">${LOGO_MARK}Physiowell</a><h1>Create your account</h1>
  <div class="two"><label class="f">Your name<input class="inp" id="s-name" name="name" autocomplete="name" value="${v('name')}">${e.name?`<span class="err">${esc(e.name)}</span>`:''}</label>
  <label class="f">Clinic name<input class="inp" id="s-clinic" name="clinic" value="${v('clinic')}">${e.clinic?`<span class="err">${esc(e.clinic)}</span>`:''}</label></div>
  <div class="two"><label class="f">City<select class="inp" id="s-city" name="city"><option>Hyderabad</option><option>Karachi</option><option>Lahore</option><option>Islamabad</option><option>Sukkur</option><option>Other</option></select></label>
  <label class="f">Registration no.<small>PMDC / PPTA / provincial</small><input class="inp" id="s-reg" name="reg" value="${v('reg')}">${e.reg?`<span class="err">${esc(e.reg)}</span>`:''}</label></div>
  <label class="f">Email<input class="inp" id="s-email" name="email" type="email" autocomplete="username" value="${v('email')}">${e.email?`<span class="err">${esc(e.email)}</span>`:''}</label>
  <div class="two"><label class="f">Password<small>At least 8 characters</small><input class="inp" id="s-pass" name="password" type="password" autocomplete="new-password">${e.password?`<span class="err">${esc(e.password)}</span>`:''}</label>
  <label class="f">Confirm password<small>&nbsp;</small><input class="inp" id="s-pass2" name="password2" type="password" autocomplete="new-password">${e.password2?`<span class="err">${esc(e.password2)}</span>`:''}</label></div>
  <label class="f">Licence or ID photo <small>Optional. Stored privately for verification.</small><input class="inp" id="s-file" name="file" type="file" accept="image/*,.pdf"></label>
  <label class="chk"><input id="s-ok" name="ok" type="checkbox"><span>I am a practising physiotherapist and agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>. ${e.ok?`<span class="err">${esc(e.ok)}</span>`:''}</span></label>
  ${e.form?`<span class="err">${esc(e.form)}</span>`:''}
  <button class="btn lg" type="submit" ${BUSY?'disabled':''}>${BUSY?'Creating account…':'Create account'}</button>
  <p class="mute" style="font-size:14px">Already registered? <a href="/login">Log in</a></p></form></div></div>`;
}

function viewForgot(){
 const e=UI.errors;
 return `<div class="auth">${authSide('Reset your password.','Enter your clinic email and we will send you a secure reset link.')}
 <div class="main"><form data-form="forgot" novalidate><a class="logo logo-sm" href="/">${LOGO_MARK}Physiowell</a><h1>Forgot password</h1>
  ${UI.info?`<div class="banner info">${ic('shield')}<span>${esc(UI.info)}</span></div>`:''}
  <label class="f">Email<input class="inp" name="email" type="email" autocomplete="username" value="${esc(e.v_email||'')}">${e.email?`<span class="err">${esc(e.email)}</span>`:''}</label>
  ${e.form?`<span class="err">${esc(e.form)}</span>`:''}
  <button class="btn lg" type="submit" ${BUSY?'disabled':''}>${BUSY?'Sending…':'Send reset link'}</button>
  <p class="mute" style="font-size:14px"><a href="/login">Back to log in</a></p></form></div></div>`;
}

function viewReset(){
 const e=UI.errors;
 return `<div class="auth">${authSide('Choose a new password.','Use at least 8 characters for your clinic account.')}
 <div class="main"><form data-form="reset" novalidate><a class="logo logo-sm" href="/">${LOGO_MARK}Physiowell</a><h1>Set new password</h1>
  <label class="f">New password<input class="inp" name="password" type="password" autocomplete="new-password">${e.password?`<span class="err">${esc(e.password)}</span>`:''}</label>
  <label class="f">Confirm password<input class="inp" name="password2" type="password" autocomplete="new-password">${e.password2?`<span class="err">${esc(e.password2)}</span>`:''}</label>
  ${e.form?`<span class="err">${esc(e.form)}</span>`:''}
  <button class="btn lg" type="submit" ${BUSY?'disabled':''}>${BUSY?'Updating…':'Update password'}</button></form></div></div>`;
}

/* ---------- views: app ---------- */
const NAV=[['dashboard','Dashboard','dash'],['patients','Patients','users'],['schedule','Schedule','cal'],['plans','Home plans','plan'],['account','Account','user']];
function shell(active,title,body){
 const u=curUser();
 const links=NAV.map(n=>`<a class="nl ${active===n[0]?'on':''}" href="/${n[0]}">${ic(n[2])}${n[1]}</a>`).join('');
 const bn=NAV.map(n=>`<a class="${active===n[0]?'on':''}" href="/${n[0]}">${ic(n[2])}${n[1].replace('Home plans','Plans')}</a>`).join('');
 return `<div class="shell"><aside class="side-nav" aria-label="Main">${logo()}${links}<div class="who"><div class="avatar" style="width:36px;height:36px;font-size:13px">${esc(initials(u.name))}</div><div style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name)}</b><span class="mute" style="font-size:12px">${u.isDemo?'Demo preview':u.plan==='premium'?'Premium':'Free plan'}</span></div></div></aside>
 <div class="main"><div class="top"><div class="bar"><a class="logo logo-sm" href="/dashboard" aria-label="Physiowell dashboard">${LOGO_MARK}</a><label class="srch"><span class="sr">Search patients</span>${ic('search')}<input class="inp" id="gsearch" data-q placeholder="Search patients" value="${esc(UI.q)}" autocomplete="off"></label><span class="sp"></span><button class="btn sm" data-act="addpatient">${ic('plus')}<span class="hide-sm">New patient</span></button></div></div>
 <main class="page" id="page">${u.isDemo?`<div class="banner warn" style="margin-bottom:16px"><span><b>Demo preview mode.</b> Changes stay only in this browser. <a href="/signup" data-act="logout">Create a real clinic account</a> to save to the cloud.</span></div>`:''}${body}</main></div></div><nav class="bnav" aria-label="Main">${bn}</nav>`;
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
 const free=u.plan!=='premium';const limit=u.activeLimit||FREE_LIMIT;
 const hr=new Date().getHours();const greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
 return shell('dashboard','Dashboard',`
 <div class="head"><div><div class="mute" style="font-weight:600">${esc(fmt(TODAY(),{weekday:'long',day:'numeric',month:'long'}))}</div><h1>${greet}, ${esc(u.name.split(' ')[0])}</h1></div></div>
 ${!u.isDemo&&u.verified!=='verified'?`<div class="banner info" style="margin-bottom:16px">${ic('shield')}<span><b>Verification ${esc(u.verified)}.</b> Your registration number (${esc(u.reg)}) is pending human review. You can use all features meanwhile.</span></div>`:''}
 <div class="grid g4" style="margin-bottom:16px">
  <div class="tile"><small>Active patients</small><b class="num">${act}</b>${free?`<div class="meter" aria-label="${act} of ${limit} free-plan patients"><i style="width:${Math.min(100,act/limit*100)}%"></i></div><em>${act} of ${limit} on the free plan</em>`:'<em>Premium: unlimited</em>'}</div>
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
 if(q)L=L.filter(p=>(p.name+' '+p.complaint+' '+(p.phone||'')).toLowerCase().includes(q));
 const cnt=f=>DATA.patients.filter(p=>f==='all'||p.status===f).length;
 return shell('patients','Patients',`<div class="head"><h1>Patients</h1><span class="sp"></span><button class="btn" data-act="addpatient">${ic('plus')}New patient</button></div>
 <div class="tabs" role="tablist">${[['active','Active'],['resolved','Resolved'],['all','All']].map(t=>`<button class="tab ${UI.pfilter===t[0]?'on':''}" data-act="pfilter" data-v="${t[0]}" role="tab">${t[1]} <span class="mute">${cnt(t[0])}</span></button>`).join('')}</div>
 <div class="panel"><div class="list" id="plist">${L.length?L.map(patientRow).join(''):`<div class="empty">${q?'No patient matches “'+esc(UI.q)+'”.':'No patients here yet. Add your first with “New patient”.'}</div>`}</div></div>`);
}

function metricCfg(p,m){
 const s=p.sessions;const labels=s.map(x=>'Session '+x.n+' · '+fmt(x.date));const short=s.map(x=>'S'+x.n);
 if(m==='pain')return {vals:s.map(x=>x.pain),labels,short,min:0,max:10,ticks:[0,2,4,6,8,10],unit:'/10',name:'Pain (VAS)',note:'Lower is better'};
 if(m==='rom'){const mx=Math.ceil(Math.max(p.romTarget,...s.map(x=>x.rom),10)/20)*20;const step=mx/4;return {vals:s.map(x=>x.rom),labels,short,min:0,max:mx,ticks:[0,step,step*2,step*3,mx],unit:'°',name:p.romLabel,target:p.romTarget,note:'Higher is better'}}
 return {vals:s.map(x=>x.mmt),labels,short,min:0,max:5,ticks:[0,1,2,3,4,5],unit:'/5',name:'Strength (MMT)',note:'Higher is better'};
}

 const MSK_TESTS=['SLR','Slump','Spurling’s','Hawkins-Kennedy','Neer’s','Empty Can','McMurray','Lachman','Anterior Drawer','FABER','Ober’s','Phalen’s','Tinel’s'];
function assessmentPage(p){
 const a=p.assessment||{};
 const msk=Array.isArray(a.mskTests)?a.mskTests:[];
 const opt=(list,val)=>list.map(o=>`<option value="${esc(o)}" ${(val||'')===o?'selected':''}>${esc(o)}</option>`).join('');
 return `<form data-form="assessment" data-p="${p.id}" class="grid" style="gap:16px" novalidate>
  <div class="panel"><h3>Goals</h3>
   <div class="grid g2">
    <label class="f">Short-term goals <small>1–2 weeks (e.g. pain ≤ 3/10, sit 45 min)</small><textarea class="inp" name="shortTermGoals" placeholder="e.g. Reduce pain from 8/10 to 4/10 and improve sleep within 2 weeks">${esc(p.shortTermGoals||'')}</textarea></label>
    <label class="f">Long-term goals <small>4–8 weeks (e.g. return to work / sport)</small><textarea class="inp" name="longTermGoals" placeholder="e.g. Full pain-free lumbar flexion (90°) and return to daily walking">${esc(p.longTermGoals||'')}</textarea></label>
   </div>
  </div>
  <div class="panel"><h3>Neurological Scales</h3>
   <div class="grid g3">
    <label class="f">GCS (Glasgow Coma Scale)<select class="inp" name="gcs">${opt(['N/A','15/15 (Normal)','14/15','13/15 (Mild)','9–12 (Moderate)','3–8 (Severe)'],a.gcs||'N/A')}</select></label>
    <label class="f">ASIA Scale <small>Spinal cord injury</small><select class="inp" name="asia">${opt(['N/A','Grade A — Complete','Grade B — Sensory Incomplete','Grade C — Motor Incomplete (<3/5)','Grade D — Motor Incomplete (≥3/5)','Grade E — Normal'],a.asia||'N/A')}</select></label>
    <label class="f">Hoehn &amp; Yahr <small>Parkinson’s staging</small><select class="inp" name="hoehnYahr">${opt(['N/A','Stage 1 — Unilateral','Stage 1.5 — Unilateral + axial','Stage 2 — Bilateral, no balance issue','Stage 2.5 — Mild bilateral (pull test recovery)','Stage 3 — Postural instability','Stage 4 — Severe disability','Stage 5 — Wheelchair / bedridden'],a.hoehnYahr||'N/A')}</select></label>
   </div>
   <label class="f" style="margin-top:12px">GCS / Neuro scale notes <small>Optional (e.g. E4 V5 M6, sensory level)</small><input class="inp" name="neuroNotes" value="${esc(a.neuroNotes||'')}" placeholder="e.g. E4 V5 M6 · alert and oriented"></label>
  </div>
  <div class="panel"><h3>MMT, Dermatomes &amp; Myotomes</h3>
   <label class="f" style="margin-bottom:12px">MMT (Manual Muscle Testing)<small>Key muscle groups and grades (0–5)</small><textarea class="inp" name="mmtSummary" placeholder="e.g. Quadriceps 4/5 R, Hamstrings 4/5 R, Gluteus medius 3+/5">${esc(a.mmtSummary||'')}</textarea></label>
   <div class="grid g2">
    <div class="grid" style="gap:10px">
     <label class="f">Dermatomes (Sensory)<select class="inp" name="dermatomesStatus">${opt(['N/A','Intact','Reduced (Hypoesthesia)','Absent (Anesthesia)','Paresthesia / Tingling'],a.dermatomesStatus||'N/A')}</select></label>
     <label class="f">Dermatome level &amp; notes<input class="inp" name="dermatomesNotes" value="${esc(a.dermatomesNotes||'')}" placeholder="e.g. Reduced light touch L5 lateral leg"></label>
    </div>
    <div class="grid" style="gap:10px">
     <label class="f">Myotomes (Motor)<select class="inp" name="myotomesStatus">${opt(['N/A','Intact (5/5)','Weakness present'],a.myotomesStatus||'N/A')}</select></label>
     <label class="f">Myotome level &amp; notes<input class="inp" name="myotomesNotes" value="${esc(a.myotomesNotes||'')}" placeholder="e.g. L4–L5 ankle dorsiflexion 4/5"></label>
    </div>
   </div>
  </div>
  <div class="panel"><h3>Special Tests &amp; Musculoskeletal Special Tests</h3>
   <div class="f" style="margin-bottom:12px"><span style="font-weight:600;font-size:13.5px">Musculoskeletal special tests</span>
    <div class="chips" style="margin-top:6px">${MSK_TESTS.map(t=>`<button type="button" class="chip ${msk.includes(t)?'on':''}" data-act="msktest" data-p="${p.id}" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
   </div>
   <div class="grid g2">
    <label class="f">Musculoskeletal test findings<textarea class="inp" name="mskNotes" placeholder="e.g. SLR positive at 45° left; McMurray negative">${esc(a.mskNotes||'')}</textarea></label>
    <label class="f">Other special tests <small>Neuro / balance / vestibular</small><textarea class="inp" name="specialTests" placeholder="e.g. Babinski negative, Romberg negative, TUG 11s">${esc(a.specialTests||'')}</textarea></label>
   </div>
  </div>
  <div class="panel"><h3>Radiographic Data</h3>
   <label class="f">X-ray, MRI, CT or Ultrasound findings<textarea class="inp" name="radiographicData" placeholder="e.g. MRI lumbar spine (10 Nov): L4–L5 mild posterolateral disc bulge, no cord compression">${esc(a.radiographicData||'')}</textarea></label>
   <div class="row" style="margin-top:14px"><span class="sp"></span><button class="btn" type="submit" ${BUSY?'disabled':''}>${ic('check')}${BUSY?'Saving…':'Save assessment &amp; goals'}</button></div>
  </div>
 </form>`;
}

function viewPatient(id){
 const p=getP(id);if(!p)return shell('patients','Patients','<div class="empty">Patient not found. <a href="/patients">Back to patients</a></div>');
 const s=p.sessions,l=last(p),f=s[0],att=needsAttention(p);
 const a=p.assessment||{};
 const caseObj=CLIN.CASE_TYPES.find(c=>c.id===a.caseType);
 const tabs=[['timeline','Timeline'],['assessment','Assessment'],['soap','SOAP'],['progress','Progress'],['plan','Home plan']];
 let body='';
 if(UI.ptab==='timeline'){
  body=`<div class="grid g2"><div class="panel"><h3>Session timeline</h3>${s.length?`<div class="tl">${s.slice().reverse().map(x=>`<div><div class="row wrap"><b>Session ${x.n}</b><span class="mute">${esc(fmtL(x.date))}</span><span class="pill grey">Pain ${x.pain}/10</span><span class="sp"></span><button class="btn sm quiet" data-act="editsession" data-p="${p.id}" data-s="${x.id}">${ic('edit')}Edit</button></div><div class="soapl"><div><b style="color:var(--s)">S</b>${esc(x.s)}</div><div><b style="color:var(--o)">O</b>${esc(x.o)}</div><div><b style="color:var(--a)">A</b>${esc(x.a)}</div><div><b style="color:var(--p)">P</b>${esc(x.p)}</div>${(x.interventions&&x.interventions.length)||(x.modalities&&x.modalities.length)?`<div style="margin-top:4px">${(x.interventions||[]).map(i=>`<span class="pill" style="margin:2px 4px 2px 0">${esc(i)}</span>`).join('')}${(x.modalities||[]).map(m=>`<span class="pill grey" style="margin:2px 4px 2px 0">${esc(m)}</span>`).join('')}</div>`:''}</div></div>`).join('')}</div>`:'<div class="empty">No sessions yet. Start the first with “New session”.</div>'}</div>
  <div class="grid" style="align-content:start"><div class="panel"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Next visit</h3><span class="sp"></span><button class="btn sm soft" data-act="bookvisit" data-p="${p.id}">${p.next?'Edit visit':'Book visit'}</button></div>${p.next?`<div class="row" style="margin-bottom:10px"><div><b style="font-size:17px">${esc(fmtL(p.next.date))}, ${tm(p.next.time)}</b><div class="mute" style="font-size:13px">Session ${s.length+1}</div></div><span class="sp"></span><button class="btn sm ${p.next.confirmed?'soft':''}" data-act="confirm" data-v="${p.id}">${p.next.confirmed?'Confirmed':'Confirm'}</button></div>
   <h3 style="margin-top:14px">Review at this visit</h3>${p.next.checklist.length?p.next.checklist.map((c,i)=>`<label class="chk" style="margin-bottom:8px"><input type="checkbox" data-act="tick" data-p="${p.id}" data-i="${i}" ${c.done?'checked':''}><span>${esc(c.t)}</span></label>`).join(''):'<div class="mute" style="font-size:13px">No checklist items.</div>'}
   <div style="margin-top:10px"><button class="btn sm quiet" data-act="cancelvisit" data-p="${p.id}">Cancel visit</button></div>`:'<div class="empty" style="padding:10px 0">No visit booked.</div>'}</div>
  <div class="panel"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Goals &amp; Details</h3><span class="sp"></span><button class="btn sm quiet" data-act="editpatient" data-p="${p.id}">${ic('edit')}Edit</button></div><div class="list"><div class="li"><span class="mute">Phone</span><span class="sp"></span><span class="mono">${esc(p.phone||'–')}</span></div><div class="li"><span class="mute">Case setting</span><span class="sp"></span><b>${esc(caseObj?caseObj.label:'OPD (Outpatient)')}</b></div>${a.region?`<div class="li"><span class="mute">Region</span><span class="sp"></span><b>${esc(a.region)}</b></div>`:''}<div class="li"><span class="mute">Onset</span><span class="sp"></span><b>${esc(p.onset||'–')}</b></div><div class="li"><span class="mute">Status</span><span class="sp"></span><b style="text-transform:capitalize">${esc(p.status)}</b></div><div class="li"><span class="mute">Consent</span><span class="sp"></span>${p.consentRecordedAt?'<span class="pill good">Recorded</span>':'<span class="pill warn">Not logged</span>'}</div>${p.shortTermGoals?`<div class="li" style="align-items:flex-start"><span class="mute">Short-term goals</span><span class="sp"></span><span style="text-align:right;max-width:65%">${esc(p.shortTermGoals)}</span></div>`:''}${p.longTermGoals?`<div class="li" style="align-items:flex-start"><span class="mute">Long-term goals</span><span class="sp"></span><span style="text-align:right;max-width:65%">${esc(p.longTermGoals)}</span></div>`:''}${p.medicalHistory?`<div class="li" style="align-items:flex-start"><span class="mute">History</span><span class="sp"></span><span style="text-align:right;max-width:65%">${esc(p.medicalHistory)}</span></div>`:''}</div></div></div></div>`;
 } else if(UI.ptab==='assessment'){
  body=CLIN.renderAssessmentWorkspace(p,USER,UI.asec,BUSY);
 } else if(UI.ptab==='progress'){
  const c=metricCfg(p,UI.metric);const d=c.vals.length>1?c.vals[c.vals.length-1]-c.vals[0]:0;
  body=`<div class="panel"><div class="row wrap" style="margin-bottom:12px"><div class="chips" role="tablist">${[['pain','Pain (NPRS)'],['rom','Range of motion'],['mmt','Strength']].map(m=>`<button class="chip ${UI.metric===m[0]?'on':''}" data-act="metric" data-v="${m[0]}">${m[1]}</button>`).join('')}</div><span class="sp"></span><span class="mute" style="font-size:13px">${c.note}</span></div>
  ${s.length?lineChart(c):'<div class="empty">Record a session to start the graph.</div>'}
  ${s.length>1?`<div class="row wrap" style="margin-top:14px"><span class="pill ${(UI.metric==='pain'?d<0:d>0)?'good':d===0?'grey':'warn'}">${c.name}: ${c.vals[0]}${c.unit} → ${c.vals[c.vals.length-1]}${c.unit} (${d>0?'+':''}${d})</span><span class="mute" style="font-size:13px">Hover a point for the session details.</span></div>`:''}</div>
  ${CLIN.renderProgressComparison(p,UI.pinterval)}
  <div class="panel scroll" style="margin-top:16px"><h3>All measurements</h3><table class="t"><thead><tr><th>Session</th><th>Date</th><th>Pain</th><th>${esc(p.romLabel)}</th><th>Strength</th></tr></thead><tbody>${s.map(x=>`<tr><td>${x.n}</td><td>${esc(fmt(x.date))}</td><td class="num">${x.pain}/10</td><td class="num">${x.rom}°</td><td class="num">${x.mmt}/5</td></tr>`).join('')}</tbody></table></div>`;
 } else if(UI.ptab==='soap')body=soapPage(p);else body=planEditor(p);
 return shell('patients','Patients',`<div class="row" style="margin-bottom:14px"><a class="btn sm quiet" href="/patients">${ic('back')}Patients</a><span class="sp"></span><button class="btn sm quiet" data-act="editpatient" data-p="${p.id}">${ic('edit')}Edit patient</button></div>
 <div class="head"><div class="avatar" style="width:56px;height:56px;font-size:19px">${esc(initials(p.name))}</div><div><h1>${esc(p.name)} ${caseObj?`<span class="pill grey" style="vertical-align:middle">${esc(caseObj.label.split(' ')[0])}</span>`:''} ${p.sample?'<span class="pill grey" style="vertical-align:middle">Sample</span>':''}</h1><div class="mute">${esc(p.age)} y, ${esc(p.sex)} · ${esc(p.complaint)} ${att?`· <span style="color:var(--warn);font-weight:700">${esc(att)}</span>`:''}</div></div><span class="sp"></span><button class="btn" data-act="newsession" data-v="${p.id}">${ic('plus')}New session</button></div>
 <div class="grid g4" style="margin-bottom:16px"><div class="tile"><small>Sessions</small><b class="num">${s.length}</b></div><div class="tile"><small>Pain now</small><b class="num">${l?l.pain+'/10':'–'}</b><em>${f&&l&&s.length>1?'from '+f.pain+'/10 at start':''}</em></div><div class="tile"><small>${esc(p.romLabel)}</small><b class="num">${l?l.rom+'°':'–'}</b><em>goal ${p.romTarget}°</em></div><div class="tile"><small>Goal progress</small><b class="num">${l?l.goal+'%':'–'}</b><div class="meter"><i style="width:${l?l.goal:0}%"></i></div></div></div>
 <div class="tabs" role="tablist">${tabs.map(t=>`<button class="tab ${UI.ptab===t[0]?'on':''}" data-act="ptab" data-v="${t[0]}" role="tab">${t[1]}</button>`).join('')}</div>${body}`);
}

function formatWaNumber(phone){
 let n=String(phone||'').replace(/\D/g,'');
 if(!n)return '';
 if(n.startsWith('00'))n=n.slice(2);
 else if(n.startsWith('0'))n='92'+n.slice(1);
 else if(n.length===10&&n.startsWith('3'))n='92'+n;
 return n;
}
function planText(p,pdfUrl){
 const u=curUser();const ex=p.plan.exercises;
 let t=`Hello ${p.name.split(' ')[0]}, here is your home exercise plan from ${u.clinic}:\n\n`;
 t+=ex.length?ex.map((e,i)=>`${i+1}. ${e.name}: ${e.sets} sets × ${e.reps} reps, ${e.freq.toLowerCase()}`).join('\n'):'(No exercises added yet)';
 if(p.plan.precautions)t+=`\n\nPrecautions: ${p.plan.precautions}`;
 if(p.next)t+=`\n\nNext visit: ${fmtL(p.next.date)}, ${tm(p.next.time)}`;
 if(pdfUrl)t+=`\n\nDownload your illustrated PDF home plan:\n${pdfUrl}`;
 return t;
}
function waLink(p,pdfUrl){
 const n=formatWaNumber(p.phone);
 return 'https://wa.me/'+n+'?text='+encodeURIComponent(planText(p,pdfUrl));
}

function planEditor(p){
 const ex=p.plan.exercises;
 const waNum=formatWaNumber(p.phone);
 return `<div class="grid g2"><div class="panel"><h3>Exercises</h3>${ex.length?`<div class="list">${ex.map((e,i)=>`<div class="li exrow"><div class="hide-sm" style="width:178px;flex:none">${exFig(e.name)}</div><div class="tx"><b>${esc(e.name)}</b><span>${esc((EXV[e.name]||{}).cue||'')}</span></div>
  <label class="f" style="width:64px"><span class="sr">Sets</span><input class="inp" type="number" min="1" max="10" value="${e.sets}" data-ex="${i}" data-k="sets" data-p="${p.id}" aria-label="Sets for ${esc(e.name)}"></label>×
  <label class="f" style="width:64px"><span class="sr">Reps</span><input class="inp" type="number" min="1" max="50" value="${e.reps}" data-ex="${i}" data-k="reps" data-p="${p.id}" aria-label="Reps for ${esc(e.name)}"></label>
  <label class="f hide-sm" style="width:128px"><span class="sr">Frequency</span><select class="inp" data-ex="${i}" data-k="freq" data-p="${p.id}" aria-label="Frequency for ${esc(e.name)}">${['Daily','Twice daily','Every other day','3 times a week'].map(o=>`<option ${o===e.freq?'selected':''}>${o}</option>`).join('')}</select></label>
  <button class="btn sm quiet" data-act="rmex" data-p="${p.id}" data-i="${i}" aria-label="Remove ${esc(e.name)}">Remove</button></div>`).join('')}</div>`:'<div class="empty">No exercises yet.</div>'}
  <div class="row" style="margin-top:12px"><label class="f sp"><span class="sr">Add exercise</span><select class="inp" id="addex">${LIB.filter(n=>!ex.some(e=>e.name===n)).map(n=>`<option>${esc(n)}</option>`).join('')}</select></label><button class="btn soft" data-act="addex" data-p="${p.id}">${ic('plus')}Add</button></div>
  <details style="margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg)">
   <summary style="cursor:pointer;font-weight:700;font-size:13.5px;color:var(--brand-ink)">+ Add custom exercise (auto-generates Start / Finish visual)</summary>
   <form data-form="addcustomex" data-p="${p.id}" class="grid" style="gap:10px;margin-top:10px" novalidate>
    <div class="two">
     <label class="f">Exercise name<input class="inp" name="name" placeholder="e.g. Clamshells, Hamstring stretch" required></label>
     <label class="f">Body area<select class="inp" name="area">${CLIN.REGIONS.map(r=>`<option>${esc(r)}</option>`).join('')}</select></label>
    </div>
    <label class="f">Visual pose style<select class="inp" name="poseFrom"><option value="">Auto-match visual from name &amp; area</option>${BASE_LIB.map(n=>`<option value="${esc(n)}">Style: ${esc(n)}</option>`).join('')}</select></label>
    <label class="f">Patient instruction cue<input class="inp" name="cue" placeholder="e.g. Lie on your side, keep feet together and lift top knee slowly."></label>
    <div class="row"><span class="sp"></span><button type="submit" class="btn sm">${ic('plus')}Create &amp; add to plan</button></div>
   </form>
  </details>
  <label class="f" style="margin-top:16px">Precautions<textarea class="inp" id="prec" data-prec="${p.id}">${esc(p.plan.precautions||'')}</textarea></label>
  ${ex.length?`<details style="margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg)">
   <summary style="cursor:pointer;font-weight:700;font-size:13px;color:var(--mute)">Save these exercises as a reusable suggested plan</summary>
   <form data-form="savecustomplan" data-p="${p.id}" class="grid" style="gap:10px;margin-top:10px" novalidate>
    <div class="two">
     <label class="f">Plan title<input class="inp" name="title" placeholder="e.g. Post-ACL Phase 1" required></label>
     <label class="f">For whom<input class="inp" name="who" placeholder="e.g. Weeks 1–3 knee rehab"></label>
    </div>
    <div class="row"><span class="sp"></span><button type="submit" class="btn sm soft">Save to suggested plans</button></div>
   </form>
  </details>`:''}</div>
  <div class="panel" style="align-self:start"><h3>Send PDF to ${esc(p.name.split(' ')[0])}</h3>
  <label class="f" style="margin-bottom:12px">Patient WhatsApp number <small id="wa-status">${waNum?'Will open WhatsApp chat for +'+esc(waNum):'Enter patient number (e.g. 0300-1234567)'}</small><input class="inp" id="plan-phone" type="tel" placeholder="03xx-xxxxxxx" value="${esc(p.phone||'')}" data-pphone="${p.id}"></label>
  <div class="sheet" style="white-space:pre-wrap">${esc(planText(p))}</div>
  <div class="row wrap" style="margin-top:12px">
   <button class="btn" data-act="sendpdfwa" data-p="${p.id}" ${BUSY?'disabled':''}>${ic('chat')}${BUSY?'Preparing PDF…':'Send PDF on WhatsApp'}</button>
   <button class="btn soft" data-act="downloadpdf" data-p="${p.id}">${ic('print')}Download PDF</button>
   <button class="btn quiet" data-act="copyplan" data-p="${p.id}">${ic('copy')}Copy text</button>
  </div>
  ${p.plan.sentOn?`<p class="mute" style="margin-top:10px;font-size:13px">Last sent ${esc(fmtL(p.plan.sentOn))}.</p>`:''}
  <p class="mute" style="margin-top:8px;font-size:12.5px">Generates an illustrated PDF home plan and opens WhatsApp directly to the patient’s number.</p>
  </div></div>${suggest(p.id)}`;
}

function viewSession(id,editSessionId){
 const p=getP(id);if(!p)return shell('patients','Patients','<div class="empty">Patient not found.</div>');
 const editing=editSessionId?p.sessions.find(x=>x.id===editSessionId):null;
 const key=editSessionId?id+':'+editSessionId:id;
 if(DRAFT_FOR!==key){
  if(editing){
   DRAFT={editId:editing.id,tab:'S',pain:editing.pain,rom:editing.rom,mmt:editing.mmt,goal:editing.goal,s:editing.s,o:editing.o,a:editing.a,p:editing.p,tests:(editing.tests||[]).slice(),interventions:(editing.interventions||[]).slice(),modalities:(editing.modalities||[]).slice(),ex:p.plan.exercises.map(e=>e.name),status:p.status,nextDate:'',nextTime:'17:00',check:''};
  } else {
   const l=last(p)||{pain:5,rom:Math.round(p.romTarget/2),mmt:3,goal:0};
   DRAFT={editId:null,tab:'S',pain:l.pain,rom:l.rom,mmt:l.mmt,goal:l.goal,s:'',o:'',a:'',p:'',tests:[],interventions:[],modalities:[],ex:p.plan.exercises.map(e=>e.name),status:p.status,nextDate:dstr(7),nextTime:'17:00',check:'Re-test '+p.romLabel.toLowerCase()+'\nReview home exercise compliance'};
  }
  DRAFT_FOR=key;
 }
 const d=DRAFT,n=editing?editing.n:p.sessions.length+1;
 const T=[['S','Subjective','sbg'],['O','Objective','obg'],['A','Assessment','abg'],['P','Plan','pbg']];
 let f='';
 if(d.tab==='S')f=`<h3 style="color:var(--s)">What the patient reports</h3>
  <label class="f">Pain on movement (VAS): <b class="num" id="v-pain">${d.pain}/10</b><input class="range" type="range" min="0" max="10" step="1" value="${d.pain}" data-bind="pain" data-out="v-pain" data-suf="/10" aria-label="Pain score"></label>
  <label class="f">Patient's own account<small>Complaint, changes since last visit, function</small><textarea class="inp" id="d-s" data-bind="s" placeholder="e.g. Sitting 45 minutes is near pain-free. Slept better this week.">${esc(d.s)}</textarea></label>`;
 if(d.tab==='O')f=`<h3 style="color:var(--o)">What you found</h3><div class="field-row">
  <label class="f">${esc(p.romLabel)} (°)<small>Goal ${p.romTarget}°</small><input class="inp" id="d-rom" type="number" min="0" max="200" value="${d.rom}" data-bind="rom"></label>
  <label class="f">Strength (MMT 0 to 5)<select class="inp" id="d-mmt" data-bind="mmt">${[0,1,2,3,4,5].map(v=>`<option ${+d.mmt===v?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="f"><span style="font-weight:600;font-size:13.5px">Special tests</span><div class="chips" style="margin-top:6px">${['SLR negative','SLR positive','Palpation tender','Slump','Empty can','McMurray','Lachman'].map(t=>`<button type="button" class="chip ${d.tests.includes(t)?'on':''}" data-act="dtest" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
  <label class="f">Observation and palpation<textarea class="inp" id="d-o" data-bind="o" placeholder="Posture, swelling, tenderness, movement quality">${esc(d.o)}</textarea></label>`;
 if(d.tab==='A')f=`<h3 style="color:var(--a)">Your interpretation</h3>
  <label class="f">Assessment<textarea class="inp" id="d-a" data-bind="a" placeholder="e.g. Mechanical low back pain improving. Flexion regained.">${esc(d.a)}</textarea></label>
  <label class="f">Progress toward the goal: <b class="num" id="v-goal">${d.goal}%</b><input class="range" type="range" min="0" max="100" step="5" value="${d.goal}" data-bind="goal" data-out="v-goal" data-suf="%" aria-label="Goal progress"></label>
  ${editing?'':`<label class="f">Case status<select class="inp" id="d-status" data-bind="status"><option value="active" ${d.status==='active'?'selected':''}>Active</option><option value="resolved" ${d.status==='resolved'?'selected':''}>Resolved, discharge</option></select></label>`}`;
 if(d.tab==='P'){
  const cl=(USER&&USER.customLists)||{};
  const allInt=CLIN.mergeList(CLIN.INTERVENTIONS,cl.interventions);
  const allMod=CLIN.mergeList(CLIN.MODALITIES,cl.modalities);
  const isHomeVisit=p.assessment&&p.assessment.caseType==='home';
  f=`<h3 style="color:var(--p)">1. Treatment delivered in this session</h3>
  <div class="f"><span style="font-weight:600;font-size:13.5px">Interventions <small>(tap all delivered)</small></span><div class="chips" style="margin-top:6px">${allInt.map(t=>`<button type="button" class="chip ${d.interventions.includes(t)?'on':''}" data-act="dint" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
  <div class="row"><input class="inp" id="cust-int" placeholder="Add custom intervention..."><button type="button" class="btn sm soft" data-act="addcustom" data-p="${p.id}" data-kind="intervention">+ Add</button></div>
  <div class="f"><span style="font-weight:600;font-size:13.5px">Modalities &amp; equipment used <small>(tap all used)</small></span><div class="chips" style="margin-top:6px">${allMod.map(t=>`<button type="button" class="chip ${d.modalities.includes(t)?'on':''}" data-act="dmod" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
  <div class="row"><input class="inp" id="cust-mod" placeholder="Add custom modality / equipment..."><button type="button" class="btn sm soft" data-act="addcustom" data-p="${p.id}" data-kind="modality">+ Add</button></div>
  <label class="f">Session treatment notes <small>Optional${isHomeVisit?' · include caregiver instructions':''}</small><textarea class="inp" id="d-p" data-bind="p" placeholder="e.g. Core stability progression, soft-tissue release">${esc(d.p)}</textarea></label>
  ${editing?'':`<h3 style="color:var(--p);margin-top:6px">2. Treatment recommended for home</h3>
  <div class="f"><span style="font-weight:600;font-size:13.5px">Home exercises <small>(tap to assign)</small></span><div class="chips" style="margin-top:6px">${LIB.map(t=>`<button type="button" class="chip ${d.ex.includes(t)?'on':''}" data-act="dex" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
  <div class="field-row"><label class="f">Next visit<input class="inp" id="d-nd" type="date" value="${d.nextDate}" min="${TODAY()}" data-bind="nextDate"></label><label class="f">Time<input class="inp" id="d-nt" type="time" value="${d.nextTime}" data-bind="nextTime"></label></div>
  <label class="f">Review at next visit<small>One item per line. Leave the date empty for no next visit.</small><textarea class="inp" id="d-check" data-bind="check">${esc(d.check)}</textarea></label>`}`;
 }
 const idx=T.findIndex(t=>t[0]===d.tab);
 return shell('patients','Patients',`<div class="row" style="margin-bottom:14px"><a class="btn sm quiet" href="/patient/${p.id}">${ic('back')}${esc(p.name)}</a></div>
 <div class="head"><div><h1>${editing?`Edit Session ${n}`:`Session ${n}`}</h1><div class="mute">${esc(p.name)} · ${esc(fmtL(editing?editing.date:TODAY()))}</div></div></div>
 <div class="panel" style="max-width:760px"><div class="stabs" role="tablist">${T.map(t=>`<button class="stab ${t[2]} ${d.tab===t[0]?'on':''}" data-act="stab" data-v="${t[0]}" role="tab"><span style="font-size:17px">${t[0]}</span><small>${t[1]}</small></button>`).join('')}</div>
 <div class="grid" style="gap:16px">${f}</div>
 <div class="row" style="margin-top:20px">${idx>0?`<button class="btn quiet" data-act="stab" data-v="${T[idx-1][0]}">Back</button>`:''}<span class="sp"></span>${idx<3?`<button class="btn" data-act="stab" data-v="${T[idx+1][0]}">Next: ${T[idx+1][1]} ${ic('arrow')}</button>`:`<button class="btn" data-act="savesession" data-v="${p.id}" ${BUSY?'disabled':''}>${ic('check')}${BUSY?'Saving…':editing?'Update session':'Save session'}</button>`}</div></div>`);
}

function viewSchedule(){
 const A=DATA.patients.filter(p=>p.next&&p.status==='active').sort((a,b)=>(a.next.date+a.next.time).localeCompare(b.next.date+b.next.time));
 const t=TODAY();const groups=[['Overdue',A.filter(p=>p.next.date<t)],['Today',A.filter(p=>p.next.date===t)],['Next 7 days',A.filter(p=>p.next.date>t&&p.next.date<=dstr(7))],['Later',A.filter(p=>p.next.date>dstr(7))]];
 const row=p=>`<div class="li"><div style="min-width:78px"><b class="num">${tm(p.next.time)}</b><span class="mute" style="font-size:12px;display:block">${esc(fmtL(p.next.date))}</span></div><div class="tx click" data-go="patient-${p.id}" style="cursor:pointer"><b>${esc(p.name)}</b><span>Session ${p.sessions.length+1} · ${esc(p.complaint)}</span></div>
  <label class="f hide-sm" style="width:150px"><span class="sr">Reschedule</span><input class="inp" type="date" value="${p.next.date}" data-resched="${p.id}" aria-label="Reschedule ${esc(p.name)}"></label>
  <button class="btn sm ${p.next.confirmed?'soft':''}" data-act="confirm" data-v="${p.id}">${p.next.confirmed?'Confirmed':'Confirm'}</button></div>`;
 return shell('schedule','Schedule',`<div class="head"><h1>Schedule</h1><span class="mute">Visits booked for active patients.</span></div>
 ${A.length?groups.filter(g=>g[1].length).map(g=>`<div class="panel" style="margin-bottom:16px"><h3>${g[0]} ${g[0]==='Overdue'?'<span class="pill crit">'+g[1].length+'</span>':'<span class="pill grey">'+g[1].length+'</span>'}</h3><div class="list">${g[1].map(row).join('')}</div></div>`).join(''):'<div class="panel"><div class="empty">No visits booked. Book one from a patient’s page or at the end of a session.</div></div>'}`);
}

function viewPlans(){
 const L=DATA.patients.filter(p=>p.status==='active');
 return shell('plans','Home plans',`<div class="head"><h1>Home plans</h1><span class="mute">Open a patient's plan to edit exercises, print PDF, or send on WhatsApp.</span></div>
 <div class="panel"><div class="list">${L.length?L.map(p=>`<div class="li click" data-go="patient-${p.id}" data-tab="plan"><div class="avatar">${esc(initials(p.name))}</div><div class="tx"><b>${esc(p.name)}</b><span>${p.plan.exercises.length?p.plan.exercises.map(e=>esc(e.name)).join(', '):'No exercises yet'}</span></div>${p.plan.sentOn?`<span class="pill good">Sent ${esc(fmt(p.plan.sentOn))}</span>`:'<span class="pill grey">Not sent</span>'}</div>`).join(''):'<div class="empty">No active patients.</div>'}</div></div>${L.length?suggest(null):''}${library()}`);
}

function viewAccount(){
 const u=curUser();const limit=u.activeLimit||FREE_LIMIT;const e=UI.errors;
 return shell('account','Account',`<div class="head"><h1>Account</h1></div>
 <div class="grid g2" style="align-items:start"><div class="grid">
 <div class="panel"><h3>Profile &amp; Clinic</h3>
  <form data-form="profile" class="grid" style="gap:12px" novalidate>
   <label class="f">Your name<input class="inp" name="fullName" value="${esc(u.name)}" ${u.isDemo?'disabled':''}>${e.fullName?`<span class="err">${esc(e.fullName)}</span>`:''}</label>
   <label class="f">Clinic name<input class="inp" name="clinicName" value="${esc(u.clinic)}" ${u.isDemo?'disabled':''}>${e.clinicName?`<span class="err">${esc(e.clinicName)}</span>`:''}</label>
   <div class="two"><label class="f">City<input class="inp" name="city" value="${esc(u.city)}" ${u.isDemo?'disabled':''}></label>
   <label class="f">Clinic phone<input class="inp" name="clinicPhone" value="${esc(u.clinicPhone||'')}" placeholder="03xx-xxxxxxx" ${u.isDemo?'disabled':''}></label></div>
   <div class="list"><div class="li"><span class="mute">Email</span><span class="sp"></span><b>${esc(u.email)}</b></div><div class="li"><span class="mute">Registration no.</span><span class="sp"></span><span class="mono">${esc(u.reg)}</span></div>
   <div class="li"><span class="mute">Verification</span><span class="sp"></span>${u.verified==='verified'?'<span class="pill good">Verified</span>':'<span class="pill warn">Pending human review</span>'}</div></div>
   ${u.isDemo?'':`<button class="btn sm" type="submit" ${BUSY?'disabled':''}>${BUSY?'Saving…':'Save profile'}</button>`}
  </form>
  ${!u.isDemo?`<div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line)"><label class="f">Licence / ID document <small>${u.licencePath?'Uploaded':'Not uploaded yet'}</small><input class="inp" id="acct-lic" type="file" accept="image/*,.pdf" data-act="uploadlic"></label></div>`:''}
 </div>
 <div class="panel"><h3>Plan &amp; Billing</h3><p class="mute" style="margin-bottom:12px">${u.plan==='premium'?'Premium: unlimited active patients, graphs, PDF &amp; WhatsApp plans.':`Free plan: ${activeCount()} of ${limit} active patients used. Upgrade to Premium for PKR ${(CFG.PAYMENT_DETAILS&&CFG.PAYMENT_DETAILS.amountPKR)||2000}/month.`}</p>
  ${u.isDemo?`<div class="row wrap"><button class="btn ${u.plan==='free'?'':'quiet'}" data-act="setplan" data-v="free" ${u.plan==='free'?'disabled':''}>Free</button><button class="btn ${u.plan==='premium'?'':'quiet'}" data-act="setplan" data-v="premium" ${u.plan==='premium'?'disabled':''}>Premium (Demo)</button></div>`:
  u.plan==='premium'?`<span class="pill good">Premium Active</span>`:
  u.latestPayment&&u.latestPayment.status==='pending'?`<div class="banner info" style="margin-bottom:12px">${ic('shield')}<span><b>Payment under verification.</b> ${esc(u.latestPayment.method)} · Ref: <span class="mono">${esc(u.latestPayment.transaction_ref)}</span>. Your clinic will upgrade to Premium as soon as we verify the receipt.</span></div><div class="row wrap"><a class="btn sm soft" href="${esc(upgradeLink())}" target="_blank" rel="noopener">${ic('chat')}Notify on WhatsApp</a><button class="btn sm quiet" data-act="openupgrade">Submit another receipt</button></div>`:
  `${u.latestPayment&&u.latestPayment.status==='rejected'?`<div class="banner crit" style="margin-bottom:12px"><span><b>Previous payment not verified.</b> ${esc(u.latestPayment.admin_note||'Please check the transaction reference and upload a clear receipt.')}</span></div>`:''}<button class="btn" data-act="openupgrade">Upgrade to Premium (PKR ${(CFG.PAYMENT_DETAILS&&CFG.PAYMENT_DETAILS.amountPKR)||2000}/mo)</button>`}
 </div></div>
 <div class="grid"><div class="panel"><h3>Clinic data</h3><p class="mute" style="margin-bottom:12px">${u.isDemo?'Demo data is stored in this browser.':'Your records are stored securely in PostgreSQL.'}</p><div class="row wrap">
  <button class="btn quiet" data-act="copydata">${ic('copy')}Export data as JSON</button></div></div>
 <div class="panel"><h3>Session</h3><div class="row wrap"><button class="btn" data-act="logout">${ic('out')}${u.isDemo?'Exit demo':'Log out'}</button></div></div></div></div>`);
}

function modalHTML(){
 const e=UI.errors;
 if(UI.modal==='addpatient'||UI.modal==='editpatient'){
  const p=UI.modal==='editpatient'?getP(UI.modalData):null;
  const isEdit=!!p;
  return `<div class="modal-bg" data-act="closemodal"><form class="modal" data-form="${isEdit?'editpatient':'addpatient'}" novalidate role="dialog" aria-modal="true" aria-label="${isEdit?'Edit patient':'New patient'}"><h2>${isEdit?'Edit patient':'New patient'}</h2>
   <label class="f">Full name<input class="inp" id="n-name" name="name" value="${esc(p?p.name:'')}" autofocus>${e.name?`<span class="err">${esc(e.name)}</span>`:''}</label>
   <div class="two"><label class="f">Age<input class="inp" id="n-age" name="age" type="number" min="0" max="120" value="${esc(p&&p.age!=='–'?p.age:'')}"></label><label class="f">Sex<select class="inp" id="n-sex" name="sex">${['Female','Male','Other'].map(s=>`<option ${p&&p.sex===s?'selected':''}>${s}</option>`).join('')}</select></label></div>
   <label class="f">Phone (for WhatsApp)<input class="inp" id="n-phone" name="phone" type="tel" placeholder="03xx-xxxxxxx" value="${esc(p?p.phone:'')}"></label>
   <label class="f">Main complaint<input class="inp" id="n-comp" name="complaint" value="${esc(p?p.complaint:'')}">${e.complaint?`<span class="err">${esc(e.complaint)}</span>`:''}</label>
   <div class="two"><label class="f">Joint or movement to track<input class="inp" id="n-rom" name="romLabel" value="${esc(p?p.romLabel:'Range of motion')}"></label><label class="f">ROM Goal (°)<input class="inp" id="n-tgt" name="romTarget" type="number" min="1" max="200" value="${esc(p?p.romTarget:90)}"></label></div>
   <div class="two"><label class="f">Short-term goals <small>Optional</small><input class="inp" name="shortTermGoals" placeholder="e.g. Pain ≤ 3/10 in 2 weeks" value="${esc(p?p.shortTermGoals||'':'')}"></label><label class="f">Long-term goals <small>Optional</small><input class="inp" name="longTermGoals" placeholder="e.g. Full ROM &amp; return to work" value="${esc(p?p.longTermGoals||'':'')}"></label></div>
   <label class="f">Medical history / red flags <small>Optional (surgeries, diabetes, allergies, precautions)</small><textarea class="inp" name="medicalHistory">${esc(p?p.medicalHistory||'':'')}</textarea></label>
   ${isEdit?`<label class="f">Case status<select class="inp" name="status"><option value="active" ${p.status==='active'?'selected':''}>Active</option><option value="resolved" ${p.status==='resolved'?'selected':''}>Resolved</option></select></label>`:''}
   <label class="chk"><input type="checkbox" name="consent" ${p&&p.consentRecordedAt?'checked':!isEdit?'checked':''}><span>Patient verbal/written consent obtained to store clinical records.</span></label>
   <div class="row">${isEdit?`<button class="btn danger sm" type="button" data-act="archivepatient" data-p="${p.id}">${UI.confirm==='archive'?'Tap again to archive':'Archive'}</button>`:''}<span class="sp"></span><button class="btn quiet" type="button" data-act="closemodal">Cancel</button><button class="btn" type="submit" ${BUSY?'disabled':''}>${BUSY?'Saving…':isEdit?'Save changes':'Add patient'}</button></div></form></div>`;
 }
 if(UI.modal==='bookvisit'){
  const p=getP(UI.modalData);if(!p)return '';
  const nx=p.next||{date:dstr(7),time:'17:00',checklist:[]};
  const ck=nx.checklist.map(c=>c.t).join('\n');
  return `<div class="modal-bg" data-act="closemodal"><form class="modal" data-form="bookvisit" novalidate role="dialog" aria-modal="true" aria-label="Book visit"><h2>${p.next?'Edit visit':'Book visit'} · ${esc(p.name)}</h2>
   <div class="two"><label class="f">Date<input class="inp" name="date" type="date" value="${esc(nx.date)}" min="${TODAY()}" required></label><label class="f">Time<input class="inp" name="time" type="time" value="${esc(nx.time||'17:00')}"></label></div>
   <label class="f">Review checklist <small>One item per line</small><textarea class="inp" name="check">${esc(ck)}</textarea></label>
   <div class="row"><span class="sp"></span><button class="btn quiet" type="button" data-act="closemodal">Cancel</button><button class="btn" type="submit" ${BUSY?'disabled':''}>${BUSY?'Saving…':'Save visit'}</button></div></form></div>`;
 }
 if(UI.modal==='upgrade'){
  const pd=CFG.PAYMENT_DETAILS||{amountPKR:2000,accountTitle:'Physiowell',easypaisa:'',nayapay:''};
  return `<div class="modal-bg" data-act="closemodal"><form class="modal" data-form="payment" novalidate role="dialog" aria-modal="true" aria-label="Upgrade to Premium"><h2>Upgrade to Premium · PKR ${esc(pd.amountPKR)}/mo</h2>
   <div class="sheet" style="padding:12px 14px;gap:8px">
    <div style="font-weight:700;font-size:13px">1. Send PKR ${esc(pd.amountPKR)} to any account below:</div>
    <div class="row" style="font-size:13px"><span class="mute">Account Title</span><span class="sp"></span><b>${esc(pd.accountTitle)}</b></div>
    ${pd.easypaisa?`<div class="row" style="font-size:13px"><span class="mute">EasyPaisa</span><span class="sp"></span><span class="mono">${esc(pd.easypaisa)}</span><button type="button" class="btn sm quiet" data-act="copyval" data-v="${esc(pd.easypaisa)}">Copy</button></div>`:''}
    ${pd.nayapay?`<div class="row" style="font-size:13px"><span class="mute">NayaPay</span><span class="sp"></span><span class="mono">${esc(pd.nayapay)}</span><button type="button" class="btn sm quiet" data-act="copyval" data-v="${esc(pd.nayapay)}">Copy</button></div>`:''}
   </div>
   <div style="font-weight:700;font-size:13.5px">2. Submit your payment proof for verification:</div>
   <div class="two">
    <label class="f">Payment method<select class="inp" name="method"><option>EasyPaisa</option><option>NayaPay</option><option>Raast / IBFT</option></select></label>
    <label class="f">Transaction ID (TID)<input class="inp" name="tid" placeholder="e.g. 0421983746" value="${esc(e.v_tid||'')}">${e.tid?`<span class="err">${esc(e.tid)}</span>`:''}</label>
   </div>
   <label class="f">Payment screenshot / receipt <small>Image or PDF (stored privately)</small><input class="inp" name="receipt" type="file" accept="image/*,.pdf">${e.receipt?`<span class="err">${esc(e.receipt)}</span>`:''}</label>
   <p class="mute" style="font-size:12.5px">Your clinic upgrades automatically once verified.</p>
   <div class="row"><span class="sp"></span><button class="btn quiet" type="button" data-act="closemodal">Cancel</button><button class="btn" type="submit" ${BUSY?'disabled':''}>${BUSY?'Uploading…':'Submit for verification'}</button></div></form></div>`;
 }
 return '';
}

/* ---------- render ---------- */
function render(){
 const r=route(),b=base(r),u=curUser();
 if(LOADING){root.innerHTML='<div class="loading-box"><div>Loading Physiowell…</div></div>';return}
 if(PRIV.includes(b)&&!u){navigate('login',true);return}
 if((r==='login'||r==='signup'||r==='forgot')&&u){navigate('dashboard',true);return}
 let h;
 if(r==='login')h=viewLogin();
 else if(r==='signup')h=viewSignup();
 else if(r==='forgot')h=viewForgot();
 else if(r==='reset')h=viewReset();
 else if(r==='privacy'||r==='terms')h=viewLegal(r);
 else if(PRIV.includes(b)){
  if(b==='dashboard')h=viewDashboard();
  else if(b==='patients')h=viewPatients();
  else if(b==='patient')h=viewPatient(r.startsWith('patient/')?r.slice(8):r.slice(8));
  else if(b==='session')h=viewSession(r.startsWith('session/')?r.slice(8):r.slice(8),null);
  else if(b==='editsession'){const rest=r.slice(12);const parts=rest.includes('/')?rest.split('/'):rest.split(':');h=viewSession(parts[0],parts[1])}
  else if(b==='schedule')h=viewSchedule();
  else if(b==='plans')h=viewPlans();
  else h=viewAccount();
 } else h=viewHome();
 const keep=document.activeElement&&document.activeElement.id==='gsearch'?document.activeElement.selectionStart:null;
 root.innerHTML=h+modalHTML();
 if(keep!==null){const g=$('#gsearch');if(g){g.focus();g.setSelectionRange(keep,keep)}}
 if(UI.modal){const f=$('.modal input');if(f)f.focus()}
}

let lastRoute=null;
function onRoute(){
 const r=route();
 if(SECTIONS.includes(r)){
  UI.errors={};render();const el=document.getElementById(r);if(el)el.scrollIntoView({block:'start'});lastRoute='home';return;
 }
 if(r!==lastRoute){
  UI.errors={};UI.info='';UI.confirm=null;UI.modal=null;UI.modalData=null;
  if(base(r)==='patient'){UI.ptab=UI.nextTab||'timeline';UI.nextTab=null;UI.metric='pain';UI.soapSel=null}
  window.scrollTo(0,0);
 }
 lastRoute=r;render();
}

/* ---------- async actions ---------- */
async function withBusy(fn){
 if(BUSY)return;
 BUSY=true;render();
 try{await fn()}
 catch(err){toast(err&&err.message?err.message:'Action failed. Please try again.')}
 finally{BUSY=false;render()}
}

async function doLogin(f){
 const em=f.email.value.trim().toLowerCase(),pw=f.password.value;const e={v_email:em};
 if(!em)e.email='Enter your email.';if(!pw)e.password='Enter your password.';
 if(e.email||e.password){UI.errors=e;render();return}
 BUSY=true;render();
 try{
  await API.signIn(em,pw);
  const ws=await API.loadWorkspace();
  USER=ws.user;DATA={patients:ws.patients};syncCustomData(USER.customLists);
  UI.errors={};UI.info='';
  navigate('dashboard');
  toast('Welcome back, '+USER.name.split(' ')[0]);
 }catch(err){
  UI.errors={v_email:em,form:err.message||'Could not sign in.'};
 }finally{BUSY=false;render()}
}

async function doSignup(f){
 const g=n=>f[n].value.trim();const e={};const v={name:g('name'),clinic:g('clinic'),reg:g('reg'),email:g('email').toLowerCase()};
 Object.keys(v).forEach(k=>e['v_'+k]=v[k]);
 if(!v.name)e.name='Enter your name.';if(!v.clinic)e.clinic='Enter your clinic name.';if(!v.reg)e.reg='Enter your registration number.';
 if(!/^\S+@\S+\.\S+$/.test(v.email))e.email='Enter a valid email address.';
 if(f.password.value.length<8)e.password='Use at least 8 characters.';
 if(f.password2.value!==f.password.value)e.password2='The passwords don’t match.';
 if(!f.ok.checked)e.ok='Please confirm to continue.';
 if(Object.keys(e).some(k=>!k.startsWith('v_'))){UI.errors=e;render();const first=$('.err');if(first)first.scrollIntoView({block:'center'});return}
 BUSY=true;render();
 try{
  const res=await API.signUp({name:v.name,clinic:v.clinic,city:f.city.value,reg:v.reg,email:v.email,password:f.password.value,file:f.file.files[0]||null});
  UI.errors={};
  if(res.session){
   const ws=await API.loadWorkspace();
   USER=ws.user;DATA={patients:ws.patients};
   navigate('dashboard');
   toast('Account created. Your clinic is ready.');
  } else {
   UI.info='Account created! Please check your email to confirm your address, then log in.';
   navigate('login');
  }
 }catch(err){
  e.form=err.message||'Could not create account.';
  UI.errors=e;
 }finally{BUSY=false;render()}
}

async function doForgot(f){
 const em=f.email.value.trim().toLowerCase();
 if(!em){UI.errors={email:'Enter your email.'};render();return}
 BUSY=true;render();
 try{
  await API.sendPasswordReset(em);
  UI.errors={};UI.info='Password reset link sent to '+em+'. Check your inbox.';
 }catch(err){UI.errors={v_email:em,form:err.message}}
 finally{BUSY=false;render()}
}

async function doReset(f){
 const p1=f.password.value,p2=f.password2.value;const e={};
 if(p1.length<8)e.password='Use at least 8 characters.';
 if(p2!==p1)e.password2='The passwords don’t match.';
 if(Object.keys(e).length){UI.errors=e;render();return}
 BUSY=true;render();
 try{
  await API.updatePassword(p1);
  toast('Password updated.');
  navigate('dashboard');
 }catch(err){UI.errors={form:err.message}}
 finally{BUSY=false;render()}
}

function demoLogin(){
 USER={id:'udemo',clinicId:'cdemo',name:'Demo Clinician',clinic:'Demo Physio Clinic',city:'Hyderabad',clinicPhone:'',email:'demo@physiowell.pk',reg:'DEMO-0000',verified:'verified',plan:'free',activeLimit:FREE_LIMIT,isDemo:true};
 DATA=S.get('pw_demo_data')||seed();
 saveDemo();
 navigate('dashboard');
 toast('Signed in to the offline demo clinic');
}

async function addPatient(f){
 const e={};const name=f.name.value.trim(),comp=f.complaint.value.trim();
 if(!name)e.name='Enter the patient’s name.';if(!comp)e.complaint='Enter the main complaint.';
 const limit=USER.activeLimit||FREE_LIMIT;
 if(!e.name&&!e.complaint&&USER.plan==='free'&&activeCount()>=limit)e.complaint=`The free plan holds ${limit} active patients. Resolve one or upgrade to Premium.`;
 if(Object.keys(e).length){UI.errors=e;render();return}
 const payload={name,age:f.age.value||'–',sex:f.sex.value,phone:f.phone.value.trim(),complaint:comp,onset:fmt(TODAY()),romLabel:f.romLabel.value.trim()||'Range of motion',romTarget:+f.romTarget.value||90,shortTermGoals:f.shortTermGoals?f.shortTermGoals.value.trim():'',longTermGoals:f.longTermGoals?f.longTermGoals.value.trim():'',assessment:{},medicalHistory:f.medicalHistory.value.trim(),consent:f.consent.checked};
 await withBusy(async()=>{
  let newP;
  if(isDemo()){
   newP={id:'p'+Date.now().toString(36),...payload,consentRecordedAt:payload.consent?new Date().toISOString():null,status:'active',sample:false,sessions:[],plan:{exercises:[],precautions:'',sentOn:null},next:null};
  } else {
   const row=await API.createPatient(USER.clinicId,USER.id,payload);
   newP={id:row.id,name:row.name,age:row.age,sex:row.sex,phone:row.phone,complaint:row.complaint,onset:row.onset,romLabel:row.rom_label,romTarget:Number(row.rom_target),shortTermGoals:row.short_term_goals||'',longTermGoals:row.long_term_goals||'',assessment:row.assessment||{},medicalHistory:row.medical_history,consentRecordedAt:row.consent_recorded_at,status:row.status,sample:false,sessions:[],plan:{exercises:[],precautions:'',sentOn:null},next:null};
  }
  DATA.patients.unshift(newP);saveDemo();
  UI.modal=null;UI.errors={};
  toast(name+' added. Record the first session.');
  navigate('patient/'+newP.id);
 });
}

async function editPatient(f){
 const p=getP(UI.modalData);if(!p)return;
 const e={};const name=f.name.value.trim(),comp=f.complaint.value.trim();
 if(!name)e.name='Enter the patient’s name.';if(!comp)e.complaint='Enter the main complaint.';
 if(Object.keys(e).length){UI.errors=e;render();return}
 const payload={name,age:f.age.value||'–',sex:f.sex.value,phone:f.phone.value.trim(),complaint:comp,onset:p.onset,romLabel:f.romLabel.value.trim()||'Range of motion',romTarget:+f.romTarget.value||90,shortTermGoals:f.shortTermGoals?f.shortTermGoals.value.trim():'',longTermGoals:f.longTermGoals?f.longTermGoals.value.trim():'',medicalHistory:f.medicalHistory.value.trim(),status:f.status.value,consent:f.consent.checked,consentRecordedAt:p.consentRecordedAt};
 await withBusy(async()=>{
  if(!isDemo()){
   const row=await API.updatePatient(USER.clinicId,p.id,payload);
   p.consentRecordedAt=row.consent_recorded_at;
  } else if(payload.consent&&!p.consentRecordedAt){p.consentRecordedAt=new Date().toISOString()}
  Object.assign(p,{name:payload.name,age:payload.age,sex:payload.sex,phone:payload.phone,complaint:payload.complaint,romLabel:payload.romLabel,romTarget:payload.romTarget,shortTermGoals:payload.shortTermGoals,longTermGoals:payload.longTermGoals,medicalHistory:payload.medicalHistory,status:payload.status});
  saveDemo();UI.modal=null;UI.modalData=null;UI.errors={};
  toast('Patient updated');
 });
}

async function saveSession(id){
 const p=getP(id),d=DRAFT;
 if(!d.s.trim()&&!d.o.trim()){toast('Add a note under Subjective or Objective first.');return}
 await withBusy(async()=>{
  if(d.editId){
   const ses=p.sessions.find(x=>x.id===d.editId);
   const patch={pain:+d.pain,rom:+d.rom,mmt:+d.mmt,tests:d.tests.slice(),interventions:(d.interventions||[]).slice(),modalities:(d.modalities||[]).slice(),goal:+d.goal,s:d.s.trim()||'No subjective note.',o:d.o.trim()||'Not recorded.',a:d.a.trim()||'Not recorded.',p:d.p.trim()||'Not recorded.'};
   if(!isDemo())await API.updateSession(USER.clinicId,ses.id,patch);
   Object.assign(ses,patch);
   saveDemo();DRAFT=null;DRAFT_FOR=null;
   toast('Session '+ses.n+' updated');UI.nextTab='soap';navigate('patient/'+id);
   return;
  }
  const n=p.sessions.length+1;
  const planSummary=d.p.trim()||((d.interventions||[]).concat(d.modalities||[]).join(', ')||'Not recorded.');
  const sesData={n,date:TODAY(),pain:+d.pain,rom:+d.rom,mmt:+d.mmt,tests:d.tests.slice(),interventions:(d.interventions||[]).slice(),modalities:(d.modalities||[]).slice(),goal:+d.goal,s:d.s.trim()||'No subjective note.',o:(d.o.trim()||'')+(d.o.trim()?' ':'')+`${p.romLabel} ${d.rom}° (goal ${p.romTarget}°). Strength ${d.mmt}/5.${d.tests.length?' Tests: '+d.tests.join(', ')+'.':''}`,a:d.a.trim()||'Not recorded.',p:planSummary};
  const old=Object.fromEntries(p.plan.exercises.map(e=>[e.name,e]));
  const nextExercises=d.ex.map(nm=>old[nm]||{name:nm,sets:3,reps:10,freq:'Daily'});
  const items=d.check.split('\n').map(x=>x.trim()).filter(Boolean);
  const nextAppt=(d.nextDate&&d.status==='active')?{date:d.nextDate,time:d.nextTime||'17:00',checklist:items.map(t=>({t,done:false})),confirmed:false}:null;

  if(!isDemo()){
   const row=await API.createSession(USER.clinicId,USER.id,p.id,sesData);
   sesData.id=row.id;
   if(p.status!==d.status)await API.updatePatient(USER.clinicId,p.id,{...p,status:d.status,consent:!!p.consentRecordedAt});
   await API.saveHomePlan(USER.clinicId,p.id,{exercises:nextExercises,precautions:p.plan.precautions,sentOn:p.plan.sentOn});
   const ap=await API.setPatientNextAppointment(USER.clinicId,USER.id,p.id,p.next?p.next.id:null,nextAppt);
   p.next=ap?{id:ap.id,date:ap.date,time:ap.time,checklist:ap.checklist,confirmed:ap.confirmed}:null;
  } else {
   sesData.id='ds_'+Date.now().toString(36);
   p.next=nextAppt?{id:'da_'+Date.now().toString(36),...nextAppt}:null;
  }
  p.sessions.push(sesData);
  p.status=d.status;
  p.plan.exercises=nextExercises;
  saveDemo();DRAFT=null;DRAFT_FOR=null;
  toast('Session '+n+' saved for '+p.name);
  UI.nextTab='soap';navigate('patient/'+id);
 });
}

async function saveVisitForm(f){
 const p=getP(UI.modalData);if(!p)return;
 const date=f.date.value,time=f.time.value||'17:00';
 if(!date){toast('Choose a visit date.');return}
 const items=f.check.value.split('\n').map(x=>x.trim()).filter(Boolean);
 const nextData={date,time,checklist:items.map(t=>({t,done:false})),confirmed:p.next?p.next.confirmed:false};
 await withBusy(async()=>{
  if(!isDemo()){
   const ap=await API.setPatientNextAppointment(USER.clinicId,USER.id,p.id,p.next?p.next.id:null,nextData);
   p.next={id:ap.id,date:ap.date,time:ap.time,checklist:ap.checklist,confirmed:ap.confirmed};
  } else {
   p.next={id:p.next?p.next.id:'da_'+Date.now().toString(36),...nextData};
  }
  saveDemo();UI.modal=null;UI.modalData=null;
  toast('Visit saved for '+fmtL(date));
 });
}

async function saveProfileForm(f){
 if(isDemo())return;
 const fullName=f.fullName.value.trim(),clinicName=f.clinicName.value.trim();
 const e={};if(!fullName)e.fullName='Enter your name.';if(!clinicName)e.clinicName='Enter clinic name.';
 if(Object.keys(e).length){UI.errors=e;render();return}
 await withBusy(async()=>{
  await API.updateProfileAndClinic(USER,{fullName,clinicName,city:f.city.value.trim()||'Hyderabad',clinicPhone:f.clinicPhone.value.trim()});
  USER.name=fullName;USER.clinic=clinicName;USER.city=f.city.value.trim()||'Hyderabad';USER.clinicPhone=f.clinicPhone.value.trim();
  UI.errors={};toast('Profile updated');
 });
}

async function persistAssessment(p,msg){
 saveDemo();
 if(!isDemo()){
  await API.savePatientAssessment(USER.clinicId,p.id,{
   shortTermGoals:p.shortTermGoals||'',
   longTermGoals:p.longTermGoals||'',
   assessment:p.assessment||{}
  });
 }
 if(msg)toast(msg);
}

async function addGoalForm(f){
 const p=getP(f.dataset.p);if(!p)return;
 const measure=f.measure.value.trim();
 if(!measure){toast('Enter a goal measure first.');return}
 if(!p.assessment)p.assessment={};
 if(!Array.isArray(p.assessment.goals))p.assessment.goals=[];
 p.assessment.goals.push({
  tier:f.tier.value,
  measure,
  baseline:f.baseline.value.trim(),
  target:f.target.value.trim(),
  targetDate:f.targetDate.value||'',
  status:'in_progress'
 });
 await withBusy(async()=>{await persistAssessment(p,'Goal added')});
}

async function addImagingForm(f){
 const p=getP(f.dataset.p);if(!p)return;
 const file=f.file.files&&f.file.files[0];
 await withBusy(async()=>{
  let filePath='';
  if(file&&!isDemo()){
   filePath=await API.uploadImagingFile(USER.clinicId,p.id,file);
  }
  if(!p.assessment)p.assessment={};
  if(!Array.isArray(p.assessment.imaging))p.assessment.imaging=[];
  p.assessment.imaging.unshift({
   type:f.type.value,
   region:f.region.value,
   date:f.date.value||TODAY(),
   facility:f.facility.value.trim(),
   findings:f.findings.value.trim(),
   filePath
  });
  await persistAssessment(p,'Imaging record saved');
 });
}

async function addCustomFieldForm(f){
 const p=getP(f.dataset.p);if(!p)return;
 const label=f.label.value.trim(),value=f.value.value.trim();
 if(!label||!value){toast('Enter both label and value.');return}
 if(!p.assessment)p.assessment={};
 if(!Array.isArray(p.assessment.customFields))p.assessment.customFields=[];
 p.assessment.customFields.push({label,value});
 await withBusy(async()=>{await persistAssessment(p,'Custom field added')});
}

async function addCustomExerciseForm(f){
 const p=getP(f.dataset.p);if(!p)return;
 const name=f.name.value.trim();
 if(!name){toast('Enter an exercise name first.');return}
 const item={name,area:f.area.value||'Custom',cue:f.cue.value.trim()||'Perform slowly with controlled form.',poseFrom:f.poseFrom.value||''};
 registerCustomExercise(item);
 if(!USER.customLists)USER.customLists={};
 if(!Array.isArray(USER.customLists.customExercises))USER.customLists.customExercises=[];
 const idx=USER.customLists.customExercises.findIndex(x=>x.name.toLowerCase()===name.toLowerCase());
 if(idx>=0)USER.customLists.customExercises[idx]=item;else USER.customLists.customExercises.push(item);
 if(!p.plan.exercises.some(e=>e.name===name))p.plan.exercises.push({name,sets:3,reps:10,freq:'Daily'});
 await withBusy(async()=>{
  if(!isDemo())await API.saveClinicCustomLists(USER.clinicId,USER.customLists);
  await persistPlanNow(p);
  toast('“'+name+'” created with visual guide and added to plan');
 });
}

async function saveCustomPlanForm(f){
 const p=getP(f.dataset.p);if(!p||!p.plan.exercises.length)return;
 const title=f.title.value.trim();
 if(!title){toast('Enter a plan title.');return}
 const pl={key:'cust_'+Date.now().toString(36),title,who:f.who.value.trim()||'Custom clinic plan',ex:p.plan.exercises.map(e=>[e.name,e.sets,e.reps,e.freq]),prec:p.plan.precautions||''};
 if(!USER.customLists)USER.customLists={};
 if(!Array.isArray(USER.customLists.customPlans))USER.customLists.customPlans=[];
 USER.customLists.customPlans.push(pl);
 syncCustomData(USER.customLists);
 await withBusy(async()=>{
  if(!isDemo())await API.saveClinicCustomLists(USER.clinicId,USER.customLists);
  toast('Saved “'+title+'” to your suggested starting plans');
 });
}

async function addCustomListItem(el){
 const kind=el.dataset.kind,region=el.dataset.region,p=getP(el.dataset.p);
 const inpId=kind==='cause'?'#cust-cause':kind==='test'?'#cust-test':kind==='intervention'?'#cust-int':'#cust-mod';
 const inp=$(inpId);const val=inp?inp.value.trim():'';
 if(!val){toast('Type a custom item first.');return}
 if(!USER.customLists)USER.customLists={};
 if(kind==='cause'){
  if(!USER.customLists.causesByRegion)USER.customLists.causesByRegion={};
  const arr=USER.customLists.causesByRegion[region]=USER.customLists.causesByRegion[region]||[];
  if(!arr.includes(val))arr.push(val);
  if(p){if(!p.assessment)p.assessment={};if(!Array.isArray(p.assessment.causes))p.assessment.causes=[];if(!p.assessment.causes.includes(val))p.assessment.causes.push(val)}
 }else if(kind==='test'){
  if(!USER.customLists.testsByRegion)USER.customLists.testsByRegion={};
  const arr=USER.customLists.testsByRegion[region]=USER.customLists.testsByRegion[region]||[];
  if(!arr.includes(val))arr.push(val);
 }else if(kind==='intervention'){
  const arr=USER.customLists.interventions=USER.customLists.interventions||[];
  if(!arr.includes(val))arr.push(val);
  if(DRAFT&&!DRAFT.interventions.includes(val))DRAFT.interventions.push(val);
 }else if(kind==='modality'){
  const arr=USER.customLists.modalities=USER.customLists.modalities||[];
  if(!arr.includes(val))arr.push(val);
  if(DRAFT&&!DRAFT.modalities.includes(val))DRAFT.modalities.push(val);
 }
 if(!isDemo()){
  try{await API.saveClinicCustomLists(USER.clinicId,USER.customLists)}catch(err){toast(err.message)}
 }
 toast('Added “'+val+'” to your clinic list');render();
}

async function doSubmitPayment(f){
 if(isDemo())return;
 const tid=f.tid.value.trim(),file=f.receipt.files&&f.receipt.files[0];
 const e={v_tid:tid};
 if(!tid)e.tid='Enter the transaction ID or reference number.';
 if(!file)e.receipt='Attach your payment screenshot or receipt.';
 if(e.tid||e.receipt){UI.errors=e;render();return}
 await withBusy(async()=>{
  const pd=CFG.PAYMENT_DETAILS||{amountPKR:2000};
  const req=await API.submitPaymentRequest(USER.clinicId,USER.id,{method:f.method.value,transactionRef:tid,amountPKR:pd.amountPKR||2000,file});
  USER.latestPayment=req;
  UI.modal=null;UI.errors={};
  toast('Payment proof submitted! We will verify and activate Premium shortly.');
 });
}

async function persistPlanNow(p){
 saveDemo();
 if(!isDemo()){
  try{await API.saveHomePlan(USER.clinicId,p.id,p.plan)}
  catch(err){toast(err.message||'Could not save plan')}
 }
}
const planTimers={};
function queuePlanSave(p){
 saveDemo();
 if(isDemo())return;
 clearTimeout(planTimers[p.id]);
 planTimers[p.id]=setTimeout(()=>persistPlanNow(p),500);
}

const phoneTimers={};
function queuePhoneSave(p){
 saveDemo();
 if(isDemo())return;
 clearTimeout(phoneTimers[p.id]);
 phoneTimers[p.id]=setTimeout(()=>{
  API.updatePatientPhone(USER.clinicId,p.id,p.phone).catch(err=>toast(err.message||'Could not save phone'));
 },500);
}

function downloadHomePlanPdf(p){
 try{
  const {doc,filename}=window.PWPdf.buildHomePlanPDF(p,curUser());
  doc.save(filename);
  toast('Downloaded '+filename);
 }catch(err){
  toast(err.message||'Could not generate PDF');
 }
}

async function sendHomePlanPdfOnWhatsApp(p){
 const waNum=formatWaNumber(p.phone);
 if(!waNum){
  toast('Enter the patient’s WhatsApp number first.');
  const inp=$('#plan-phone');if(inp)inp.focus();
  return;
 }
 const waWin=window.open('','_blank');
 await withBusy(async()=>{
  try{
   const {doc,blob,filename}=window.PWPdf.buildHomePlanPDF(p,curUser());
   let pdfUrl=null;
   if(!isDemo()&&API.uploadHomePlanPdf){
    try{
     pdfUrl=await API.uploadHomePlanPdf(USER.clinicId,p.id,filename,blob);
    }catch(_){
     // Fallback to local PDF download if storage bucket isn't ready yet
    }
   }
   if(!pdfUrl){
    doc.save(filename);
   }
   p.plan.sentOn=TODAY();
   await persistPlanNow(p);
   const url=waLink(p,pdfUrl);
   if(waWin&&!waWin.closed){waWin.location.href=url}
   else{window.open(url,'_blank','noopener')}
   toast(pdfUrl?'WhatsApp opened with direct PDF link for +'+waNum:'PDF downloaded & WhatsApp opened for +'+waNum);
  }catch(err){
   if(waWin&&!waWin.closed)waWin.close();
   throw err;
  }
 });
}

function printHomePlan(p){
 const u=curUser(),ps=$('#print-sheet');
 if(!ps)return;
 ps.innerHTML=`<div class="ps-head"><div><h1>${esc(u.clinic)}</h1><div class="ps-meta">Home Exercise Plan · ${esc(p.name)} (${esc(p.age)} y, ${esc(p.sex)}) · ${esc(fmtL(TODAY()))}</div></div><div class="ps-meta">Clinician: ${esc(u.name)}</div></div>
 ${p.plan.exercises.length?`<div class="ps-grid">${p.plan.exercises.map((e,i)=>`<div class="ps-ex"><div>${exFig(e.name)}</div><div><b style="font-size:16px">${i+1}. ${esc(e.name)}</b><div style="margin:4px 0;font-weight:700;color:#0B7F74">${e.sets} sets × ${e.reps} reps · ${esc(e.freq)}</div><div style="font-size:13px;color:#4F6965">${esc((EXV[e.name]||{}).cue||'')}</div></div></div>`).join('')}</div>`:'<p>No exercises assigned yet.</p>'}
 ${p.plan.precautions?`<div class="ps-prec"><b>Precautions:</b> ${esc(p.plan.precautions)}</div>`:''}
 <div class="ps-foot">${p.next?`<b>Next visit:</b> ${esc(fmtL(p.next.date))}, ${tm(p.next.time)} · `:''}Prepared with Physiowell</div>`;
 window.print();
}

function copyText(t,msg){const done=()=>toast(msg);
 const fb=()=>{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();ok?done():toast('Select the text and copy it manually.')};
 try{navigator.clipboard.writeText(t).then(done,fb)}catch(e){fb()}}

function openPatient(id,tab){UI.nextTab=tab||null;navigate('patient/'+id)}

const ACT={
 demo:demoLogin,
 addpatient(){const limit=USER.activeLimit||FREE_LIMIT;if(USER.plan==='free'&&activeCount()>=limit){toast(`Free plan holds ${limit} active patients. Upgrade to Premium in Account.`);return}UI.modal='addpatient';UI.modalData=null;UI.errors={};render()},
 editpatient(el){UI.modal='editpatient';UI.modalData=el.dataset.p;UI.confirm=null;UI.errors={};render()},
 bookvisit(el){UI.modal='bookvisit';UI.modalData=el.dataset.p;UI.errors={};render()},
 openupgrade(){UI.modal='upgrade';UI.modalData=null;UI.errors={};render()},
 copyval(el){copyText(el.dataset.v||'','Copied to clipboard')},
 closemodal(el,e){if(el.classList.contains('modal-bg')&&e.target!==el)return;UI.modal=null;UI.modalData=null;UI.confirm=null;UI.errors={};render()},
 pfilter(el){UI.pfilter=el.dataset.v;render()},
 ptab(el){UI.ptab=el.dataset.v;render()},
 asec(el){UI.asec=el.dataset.v;render()},
 pinterval(el){UI.pinterval=el.dataset.v;render()},
 metric(el){UI.metric=el.dataset.v;render()},
 cset(el){const p=getP(el.dataset.p);if(!p)return;if(!p.assessment)p.assessment={};p.assessment[el.dataset.k]=el.dataset.v;saveDemo();render()},
 ctoggle(el){const p=getP(el.dataset.p);if(!p)return;if(!p.assessment)p.assessment={};const k=el.dataset.k,v=el.dataset.v;if(!Array.isArray(p.assessment[k]))p.assessment[k]=[];const a=p.assessment[k],i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);saveDemo();render()},
 setgcs(el){const p=getP(el.dataset.p);if(!p)return;if(!p.assessment)p.assessment={};if(!p.assessment.gcsObj)p.assessment.gcsObj={};p.assessment.gcsObj[el.dataset.k]=+el.dataset.v;saveDemo();render()},
 setasia(el){const p=getP(el.dataset.p);if(!p)return;if(!p.assessment)p.assessment={};if(!p.assessment.asiaObj)p.assessment.asiaObj={};p.assessment.asiaObj[el.dataset.k]=el.dataset.v;saveDemo();render()},
 cycletest(el){const p=getP(el.dataset.p);if(!p)return;if(!p.assessment)p.assessment={};if(!p.assessment.specialTestResults)p.assessment.specialTestResults={};const t=el.dataset.t,s=el.dataset.side;const r=p.assessment.specialTestResults[t]=p.assessment.specialTestResults[t]||{};r[s]=r[s]==='pos'?'neg':r[s]==='neg'?'':'pos';saveDemo();render()},
 cyclederm(el){const p=getP(el.dataset.p);if(!p)return;if(!p.assessment)p.assessment={};if(!p.assessment.dermatomesMap)p.assessment.dermatomesMap={};const lv=el.dataset.lv,s=el.dataset.side;const r=p.assessment.dermatomesMap[lv]=p.assessment.dermatomesMap[lv]||{};r[s]=r[s]==='2'?'1':r[s]==='1'?'0':r[s]==='0'?'':'2';saveDemo();render()},
 async goalstatus(el){const p=getP(el.dataset.p);if(!p||!p.assessment||!p.assessment.goals)return;p.assessment.goals[+el.dataset.i].status=el.dataset.v;await withBusy(async()=>{await persistAssessment(p,'Goal status updated')})},
 async rmgoal(el){const p=getP(el.dataset.p);if(!p||!p.assessment||!p.assessment.goals)return;p.assessment.goals.splice(+el.dataset.i,1);await withBusy(async()=>{await persistAssessment(p,'Goal removed')})},
 async rmimaging(el){const p=getP(el.dataset.p);if(!p||!p.assessment||!p.assessment.imaging)return;p.assessment.imaging.splice(+el.dataset.i,1);await withBusy(async()=>{await persistAssessment(p,'Imaging record removed')})},
 async rmcfield(el){const p=getP(el.dataset.p);if(!p||!p.assessment||!p.assessment.customFields)return;p.assessment.customFields.splice(+el.dataset.i,1);await withBusy(async()=>{await persistAssessment(p,'Custom field removed')})},
 async openimg(el){if(isDemo()){toast('File preview requires a real clinic account.');return}try{const url=await API.getImagingSignedUrl(el.dataset.path);window.open(url,'_blank','noopener')}catch(err){toast(err.message)}},
 async saveassess(el){const p=getP(el.dataset.p);if(!p)return;await withBusy(async()=>{await persistAssessment(p,'Assessment saved')})},
 addcustom(el){addCustomListItem(el)},
 dint(el){const v=el.dataset.v,a=DRAFT.interventions,i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);render()},
 dmod(el){const v=el.dataset.v,a=DRAFT.modalities,i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);render()},
 async archivepatient(el){
  if(UI.confirm!=='archive'){UI.confirm='archive';render();return}
  const p=getP(el.dataset.p);if(!p)return;
  await withBusy(async()=>{
   if(!isDemo())await API.archivePatient(USER.clinicId,p.id);
   DATA.patients=DATA.patients.filter(x=>x.id!==p.id);
   saveDemo();UI.modal=null;UI.modalData=null;UI.confirm=null;
   toast(p.name+' archived');navigate('patients');
  });
 },
 async confirm(el){
  const p=getP(el.dataset.v);if(!p||!p.next)return;
  const nv=!p.next.confirmed;
  if(!isDemo()){try{await API.updateAppointment(USER.clinicId,p.next.id,{confirmed:nv})}catch(err){toast(err.message);return}}
  p.next.confirmed=nv;saveDemo();toast(nv?'Visit confirmed':'Confirmation removed');render();
 },
 async tick(el){
  const p=getP(el.dataset.p);if(!p||!p.next)return;
  p.next.checklist[+el.dataset.i].done=el.checked;saveDemo();
  if(!isDemo()){try{await API.updateAppointment(USER.clinicId,p.next.id,{checklist:p.next.checklist})}catch(err){toast(err.message)}}
 },
 async cancelvisit(el){
  const p=getP(el.dataset.p);if(!p||!p.next)return;
  await withBusy(async()=>{
   if(!isDemo())await API.setPatientNextAppointment(USER.clinicId,USER.id,p.id,p.next.id,null);
   p.next=null;saveDemo();toast('Visit cancelled');
  });
 },
 newsession(el){DRAFT_FOR=null;navigate('session/'+el.dataset.v)},
 editsession(el){DRAFT_FOR=null;navigate('editsession/'+el.dataset.p+'/'+el.dataset.s)},
 stab(el){DRAFT.tab=el.dataset.v;render();window.scrollTo(0,0)},
 dtest(el){const v=el.dataset.v,a=DRAFT.tests,i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);render()},
 msktest(el){const p=getP(el.dataset.p);if(!p)return;if(!p.assessment)p.assessment={};if(!Array.isArray(p.assessment.mskTests))p.assessment.mskTests=[];const v=el.dataset.v,i=p.assessment.mskTests.indexOf(v);i<0?p.assessment.mskTests.push(v):p.assessment.mskTests.splice(i,1);el.classList.toggle('on',i<0)},
 dex(el){const v=el.dataset.v,a=DRAFT.ex,i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);render()},
 savesession(el){saveSession(el.dataset.v)},
 async rmex(el){const p=getP(el.dataset.p);p.plan.exercises.splice(+el.dataset.i,1);await persistPlanNow(p);render()},
 async addex(el){const p=getP(el.dataset.p),s=$('#addex');if(!s||!s.value)return;p.plan.exercises.push({name:s.value,sets:3,reps:10,freq:'Daily'});await persistPlanNow(p);render()},
 sent(el){const p=getP(el.dataset.p);p.plan.sentOn=TODAY();persistPlanNow(p);setTimeout(render,50)},
 sendpdfwa(el){const p=getP(el.dataset.p);if(p)sendHomePlanPdfOnWhatsApp(p)},
 downloadpdf(el){const p=getP(el.dataset.p);if(p)downloadHomePlanPdf(p)},
 printplan(el){const p=getP(el.dataset.p);if(p)printHomePlan(p)},
 copyplan(el){copyText(planText(getP(el.dataset.p)),'Plan copied. Paste it into WhatsApp.')},
 async useplan(el){
  const pid=el.dataset.p||(($('#applyto')||{}).value);const p=getP(pid);
  if(!p){toast('Choose a patient first.');return}
  const pl=PLANS[el.dataset.k];
  p.plan.exercises=pl.ex.map(e=>({name:e[0],sets:e[1],reps:e[2],freq:e[3]}));
  p.plan.precautions=pl.prec;p.plan.sentOn=null;
  await persistPlanNow(p);
  toast(pl.title+' plan applied to '+p.name.split(' ')[0]);render();
 },
 demosoap(el){const box=el.closest('[data-soapdemo]');if(!box)return;box.querySelectorAll('.soap button').forEach(b=>{const on=b===el;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});box.querySelector('.soap-body').innerHTML=soapBody(el.dataset.v,box.dataset.soapdemo)},
 soapsel(el){UI.soapSel=+el.dataset.v;render()},
 setplan(el){if(!isDemo())return;USER.plan=el.dataset.v;toast(USER.plan==='premium'?'Premium on (demo)':'Back on the free plan');render()},
 copydata(){copyText(JSON.stringify(DATA,null,2),'Data copied as JSON')},
 async logout(){
  const wasDemo=isDemo();
  if(!wasDemo&&API.isConfigured()){try{await API.signOut()}catch(_){}}
  USER=null;DATA=null;DRAFT=null;DRAFT_FOR=null;syncCustomData(null);
  navigate('home');toast(wasDemo?'Exited demo':'Logged out');
 }
};

document.addEventListener('click',e=>{
 const go=e.target.closest('[data-go]');
 const el=e.target.closest('[data-act]');
 if(el){
  const a=el.dataset.act;if(a==='sent'){ACT.sent(el);return}
  if(ACT[a]){if(el.tagName==='A'&&a!=='sent')e.preventDefault();ACT[a](el,e);return}
 }
 if(go){const id=go.dataset.go;if(id.startsWith('patient-'))openPatient(id.slice(8),go.dataset.tab);else navigate(id);return}
 const a=e.target.closest('a[href]');
 if(a&&!a.target&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
  const href=a.getAttribute('href');
  if(href&&href.startsWith('#')){
   const sec=href.slice(1);
   if(SECTIONS.includes(sec)){e.preventDefault();if(route()!=='home')navigate('home');setTimeout(()=>{const t=document.getElementById(sec);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})},20);return}
  }
  if(href&&href.startsWith('/')&&!href.startsWith('//')){
   e.preventDefault();navigate(href.slice(1)||'home');
  }
 }
});

document.addEventListener('submit',e=>{
 const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
 const k=f.dataset.form;
 if(k==='login')doLogin(f);
 else if(k==='signup')doSignup(f);
 else if(k==='forgot')doForgot(f);
 else if(k==='reset')doReset(f);
 else if(k==='addpatient')addPatient(f);
 else if(k==='editpatient')editPatient(f);
 else if(k==='bookvisit')saveVisitForm(f);
 else if(k==='profile')saveProfileForm(f);
 else if(k==='addgoal')addGoalForm(f);
 else if(k==='addimaging')addImagingForm(f);
 else if(k==='addcfield')addCustomFieldForm(f);
 else if(k==='addcustomex')addCustomExerciseForm(f);
 else if(k==='savecustomplan')saveCustomPlanForm(f);
 else if(k==='payment')doSubmitPayment(f);
});

document.addEventListener('input',e=>{
 const t=e.target;
 if(t.dataset.q!==undefined){UI.q=t.value;if(base(route())!=='patients')navigate('patients');else render();return}
 if(t.dataset.bind&&DRAFT){DRAFT[t.dataset.bind]=t.value;if(t.dataset.out){const o=document.getElementById(t.dataset.out);if(o)o.textContent=t.value+(t.dataset.suf||'')}}
 if(t.dataset.prec){const p=getP(t.dataset.prec);p.plan.precautions=t.value;queuePlanSave(p);const sh=$('.sheet');if(sh)sh.textContent=planText(p)}
 if(t.dataset.afield){const p=getP(t.dataset.p);if(p){if(!p.assessment)p.assessment={};p.assessment[t.dataset.afield]=t.value;saveDemo()}}
 if(t.dataset.asiafield){const p=getP(t.dataset.p);if(p){if(!p.assessment)p.assessment={};if(!p.assessment.asiaObj)p.assessment.asiaObj={};p.assessment.asiaObj[t.dataset.asiafield]=t.value;saveDemo()}}
 if(t.dataset.pphone){const p=getP(t.dataset.pphone);if(p){p.phone=t.value.trim();queuePhoneSave(p);const n=formatWaNumber(p.phone);const st=$('#wa-status');if(st)st.textContent=n?'Will open WhatsApp chat for +'+n:'Enter patient number (e.g. 0300-1234567)'}}
 if(t.dataset.ex!==undefined&&t.dataset.p){const p=getP(t.dataset.p),ex=p.plan.exercises[+t.dataset.ex];const k=t.dataset.k;ex[k]=(k==='freq')?t.value:Math.max(1,+t.value||1);queuePlanSave(p);const sh=$('.sheet');if(sh)sh.textContent=planText(p)}
 if(t.dataset.resched){
  const p=getP(t.dataset.resched);
  if(t.value&&p&&p.next){
   p.next.date=t.value;p.next.confirmed=false;saveDemo();
   if(!isDemo())API.updateAppointment(USER.clinicId,p.next.id,{date:t.value,confirmed:false}).catch(err=>toast(err.message));
  }
 }
});

document.addEventListener('change',async e=>{
 const t=e.target;
 if(t.dataset.bind&&DRAFT)DRAFT[t.dataset.bind]=t.value;
 if(t.dataset.afield){const p=getP(t.dataset.p);if(p){if(!p.assessment)p.assessment={};p.assessment[t.dataset.afield]=t.value;saveDemo()}}
 if(t.dataset.mmt){const p=getP(t.dataset.p);if(p){if(!p.assessment)p.assessment={};if(!p.assessment.mmtMap)p.assessment.mmtMap={};const m=p.assessment.mmtMap[t.dataset.mmt]=p.assessment.mmtMap[t.dataset.mmt]||{};m[t.dataset.side]=t.value;saveDemo();render()}}
 if(t.dataset.myo){const p=getP(t.dataset.p);if(p){if(!p.assessment)p.assessment={};if(!p.assessment.myotomesMap)p.assessment.myotomesMap={};const m=p.assessment.myotomesMap[t.dataset.myo]=p.assessment.myotomesMap[t.dataset.myo]||{};m[t.dataset.side]=t.value;saveDemo();render()}}
 if(t.dataset.resched)render();
 if(t.id==='acct-lic'&&t.files&&t.files[0]&&USER&&!isDemo()){
  await withBusy(async()=>{
   const path=await API.uploadProfileLicence(USER.id,t.files[0]);
   USER.licencePath=path;toast('Licence document uploaded');
  });
 }
});

const tip=$('#tip');
document.addEventListener('pointermove',e=>{
 const h=e.target.closest&&e.target.closest('[data-tip]');if(!h){tip.hidden=true;return}
 const [a,b]=h.dataset.tip.split('|');tip.innerHTML='<b>'+esc(a)+'</b><span>'+esc(b)+'</span>';tip.hidden=false;
 const w=tip.offsetWidth;let x=e.clientX+14,y=e.clientY-54;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y<8)y=e.clientY+18;tip.style.left=x+'px';tip.style.top=y+'px';
});
document.addEventListener('pointerleave',()=>tip.hidden=true,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.modal){UI.modal=null;render()}});
window.addEventListener('popstate',onRoute);
window.addEventListener('hashchange',onRoute);

const hideCSS=document.createElement('style');hideCSS.textContent='@media(max-width:700px){.hide-sm{display:none!important}}';document.head.appendChild(hideCSS);

/* ---------- boot ---------- */
async function init(){
 try{
  if(API&&API.isConfigured()){
   API.onAuthStateChange((event)=>{
    if(event==='PASSWORD_RECOVERY'){navigate('reset')}
   });
   const sess=await API.getSession();
   if(sess){
    const ws=await API.loadWorkspace();
    USER=ws.user;DATA={patients:ws.patients};
   }
  }
 }catch(err){
  console.error(err);
 }finally{
  LOADING=false;
  onRoute();
 }
}
init();
})();
