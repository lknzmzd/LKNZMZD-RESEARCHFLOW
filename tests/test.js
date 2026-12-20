const test = require('node:test');
const assert = require('node:assert/strict');
const RF = require('../extension/core');
const sample = {
  title: 'Memory & attention',
  year: '2022',
  authors: 'Wells, Nisha; Luís Mora',
  venue: 'Review',
  volume: '7',
  issue: '1',
  pages: '12–18',
  type: 'Paper',
  doi: 'https://doi.org/10.1000/foo',
  url: 'https://example.org/p?utm_source=x&part=2',
  tags: 'one, two, one',
  project: 'Lab',
  entries: [{ quote: 'Sentence', note: 'My note', locator: 'p. 7' }],
};
const r = RF.normalize(sample);
test('Unicode authors and order', () => {
  assert.equal(RF.authorLine(r), 'Nisha Wells & Luís Mora');
  assert.match(
    RF.citation(r),
    /^Wells, N\., & Mora, L\. \(2022\)\. Memory & attention\. Review, 7\(1\), 12–18\. https:\/\/doi.org\/10.1000\/foo$/,
  );
  for (const s of RF.styles) assert.doesNotMatch(RF.citation(r, s), /undefined|null/);
});
test('URL deduplication retains meaningful parameters', () => {
  assert.equal(RF.canonical(r.url), 'https://example.org/p?part=2');
  assert.equal(RF.duplicate([r], { ...r, id: 'b', url: 'https://example.org/p?part=2#loc', doi: '' }), r);
  assert.equal(
    RF.duplicate([r], { ...r, id: 'b', url: 'https://example.org/p?part=3', doi: '' }),
    undefined,
  );
  assert.equal(RF.duplicate([r], { ...r, id: 'b', url: '', doi: '10.1000/FOO' }), r);
  assert.equal(RF.duplicate([r], r), undefined);
});
test('Search includes notes, initials, author names and locators', () => {
  assert.ok(RF.matches(r, 'luis NOTE 7'));
  assert.ok(!RF.matches(r, 'another sentence'));
});
test('Export does not expose annotations', () => {
  for (const s of RF.styles) assert.doesNotMatch(RF.bibliography([r], s), /My note|Sentence/);
  const bib = RF.bibliography([r, r], 'BibTeX');
  assert.match(bib, /wells2022_2/);
  assert.match(bib, /Memory \\& attention/);
  assert.match(bib, /12--18/);
  assert.match(RF.citation(r, 'RIS'), /SP  - 12\nEP  - 18/);
});
test('Reject empty, malformed and unsafe references', () => {
  for (const url of [
    'javascript:alert(1)',
    'file:///tmp/x',
    'data:text/html,test',
    'https://user:pass@example.org/',
    'chrome://settings',
  ])
    assert.throws(() => RF.normalize({ ...sample, url }));
  for (const o of [
    { title: ' ' },
    { year: '20' },
    { doi: 'none' },
    { tags: 'a'.repeat(82) },
    { entries: [{}] },
  ])
    assert.throws(() => RF.normalize({ ...sample, ...o }));
});
test('Second Brain receives notes, no saved page or attachment', () => {
  const body = RF.payload({ ...r, snapshot: 'secret', attachment: 'private.pdf' });
  assert.equal(body.kind, 'research');
  assert.equal(body.project, 'Lab');
  assert.deepEqual(body.tags, ['one', 'two']);
  assert.match(body.body, /My note/);
  assert.match(body.body, /p. 7/);
  assert.doesNotMatch(JSON.stringify(body), /private.pdf|secret/);
  assert.throws(() => RF.payload({ ...r, entries: Array(6).fill({ note: 'n'.repeat(20000) }) }));
});
test('No date, organizational names, empty author', () => {
  const a = RF.normalize({ title: 'Index', authors: '{Open Design Lab}' });
  assert.equal(RF.citation(a), 'Open Design Lab. (n.d.). Index.');
  assert.equal(RF.citation({ ...a, authors: '' }), 'Index. (n.d.).');
});
test('Same version but wrong remote marker cannot overwrite', async () => {
  const old = global.fetch;
  try {
    let calls = 0;
    global.fetch = async () => {
      calls++;
      return Response.json({ updated_at: 'a', body: 'other' });
    };
    await assert.rejects(RF.send('X', { ...r, remote: { id: 'xyz', stamp: 'a' } }), /changed/);
    assert.equal(calls, 1);
  } finally {
    global.fetch = old;
  }
});
test('Manifest restricts navigation script to the website and API to optional loopback', () => {
  const m = require('../extension/manifest.json');
  assert.equal(m.manifest_version, 3);
  assert.equal(m.host_permissions, undefined);
  assert.deepEqual(
    m.content_scripts.map((script) => script.matches),
    [[m.homepage_url + '*']],
  );
  assert.match(m.homepage_url, /^https:\/\/[^*]+\/$/);
  assert.deepEqual(m.optional_host_permissions, ['http://127.0.0.1/*']);
});

