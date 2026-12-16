import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';

test('stage 5 token verification and account isolation', async t => {
  const base = 'https://fixture.supabase.co';
  process.env.SUPABASE_URL = base;
  process.env.SUPABASE_SECRET_KEY = crypto.randomUUID();
  const { default: handler } = await import('../api/notes.js');
  const { privateKey, publicKey } = await generateKeyPair('ES256');
  const owner = crypto.randomUUID(), id = '9';
  const claims = { role: 'authenticated', sub: owner, iss: base + '/auth/v1',
    aud: 'authenticated', exp: Math.floor(Date.now()/1000) + 300 };
  const sign = (changes, key = privateKey) => new SignJWT({ ...claims, ...changes })
    .setProtectedHeader({ alg: 'ES256' }).sign(key);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (url.pathname.endsWith('/jwks.json')) return Response.json({keys:[await exportJWK(publicKey)]});
    calls.push({url, options});
    return Response.json(url.searchParams.get('id') === 'eq.' + id ? [] : [{id}]);
  });
  async function run(method, token, target = method === 'POST' ? undefined : '1', extra = {}) {
    const res = { setHeader(){}, status(code){this.code = code; return this}, json(){return this.code} };
    return handler({method, headers:{authorization: token && 'Bearer ' + token},
      query:{id:target}, body:{title:'a',body:'b',...extra}}, res);
  }
  for (const verb of ['GET','POST','PUT','DELETE']) assert.equal(await run(verb),401);
  for (const changes of [{iss:'other'}, {aud:'other'}, {exp:1}, {role:'anon'}, {is_anonymous:true}])
    assert.equal(await run('GET',await sign(changes)),401);
  assert.equal(await run('GET',await sign({},(await generateKeyPair('ES256')).privateKey)),401);
  assert.equal(calls.length,0);
  const token = await sign({});
  for (const method of ['GET','POST','PUT','DELETE']) {
    const index = calls.length;
    assert.equal(await run(method,token),method === 'POST' ? 201 : 200);
    const {url,options} = calls[index];
    if (method === 'POST') assert.equal(JSON.parse(options.body).owner_id,owner);
    else assert.equal(url.searchParams.get('owner_id'),'eq.' + owner);
  }
  for (const verb of ['GET','PUT','DELETE']) assert.equal(await run(verb,token,id),404);
  assert.equal(await run('PUT',token,'1',{owner_id:crypto.randomUUID()}),403);
  assert.equal(await run('POST',token,undefined,{owner_id:crypto.randomUUID()}),403);
  assert.equal(await run('GET',token,undefined),200);
  assert.ok(calls.every(c => !c.options.headers.Authorization && c.options.headers.apikey === process.env.SUPABASE_SECRET_KEY));
  assert.equal(await run('PUT',token,'invalid'),400);
});
