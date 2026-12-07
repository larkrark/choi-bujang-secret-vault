export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    return res.status(503).json({ error: 'NOTES_UNAVAILABLE' });
  }

  try {
    const url = new URL('/rest/v1/vault_notes', SUPABASE_URL);
    url.search = new URLSearchParams({ select: 'title,content', order: 'id.asc' });
    const response = await fetch(url, {
      headers: { apikey: SUPABASE_SECRET_KEY },
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return res.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    const notes = await response.json();
    if (!Array.isArray(notes) || !notes.every(note =>
      typeof note?.title === 'string' && typeof note?.content === 'string')) {
      return res.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    }
    return res.status(200).json({
      notes: notes.map(({ title, content }) => ({ title, content })),
    });
  } catch {
    return res.status(502).json({ error: 'NOTES_UNAVAILABLE' });
  }
}
