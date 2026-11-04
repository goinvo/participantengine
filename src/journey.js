import {participants, events, answers} from './data.js';
import {evaluate} from './engine.js';

export const protocols = [
  {id:'harbor',name:'Harbor · weekly check-ins',cadence:'Weekly',durationDays:84},
  {id:'meadow',name:'Meadow · daily check-ins',cadence:'Daily',durationDays:28},
];
export const defaultConfig = {protocolId:'harbor',cooldownHours:24,maxPromptsPerWeek:3};
const HOUR=3600000, WEEK=168*HOUR, START='2026-01-01T09:00:00.000Z';
const validOutcomes=['completed','help','ignored'];
const fail=message=>{throw new Error(message)};
const clone=value=>structuredClone(value);
const iso=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
const known=(list,id)=>list.some(item=>item.id===id);

function validateConfig(config){
  if(!config||!known(protocols,config.protocolId))fail('Choose a known fictional study.');
  if(!Number.isInteger(config.cooldownHours)||config.cooldownHours<1||config.cooldownHours>168)fail('Cooldown must be 1–168 whole hours.');
  if(!Number.isInteger(config.maxPromptsPerWeek)||config.maxPromptsPerWeek<1||config.maxPromptsPerWeek>10)fail('Contact limit must be 1–10 prompts per seven days.');
}
function validateShape(journey){
  if(!journey||journey.schemaVersion!==2||journey.fictional!==true)fail('Expected a version 2 fictional journey.');
  if(!known(participants,journey.participantId))fail('Unknown participant.');
  validateConfig(journey.initialConfig);
  if(!Array.isArray(journey.entries)||journey.entries.length<1||journey.entries.length>500)fail('A journey needs 1–500 entries.');
  let previous=-Infinity;
  for(const [index,entry] of journey.entries.entries()){
    if(!entry||entry.id!==index+1||!iso(entry.at)||Date.parse(entry.at)<previous)fail('Journey entries need ordered IDs and UTC timestamps.');
    previous=Date.parse(entry.at);
    if(entry.type==='observation'){if(!known(events,entry.eventId))fail('Unknown observation.');}
    else if(entry.type==='answer'){if(!known(answers,entry.answerId)||!Number.isInteger(entry.interventionId))fail('Invalid participant answer.');}
    else if(entry.type==='outcome'){if(!validOutcomes.includes(entry.outcome)||!Number.isInteger(entry.interventionId))fail('Invalid observed outcome.');}
    else if(entry.type==='configuration')validateConfig(entry.config);
    else if(entry.type==='intervention'){if(!entry.decision||typeof entry.decision!=='object')fail('An intervention needs its decision snapshot.');}
    else if(!['clock','resume'].includes(entry.type))fail('Unknown journey entry type.');
  }
}
function initialWorld(journey){
  return {participantId:journey.participantId,config:clone(journey.initialConfig),eventId:'steady',answer:null,outcome:null,paused:false,replyRequested:false,prompts:[],pending:null,sourceEntryId:0,evidenceIds:[],completed:0,contacts:0};
}
function decide(world,at){
  const base=evaluate({participantId:world.participantId,eventId:world.paused?'pause':world.eventId,answer:world.paused?null:world.answer,outcome:world.paused?null:world.outcome});
  const now=Date.parse(at);
  const recent=world.prompts.filter(prompt=>now-Date.parse(prompt.at)<WEEK);
  const lastPrompt=world.prompts.at(-1);
  let gate=null,nextEligibleAt=null;
  if(world.paused)gate='paused';
  else if(world.pending?.open)gate='awaiting-response';
  else if(base.mode==='wait')gate='no-useful-action';
  else if(!world.replyRequested&&recent.length>=world.config.maxPromptsPerWeek){gate='contact-limit';nextEligibleAt=new Date(Date.parse(recent[0].at)+WEEK).toISOString();}
  else if(!world.replyRequested&&lastPrompt&&now-Date.parse(lastPrompt.at)<world.config.cooldownHours*HOUR){gate='cooldown';nextEligibleAt=new Date(Date.parse(lastPrompt.at)+world.config.cooldownHours*HOUR).toISOString();}
  if(nextEligibleAt&&lastPrompt)nextEligibleAt=new Date(Math.max(Date.parse(nextEligibleAt),Date.parse(lastPrompt.at)+world.config.cooldownHours*HOUR)).toISOString();
  const gateText={paused:'The participant asked to pause. Only their explicit return resumes this simulation.','awaiting-response':'A response is already in progress. Observe its outcome before proposing another.','contact-limit':'The example seven-day prompt limit has been reached.','cooldown':'The example cooldown prevents another unsolicited prompt.','no-useful-action':base.explanation};
  const hypotheses=base.reason==='unknown'||base.reason==='other' ? [
    {label:'A device problem',status:'Unconfirmed'},
    {label:'A changed routine',status:'Unconfirmed'},
    {label:'Time or task burden',status:'Unconfirmed'},
  ] : [{label:base.hypothesis,status:base.confidence==='high'?'Reported context':base.confidence==='some'?'Plausible, unconfirmed':'Unknown'}];
  return {...base,candidate:base,mode:gate?'wait':base.mode,gate,explanation:gate?gateText[gate]:base.explanation,
    experience:gate&&gate!=='no-useful-action'?{title:world.paused?'The pause stays in place.':'No new prompt right now.',body:gateText[gate],kind:'wait',action:null}:base.experience,
    allowed:!gate,deliveryKind:world.replyRequested?'reply':'prompt',sourceEntryId:world.sourceEntryId,
    config:clone(world.config),protocol:protocols.find(protocol=>protocol.id===world.config.protocolId),
    at,nextEligibleAt,hypotheses,evidenceIds:[...world.evidenceIds],promptsInWindow:recent.length,
    contacts:world.contacts,completedReadings:world.completed,pending:world.pending?clone(world.pending):null,paused:world.paused};
}
function decisionSnapshot(result){
  return {mode:result.mode,atom:result.atom,reason:result.reason,deliveryKind:result.deliveryKind,sourceEntryId:result.sourceEntryId};
}
function apply(world,entry){
  if(entry.type==='configuration'){world.config=clone(entry.config);return;}
  if(entry.type==='clock')return;
  if(entry.type==='intervention'){
    const result=decide(world,entry.at);
    if(!result.allowed)fail(`Intervention ${entry.id} is blocked by ${result.gate}.`);
    const expected=decisionSnapshot(result);
    if(Object.keys(entry.decision).length!==Object.keys(expected).length||Object.keys(expected).some(key=>entry.decision[key]!==expected[key]))fail(`Intervention ${entry.id} does not match its evidence or policy.`);
    if(result.deliveryKind==='prompt')world.prompts.push({id:entry.id,at:entry.at});
    world.contacts++;world.replyRequested=false;world.pending={id:entry.id,open:true,atom:result.atom};return;
  }
  if(entry.type==='resume'){
    if(!world.paused)fail('A return needs a preceding participant pause.');
    world.paused=false;world.eventId='steady';world.answer=null;world.outcome=null;world.pending=null;world.replyRequested=false;
  }else if(entry.type==='observation'){
    world.eventId=entry.eventId;world.answer=null;world.outcome=null;world.pending=null;world.replyRequested=false;
    if(entry.eventId==='pause')world.paused=true;
    if(entry.eventId==='recovered')world.completed++;
  }else{
    if(!world.pending?.open||entry.interventionId!==world.pending.id)fail('An answer or outcome must belong to the open intervention.');
    world.pending.open=false;
    if(entry.type==='answer'){
      if(world.pending.atom!=='ask')fail('Only a question can receive a check-in answer.');
      world.answer=entry.answerId;world.outcome=null;world.replyRequested=true;
      if(entry.answerId==='pause')world.paused=true;
    }else{
      world.outcome=entry.outcome;world.replyRequested=entry.outcome==='help';
      if(entry.outcome==='completed')world.completed++;
    }
  }
  world.sourceEntryId=entry.id;world.evidenceIds.push(entry.id);
}

