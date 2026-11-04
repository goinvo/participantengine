import {initializeJourney} from './JourneyUI.js';
import {participants,events,answers} from './data.js';
import {evaluate} from './engine.js';
const $=selector=>document.querySelector(selector);
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let state={participantId:'maya',eventId:'missed',answer:null,outcome:null};
let log=[];
const names={act:'Act on known context',offer:'Offer a small next step',ask:'Ask one question',wait:'Wait'};
$('#participant').innerHTML=participants.map(p=>`<option value="${p.id}">${p.name} · ${p.context}</option>`).join('');
$('#event').innerHTML=events.map(e=>`<option value="${e.id}">${e.name}</option>`).join('');
function record(message){log.push({sequence:log.length+1,message});}
function device(){return `<div class="device-pair" aria-label="Bring a cuff and phone closer"><svg viewBox="0 0 96 80" aria-hidden="true"><rect x="14" y="21" width="29" height="34" rx="5"/><path d="M25 55v12c0 9 30 9 30-1V46"/><rect x="48" y="10" width="34" height="37" rx="5"/><path d="M56 21h18M59 34h12"/></svg><span aria-hidden="true">→ ←</span><svg viewBox="0 0 55 80" aria-hidden="true"><rect x="11" y="5" width="36" height="68" rx="7"/><path d="M23 13h12M24 65h10"/></svg></div>`;}
function render(){
 const result=evaluate(state),{participant,event,mode,confidence,experience}=result;
 $('#moment-title').textContent=`What would help ${participant.name} now?`;
 $('#profile').innerHTML=`<h3>${escape(participant.context)}</h3><p>${escape(participant.routine)}.</p><p class="muted">${escape(participant.note)}</p><p><strong>Prefers:</strong> ${escape(participant.preference)}.</p>`;
 $('#evidence').innerHTML=`<h3>What we know</h3><ul>${result.facts.map(f=>`<li>${escape(f)}</li>`).join('')}</ul>`;
 $('#action').textContent=names[mode];$('#action').dataset.mode=mode;
 $('#experience').innerHTML=`<div class="participant-preview"><p class="preview-label">Harbor study · ${escape(participant.name)}’s preview</p>${experience.kind==='connection'?device():''}<h3>${escape(experience.title)}</h3><p>${escape(experience.body)}</p>${experience.kind==='question'?`<div class="answers">${answers.map(a=>`<button type="button" data-answer="${a.id}">${escape(a.label)}</button>`).join('')}</div>`:experience.action?`<button type="button" class="primary" id="experience-action">${escape(experience.action)}</button>`:''}<div id="action-feedback" role="status"></div></div>`;
 $('#model').innerHTML=`<div class="hypothesis"><p class="muted">Current hypothesis</p><h3>${escape(result.hypothesis)}</h3><p><span class="confidence">${confidence==='some'?'Some':confidence==='high'?'High':'Low'} confidence</span> · qualitative example rule</p></div><p>${escape(result.explanation)}</p><p class="muted">${escape(result.uncertainty)}</p><dl><div><dt>Experience atom</dt><dd>${escape(result.atom)}</dd></div><div><dt>Evidence items</dt><dd>${result.facts.length}</dd></div></dl>`;
 $('#history').innerHTML=log.slice(-5).map(item=>`<li><span>${item.sequence}</span><p>${escape(item.message)}</p></li>`).join('');
 document.querySelectorAll('[data-answer]').forEach(button=>button.addEventListener('click',()=>{
  state={...state,answer:button.dataset.answer,outcome:null};record(`${participant.name}: ${answers.find(a=>a.id===state.answer).label}.`);render();$('#outcome-note').textContent='The participant’s answer is now evidence. The response has updated.';
 }));
 $('#experience-action')?.addEventListener('click',()=>{
  if(['offer'].includes(experience.kind)){
   $('#action-feedback').innerHTML='<fieldset><legend>Choose a time to discuss</legend><div class="button-row">'+['Morning','Afternoon','Evening'].map(time=>`<button type="button" data-time="${time}">${time}</button>`).join('')+'</div></fieldset>';
   document.querySelectorAll('[data-time]').forEach(button=>button.addEventListener('click',()=>{record(`Simulation: ${participant.name} prefers ${button.dataset.time.toLowerCase()}.`);render();$('#outcome-note').textContent='Time preference recorded in this simulation; study timing has not been changed.';}));
  }else{
   record(`Simulation: ${participant.name} tried “${experience.action}”.`);$('#action-feedback').textContent='Attempt recorded. Choose what happened below to update the model.';$('#history').innerHTML=log.slice(-5).map(item=>`<li><span>${item.sequence}</span><p>${escape(item.message)}</p></li>`).join('');
  }
 });
}
function start(){record(`Started ${participants.find(p=>p.id===state.participantId).name}’s scenario: ${events.find(e=>e.id===state.eventId).name.toLowerCase()}.`);render();$('#outcome-note').textContent='';}
$('#participant').addEventListener('change',event=>{state={...state,participantId:event.target.value,answer:null,outcome:null};log=[];start();});
$('#event').addEventListener('change',event=>{state={...state,eventId:event.target.value,answer:null,outcome:null};log=[];start();});
document.querySelectorAll('[data-outcome]').forEach(button=>button.addEventListener('click',()=>{state={...state,outcome:button.dataset.outcome};record(`Observed in simulation: ${{completed:'reading completed',help:'help requested',ignored:'no response'}[state.outcome]}.`);render();$('#outcome-note').textContent='The response became evidence. The model has updated.';}));
$('#reset').addEventListener('click',()=>{state={...state,answer:null,outcome:null};log=[];start();});
$('#export').addEventListener('click',()=>{if(activeView==='journey'){journeyUI.export();return;}const result=evaluate(state);const blob=new Blob([JSON.stringify({prototype:'0.1',fictional:true,state,decision:{mode:result.mode,confidence:result.confidence,atom:result.atom,facts:result.facts},history:log},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='participant-engine-scenario.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
start();

const journeyUI=initializeJourney(document.querySelector('#journey-screen'),{device});
let activeView='journey';
function showView(view){
 activeView=view;
 for(const name of ['journey','moment']){
  document.getElementById(name+'-screen').hidden=name!==view;
  const tab=document.getElementById(name+'-tab');
  tab.setAttribute('aria-selected',String(name===view));tab.tabIndex=name===view?0:-1;
 }
}
for(const view of ['journey','moment'])document.getElementById(view+'-tab').addEventListener('click',()=>showView(view));
for(const view of ['journey','moment'])document.getElementById(view+'-tab').addEventListener('keydown',event=>{if(['ArrowRight','ArrowLeft'].includes(event.key)){event.preventDefault();const next=view==='journey'?'moment':'journey';showView(next);document.getElementById(next+'-tab').focus();}});
