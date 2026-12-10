// A small client for an EmDash site.
// Local sites (localhost) use the development sign-in. Any other site needs a personal access token
// (EMDASH_TOKEN) and an explicit ALLOW_REMOTE=yes; the token is never printed.

export async function connect(base = process.env.BASE ?? 'http://localhost:4322', {
  token = process.env.EMDASH_TOKEN, allowRemote = process.env.ALLOW_REMOTE, fetchImpl = fetch,
} = {}) {
  const local = ['localhost', '127.0.0.1'].includes(new URL(base).hostname);
  let headers;
  if (local) {
    // First-time setup applies the seed; run it only on an empty database, because applying the seed again resets every menu.
    const devBypass = (path) => fetchImpl(base + path + '?redirect=/x', {redirect: 'manual'});
    let signIn = await devBypass('/_emdash/api/auth/dev-bypass');
    if (signIn.status === 409) signIn = await devBypass('/_emdash/api/setup/dev-bypass');
    const cookie = signIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    headers = {cookie, origin: base, 'X-EmDash-Request': '1'};
  } else {
    if (allowRemote !== 'yes') throw new Error(`${new URL(base).host} is not a local site: set ALLOW_REMOTE=yes to use it.`);
    if (!token) throw new Error(`${new URL(base).host} is not a local site: set EMDASH_TOKEN to a personal access token.`);
    headers = {Authorization: `Bearer ${token}`, origin: new URL(base).origin, 'X-EmDash-Request': '1'};
  }

  async function call(method, path, {json, form, allow404} = {}) {
    const r = await fetchImpl(base + '/_emdash/api' + path, {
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
