import test from 'node:test';
import assert from 'node:assert/strict';
import {signed} from './sign.mjs';
import {deviceStatus} from '../src/device.mjs';

test('signed device requests bind owner, path, verb and body; refuse replay',async t=>{
  const owner=crypto.randomUUID();
  const auth={owner,base:'https://fixture.supabase.co'};
  const used=new Set();
  t.mock.method(globalThis,'fetch',async (_,options)=>{
    const {p_nonce,p_enroll}=JSON.parse(options.body);
    if(used.has(p_nonce)) return Response.json('replay');
    used.add(p_nonce);
    return Response.json(p_enroll?'pending':'approved');
  });
  const route='/api/notes';
  const req=await signed({headers:{},query:{id:'1'},method:'PUT',body:{title:'a'}},owner,route+'/1');
  assert.equal(await deviceStatus({...req,headers:{}},auth,route),'unsigned');
  for(const fields of [{query:{id:'2'}},{method:'DELETE'},{body:{title:'b'}}])
    assert.equal(await deviceStatus({...req,...fields},auth,route),'invalid');
  assert.equal(await deviceStatus(req,{...auth,owner:crypto.randomUUID()},route),'invalid');
  assert.equal(await deviceStatus(req,auth,route),'approved');
  assert.equal(await deviceStatus(req,auth,route),'replay');
  const enroll=await signed({headers:{},method:'POST'},owner,'/api/device');
  assert.equal(await deviceStatus(enroll,auth,'/api/device',true),'pending');
});
