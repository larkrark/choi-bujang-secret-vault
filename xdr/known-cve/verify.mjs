import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixtureRequests} from '../../scripts/fixture-7.mjs';
import {readAlerts} from './read-alerts.mjs';
import {createGuard} from './respond.mjs';
import {decide} from './decide.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../fixtures/known-cve.json',import.meta.url)));
assert.equal((await readAlerts()).length,alerts.length);
const {normal}=fixtureRequests();

for(const event of alerts){
  const t=Date.parse(event.timestamp);

  const expected=/정적 스타일|공개 화면|상태 확인|로그인이 성공|내 메모|세션 유지|반 공지|로그아웃/.test(event.rule.description)
    ? 'record' : /글자만|수업|목록 문서|중괄호|라이브러리 이름|잘린|이름 검색/.test(event.rule.description) ? 'alert' : 'block';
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
