import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixtureRequests} from '../../scripts/fixture-7.mjs';
import {readAlerts} from './read-alerts.mjs';
import {createGuard} from './respond.mjs';
import {decide} from './decide.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../fixtures/exfiltration.json',import.meta.url)));
assert.equal((await readAlerts()).length,alerts.length);
const {normal}=fixtureRequests();

for(const event of alerts){
  const t=Date.parse(event.timestamp);

  const expected=/내 메모|공지를 읽|작은 동기화|검색 결과|새로고침|첨부 그림|세션 확인|로그아웃/.test(event.rule.description)
    ? 'record' : /중간 크기|한 번 높|만들었|작은 파일|읽힌 뒤|백업처럼|한 번 늘|실패|짧은 자료 이름|일부만/.test(event.rule.description) ? 'alert' : 'block';
  if(expected==='block'){
    for(const patch of [{bytes:0},{bytes:49999999},{dstip:null}]){
      assert.equal(decide({...event,data:{...event.data,...patch}}).action,'alert');
    }
  }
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
