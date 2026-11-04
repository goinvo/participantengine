import {participants,events,answers} from './data.js';
import {protocols,createJourney,evaluateJourney,observe,advanceTime,configure,resumeParticipation,deliver,answerQuestion,recordOutcome,branchJourney,exportJourney,importJourney,entryLabel,relativeTime} from './journey.js';

const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const names={act:'Act on known context',offer:'Offer a small next step',ask:'Ask one question',wait:'Wait'};
const storageKey=id=>`participant-engine:journey:v2:${id}`;
const download=(text,name)=>{
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
export function initializeJourney(root,{device}){
  let journey=createJourney(),cursor=journey.entries.length-1,status='',storageBlocked=false,branchBackup=null;
  const $=selector=>root.querySelector(selector);
  function load(id){
    storageBlocked=false;branchBackup=null;
    try{
      const text=localStorage.getItem(storageKey(id));
      const loaded=text?importJourney(text):createJourney(id);
      if(loaded.participantId!==id)throw new Error('Saved participant does not match this profile.');
      journey=loaded;status=text?'Restored this fictional journey from this browser.':'Loaded a fictional example journey.';
    }catch(error){journey=createJourney(id);storageBlocked=true;status=`Saved journey could not be restored: ${error.message} The saved file has not been overwritten; reset or import a valid journey to replace it.`;}
    try{const backup=localStorage.getItem(storageKey(id)+':before-branch');if(backup)branchBackup=importJourney(backup);}catch(error){status+=' A branch backup could not be restored: '+error.message;}
    cursor=journey.entries.length-1;render();
  }
  function save(){
    if(storageBlocked)return;
    try{localStorage.setItem(storageKey(journey.participantId),exportJourney(journey));}
    catch(error){storageBlocked=true;status=`Browser save failed: ${error.message} Your changes remain in memory; export them before leaving.`;}
  }
  function commit(change,message){
    if(cursor!==journey.entries.length-1){status='Return to the latest moment, or branch here, before changing a journey.';render();return;}
    try{journey=change(journey);cursor=journey.entries.length-1;status=message;save();render();}
    catch(error){status=error.message;render();}
  }
  function replay(index){cursor=index;status='Replaying the evidence available at this moment. Future entries are excluded.';render();}
  function render(){
    const focusId=root.contains(document.activeElement)?document.activeElement.id:null;
    const result=evaluateJourney(journey,cursor),person=result.participant,live=cursor===journey.entries.length-1;
    const experience=result.pending?.open&&result.pending.atom==='ask'?result.candidate.experience:result.experience;
    const disabled=live?'':'disabled';
    root.innerHTML=`
      <div class="title-row"><div><h1 id="journey-title">What would help ${escape(person.name)} now?</h1><p>Replay the evidence. Try a response. See what changes next.</p></div></div>
      <input id="j-file" class="visually-hidden" type="file" accept="application/json,.json" tabindex="-1" aria-label="Choose a fictional journey JSON file">
      <div class="journey-top"><label class="participant-control" for="j-participant">Participant<select id="j-participant">${participants.map(p=>`<option value="${p.id}" ${p.id===person.id?'selected':''}>${p.name} · ${p.context}</option>`).join('')}</select></label><section class="timeline" aria-label="Journey timeline"><div class="section-title"><h2>${escape(relativeTime(result.at))}</h2><span>${live?'Latest moment':`Replay · entry ${cursor+1} of ${journey.entries.length}`}</span></div><div class="replay-controls"><button id="j-back" type="button" ${cursor===0?'disabled':''} aria-label="Previous timeline entry">←</button><input id="j-replay" type="range" min="0" max="${journey.entries.length-1}" value="${cursor}" aria-label="Replay timeline"><button id="j-next" type="button" ${live?'disabled':''} aria-label="Next timeline entry">→</button><button id="j-latest" type="button" ${live?'disabled':''}>Latest</button></div><p class="timeline-event">${escape(entryLabel(journey.entries[cursor]))}</p>${!live?'<button id="j-branch" type="button">Branch from this moment</button>':''}</section></div>
      <div class="journey-workspace">
        <aside class="panel setup journey-state"><h2>Application state & evidence</h2><p class="state-summary">${escape(result.paused?'Participation paused':result.pending?.open?'Awaiting a response':result.reason==='resolved'?'Reading received':result.reason==='steady'?'Up to date':result.reason==='help'?'Support requested':'A task needs attention')}</p><p class="muted">${escape(result.protocol.name)} · ${result.protocol.durationDays}-day example</p><details class="profile-context"><summary>Participant context</summary><p>${escape(person.routine)}.</p><p>${escape(person.note)}</p><p><strong>Prefers:</strong> ${escape(person.preference)}.</p></details><div class="evidence-list"><h3>What we know at this point</h3><ul>${result.facts.map(f=>`<li>${escape(f)}</li>`).join('')}</ul></div>
        <details class="rules"><summary>Study rules for this simulation</summary><form id="j-config"><label for="j-protocol">Fictional protocol</label><select id="j-protocol" ${disabled}>${protocols.map(p=>`<option value="${p.id}" ${p.id===result.config.protocolId?'selected':''}>${escape(p.name)}</option>`).join('')}</select><label for="j-cooldown">Hours between unsolicited prompts</label><input id="j-cooldown" type="number" min="1" max="168" value="${result.config.cooldownHours}" required ${disabled}><label for="j-limit">Maximum prompts per 7 days</label><input id="j-limit" type="number" min="1" max="10" value="${result.config.maxPromptsPerWeek}" required ${disabled}><button type="submit" ${disabled}>Apply example rules</button><p class="muted">Rules change prospectively. Replies to a participant’s question do not count as unsolicited prompts.</p></form></details>
        </aside>
        <section class="panel journey-experience"><div class="section-title"><h2>The participant experience</h2><span class="decision" data-mode="${result.mode}" id="j-mode">${names[result.mode]}</span></div><div class="participant-preview"><p class="preview-label">${escape(result.protocol.name.split(' · ')[0])} study · ${escape(person.name)}’s preview</p>${experience.kind==='connection'?device():''}<h3>${escape(experience.title)}</h3><p>${escape(experience.body)}</p>${experience.kind==='question'?`<div class="answers">${answers.map(answer=>`<button type="button" data-j-answer="${answer.id}" ${disabled}>${escape(answer.label)}</button>`).join('')}</div>`:''}</div>
        <div class="journey-actions"><button class="primary" id="j-deliver" type="button" ${!live||!result.allowed?'disabled':''}>${result.deliveryKind==='reply'?'Simulate this reply':'Simulate this response'}</button><p class="muted">${result.pending?.open?'A simulated response is open. Record what happened below.':result.allowed?'Records a local attempt, not a successful outcome. No message is sent.':'No new response is proposed at this moment.'}</p></div>
        <div class="outcomes"><h3>Observe what happened</h3><div class="button-row">${[['completed','Reading completed'],['help','Asked for help'],['ignored','No response']].map(([id,label])=>`<button type="button" data-j-outcome="${id}" ${!live||!result.pending?.open?'disabled':''}>${label}</button>`).join('')}</div></div>
        </section>
        <section class="panel model journey-model"><h2>Why this response?</h2><div class="hypothesis"><p class="muted">${result.gate?'Current constraint':'Current hypothesis'}</p><h3 id="j-reason">${escape(result.gate&&result.gate!=='no-useful-action'?result.explanation:result.hypothesis)}</h3><p>${escape(result.confidence)} confidence · example policy</p></div><p>${escape(result.explanation)}</p>${result.nextEligibleAt?`<p><strong>Next prompt can be considered:</strong><br>${escape(relativeTime(result.nextEligibleAt))}</p>`:''}<details><summary>Hypotheses & uncertainty</summary><ul>${result.hypotheses.map(h=>`<li>${escape(h.label)}<br><span class="muted">${escape(h.status)}</span></li>`).join('')}</ul><p>${escape(result.uncertainty)}</p><p>These are inspectable rules, not learned probabilities or evidence that an intervention works.</p></details><dl><div><dt>Prompts in 7 days</dt><dd>${result.promptsInWindow} / ${result.config.maxPromptsPerWeek}</dd></div><div><dt>Completion events</dt><dd>${result.completedReadings}</dd></div><div><dt>Evidence entries</dt><dd>${result.evidenceIds.length}</dd></div></dl></section>
      </div>
      <section class="scenario-controls" aria-label="Simulate an unexpected event"><h2>Change what happens next</h2><form id="j-observe"><label for="j-event">New observation<select id="j-event" ${disabled}>${events.map(event=>`<option value="${event.id}">${escape(event.name)}</option>`).join('')}</select></label><button type="submit" ${disabled}>Add observation</button></form><div class="button-row">${[1,24,72].map(hours=>`<button type="button" data-j-hours="${hours}" ${disabled}>Advance ${hours} ${hours===1?'hour':'hours'}</button>`).join('')}<button id="j-import" type="button">Import journey</button><button id="j-reset" type="button">Reset example</button>${branchBackup?'<button id="j-restore" type="button">Restore before branch</button>':''}<button id="j-resume" type="button" ${!live||!result.paused?'disabled':''}>Participant chooses to return</button></div></section>
      <p id="journey-status" role="status" aria-live="polite" class="journey-status">${escape(status)}</p>
      <details class="journey-log"><summary>Evidence and decisions · ${journey.entries.length} entries</summary><ol>${journey.entries.map((entry,index)=>`<li><button type="button" data-j-entry="${index}" ${index===cursor?'aria-current="step"':''}><span>${escape(relativeTime(entry.at))}</span><strong>${escape(entryLabel(entry))}</strong>${entry.type==='outcome'||entry.type==='answer'?`<span>Linked to response ${entry.interventionId}</span>`:''}</button></li>`).join('')}</ol></details>
      <footer><span>All participants, studies and outcomes are fictional. Draft experiences for review.</span><span>Prototype 0.2 · browser workspace</span></footer>`;
    $('#j-participant').addEventListener('change',event=>load(event.target.value));
    $('#j-replay').addEventListener('change',event=>replay(Number(event.target.value)));
    $('#j-back').addEventListener('click',()=>replay(cursor-1));
    $('#j-next').addEventListener('click',()=>replay(cursor+1));
    $('#j-latest').addEventListener('click',()=>replay(journey.entries.length-1));
    $('#j-branch')?.addEventListener('click',()=>{branchBackup=journey;let warning='';try{localStorage.setItem(storageKey(journey.participantId)+':before-branch',exportJourney(journey));}catch(error){storageBlocked=true;warning=' Backup is in memory only: '+error.message;}journey=branchJourney(journey,cursor);cursor=journey.entries.length-1;status='Branched from this point. Use Restore before branch to return to the previous journey.'+warning;save();render();});
    $('#j-restore')?.addEventListener('click',()=>{journey=branchBackup;branchBackup=null;cursor=journey.entries.length-1;let warning='';try{localStorage.removeItem(storageKey(journey.participantId)+':before-branch');}catch(error){warning=' Could not remove the stored branch backup: '+error.message;}status='Restored the journey from before the branch.'+warning;save();render();});
    $('#j-deliver').addEventListener('click',()=>commit(deliver,'Recorded the simulated response. Its outcome is still unknown.'));
    root.querySelectorAll('[data-j-answer]').forEach(button=>button.addEventListener('click',()=>commit(j=>answerQuestion(j,button.dataset.jAnswer),'The answer is evidence. Relevant follow-up can be a reply rather than another unsolicited prompt.')));
    root.querySelectorAll('[data-j-outcome]').forEach(button=>button.addEventListener('click',()=>commit(j=>recordOutcome(j,button.dataset.jOutcome),'Recorded the observed outcome against its response.')));
    root.querySelectorAll('[data-j-hours]').forEach(button=>button.addEventListener('click',()=>commit(j=>advanceTime(j,Number(button.dataset.jHours)),'Advanced the fictional clock. No outcome was invented.')));
    root.querySelectorAll('[data-j-entry]').forEach(button=>button.addEventListener('click',()=>replay(Number(button.dataset.jEntry))));
    $('#j-observe').addEventListener('submit',event=>{event.preventDefault();const id=$('#j-event').value;commit(j=>observe(j,id),'Added a new observation; earlier evidence remains in the log.');});
    $('#j-config').addEventListener('submit',event=>{event.preventDefault();const config={protocolId:$('#j-protocol').value,cooldownHours:Number($('#j-cooldown').value),maxPromptsPerWeek:Number($('#j-limit').value)};commit(j=>configure(j,config),'Applied new example rules from this moment onward.');});
    $('#j-resume').addEventListener('click',()=>commit(resumeParticipation,'Recorded the participant’s explicit choice to return.'));
    $('#j-reset').addEventListener('click',()=>{journey=createJourney(journey.participantId);cursor=journey.entries.length-1;storageBlocked=false;status='Reloaded this participant’s fictional example.';save();render();});
    $('#j-import').addEventListener('click',()=>$('#j-file').click());
    if(focusId){const next=$('#'+focusId);if(next&&!next.disabled)next.focus({preventScroll:true});}
    $('#j-file').addEventListener('change',async event=>{
      const file=event.target.files[0];if(!file)return;
      try{if(file.size>500000)throw new Error('Choose a file smaller than 500 KB.');journey=importJourney(await file.text());cursor=journey.entries.length-1;storageBlocked=false;status='Imported the fictional journey. Decisions were recomputed from its log.';save();render();}
      catch(error){status=`Import failed: ${error.message}`;render();}
    });
  }
  load('maya');
  return {export:()=>download(exportJourney(journey),'participant-engine-journey.json')};
}