test('RIS import preserves academic metadata and assigns a project', () => {
  const text = RF.bibliography([r, { ...r, title: 'Next', type: 'Book' }], 'RIS');
  const [a, b] = RF.readRIS(text, 'Project');
  assert.equal(a.title, r.title);
  assert.equal(a.authors, 'Wells, Nisha; Mora, Luís');
  assert.equal(a.project, 'Project');
  assert.equal(a.pages, r.pages);
  assert.equal(b.type, 'Book');
  assert.equal(a.doi, r.doi);
  assert.throws(() => RF.readRIS('TY  - GEN\nTI  - missing end'));
  assert.throws(() => RF.readRIS('TY  - GEN\nTI  - Item\nUR  - javascript:void(0)\nER  -'));
});
test('Right-click worker routes a selection into a short-lived review draft', async () => {
  const vm = require('node:vm'),
    fs = require('node:fs');
  const handlers = {},
    menus = [],
    data = {};
  let url;
  const chrome = {
    runtime: {
      onMessage: { addListener: (cb) => (handlers.message = cb) },
      onInstalled: { addListener: (cb) => (handlers.install = cb) },
      getURL: (p) => 'extension://test/' + p,
    },
    storage: {
      session: {
        get: async () => data,
        remove: async () => {},
        set: async (items) => Object.assign(data, items),
      },
    },
    contextMenus: {
      removeAll: (cb) => cb(),
      create: (x) => menus.push(x),
      onClicked: { addListener: (cb) => (handlers.click = cb) },
    },
    scripting: {
      executeScript: async () => [{ result: { title: 'Title', url: 'https://example.test/1' } }],
    },
    tabs: { create: async (opts) => (url = opts.url) },
  };
  const ctx = vm.createContext({ chrome, crypto, URL });
  ctx.importScripts = (p) =>
    vm.runInContext(fs.readFileSync(require.resolve('../extension/' + p), 'utf8'), ctx);
  ctx.importScripts('worker.js');
  handlers.install();
  assert.equal(menus.length, 2);
  await handlers.click(
    { menuItemId: 'quote', selectionText: 'A quote.' },
    { id: 1, url: 'https://example.test/1' },
  );
  const key = new URL(url).searchParams.get('review');
  assert.match(key, /^draft-/);
  assert.equal(data[key].draft.quote, 'A quote.');
  assert.ok(data[key].expires > Date.now());
  assert.equal(url.includes('quote'), false);
});
test('Website accepts only deliberate clicks and predefined navigation on one origin', () => {
  const vm = require('node:vm'),
    fs = require('node:fs');
  const web = fs.readFileSync(require.resolve('../extension/website.js'), 'utf8');
  const manifest = require('../extension/manifest.json'),
    msgs = [];
  let click;
  const chrome = { runtime: { getManifest: () => manifest, sendMessage: (m) => msgs.push(m) } };
  const document = {
    documentElement: { dataset: {} },
    querySelectorAll: () => [],
    addEventListener: (name, cb) => (click = cb),
  };
  const self = {};
  const launch = (origin, top) =>
    vm.runInNewContext(web, { self, top, document, chrome, URL, location: { origin } });
  launch('https://unrelated.example', self);
  assert.equal(click, undefined);
  launch(new URL(manifest.homepage_url).origin, {});
  assert.equal(click, undefined);
  launch(new URL(manifest.homepage_url).origin, self);
  const event = (v, ok) => ({
    isTrusted: ok,
    target: { closest: () => ({ dataset: { rfLaunch: v } }) },
    button: 0,
    preventDefault() {},
    stopImmediatePropagation() {},
  });
  click(event('library', false));
  click(event('delete', true));
  assert.equal(msgs.length, 0);
  for (const name of ['library', 'bib', 'project', 'add', 'import', 'brain']) {
    click(event(name, true));
    assert.equal(msgs.at(-1).action, name);
    assert.deepEqual(Object.keys(msgs.at(-1)).sort(), ['action', 'type']);
  }
  assert.equal(msgs.length, 6);
});
test('Worker never navigates to a site-supplied URL and rejects other origins', () => {
  const vm = require('node:vm'),
    fs = require('node:fs');
  const manifest = require('../extension/manifest.json'),
    tabs = [];
  let handler;
  const chrome = {
    runtime: {
      id: 'test',
      onInstalled: { addListener() {} },
      onMessage: { addListener: (cb) => (handler = cb) },
      getManifest: () => manifest,
      getURL: (p) => 'extension://test/' + p,
    },
    contextMenus: { onClicked: { addListener() {} } },
    tabs: { create: (x) => tabs.push(x.url) },
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../extension/worker.js'), 'utf8'), {
    importScripts() {},
    chrome,
    URL,
  });
  const sender = { tab: {}, frameId: 0, url: manifest.homepage_url, id: 'test' };
  const msg = { type: 'navigate', action: 'brain' };
  handler(msg, { ...sender, url: 'https://example.com/' });
  handler(msg, { ...sender, frameId: 1 });
  handler({ ...msg, action: 'https://example.com/' }, sender);
  handler(msg, { ...sender, id: 'other' });
  assert.equal(tabs.length, 0);
  handler(msg, sender);
  assert.deepEqual(tabs, ['extension://test/index.html?open=brain']);
});
