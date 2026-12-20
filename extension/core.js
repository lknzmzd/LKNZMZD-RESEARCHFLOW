'use strict';
const RF = (() => {
  const types = ['Paper', 'Article', 'Book', 'Website', 'Reference'];
  const styles = ['APA', 'MLA', 'Chicago', 'BibTeX', 'RIS'];
  const limits = {
    title: 240,
    authors: 2000,
    venue: 300,
    year: 4,
    url: 2000,
    doi: 250,
    volume: 50,
    issue: 50,
    pages: 80,
    tags: 2000,
    project: 100,
    snapshot: 150000,
    attachment: 240,
  };
  const clean = (v) => (typeof v === 'string' ? v.trim() : '');
  const line = (v) => clean(v).replace(/[\x00-\x1f]+/g, ' ');
  const uid = () => crypto.randomUUID();
  const fold = (v) => (v || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const tags = (r) => [...new Set((r.tags || '').split(',').map(clean).filter(Boolean))];
  function safeLink(raw) {
    try {
      const u = new URL(raw);
      if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return '';
      return u.href;
    } catch {
      return '';
    }
  }
  function canonical(raw) {
    if (!safeLink(raw)) return '';
    const u = new URL(raw);
    u.hash = '';
    for (const k of [...u.searchParams.keys()])
      if (/^(utm_|fbclid$|gclid$|msclkid$)/i.test(k)) u.searchParams.delete(k);
    u.searchParams.sort();
    return u.href.replace(/\/$/, '');
  }
  const doi = (v) => line(v).replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '');
  const link = (r) => (r.doi ? 'https://doi.org/' + r.doi : r.url);
  function normalize(o) {
    const r = {};
    for (const [k, size] of Object.entries(limits)) {
      r[k] = (k === 'snapshot' ? clean : line)(o[k]);
      if (r[k].length > size) throw Error(k + ' exceeds ' + size + ' characters.');
    }
    r.doi = doi(r.doi);
    if (!r.title) throw Error('Enter a title.');
    if (r.year && !/^\d{4}$/.test(r.year)) throw Error('Use four digits for the year.');
    if (r.url && !safeLink(r.url)) throw Error('Use an HTTP or HTTPS link without embedded credentials.');
    if (r.doi && !/^10\.\d{4,9}\/[^\s]+$/i.test(r.doi))
      throw Error('Check the DOI, for example 10.1000/xyz123.');
    if (tags(r).length > 30 || tags(r).some((x) => x.length > 80))
      throw Error('Use up to 30 tags of 80 characters each.');
    r.type = types.includes(o.type) ? o.type : 'Reference';
    r.favorite = !!o.favorite;
    r.id = uid();
    r.created = Number.isSafeInteger(o.created) ? o.created : Date.now();
    r.cover = Number.isInteger(o.cover) && o.cover >= 0 && o.cover < 12 ? o.cover : hash(r.title) % 12;
    if (!Array.isArray(o.entries || [])) throw Error('Invalid entries.');
    r.entries = (o.entries || []).map((e) => {
      const quote = clean(e.quote),
        note = clean(e.note),
        locator = line(e.locator);
      if ((!quote && !note) || quote.length > 20000 || note.length > 20000 || locator.length > 150)
        throw Error('Check the note or quotation length.');
      return { id: uid(), quote, note, locator };
    });
    return r;
  }
  function hash(t) {
    let h = 0;
    for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0;
    return h;
  }
  function duplicate(sources, r) {
    return sources.find(
      (x) =>
        x.id !== r.id &&
        ((x.doi && r.doi && x.doi.toLowerCase() === r.doi.toLowerCase()) ||
          (x.url && r.url && canonical(x.url) === canonical(r.url)) ||
          (!r.url &&
            !r.doi &&
            !x.url &&
            !x.doi &&
            fold(x.title) === fold(r.title) &&
            fold(x.authors) === fold(r.authors) &&
            x.year === r.year)),
    );
  }
  function matches(r, q) {
    const all = fold(
      [
        r.title,
        r.authors,
        r.year,
        r.project,
        r.tags,
        r.venue,
        r.url,
        r.doi,
        r.type,
        ...r.entries.flatMap((e) => [e.quote, e.note, e.locator]),
      ].join(' '),
    );
    return fold(q)
      .trim()
      .split(/\s+/)
      .every((term) => all.includes(term));
  }
  const names = (r) =>
    r.authors
      .split(';')
      .map(clean)
      .filter(Boolean)
      .map((n) => {
        if (n.startsWith('{') && n.endsWith('}')) return { last: n.slice(1, -1), first: '', group: true };
        const p = n.includes(',')
          ? n.split(',').map(clean)
          : [n.split(/\s+/).pop(), n.split(/\s+/).slice(0, -1).join(' ')];
        return { last: p[0], first: p[1] || '' };
      });
  const invert = (n) => [n.last, n.first].filter(Boolean).join(', ');
  const full = (n) => [n.first, n.last].filter(Boolean).join(' ');
  function authorLine(r) {
    const a = names(r);
    return a.length > 2 ? a[0].last + ' et al.' : a.map(full).join(' & ') || r.venue || 'Unknown author';
  }
  const stop = (s) => (s && !/[.!?]$/.test(s) ? s + '.' : s);
  const join = (...items) => items.filter(Boolean).join(' ');
  function citation(r, style = 'APA', key = '') {
    const ns = names(r),
      title = r.title,
      y = r.year || 'n.d.',
      v = r.venue,
      pages = r.pages,
      url = link(r);
    const vol = r.volume,
      issue = r.issue,
      journal = r.type === 'Paper' || r.type === 'Article';
    if (style === 'BibTeX') {
      const kind = r.type === 'Book' ? 'book' : journal && v ? 'article' : 'misc';
      const fields = {
        title,
        author: ns.map((n) => (n.group ? '{' + tex(n.last) + '}' : tex(invert(n)))).join(' and '),
        year: r.year,
        [kind === 'book' ? 'publisher' : kind === 'article' ? 'journal' : 'howpublished']: v,
        volume: vol,
        number: issue,
        pages: pages.replace(/\s*[–—-]+\s*/g, '--'),
        doi: r.doi,
        url: r.url,
      };
      return (
        '@' +
        kind +
        '{' +
        (key || bibkey(r)) +
        ',\n' +
        Object.entries(fields)
          .filter(([, s]) => s)
          .map(([k, s]) => '  ' + k + ' = {' + (k === 'author' ? s : tex(s)) + '}')
          .join(',\n') +
        '\n}'
      );
    }
    if (style === 'RIS') {
      const [sp, ep] = pages.split(/\s*[–—-]+\s*/);
      return (
        [
          ['TY', { Book: 'BOOK', Paper: 'JOUR', Article: 'MGZN', Website: 'ELEC' }[r.type] || 'GEN'],
          ['TI', title],
          ...ns.map((n) => ['AU', invert(n)]),
          ['PY', r.year],
          [r.type === 'Book' ? 'PB' : 'T2', v],
          ['VL', vol],
          ['IS', issue],
          ['SP', sp],
          ['EP', ep],
          ['DO', r.doi],
          ['UR', r.url],
        ]
          .filter(([, s]) => s)
          .map(([k, s]) => k + '  - ' + s)
          .join('\n') + '\nER  -'
      );
    }
    if (style === 'APA') {
      const a = ns.map((n) =>
        [
          n.last,
          n.first
            .split(/\s+/)
            .filter(Boolean)
            .map((s) => Array.from(s)[0].toUpperCase() + '.')
            .join(' '),
        ]
          .filter(Boolean)
          .join(', '),
      );
      const author =
        a.length > 20
          ? a.slice(0, 19).join(', ') + ', … ' + a.at(-1)
          : a.length > 1
            ? a.slice(0, -1).join(', ') + ', & ' + a.at(-1)
            : a[0];
      const venue = [v, vol + (issue ? '(' + issue + ')' : ''), pages].filter(Boolean).join(', ');
      return join(stop(author || title), '(' + y + ').', author && stop(title), stop(venue), url);
    }
    const by =
      ns.length === 0
        ? ''
        : style === 'Chicago' && ns.length > 2 && ns.length <= 10
          ? invert(ns[0]) + ', ' + ns.slice(1, -1).map(full).join(', ') + ', and ' + full(ns.at(-1))
          : ns.length > 2
            ? invert(ns[0]) + ', et al.'
            : ns.length === 2
              ? invert(ns[0]) + ', and ' + full(ns[1])
              : invert(ns[0]);
    const work = r.type === 'Book' ? stop(title) : '“' + stop(title) + '”';
    if (style === 'MLA')
      return join(
        stop(by),
        work,
        stop(
          [v, vol && 'vol. ' + vol, issue && 'no. ' + issue, r.year, pages && 'pp. ' + pages, url]
            .filter(Boolean)
            .join(', '),
        ),
      );
    const venue = journal
      ? join(v, vol) + (issue ? ', no. ' + issue : '') + ' (' + y + ')' + (pages ? ': ' + pages : '')
      : [v, y].filter(Boolean).join(', ');
    return join(stop(by), work, stop(venue.trim()), stop(url));
  }
  function tex(s) {
    return s.replace(
      /[\\{}%&#_$~^]/g,
      (c) =>
        ({ '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' })[c] ||
        '\\' + c,
    );
  }
  function bibkey(r) {
    return (
      (fold(names(r)[0]?.last || r.title)
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 22) || 'ref') + (r.year || 'nd')
    );
  }
  function bibliography(list, style) {
    const used = new Set();
    return [...list]
      .sort(
        (a, b) =>
          (names(a)[0]?.last || a.title).localeCompare(names(b)[0]?.last || b.title) ||
          a.year.localeCompare(b.year) ||
          a.title.localeCompare(b.title),
      )
      .map((r) => {
        const base = bibkey(r);
        let key = base,
          i = 1;
        while (used.has(key)) key = base + '_' + ++i;
        used.add(key);
        return citation(r, style, key);
      })
      .join('\n\n');
  }
  function payload(r) {
    const body = [
      citation(r),
      r.url && r.doi ? 'URL: ' + r.url : '',
      ...r.entries.map((e) =>
        [
          e.quote ? '## Quotation' + (e.locator ? ' · ' + e.locator : '') + '\n' + e.quote : '',
          e.note
            ? '## ' +
              (e.quote ? 'Annotation' : 'Note') +
              (!e.quote && e.locator ? ' · ' + e.locator : '') +
              '\n' +
              e.note
            : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
      ),
      'ResearchFlow ID: ' + r.id,
    ]
      .filter(Boolean)
      .join('\n\n');
    if (body.length > 100000) throw Error('This note exceeds Second Brain’s 100,000 character limit.');
    return {
      kind: 'research',
      title: r.title,
      body,
      tags: tags(r),
      source: r.url || link(r),
      project: r.project,
      favorite: r.favorite,
    };
  }
  const origin = 'http://127.0.0.1:8081';
  async function api(token, endpoint, method = 'GET', body, stamp) {
    const h = { Authorization: 'Bearer ' + token };
    if (body) h['Content-Type'] = 'application/json';
    if (stamp) h['If-Match'] = stamp;
    let res;
    try {
      res = await fetch(origin + '/api/v1/' + endpoint, {
        method,
        headers: h,
        body: body ? JSON.stringify(body) : undefined,
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw Error(
        'Second Brain did not respond. Check the local server and permission. Check for an existing note before retrying.',
      );
    }
    if (!res.ok)
      throw Error(
        {
          401: 'Invalid token. Reconnect to Second Brain.',
          404: 'Linked note is missing. Check Second Brain before unlinking.',
          409: 'The note changed in Second Brain. Your local copy is safe. Review the remote note before continuing.',
          422: 'Second Brain rejected a field. Check the source details.',
        }[res.status] || 'Second Brain returned HTTP ' + res.status + '.',
      );
    return await res.json();
  }
  async function send(token, r) {
    const data = payload(r),
      remote = r.remote;
    if (remote) {
      const current = await api(token, 'notes/' + remote.id);
      if (current.updated_at !== remote.stamp || !current.body.endsWith('ResearchFlow ID: ' + r.id))
        throw Error(
          'The note changed in Second Brain. Your local copy is safe. Review the remote note before continuing.',
        );
    }
    const res = remote
      ? await api(token, 'notes/' + remote.id, 'PUT', data, remote.stamp)
      : await api(token, 'notes', 'POST', data);
    if (!/^[a-f0-9-]{36}$/i.test(res.id) || !res.updated_at)
      throw Error('Unexpected reply. Check Second Brain before retrying.');
    return { id: res.id, stamp: res.updated_at };
  }
  // Common RIS fields. Unsupported fields are left out rather than guessed.
  function readRIS(input, project = '') {
    const result = [];
    let fields = null,
      last = '';
    for (const text of input.replace(/^\uFEFF/, '').split(/\r\n?|\n/)) {
      const match = text.match(/^([A-Z0-9]{2})\s{1,3}-\s?(.*)$/);
      if (!match) {
        if (fields && last && /^\s+\S/.test(text))
          fields[last][fields[last].length - 1] += ' ' + text.trim();
        continue;
      }
      const [, tag, value] = match;
      if (tag === 'TY') {
        if (fields) throw Error('Missing RIS end marker before a new record.');
        fields = {};
        last = '';
      }
      if (!fields) continue;
      if (tag !== 'ER') {
        (fields[tag] ??= []).push(value.trim());
        last = tag;
        continue;
      }
      const first = (...keys) => keys.map((k) => fields[k]?.[0]).find(Boolean) || '';
      const type =
        {
          JOUR: 'Paper',
          JFULL: 'Paper',
          EJOUR: 'Paper',
          CONF: 'Paper',
          CPAPER: 'Paper',
          RPRT: 'Paper',
          THES: 'Paper',
          BOOK: 'Book',
          EBOOK: 'Book',
          MGZN: 'Article',
          NEWS: 'Article',
          ELEC: 'Website',
          WEB: 'Website',
        }[first('TY')] || 'Reference';
      const creators = fields.AU || fields.A1 || [];
      const date = first('PY', 'Y1', 'DA');
      const pages =
        first('SP') && first('EP') && first('SP') !== first('EP')
          ? first('SP') + '–' + first('EP')
          : first('SP');
      try {
        const r = normalize({
          type,
          title: first('TI', 'T1', 'CT'),
          authors: creators.join('; '),
          project,
          year: date.match(/\d{4}/)?.[0] || '',
          venue: first('JO', 'JF', 'T2', 'J2', 'PB'),
          volume: first('VL'),
          issue: first('IS'),
          pages,
          url: first('UR'),
          doi: first('DO'),
          tags: (fields.KW || []).join(', '),
        });
        result.push(r);
      } catch (err) {
        throw Error('RIS record ' + (result.length + 1) + '. ' + err.message);
      }
      fields = null;
    }
    if (fields || !result.length) throw Error('Choose a complete RIS file with TY and ER markers.');
    return result;
  }
  return {
    readRIS,
    types,
    styles,
    limits,
    uid,
    fold,
    tags,
    safeLink,
    canonical,
    link,
    normalize,
    duplicate,
    matches,
    authorLine,
    citation,
    bibliography,
    payload,
    api,
    send,
    origin,
  };
})();
if (typeof module !== 'undefined') module.exports = RF;
