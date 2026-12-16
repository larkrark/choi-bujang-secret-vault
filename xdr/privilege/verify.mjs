import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixtureRequests} from '../../scripts/fixture-7.mjs';
import {readAlerts} from './read-alerts.mjs';
import {createGuard} from './respond.mjs';
import {decide} from './decide.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../fixtures/privilege.json',import.meta.url)));
assert.equal((await readAlerts()).length,alerts.length);
const {normal}=fixtureRequests();

for(const event of alerts){
  const t=Date.parse(event.timestamp);

  const expected=/로그인했|로그아웃|그룹 소속|비밀번호를 변경|자기 세션|자료실을 열|예약 작업을 확인/.test(event.rule.description)
    ? 'record' : /취소|과제 그룹|평소 주소에서 관리자 명령|종류를 조회|명령은 없|새 로컬 그룹|실패|설명만/.test(event.rule.description) ? 'alert' : 'block';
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