export function evaluateJourney(journey,index=journey.entries.length-1){
  validateShape(journey);
  if(!Number.isInteger(index)||index<0||index>=journey.entries.length)fail('Replay position is outside this journey.');
  const world=initialWorld(journey);
  for(const entry of journey.entries.slice(0,index+1))apply(world,entry);
  return decide(world,journey.entries[index].at);
}
export function validateJourney(journey){evaluateJourney(journey);return journey;}
function append(journey,fields){
  validateJourney(journey);
  const next=clone(journey);
  next.entries.push({id:next.entries.length+1,at:next.entries.at(-1).at,...fields});
  validateJourney(next);return next;
}
export function observe(journey,eventId){return append(journey,{type:'observation',eventId});}
export function advanceTime(journey,hours){
  if(!Number.isInteger(hours)||hours<1||hours>720)fail('Advance by 1–720 whole hours.');
  return append(journey,{type:'clock',at:new Date(Date.parse(journey.entries.at(-1).at)+hours*HOUR).toISOString()});
}
export function configure(journey,config){validateConfig(config);return append(journey,{type:'configuration',config:clone(config)});}
export function resumeParticipation(journey){return append(journey,{type:'resume'});}
export function deliver(journey){
  const result=evaluateJourney(journey);
  if(!result.allowed)fail(result.explanation);
  return append(journey,{type:'intervention',decision:decisionSnapshot(result)});
}
export function answerQuestion(journey,answerId){
  let next=journey,result=evaluateJourney(next);
  if(!result.pending?.open){
    if(result.experience.kind!=='question'||!result.allowed)fail('There is no question to answer.');
    next=deliver(next);result=evaluateJourney(next);
  }
  if(result.pending.atom!=='ask')fail('This intervention is not a question.');
  return append(next,{type:'answer',answerId,interventionId:result.pending.id});
}
export function recordOutcome(journey,outcome){
  const result=evaluateJourney(journey);
  if(!result.pending?.open)fail('Simulate a response before recording its outcome.');
  return append(journey,{type:'outcome',outcome,interventionId:result.pending.id});
}
export function branchJourney(journey,index){
  evaluateJourney(journey,index);
  const branch=clone(journey);branch.entries=branch.entries.slice(0,index+1);
  return validateJourney(branch);
}
export function createJourney(participantId='maya'){
  if(!known(participants,participantId))fail('Unknown participant.');
  const seed={maya:[[7,'recovered'],[14,'recovered'],[21,'recovered'],[28,'recovered'],[35,'recovered'],[42,'recovered'],[49,'recovered'],[56,'recovered'],[63,'missed']],leon:[[0,'steady'],[7,'routine']],ana:[[0,'recovered'],[7,'recovered'],[14,'late']],sam:[[0,'steady'],[1,'sync']],riley:[[0,'recovered'],[7,'battery']],jo:[[0,'recovered'],[7,'pause']]};
  return validateJourney({schemaVersion:2,fictional:true,participantId,initialConfig:clone(defaultConfig),entries:seed[participantId].map(([day,eventId],index)=>({id:index+1,at:new Date(Date.parse(START)+day*24*HOUR).toISOString(),type:'observation',eventId}))});
}
export function exportJourney(journey){
  validateJourney(journey);
  const trace=journey.entries.map((entry,index)=>{const result=evaluateJourney(journey,index);return {entryId:entry.id,at:entry.at,mode:result.mode,reason:result.reason,gate:result.gate,atom:result.atom,sourceEntryId:result.sourceEntryId,config:result.config};});
  return JSON.stringify({format:'participant-engine-journey',version:2,fictional:true,journey,trace},null,2);
}
export function importJourney(text){
  if(typeof text!=='string'||text.length>500000)fail('Choose a journey JSON file smaller than 500 KB.');
  const value=JSON.parse(text);
  if(value.format!=='participant-engine-journey'||value.version!==2||value.fictional!==true)fail('This is not a version 2 fictional journey export.');
  // Recompute decisions from the event log; the supplied trace is never trusted.
  return clone(validateJourney(value.journey));
}
export function entryLabel(entry){
  if(entry.type==='observation')return events.find(event=>event.id===entry.eventId)?.name||'Unknown observation';
  if(entry.type==='answer')return `Participant: ${answers.find(answer=>answer.id===entry.answerId)?.label}`;
  if(entry.type==='outcome')return {completed:'Reading completed',help:'Help requested',ignored:'No response'}[entry.outcome];
  return {intervention:`Simulated ${entry.decision?.deliveryKind||'response'}: ${entry.decision?.atom||''}`,clock:'Time advanced',configuration:'Study rules changed',resume:'Participant chose to return'}[entry.type];
}
export function relativeTime(at){
  const hours=(Date.parse(at)-Date.parse(START))/HOUR;
  return `Day ${Math.floor(hours/24)} · ${new Date(at).toISOString().slice(11,16)} UTC`;
}
