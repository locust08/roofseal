// A small client for a local EmDash site.

export async function connect(base = process.env.BASE ?? 'http://localhost:4322') {
  if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Local sites only: this uses the development sign-in.');
  // First-time setup applies the seed; run it only on an empty database, because applying the seed again resets every menu.
  const devBypass = (path) => fetch(base + path + '?redirect=/x', {redirect: 'manual'});
  let signIn = await devBypass('/_emdash/api/auth/dev-bypass');
  if (signIn.status === 409) signIn = await devBypass('/_emdash/api/setup/dev-bypass');
  const cookie = signIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const headers = {cookie, origin: base, 'X-EmDash-Request': '1'};

  async function call(method, path, {json, form, allow404} = {}) {
    const r = await fetch(base + '/_emdash/api' + path, {
      method,
      headers: json ? {...headers, 'content-type': 'application/json'} : headers,
      body: form ?? (json && JSON.stringify(json)),
    });
    if (allow404 && r.status === 404) return null;
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${JSON.stringify(body).slice(0, 400)}`);
    return body.data;
  }

  async function list(path) {
    const items = [];
    for (let cursor; ;) {
      const page = await call('GET', `${path}${path.includes('?') ? '&' : '?'}limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
      items.push(...page.items);
      if (!(cursor = page.nextCursor)) return items;
    }
  }

  return {call, list};
}
