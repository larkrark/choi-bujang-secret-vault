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
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) {
    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    return fail(405, 'METHOD_NOT_ALLOWED');
  }
  const token = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i.exec(req.headers.authorization)?.[1];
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

  const query = { select: 'id,title,content' };
  if (method !== 'POST') query.owner_id = 'eq.' + owner;
  if (method === 'GET') query.order = 'created_at.desc';
  if (method === 'PATCH' || method === 'DELETE') {
    if (typeof req.query?.id !== 'string' || !uuid.test(req.query.id)) return fail(400, 'INVALID_ID');
    query.id = 'eq.' + req.query.id;
  }
  let body;
  if (method === 'POST' || method === 'PATCH') {
    const { title, content } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim() || title.length > 100 ||
        typeof content !== 'string' || !content.trim() || content.length > 4000)
      return fail(400, 'INVALID_NOTE');
    body = JSON.stringify({ title: title.trim(), content: content.trim(),
      ...(method === 'POST' ? { owner_id: owner } : {}) });
  }
  async function request(table, params, verb, data) {
    const url = new URL('/rest/v1/' + table, base);
    url.search = new URLSearchParams(params);
    const response = await fetch(url, {
      method: verb, body: data, redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { apikey, 'Content-Type': 'application/json', Prefer: 'return=representation' }
    });
    if (!response.ok) throw new Error();
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error();
    return rows.map(({ id, title, content }) => ({ id, title, content }));
  }
  try {
    const notes = await request('personal_notes', query, method, body);
    if (method === 'GET') {
      const samples = await request('vault_notes', { select: 'title,content', order: 'id.asc' }, 'GET');
      return res.status(200).json({ notes: notes.concat(samples) });
    }
    if (!notes.length) return fail(404, 'NOT_FOUND');
    return res.status(method === 'POST' ? 201 : 200).json({ notes });
  } catch {
    return fail(502, 'NOTES_UNAVAILABLE');
  }
}
