import {participants, events, answers, experiences} from './data.js';
const reasons = {unknown:'The reason is still unknown',device:'A device problem may be getting in the way',battery:'Low battery is a reported device issue',burden:'Available time or task burden may have changed',pause:'The participant has asked to pause',forgot:'The participant reported missing the task',routine:'The participant reported a change in routine',offline:'The phone reports a connection problem',resolved:'The expected task is complete',steady:'No current need for an intervention',help:'The participant requested human support',other:'A different reason needs to be understood'};
export function evaluate({participantId, eventId, answer=null, outcome=null}) {
 const participant=participants.find(p=>p.id===participantId);
 const event=events.find(e=>e.id===eventId);
 if(!participant||!event) throw new Error('Choose a known participant and event.');
 if(answer!==null&&!answers.some(a=>a.id===answer)) throw new Error('Unknown participant answer.');
 if(outcome!==null&&!['completed','help','ignored'].includes(outcome)) throw new Error('Unknown observed outcome.');
 let reason=answer||event.reason;
 let confidence=answer&&answer!=='other'?'high':event.confidence;
 let facts=[...event.facts];
 if(answer) facts.push(`Participant answer: ${answers.find(a=>a.id===answer).label}.`);
 // An explicit request to pause takes precedence over telemetry and non-consensual follow-up.
 if(event.reason==='pause'||answer==='pause') {reason='pause';confidence='high';}
 if(outcome==='completed') {facts.push('Simulation: the expected reading arrived.');if(reason!=='pause')reason='resolved';confidence='high';}
 if(outcome==='help') {facts.push('Simulation: the participant requested help.');if(reason!=='pause')reason='help';confidence='high';}
 if(outcome==='ignored') {facts.push('Simulation: no response was observed. The reason remains unknown.');if(reason!=='pause'){reason='wait';confidence='low';}}
 let mode='act',atom=reason;
 if(['pause','steady','resolved','wait'].includes(reason)) mode='wait';
 else if(reason==='unknown'||reason==='other') {mode='ask';atom='ask';confidence='low';}
 else if(confidence==='some'||['burden','routine','forgot'].includes(reason)) mode='offer';
 const experience=experiences[atom];
 if(!experience) throw new Error(`No experience atom for ${atom}.`);
 const hypothesis=reasons[reason]||'We do not know why there was no response';
 const explanation=mode==='ask'?'We have an observation, not an explanation. Ask one question before choosing support.':mode==='wait'?'There is no useful action to take now. Preserve the participant’s choice and avoid another immediate prompt.':mode==='offer'?'Offer a small, reversible next step. Leave the choice with the participant.':'Use the reported context to offer directly relevant support.';
 return {participant,event,facts,reason,mode,confidence,hypothesis,explanation,experience,atom,uncertainty:confidence==='some'?'This is a plausible explanation, not a confirmed cause.':confidence==='low'?'Missing information is visible. Silence does not establish motivation or intent.':'This response uses a reported fact; it does not establish a clinical conclusion.'};
}
