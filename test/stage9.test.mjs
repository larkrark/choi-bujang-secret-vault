import test from 'node:test';
import assert from 'node:assert/strict';
import { detect } from '../src/detect.mjs';

const get = (ms, sub = 'fixture') => ({
  at: new Date(1700000000000 + ms).toISOString(), method: 'GET', identity: {sub},
});
const base = Array.from({length:120}, (_,i) => get(i * 1000));
const observe = { action:'observe' };
const burst = { action:'propose_revocation', reasonCode:'burst_read', subject:'fixture' };

test('10 minute boundary', () => {
  assert.deepEqual(detect([...base,get(600000)]),burst);
  assert.deepEqual(detect([...base,get(600001)]),observe);
});
test('later window, unsorted and mixed users', () => {
  const events = [get(-720000), ...base, get(150000),get(5000,'other')].reverse();
  assert.deepEqual(detect(Object.freeze(events)),burst);
});
test('do not combine users, non-GET or invalid events', () => {
  assert.deepEqual(detect([...base,get(10,'other'),{...get(1),method:'POST'},null,
    {...get(1),at:'invalid'},get(2,''),{method:'GET'}]),observe);
});
test('same timestamps count separately, ignore unrelated fields', () => {
  const event = {...get(0),get device(){throw Error('unexpected read')}};
  assert.deepEqual(detect(Array(121).fill(event)),burst);
  assert.deepEqual(detect([]),observe);
  assert.throws(()=>detect(null),TypeError);
});
