import { createRemoteJWKSet, jwtVerify } from 'jose';

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
const issuer = base + '/auth/v1';
const keys = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base)
  ? createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json')) : null;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (code, error) => res.status(code).json({ error });
  const method = req.method;
  if (!['GET', 'POST', 'PUT', 'DELETE'].includes(method)) {
    res.setHeader('Allow', 'GET, POST, PUT, DELETE');
    return fail(405, 'METHOD_NOT_ALLOWED');
  }
  const cookieAuth = req.headers.authorization === undefined;
  if (cookieAuth && req.cookies?.['__Host-vault'] && method !== 'GET' && req.headers['x-vault'] !== '1')
    return fail(403, 'ORIGIN_REQUIRED');
  const token = cookieAuth ? req.cookies?.['__Host-vault'] : /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i.exec(req.headers.authorization)?.[1];
  if (!token) return fail(401, 'LOGIN_REQUIRED');
  const apikey = process.env.SUPABASE_SECRET_KEY;
  if (!keys || !apikey) return fail(503, 'NOTES_UNAVAILABLE');
  let owner;
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience: 'authenticated', algorithms: ['ES256', 'RS256'],
      requiredClaims: ['sub', 'exp']
    });
    if (!uuid.test(payload.sub) || payload.role !== 'authenticated' || payload.is_anonymous)
      return fail(401, 'LOGIN_REQUIRED');
    owner = payload.sub;
  } catch {
    return fail(401, 'LOGIN_REQUIRED');
  }

  const id = req.query?.id;
  const single = id !== undefined;
  if (single && (typeof id !== 'string' || !/^[1-9][0-9]{0,9}$/.test(id) || Number(id) > 2147483647))
    return fail(400, 'INVALID_ID');
  if (method === 'POST' ? single : method !== 'GET' && !single)
    return fail(400, 'INVALID_ROUTE');
  if (req.query?.owner_id !== undefined || req.body?.owner_id !== undefined)
    return fail(403, 'OWNER_NOT_ALLOWED');
  const query = { select: 'id,title,body:content' };
  if (method !== 'POST') query.owner_id = 'eq.' + owner;
  if (single) query.id = 'eq.' + id;
  else if (method === 'GET') query.order = 'id.asc';
  let body;
  if (method === 'POST' || method === 'PUT') {
    const { title, body: content } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim() || title.length > 100 ||
        typeof content !== 'string' || !content.trim() || content.length > 4000)
      return fail(400, 'INVALID_NOTE');
    body = JSON.stringify({ title: title.trim(), content: content.trim(),
      ...(method === 'POST' ? { owner_id: owner } : {}) });
  }
  try {
    const url = new URL('/rest/v1/vault_notes', base);
    url.search = new URLSearchParams(query);
    const response = await fetch(url, {
      method: method === 'PUT' ? 'PATCH' : method, body, redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: { apikey,
        'Content-Type': 'application/json', Prefer: 'return=representation' }
    });
    if (!response.ok) return fail([401,403].includes(response.status) ? response.status : 502, 'NOTES_UNAVAILABLE');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error();
    const notes = rows.map(({ id, title, body }) => ({ id, title, body }));
    if (method === 'GET' && !single) return res.status(200).json({ notes });
    if (!notes.length) return fail(404, 'NOT_FOUND');
    return res.status(method === 'POST' ? 201 : 200).json(notes[0]);
  } catch {
    return fail(502, 'NOTES_UNAVAILABLE');
  }
}
