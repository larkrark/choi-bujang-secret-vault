import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixtureRequests} from '../../scripts/fixture-7.mjs';
import {readAlerts} from './read-alerts.mjs';
import {createGuard} from './respond.mjs';
import {decide} from './decide.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../fixtures/web-injection.json',import.meta.url)));
assert.equal((await readAlerts()).length,alerts.length);
const {normal}=fixtureRequests();

for(const event of alerts){
  const t=Date.parse(event.timestamp);

  const expected=event.rule.level<=3?'record':event.rule.level<10?'alert':'block';
  assert.equal(decide(event).action,expected);
  const local=createGuard();
  local.ingest(event,t);
  const check=async dt=>(await local.check(normal,event.data.srcip,t+dt)).decision;
  assert.equal(await check(0),expected==='block'?'deny':'allow');
  assert.equal(await check(300000),'allow');
  assert.equal((await local.check({...normal,deviceRegistered:false},event.data.srcip,t+300000)).decision,'deny');
}
console.log('Verified',alerts.length,'alerts and expiry');

for(const event of alerts.filter(e=>e.rule.level>=10)){
  assert.equal(decide({...event,data:{...event.data,count:'1'}}).action,'alert');
}
assert.notEqual(decide({rule:{level:12,description:'수업명 SQL'},data:{count:20}}).action,'block');
