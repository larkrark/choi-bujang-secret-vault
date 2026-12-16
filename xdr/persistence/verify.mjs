import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixtureRequests} from '../../scripts/fixture-7.mjs';
import {readAlerts} from './read-alerts.mjs';
import {createGuard} from './respond.mjs';
import {decide} from './decide.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../fixtures/persistence.json',import.meta.url)));
assert.equal((await readAlerts()).length,alerts.length);
const {normal}=fixtureRequests();

for(const event of alerts){
  const t=Date.parse(event.timestamp);

  const expected=/로그인했|로그아웃|운영체제 업데이트|서명된 채로|읽기만|정의 업데이트|자료 복사|자료실 화면/.test(event.rule.description)
    ? 'record' : /수업 중|수업 도구 이름|설명만|실행 시각은|등록은 없|실행된 기록은 없|수업 과제|같은 파일로/.test(event.rule.description) ? 'alert' : 'block';
  assert.equal(decide(event).action,expected,event.id);
  const local=createGuard();
  local.ingest(event,t);
  const check=async dt=>(await local.check(normal,event.data.srcip,t+dt)).decision;
  assert.equal(await check(0),expected==='block'?'deny':'allow');
  assert.equal(await check(300000),'allow');
  assert.equal((await local.check({...normal,deviceRegistered:false},event.data.srcip,t+300000)).decision,'deny');
  if(expected==='alert') assert.notEqual(decide({...event,rule:{...event.rule,level:13}}).action,'block');
}
console.log('Verified',alerts.length,'alerts and expiry');
