import test from 'node:test';
import assert from 'node:assert/strict';
import operations from '../api/operations.js';
import {RULE_IDS} from '../src/decider.mjs';
test('public operations summary contains only masked measurements',()=>{
  const res={setHeader(){},status(n){this.code=n;return this},json(data){return data}};
  const data=operations({method:'GET'},res);
  assert.equal(res.code,200);
  assert.deepEqual(data.rules,RULE_IDS);
  assert.equal(data.action,'propose_revocation');
  assert.equal(data.revocation,null);
  assert.deepEqual(Object.keys(data).sort(),['action','checkedAt','historicalVersion','requestId','revocation','rules','simulatedReads']);
  operations({method:'POST'},res);
  assert.equal(res.code,405);
});
