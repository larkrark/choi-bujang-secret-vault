const cookie = '__Host-vault';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = code => res.status(code).json({ error: 'SESSION_UNAVAILABLE' });
  const method = req.method;
  if (!['GET','POST','DELETE'].includes(method)) return fail(405);
  if (method !== 'GET' && req.headers['x-vault'] !== '1') return fail(403);
  const { SUPABASE_URL: base, SUPABASE_PUBLISHABLE_KEY: apikey } = process.env;
  const set = (value, age) => res.setHeader('Set-Cookie',
    cookie + '=' + value + '; Path=/; Max-Age=' + age + '; HttpOnly; Secure; SameSite=Strict');
  const token = req.cookies?.[cookie];
  if (method === 'DELETE') set('', 0);
  if (method !== 'POST' && !token) return res.status(200).json({ user: null });
  if (!apikey || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(base)) return fail(503);
  const headers = { apikey, 'Content-Type': 'application/json' };
  let path, body;
  if (method === 'POST') {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) return fail(400);
    path = 'token?grant_type=password';
    body = JSON.stringify({ email, password });
  } else {
    headers.Authorization = 'Bearer ' + token;
    path = method === 'GET' ? 'user' : 'logout?scope=local';
  }
  try {
    const reply = await fetch(new URL('/auth/v1/' + path, base), {
      method: method === 'DELETE' ? 'POST' : method, body, headers,
      redirect: 'error', signal: AbortSignal.timeout(8000)
    });
    if (method === 'DELETE') return res.status(200).json({ user: null });
    if (!reply.ok) return fail(reply.status === 429 ? 429 : reply.status >= 500 ? 502 : 401);
    const data = await reply.json();
    if (method === 'POST') {
      if (!data.access_token || !Number.isInteger(data.expires_in)) return fail(502);
      set(data.access_token, data.expires_in);
    }
    const user = method === 'POST' ? data.user : data;
    return res.status(200).json({ user: { id: user.id } });
  } catch {
    return fail(502);
  }
}
