import {signed} from './sign.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair, exportJWK, SignJWT} from 'jose';

test('recovery only forwards verified owner and fixed RPC',async t=>{
  process.env.SUPABASE_URL='https://fixture.supabase.co';
  process.env.SUPABASE_SECRET_KEY=crypto.randomUUID();
  const {default:restore}=await import('../api/restore.js');
  const {privateKey,publicKey}=await generateKeyPair('ES256');
  const owner=crypto.randomUUID();
  const sign=sub=>new SignJWT({sub,role:'authenticated'}).setProtectedHeader({alg:'ES256'})
    .setIssuer(process.env.SUPABASE_URL+'/auth/v1').setAudience('authenticated').setExpirationTime('2m').sign(privateKey);
  let calls=0;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if(new URL(url).pathname.endsWith('/jwks.json'))return Response.json({keys:[await exportJWK(publicKey)]});
    if(new URL(url).pathname.endsWith("/rpc/check_device")) return Response.json("approved");
    calls++;
    assert.equal(new URL(url).pathname,'/rest/v1/rpc/restore_stage10');
    return Response.json(JSON.parse(options.body).p_owner===owner);
  });
  const run=async (sub,body,method='POST')=>{
    const res={setHeader(){},status(code){this.code=code;return this},json(){}};
    await restore(await signed({method,headers:{authorization:sub && 'Bearer '+await sign(sub)},body},sub,'/api/restore'),res);
    return res.code;
  };
  assert.equal(await run(null,{}),401);
  assert.equal(await run(owner,{},'GET'),405);
  assert.equal(await run(owner,{id:1}),400);
  assert.equal(await run(owner,{owner_id:owner}),400);
  assert.equal(calls,0);
  assert.equal(await run(crypto.randomUUID(),{id:13}),403);
  assert.equal(await run(owner,{id:13}),200);
  assert.equal(calls,2);
});
