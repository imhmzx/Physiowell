/* ---------- exercise catalogue and illustration helpers ----------
   Shared exercise data and SVG rendering, kept separate from app workflows.
*/
(function (window) {
"use strict";
const { esc } = window.PWUtils;
const LIB=['Bird-dog','Glute bridge','Cat-camel stretch','Pendulum swings','Wall slides','Quad sets','Heel slides','Straight leg raise','Chin tucks','Neck rotations','Calf raises','Ankle alphabet'];
/* ---------- exercise illustrations ---------- */
const EXV={
'Bird-dog':{area:'Core, lower back',cue:'Reach the opposite arm and leg long. Keep the back flat.',p:[
 {h:[22,30],s:[[30,34,74,36],[30,34,30,62],[74,36,74,52],[74,52,88,62]]},
 {h:[22,30],s:[[30,34,74,36],[30,34,30,62],[74,36,74,52],[74,52,88,62],[30,34,6,30],[74,36,106,34]]}]},
'Glute bridge':{area:'Glutes, lower back',cue:'Squeeze and lift the hips until shoulders, hips and knees line up.',p:[
 {h:[12,56],s:[[19,58,52,58],[52,58,68,40],[68,40,82,58],[24,60,42,60]]},
 {h:[12,56],s:[[19,58,52,44],[52,44,70,40],[70,40,82,58],[24,60,42,60]],a:[[52,36,52,24]]}]},
'Cat-camel stretch':{area:'Spine mobility',cue:'Round the back up, then let it sag and lift the head. Move slowly.',p:[
 {h:[24,42],s:[[30,36,46,26],[46,26,62,26],[62,26,74,38],[30,36,30,62],[74,38,74,52],[74,52,88,62]]},
 {h:[22,26],s:[[30,34,46,40],[46,40,62,40],[62,40,74,34],[30,34,30,62],[74,34,74,52],[74,52,88,62]]}]},
'Pendulum swings':{area:'Shoulder',cue:'Let the arm hang loose and swing in small circles by swaying the body.',p:[
 {h:[26,30],s:[[60,38,56,62],[60,38,34,30],[34,30,34,54]]},
 {h:[26,30],s:[[60,38,56,62],[60,38,34,30],[34,30,16,52]],a:[[36,60,20,60]]}]},
'Wall slides':{area:'Shoulder',cue:'Keep the back and forearms on the wall. Slide the arms up and down.',w:[[102,2,102,64]],p:[
 {h:[94,12],s:[[94,20,94,62],[94,24,84,32],[84,32,84,22]]},
 {h:[94,12],s:[[94,20,94,62],[94,24,86,12],[86,12,90,2]],a:[[76,30,76,12]]}]},
'Quad sets':{area:'Thigh (quadriceps)',cue:'Press the back of the knee down into the towel and tighten the thigh.',w:[[70,54,82,54]],p:[
 {h:[12,56],s:[[19,58,50,58],[50,58,100,58]]},
 {h:[12,56],s:[[19,58,50,58],[50,58,100,58]],c:[[76,57,9]],a:[[76,38,76,50]]}]},
'Heel slides':{area:'Knee movement',cue:'Slide the heel toward the buttock, bending the knee, then slide back.',p:[
 {h:[12,56],s:[[19,58,50,58],[50,58,100,58]]},
 {h:[12,56],s:[[19,58,50,58],[50,58,70,40],[70,40,82,58]],a:[[100,62,86,62]]}]},
'Straight leg raise':{area:'Thigh, hip',cue:'Tighten the thigh, then lift the straight leg to the height of the other knee.',p:[
 {h:[12,56],s:[[19,58,50,58],[50,58,100,58],[50,58,64,44],[64,44,76,58]]},
 {h:[12,56],s:[[19,58,50,58],[50,58,98,38],[50,58,64,44],[64,44,76,58]],a:[[108,56,108,40]]}]},
'Chin tucks':{area:'Neck',cue:'Glide the chin straight back, as if making a double chin. Do not tilt the head.',p:[
 {h:[62,20,7],s:[[52,38,59,27],[52,38,52,62]]},
 {h:[52,20,7],s:[[52,38,52,28],[52,38,52,62]],a:[[76,20,66,20]]}]},
'Neck rotations':{area:'Neck',cue:'Turn the head slowly to look over each shoulder. Keep the shoulders still.',p:[
 {h:[60,20,8],s:[[60,28,60,62],[40,38,80,38],[60,21,60,24]]},
 {h:[60,20,8],s:[[60,28,60,62],[40,38,80,38],[67,20,71,23]],a:[[76,8,92,8]]}]},
'Calf raises':{area:'Calf, ankle',cue:'Rise onto the toes, pause, then lower slowly. Hold a wall for balance.',p:[
 {h:[50,12],s:[[50,20,50,42],[50,42,50,60],[50,60,58,62],[50,26,40,36]]},
 {h:[50,6],s:[[50,14,50,36],[50,36,50,54],[50,54,58,62],[50,20,40,30]],a:[[74,54,74,38]]}]},
'Ankle alphabet':{area:'Ankle',cue:'Draw each letter of the alphabet in the air with the big toe. Only the ankle moves.',p:[
 {h:[28,14],s:[[28,22,28,46],[28,46,98,46],[98,46,102,38]]},
 {h:[28,14],s:[[28,22,28,46],[28,46,98,46],[98,46,104,52]],c:[[104,45,10]]}]}
};
const PLANS={
 low:{title:'Lower back pain',who:'Mechanical low back pain, desk workers',ex:[['Cat-camel stretch',2,8,'Twice daily'],['Glute bridge',3,12,'Daily'],['Bird-dog',3,10,'Daily']],prec:'Stop if pain goes above 5/10 or if leg numbness appears.'},
 knee:{title:'Knee sprain or arthritis',who:'Early to mid knee rehabilitation',ex:[['Quad sets',3,10,'Daily'],['Heel slides',3,10,'Daily'],['Straight leg raise',3,10,'Daily']],prec:'Rest and ice the knee if it swells.'},
 shoulder:{title:'Stiff shoulder',who:'Frozen shoulder, post-immobilisation',ex:[['Pendulum swings',3,15,'Daily'],['Wall slides',3,10,'Daily']],prec:'Stretch to tension, not sharp pain.'},
 neck:{title:'Neck pain',who:'Mechanical neck pain, long drives',ex:[['Chin tucks',3,10,'Twice daily'],['Neck rotations',2,10,'Twice daily']],prec:'Stop if pain spreads down the arm or you feel dizzy.'},
 ankle:{title:'Ankle sprain',who:'Recovery after the acute phase',ex:[['Ankle alphabet',2,10,'Daily'],['Calf raises',3,12,'Daily']],prec:'Start calf raises only when walking is comfortable.'},
 desk:{title:'Desk posture',who:'Upper back and neck stiffness from sitting',ex:[['Chin tucks',3,10,'Twice daily'],['Wall slides',3,10,'Daily'],['Cat-camel stretch',2,8,'Twice daily']],prec:'Take a two-minute movement break every hour.'}};
const BASE_LIB=LIB.slice();
const BASE_PLANS={...PLANS};
function autoMatchPose(name,area){
 const s=(String(name||'')+' '+String(area||'')).toLowerCase();
 if(/neck|cervical|chin|tuck/.test(s))return /rotat|turn|side|look/.test(s)?'Neck rotations':'Chin tucks';
 if(/shoulder|rotator|arm|wall|overhead|scap|press|reach|row|elbow|wrist/.test(s))return /pendulum|swing|circle|hang/.test(s)?'Pendulum swings':'Wall slides';
 if(/ankle|foot|heel|calf|toe|plantar|balance|squat|lunge|stand/.test(s))return /alphabet|circle|pump|dorsi|seated/.test(s)?'Ankle alphabet':'Calf raises';
 if(/knee|quad|hamstring|leg|hip|clamshell|slr|thigh/.test(s))return /raise|lift|slr|straight|hip/.test(s)?'Straight leg raise':/bend|slide|flex/.test(s)?'Heel slides':'Quad sets';
 if(/cat|camel|spine|thoracic|mobil|stretch|flexion|extension/.test(s))return 'Cat-camel stretch';
 if(/bridge|glute|pelvic|tilt|supine/.test(s))return 'Glute bridge';
 return 'Bird-dog';
}
function registerCustomExercise(item){
 if(!item||!item.name)return;
 const nm=item.name.trim();if(!nm)return;
 const baseName=(item.poseFrom&&EXV[item.poseFrom])?item.poseFrom:autoMatchPose(nm,item.area);
 const base=EXV[baseName]||EXV['Bird-dog'];
 EXV[nm]={area:item.area||'Custom',cue:item.cue||'Perform slowly with controlled form.',p:base.p,w:base.w,custom:true,poseFrom:baseName};
 if(!LIB.includes(nm))LIB.push(nm);
}
function syncCustomData(customLists){
 // Reset to base built-ins first (so switching accounts never leaks custom items)
 LIB.length=0;BASE_LIB.forEach(n=>LIB.push(n));
 Object.keys(EXV).forEach(k=>{if(EXV[k]&&EXV[k].custom)delete EXV[k]});
 Object.keys(PLANS).forEach(k=>{if(!BASE_PLANS[k])delete PLANS[k]});
 const cl=customLists||{};
 (cl.customExercises||[]).forEach(registerCustomExercise);
 (cl.customPlans||[]).forEach((pl,i)=>{
  const k=pl.key||('cust_'+i);
  PLANS[k]={title:pl.title,who:pl.who||'Custom clinic plan',ex:pl.ex||[],prec:pl.prec||'',custom:true};
 });
}
function arrowSVG(x1,y1,x2,y2){const a=Math.atan2(y2-y1,x2-x1),L=5,d=.55,f=k=>[(x2-L*Math.cos(a+k)).toFixed(1),(y2-L*Math.sin(a+k)).toFixed(1)];const p=f(d),q=f(-d);return `<path class="fa" d="M${x1} ${y1}L${x2} ${y2}M${p[0]} ${p[1]}L${x2} ${y2}L${q[0]} ${q[1]}"/>`}
function poseSVG(E,i){const p=E.p[i];return `<line class="ff" x1="4" y1="65" x2="116" y2="65"/>`+(E.w||[]).map(w=>`<line class="fw" x1="${w[0]}" y1="${w[1]}" x2="${w[2]}" y2="${w[3]}"/>`).join('')+`<path class="fg" d="${p.s.map(l=>`M${l[0]} ${l[1]}L${l[2]} ${l[3]}`).join('')}"/><circle class="fh" cx="${p.h[0]}" cy="${p.h[1]}" r="${p.h[2]||5.5}"/>`+(p.c||[]).map(c=>`<circle class="fr" cx="${c[0]}" cy="${c[1]}" r="${c[2]}"/>`).join('')+(p.a||[]).map(a=>arrowSVG(a[0],a[1],a[2],a[3])).join('')}
function fig1(n,i){const E=EXV[n];if(!E)return '';return `<svg class="xs" viewBox="0 0 120 70" role="img" aria-label="${esc(n)}, finish position">${poseSVG(E,i==null?1:i)}</svg>`}
function exFig(n){const E=EXV[n];if(!E)return '';return `<div class="xf">${['Start','Finish'].map((l,i)=>`<figure><svg viewBox="0 0 120 70" role="img" aria-label="${esc(n)}, ${l.toLowerCase()} position">${poseSVG(E,i)}</svg><figcaption>${l}</figcaption></figure>`).join('')}</div>`}
window.PWExercises = { LIB, EXV, PLANS, BASE_LIB, fig1, exFig, autoMatchPose, registerCustomExercise, syncCustomData };
})(window);
