import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, RULE_IDS } from '../src/decider.mjs';
import { fixtureRequests } from '../scripts/fixture-7.mjs';

const { normal, suspicious } = fixtureRequests();
const proof = authAgeSeconds => ({ verified: true, authAgeSeconds });
const signal = fields => ({...suspicious.signals, ...fields});
const cases = [
  ['ordinary', normal, 'allow'],
  ['region alone', {...normal, signals: {...normal.signals, region:'foreign'}}, 'allow'],
  ['combined', suspicious, 'step_up'],
  ['local region with combined risk', {signals:signal({region:'local'})}, 'step_up'],
  ['unknown source', {signals:signal({source:'none'})}, 'allow'],
  ['no events', {recentEvents:[]}, 'allow'],
  ['stale event', {recentEvents:[{kind:'risk_signal', count:20, ageSeconds:301}]}, 'allow'],
  ['no proof', {stepUp:undefined}, 'step_up'],
  ['unverified', {stepUp:{verified:false, authAgeSeconds:1}}, 'step_up'],
  ['device takes precedence', {deviceRegistered:false, stepUp:proof(1)}, 'deny'],
  ...[0,60,900,901,-1,null,'60'].map(age => ['age '+JSON.stringify(age), {stepUp:proof(age)},
    [0,60,900].includes(age) ? 'allow' : 'step_up']),
];
for (const [name, changes, expected] of cases) test(name, async () => {
  const input = {...suspicious, ...changes};
  const actual = await decide(input);
  assert.equal(actual.decision, expected);
  assert.equal(actual.reasonCode, {allow:'approved', deny:'device_not_registered', step_up:'step_up_required'}[expected]);
  assert.equal(actual.requestId, input.requestId);
  assert.equal(actual.schema, 'aleph.decision.v1');
  assert.equal(Object.keys(actual).length, 5);
  assert.ok(actual.ruleIds.length && actual.ruleIds.every(id => RULE_IDS.includes(id)));
});
