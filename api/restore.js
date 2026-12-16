import { authenticate } from '../src/vault-auth.mjs';

export default async function restore(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST');
    return res.status(405).json({error:'POST_REQUIRED'});
  }
  const auth = await authenticate(req, res, '/api/restore');
  if (!auth) return;
  if (Object.keys(req.query ?? {}).length || Object.keys(req.body ?? {}).some(k => k !== 'id') ||
      (req.body?.id !== undefined && req.body.id !== 13))
    return res.status(400).json({error:'INVALID_TARGET'});
  try {
    const response = await fetch(new URL('/rest/v1/rpc/restore_stage10', auth.base), {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(8000),
      headers:{apikey:auth.apikey,'Content-Type':'application/json'},
      body:JSON.stringify({p_owner:auth.owner})
    });
    if (!response.ok) throw new Error();
    if (await response.json() !== true) return res.status(403).json({error:'RESTORE_REFUSED'});
    return res.status(200).json({restored:true,id:13});
  } catch {
    return res.status(502).json({error:'RESTORE_UNAVAILABLE'});
  }
}
