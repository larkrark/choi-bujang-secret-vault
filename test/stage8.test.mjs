import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, RULE_IDS } from '../src/decider.mjs';
import { fixtureRequests } from '../scripts/fixture-7.mjs';

const { normal, suspicious } = fixtureRequests();
const notice = { service:'notices', path:'/api/notices/n-1', route:'GET /api/notices/:id' };
for (const [name, fields, expected = 'deny'] of [
  ['opaque note ID', {path:'/notes/abc-9'}, 'allow'],
  ['note list', {path:'/notes',route:'GET /notes'}],
  ['notice list', {service:'notices',path:'/notices',route:'GET /notices'}, 'allow'],
  ['notice read', notice, 'allow'],
  ...['PUT','PATCH','POST','DELETE'].map(method => ['notice '+method,{...notice,method,route:method+' /api/notices/:id'}]),
  ['instructor', {service:'instructor',path:'/instructor/x',route:'GET /instructor/:id'}],
  ['unknown service', {service:'unknown'}],
  ['unknown path', {path:'/notes/export'}],
  ['nested', {path:'/notes/one/two'}],
  ['query', {queryLength:4}],
  ['no subject', {subjectId:''}],
  ['wrong route', {route:'GET /notices/:id'}],
  ['unregistered', { ...notice, deviceRegistered:false }],
  ['combined', suspicious, 'step_up'],
]) test(name, async () => {
  const result = await decide({...normal, ...fields});
  assert.equal(result.decision, expected);
  assert.equal(result.schema, normal.schema);
  assert.ok(result.ruleIds.every(id => RULE_IDS.includes(id)));
  assert.equal(Object.keys(result).length,5);
});
