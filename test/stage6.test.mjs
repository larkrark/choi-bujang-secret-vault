import test from 'node:test';
import assert from 'node:assert/strict';
import { fixtureRequests } from '../scripts/fixture-7.mjs';
import { decide, RULE_IDS } from '../src/decider.mjs';

for (const value of [true, false, undefined, null, 1, 'true', 'false']) {
  test('deviceRegistered = ' + JSON.stringify(value), async () => {
    const { normal } = fixtureRequests();
    if (value === undefined) delete normal.deviceRegistered;
    else normal.deviceRegistered = value;
    const result = await decide(Object.freeze(normal));
    assert.deepEqual(result, {
      schema: normal.schema, requestId: normal.requestId,
      decision: value === true ? 'allow' : 'deny',
      reasonCode: value === true ? 'approved' : 'device_not_registered',
      ruleIds: value === true ? ['device_registered', 'resource_scope'] : ['device_registered'],
    });
    assert.ok(result.ruleIds.every(id => RULE_IDS.includes(id)));
  });
}
