import { authenticate } from './vault-auth.mjs';

export function noticeHandler(admin) {
  return async function handle(req, res) {
    const auth = await authenticate(req, res, admin ? '/api/admin/notices' : '/api/notices');
    if (!auth) return;
    const fail = (code, error) => res.status(code).json({error});
    res.setHeader('X-Resource-Id', 'class_notices');
    if (admin && !auth.instructor) return fail(403,'INSTRUCTOR_REQUIRED');
    if (req.method !== (admin ? 'PUT' : 'GET')) return fail(403,'ACTION_DENIED');
    const id = req.query?.id;
    if (Object.keys(req.query ?? {}).some(k => k !== 'id') ||
        ((admin || id !== undefined) && (typeof id !== 'string' || !/^[1-9][0-9]{0,8}$/.test(id))))
      return fail(400,'INVALID_ROUTE');
    const url = new URL('/rest/v1/vault_notices',auth.base);
    url.searchParams.set('select','id,title,body');
    if (id) url.searchParams.set('id','eq.' + id);
    let body;
    if (admin) {
      const {title,body:content} = req.body ?? {};
      if (typeof title !== 'string' || !title.trim() || title.length > 100 ||
          typeof content !== 'string' || !content.trim() || content.length > 4000)
        return fail(400,'INVALID_NOTICE');
      body = JSON.stringify({title:title.trim(),body:content.trim()});
    }
    try {
      const response = await fetch(url, {
        method: admin ? 'PATCH' : 'GET', body, redirect:'error', signal:AbortSignal.timeout(5000),
        headers:{apikey:auth.apikey,'Content-Type':'application/json',Prefer:'return=representation'}
      });
      if (!response.ok) return fail(502,'NOTICES_UNAVAILABLE');
      const notices = await response.json();
      if (id && !notices.length) return fail(404,'NOT_FOUND');
      return res.status(200).json(id ? notices[0] : {notices});
    } catch {
      return fail(502,'NOTICES_UNAVAILABLE');
    }
  };
}
