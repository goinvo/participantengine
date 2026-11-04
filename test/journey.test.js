import test from 'node:test';
import assert from 'node:assert/strict';
import {participants} from '../src/data.js';
import {createJourney,evaluateJourney,observe,advanceTime,configure,resumeParticipation,deliver,answerQuestion,recordOutcome,branchJourney,exportJourney,importJourney} from '../src/journey.js';

test('six seeded journeys have distinct evidence and inspectable states',()=>{
  const expected={maya:'ask',leon:'offer',ana:'offer',sam:'offer',riley:'act',jo:'wait'};
  for(const person of participants){const j=createJourney(person.id);assert.equal(evaluateJourney(j).mode,expected[person.id]);assert.ok(j.entries.length>=2);}
  assert.equal(evaluateJourney(createJourney('maya')).completedReadings,8);
});
test('an unknown reason retains competing hypotheses without invented probabilities',()=>{
  const r=evaluateJourney(createJourney());assert.equal(r.hypotheses.length,3);assert(r.hypotheses.every(h=>h.status==='Unconfirmed'));
});
test('outcomes require an open intervention and retain their causal link',()=>{
  let j=createJourney();assert.throws(()=>recordOutcome(j,'completed'));
  j=deliver(j);const response=j.entries.at(-1);assert.equal(evaluateJourney(j).gate,'awaiting-response');
  j=recordOutcome(j,'completed');assert.equal(j.entries.at(-1).interventionId,response.id);assert.equal(evaluateJourney(j).mode,'wait');assert.equal(evaluateJourney(j).completedReadings,9);
  assert.throws(()=>recordOutcome(j,'ignored'));
});
test('no response neither proves a cause nor schedules another immediate prompt',()=>{
  let j=recordOutcome(deliver(createJourney()),'ignored');j=advanceTime(j,72);
  assert.equal(evaluateJourney(j).reason,'wait');assert.equal(evaluateJourney(j).allowed,false);
});
test('new evidence respects cooldown until its exact boundary',()=>{
  let j=recordOutcome(deliver(createJourney()),'ignored');j=observe(j,'missed');
  assert.equal(evaluateJourney(j).gate,'cooldown');assert.throws(()=>deliver(j));
  j=advanceTime(j,23);assert.equal(evaluateJourney(j).gate,'cooldown');
  j=advanceTime(j,1);assert.equal(evaluateJourney(j).allowed,true);
});
test('a participant answer can receive a relevant reply inside the prompt cooldown',()=>{
  let j=answerQuestion(createJourney(),'device');const answered=j.entries.at(-1);
  assert.equal(answered.type,'answer');assert.equal(j.entries.at(-2).id,answered.interventionId);
  assert.equal(evaluateJourney(j).deliveryKind,'reply');assert.equal(evaluateJourney(j).allowed,true);
  j=deliver(j);assert.equal(evaluateJourney(j).promptsInWindow,1);assert.equal(evaluateJourney(j).contacts,2);
  j=recordOutcome(j,'completed');assert.equal(evaluateJourney(j).reason,'resolved');
});
test('pause persists across new observations, clock advances and policy changes',()=>{
  let j=answerQuestion(createJourney(),'pause');j=observe(j,'battery');j=advanceTime(j,72);j=configure(j,{protocolId:'meadow',cooldownHours:1,maxPromptsPerWeek:10});
  assert.equal(evaluateJourney(j).gate,'paused');assert.throws(()=>deliver(j));
  j=resumeParticipation(j);assert.equal(evaluateJourney(j).paused,false);assert.equal(evaluateJourney(j).reason,'steady');
});
test('seven-day prompt cap rolls off at its boundary',()=>{
  let j=configure(createJourney(),{protocolId:'harbor',cooldownHours:1,maxPromptsPerWeek:1});j=recordOutcome(deliver(j),'ignored');j=advanceTime(j,24);j=observe(j,'missed');
  assert.equal(evaluateJourney(j).gate,'contact-limit');j=advanceTime(j,144);assert.equal(evaluateJourney(j).allowed,true);
});
test('replay excludes future evidence, outcomes and configuration',()=>{
  let j=createJourney();const point=j.entries.length-1;j=answerQuestion(j,'device');j=configure(j,{protocolId:'meadow',cooldownHours:2,maxPromptsPerWeek:1});
  const past=evaluateJourney(j,point);assert.equal(past.reason,'unknown');assert.equal(past.config.protocolId,'harbor');assert.equal(past.contacts,0);
  const fork=branchJourney(j,point);assert.equal(fork.entries.length,point+1);assert.equal(evaluateJourney(fork).mode,'ask');assert(j.entries.length>fork.entries.length);
});
test('export/import recomputes decisions and preserves the journey',()=>{
  let j=recordOutcome(deliver(createJourney('sam')),'help');j=deliver(j);j=recordOutcome(j,'completed');
  const text=exportJourney(j);assert.deepEqual(importJourney(text),j);
  const exportData=JSON.parse(text);exportData.trace=[{mode:'fabricated'}];assert.deepEqual(importJourney(JSON.stringify(exportData)),j);
});
test('tampered links, decision snapshots, IDs, times and policies are rejected',()=>{
  const original=recordOutcome(deliver(createJourney()),'completed');
  for(const change of [j=>j.entries.at(-1).interventionId=999,j=>j.entries.at(-2).decision.atom='battery',j=>j.entries[0].id=10,j=>j.entries.at(-1).at='bad',j=>j.initialConfig.cooldownHours=0,j=>j.entries.at(-1).at='2020-01-01T00:00:00.000Z']){
    const j=structuredClone(original);change(j);assert.throws(()=>evaluateJourney(j));
  }
  assert.throws(()=>importJourney('{}'));assert.throws(()=>advanceTime(original,-1));assert.throws(()=>resumeParticipation(original));
});
test('transitions are deterministic and do not mutate previous states',()=>{
  const j=createJourney(),before=JSON.stringify(j);assert.deepEqual(deliver(j),deliver(j));assert.equal(JSON.stringify(j),before);assert.deepEqual(evaluateJourney(j),evaluateJourney(j));
});

test('contact-limit eligibility includes a longer active cooldown',()=>{
 let j=configure(createJourney(),{protocolId:'harbor',cooldownHours:1,maxPromptsPerWeek:3});
 for(let i=0;i<3;i++){j=recordOutcome(deliver(j),'ignored');j=advanceTime(j,1);j=observe(j,'missed');}
 j=configure(j,{protocolId:'harbor',cooldownHours:168,maxPromptsPerWeek:3});
 const r=evaluateJourney(j);assert.equal(r.gate,'contact-limit');
 const prompts=j.entries.filter(e=>e.type==='intervention');
 assert.equal(Date.parse(r.nextEligibleAt),Date.parse(prompts.at(-1).at)+168*3600000);
});
test('the maximum-length journey still round-trips through its own export',()=>{
 const j=createJourney('sam');while(j.entries.length<500)j.entries.push({id:j.entries.length+1,at:j.entries.at(-1).at,type:'observation',eventId:'recovered'});
 const text=exportJourney(j);assert.ok(text.length<500000);assert.deepEqual(importJourney(text),j);
 assert.throws(()=>observe(j,'missed'));
});
