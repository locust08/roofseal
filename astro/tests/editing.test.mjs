import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {before, test} from 'node:test';
import {adminCookie, api, base, html} from './helpers.mjs';

let cookie, editor;
before(async () => {
  cookie = await adminCookie();
  execFileSync('node', ['scripts/seed-content.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}, stdio: 'pipe'});
  editor = await html('/about', {cookie: cookie + '; emdash-edit-mode=true'});
});

const ref = (field) => `data-emdash-ref="[^"]*&quot;field&quot;:&quot;${field}&quot;[^"]*"`;

test('an editor sees the stored string, so saving it back loses nothing', () => {
  assert.match(editor, new RegExp(`<h2[^>]*${ref('team_heading')}[^>]*>\\*Experienced Roofing Specialists \\*Behind Every Solution</h2>`));
  assert.match(editor, new RegExp(`<p[^>]*${ref('company_intro')}[^>]*>Since its establishment[^<]*\\n\\nOur Metal Roofing[^<]*\\*\\*NS BlueScope Malaysia\\*\\*[^<]*</p>`));
});

test('no editable text element contains markup', () => {
  const found = [...editor.matchAll(/<(h1|h2|p|span|a|h3)\b[^>]*data-emdash-ref="[^"]*&quot;field&quot;:&quot;(\w+)&quot;[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)];
  const text = found.filter(([, , field]) => field !== 'hours');
  assert.ok(text.length >= 18, `only ${text.length} editable texts`);
  for (const [, , field, inner] of text) assert.doesNotMatch(inner.replace(/<!--[\s\S]*?-->/g, ''), /</, field);
});

test('lists and images are marked, controls are not', () => {
  for (const field of ['values', 'cert_logos', 'certificates', 'milestones', 'esg', 'hours', 'collage_top', 'collage_bottom', 'collage_right', 'team_photo'])
    assert.match(editor, new RegExp(ref(field)), field);
  assert.doesNotMatch(editor, new RegExp(ref('read_more_label')));
});

test('a visitor gets no edit attributes, even with the edit cookie', async () => {
  assert.doesNotMatch(await html('/about', {cookie: 'emdash-edit-mode=true'}), /data-emdash-ref/);
});

for (const [collection, slug, field] of [['page_about', 'about', 'team_heading'], ['site_settings', 'main', 'newsletter_title']]) {
  test(`${collection}: a draft is private until previewed`, async () => {
    const path = `/content/${collection}/${slug}`;
    const before = (await api(cookie, 'GET', path)).item.data[field];
    await api(cookie, 'PUT', path, {data: {[field]: 'Draft only text'}});
    try {
      assert.doesNotMatch(await html('/about'), /Draft only|>Draft</);
      const {url} = await api(cookie, 'POST', `${path}/preview-url`, {});
      const preview = (await html(url)).replace(/<astro-island[^>]*>/g, '').replace(/<[^>]+>/g, '');
      assert.match(preview, /Draftonlytext|Draft only text/);
    } finally {
      await api(cookie, 'PUT', path, {data: {[field]: before}});
      await api(cookie, 'POST', `${path}/publish`, {});
    }
  });
}

test('saving an edited banner title cannot swallow the Back link', async () => {
  for (const path of ['/roof-covering', '/metal-roof-system']) {
    const page = await html(path, {cookie: cookie + '; emdash-edit-mode=true'});
    const found = page.match(new RegExp(`<(\\w+)\\b[^>]*${ref('banner_title')}[^>]*>([\\s\\S]*?)</\\1>`));
    assert.ok(found, `${path} has no editable banner title`);
    assert.doesNotMatch(found[2], /Back|<a /, path);
  }
});

test('a filled portfolio title or intro is never offered for in-page editing', async () => {
  const page = await html('/portfolio/metal-roof', {cookie: cookie + '; emdash-edit-mode=true'});
  assert.doesNotMatch(page, new RegExp(ref('title')));
  assert.doesNotMatch(page, new RegExp(ref('intro')));
});
