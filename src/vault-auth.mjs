import { deviceStatus } from './device.mjs';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
const issuer = base + '/auth/v1';
const keys = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base)
  ? createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json')) : null;

export async function loginIdentity(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (code, error) => { res.status(code).json({ error }); return null; };
  const method = req.method;
  const cookieAuth = req.headers.authorization === undefined;
  if (cookieAuth && req.cookies?.['__Host-vault'] && method !== 'GET' && req.headers['x-vault'] !== '1')
    return fail(403, 'ORIGIN_REQUIRED');
  const token = cookieAuth ? req.cookies?.['__Host-vault'] : /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i.exec(req.headers.authorization)?.[1];
  if (!token) return fail(401, 'LOGIN_REQUIRED');
  const apikey = process.env.SUPABASE_SECRET_KEY;
  if (!keys || !apikey) return fail(503, 'NOTES_UNAVAILABLE');
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience: 'authenticated', algorithms: ['ES256', 'RS256'],
      requiredClaims: ['sub', 'exp']
    });
    if (!uuid.test(payload.sub) || payload.role !== 'authenticated' || payload.is_anonymous)
      return fail(401, 'LOGIN_REQUIRED');
    return { owner: payload.sub, apikey, base, instructor: payload.app_metadata?.vault_role === 'instructor' };
  } catch {
    return fail(401, 'LOGIN_REQUIRED');
  }
}

export async function authenticate(req,res,route) {
  const auth = await loginIdentity(req,res);
  if (!auth) return null;
  try {
    if (await deviceStatus(req,auth,route) === 'approved') return auth;
  } catch {
    res.status(503).json({error:'DEVICE_UNAVAILABLE'});
    return null;
  }
  res.status(403).json({error:'DEVICE_NOT_APPROVED'});
  return null;
}
