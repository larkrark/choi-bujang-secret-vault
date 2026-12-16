import {createHash,createPublicKey,verify} from 'node:crypto';

export async function deviceStatus(req, auth, route, enroll = false) {
  const h = req.headers;
  const key = h['x-device-key'], time = h['x-device-time'];
  const nonce = h['x-device-nonce'], signature = h['x-device-signature'];
  if (!/^[A-Za-z0-9_-]{87}$/.test(key) || !/^[0-9]{13}$/.test(time) ||
      Math.abs(Date.now()-Number(time)) > 60000 || !/^[0-9a-f-]{36}$/.test(nonce) ||
      !/^[A-Za-z0-9_-]{86}$/.test(signature)) return 'unsigned';
  const raw = Buffer.from(key,'base64url');
  if (raw[0] !== 4) return 'invalid';
  const publicKey = createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',
    x:raw.subarray(1,33).toString('base64url'),y:raw.subarray(33).toString('base64url')}});
  const path = route + (req.query?.id === undefined ? '' : '/' + req.query.id);
  if (Object.keys(req.query ?? {}).some(k=>k!=='id')) return 'invalid';
  const input = JSON.stringify([auth.owner,req.method,path,req.body === '' ? null : req.body ?? null,time,nonce]);
  if (!verify('sha256',Buffer.from(input),{key:publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(signature,'base64url')))
    return 'invalid';
  const fingerprint = createHash('sha256').update(raw).digest('hex');
  const reply = await fetch(new URL('/rest/v1/rpc/check_device',auth.base),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
    headers:{apikey:auth.apikey,'Content-Type':'application/json'},
    body:JSON.stringify({p_owner:auth.owner,p_key:fingerprint,p_nonce:nonce,p_enroll:enroll})
  });
  if (!reply.ok) throw Error('DEVICE_UNAVAILABLE');
  return reply.json();
}
