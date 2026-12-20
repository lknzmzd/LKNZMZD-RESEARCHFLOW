'use strict';
const demo = typeof exampleLibrary === 'function';
const params = new URLSearchParams(location.search);
const web = document.documentElement.dataset.host === 'web';
const clip = !web && !demo && params.has('clip');
function websiteLink() {
  if (demo && !web) return '';
  const href = web ? '../' : globalThis.chrome?.runtime?.getManifest?.().homepage_url;
  if (!href) return '';
  return (
    '<a class="nav" href="' +
    esc(href) +
    '" ' +
    (web ? '' : 'target="_blank" rel="noopener noreferrer"') +
    '>' +
    icon('website', 19) +
    'Website</a>'
  );
}
const $ = (s) => document.querySelector(s),
  shell = $('#shell'),
  modal = $('#modal'),
  statusBox = $('#status');
const esc = (s) =>
  String(s ?? '').replace(
    /[<>&"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const btn = (a, t, i = '', cls = 'btn', data = '') =>
  `<button type="button" class="${cls}" data-a="${a}" ${data}>${i ? icon(i, 17) : ''}${esc(t)}</button>`;
const square = (a, t, i, data = '') =>
  btn(a, '', i, 'square', `aria-label="${esc(t)}" title="${esc(t)}" ${data}`);
const options = (items, selected) =>
  items
    .map((v) => `<option ${v === selected ? 'selected' : ''} value="${esc(v)}">${esc(v)}</option>`)
    .join('');
const plural = (n, t) => n + ' ' + t + (n === 1 ? '' : 's');
let db,
  current,
  page = 'all',
  project = '',
  query = '',
  type = '',
  sort = 'Recently added',
  layout = 'grid',
  style = 'APA',
  token = '',
  selected = new Set(),
  projectScope = '',
  timer,
  busy = false;
let visible = [],
  limit = 48;
const sorts = ['Recently added', 'Oldest first', 'Title A–Z', 'Publication year'];
const item = (id) => db.sources.find((r) => r.id === id);
const color = (name) => pigments[db.projects.find((p) => p.name === name)?.color] || '#888fa1';
const badge = (name) =>
  `<span class="badge" style="--dot:${color(name)}"><i class="dot"></i><span class="nowrap">${esc(name || 'Unfiled')}</span></span>`;
const count = (rows, key) => rows.reduce((n, r) => n + r.entries.filter((e) => !!e[key]).length, 0);
function notify(message, error = false) {
  clearTimeout(timer);
  (modal.open ? modal : document.body).append(statusBox);
  statusBox.className = error ? 'error' : '';
  statusBox.textContent = message;
  timer = setTimeout(() => (statusBox.textContent = ''), error ? 7500 : 3000);
}
function close() {
  document.body.append(statusBox);
  statusBox.textContent = '';
  modal.close();
  modal.innerHTML = '';
}
function show(title, html, wide = false) {
  document.body.append(statusBox);
  statusBox.textContent = '';
  modal.className = wide ? 'wide' : '';
  modal.innerHTML = `<div class="modalhead split"><h2 id="modalTitle">${esc(title)}</h2>${square('close', 'Close', 'x')}</div>${html}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector('[autofocus]')?.focus({ preventScroll: true });
}
modal.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (!busy) close();
});
modal.addEventListener('click', (e) => {
  if (e.target === modal && !busy) {
    const b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close();
  }
});
async function update(fn, attachments = {}) {
  const next = structuredClone(db);
  fn(next);
  await DB.save(next, attachments);
  db = next;
  if (!clip) render();
}
async function run(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (err) {
    notify(err.message || 'Could not finish that action.', true);
  } finally {
    busy = false;
  }
}
function route(view = 'all', pr = '') {
  document.body.classList.remove('showmenu');
  close();
  page = view;
  project = pr;
  query = '';
  type = '';
  limit = 48;
  if (page === 'bib') {
    projectScope = pr;
    selected = new Set(db.sources.filter((r) => !pr || r.project === pr).map((r) => r.id));
  }
  render();
  window.scrollTo(0, 0);
}
function nav(key, label, i, n) {
  return `<button type="button" class="nav ${page === key ? 'active' : ''}" data-a="route" data-key="${key}">${icon(i, 19)}${label}${n == null ? '' : '<b>' + n + '</b>'}</button>`;
}
function render() {
  const rows = db.sources;
  shell.innerHTML = `<div class="veil" data-a="menu"></div>
  <aside>
    <button class="brand" data-a="route" data-key="all">${brand}</button>
    <div class="navlabel">${web && !demo ? 'Web library' : 'Workspace'}</div>
    ${nav('all', 'All sources', 'library', rows.length)}
    ${nav('favorites', 'Favorites', 'star', rows.filter((r) => r.favorite).length)}
    ${nav('quote', 'Quotes', 'quote', count(rows, 'quote'))}
    ${nav('note', 'Notes', 'note', count(rows, 'note'))}
    ${nav('bib', 'Bibliography', 'book')}
    <div class="navlabel">Projects${square('projectNew', 'New project', 'add')}</div>
    <div>${
      db.projects
        .map(
          (p, i) => `<div class="project ${page === 'project' && project === p.name ? 'active' : ''}">
      <button class="nav" data-a="project" data-i="${i}"><span style="color:${color(p.name)}">${icon('folder', 18)}</span><span class="nowrap">${esc(p.name)}</span></button>
      ${square('projectEdit', 'Edit project', 'dots', 'data-i="' + i + '"')}</div>`,
        )
        .join('') || btn('projectNew', 'New project', 'add', 'nav')
    }</div>
    <div class="sidebottom">
      <hr>
      ${websiteLink()}
      <button class="nav" data-a="brain">${icon('brain', 19)}Second Brain<span class="dot" style="margin-left:auto;--dot:${token ? '#269e74' : '#bfc4d1'}"></span></button>
      <button class="nav" data-a="settings">${icon('settings', 19)}Settings</button>
      <div class="by">LKNZMZD <span> · ${demo ? (DB.persistent() ? 'Demo library' : 'Temporary demo') : web ? 'Web library' : 'v1.1.0'}</span></div>
    </div>
  </aside>
  <main>
    <div class="top">
      <button class="mobile square" data-a="menu" aria-label="Toggle navigation">${icon('menu', 22)}</button>
      <div class="search">${icon('search', 19)}<input aria-label="Search library" type="search" placeholder="Search sources, quotes, notes…" id="search" value="${esc(query)}"><kbd>/</kbd></div>
      ${btn('add', 'Add source', 'add', 'btn primary', 'aria-label="Add source"')}
    </div>
    <div class="content" id="content"></div>
  </main>`;
  showPage();
}
function star(r, cls = 'fav') {
  const t = r.favorite ? 'Remove favorite' : 'Add favorite';
  return `<button class="${cls} ${r.favorite ? 'starred' : ''}" aria-label="${t}" aria-pressed="${r.favorite}" title="${t}" data-a="favorite" data-id="${r.id}">${icon('star', 17, r.favorite ? 'currentColor' : 'none')}</button>`;
}
function card(r) {
  const n = count([r], 'note'),
    q = count([r], 'quote');
  return `<article class="card">
   <div class="cover"><img alt="" src="${bookplate(r.cover)}"></div>
   ${star(r)}
   <div class="cardbody">
     <div class="meta"><span class="type">${icon(r.type.toLowerCase(), 15)}${esc(r.type)}</span>${r.year ? '<i class="middot"></i>' + esc(r.year) : ''}${r.attachment ? icon('link', 14) : ''}</div>
     <button class="cardtitle" data-a="detail" data-id="${r.id}"><span>${esc(r.title)}</span></button>
     <p class="nowrap author">${esc(RF.authorLine(r))}</p>
     <div class="cardfooter">${badge(r.project)}<div class="metrics">
     <span title="${plural(q, 'quote')}">${icon('quote', 15)}${q}</span>
     <span title="${plural(n, 'note')}">${icon('note', 15)}${n}</span></div></div>
   </div></article>`;
}
function entry(e, r, inDetail = false) {
  return `<div class="entry" data-id="${r.id}" data-e="${e.id}">
    <div class="split">${
      inDetail
        ? '<small>' + esc(e.locator || (e.quote ? 'Quotation' : 'Personal note')) + '</small>'
        : btn('detail', r.title, '', 'grow')
    }
      <div class="row">${square('copyEntry', 'Copy text', 'copy')}${square('entryEdit', 'Edit entry', 'edit')}${square('entryDelete', 'Delete entry', 'trash')}</div>
    </div>
    ${e.quote ? '<blockquote>“' + esc(e.quote) + '”</blockquote>' : ''}
    ${e.note ? '<p>' + esc(e.note) + '</p>' : ''}
    ${!inDetail ? '<div class="row wrap">' + badge(r.project) + '<small>' + esc([RF.authorLine(r), r.year, e.locator].filter(Boolean).join(' · ')) + '</small></div>' : ''}
  </div>`;
}
function empty(first = false) {
  return `<div class="empty"><div class="cover"><img src="${bookplate(0)}" alt=""></div>
    <h2>${first ? 'Start your research library' : query || type ? 'No results found' : page === 'quote' ? 'No quotes yet' : page === 'note' ? 'No notes yet' : page === 'favorites' ? 'No favorites yet' : 'An empty project'}</h2>
    <p>${first ? (web ? 'Add your first reference or import an RIS file. This web library stays in this browser and is separate from the Chrome extension.' : 'Open an article and click ResearchFlow in your toolbar, or select a passage and right-click to save it. You can also add a reference by hand.') : query || type ? 'Try a different search or clear the filters.' : page === 'favorites' ? 'Use the star on any source to keep it here.' : page === 'project' ? 'Add a reference or move a source here by editing its project.' : 'Open a source and add a quotation or a personal note.'}</p>
    ${query || type ? btn('clear', 'Clear filters') : first || page === 'project' ? btn('add', 'Add source', 'add', 'btn primary') : btn('all', 'Browse sources', 'library')}
  </div>`;
}
function showPage() {
  if (page === 'bib') {
    bibPage();
    return;
  }
  const entries = ['quote', 'note'].includes(page);
  const title = { all: 'All sources', favorites: 'Favorites', quote: 'Quotes', note: 'Notes', project }[
    page
  ];
  const rows = db.sources
    .filter(
      (r) =>
        (page !== 'favorites' || r.favorite) &&
        (page !== 'project' || r.project === project) &&
        (!type || r.type === type) &&
        RF.matches(r, query),
    )
    .sort(
      (a, b) =>
        [
          b.created - a.created,
          a.created - b.created,
          a.title.localeCompare(b.title),
          Number(b.year) - Number(a.year),
        ][sorts.indexOf(sort)],
    );
  visible = entries
    ? rows.flatMap((r) =>
        r.entries.filter((e) => e[page] && RF.matches({ ...r, entries: [e] }, query)).map((e) => [r, e]),
      )
    : rows;
  $('#content').innerHTML = `<div class="heading">
    <div class="row" style="min-width:0;max-width:100%"><h1 class="nowrap">${esc(title)}</h1><span class="counter">${visible.length}</span></div>
    <div class="row">
      ${page === 'project' ? square('projectBib', 'Project bibliography', 'book') : ''}
      <label class="sort">${icon('sort', 16)}${esc(sort)}${icon('down', 15)}<select id="sort" aria-label="Sort sources">${options(sorts, sort)}</select></label>
      ${entries ? '' : `<div class="switch">${['grid', 'list'].map((k) => btn('layout', '', k, 'square ' + (layout === k ? 'on' : ''), 'aria-label="' + k + ' view" data-key="' + k + '"')).join('')}</div>`}
    </div></div>
    ${db.sources.length ? `<div class="filters">${['', ...RF.types].map((t) => btn('filter', t ? t + 's' : 'All types', '', 'pill ' + (type === t ? 'on' : ''), 'data-key="' + t + '"')).join('')}</div>` : ''}
    ${
      visible.length
        ? '<div class="' +
          (entries ? 'notes' : layout) +
          '">' +
          visible
            .slice(0, limit)
            .map((o) => (entries ? entry(o[1], o[0]) : card(o)))
            .join('') +
          '</div>'
        : empty(!db.sources.length && page === 'all')
    }
    ${visible.length > limit ? '<div style="text-align:center;margin-top:24px">' + btn('more', 'Show more', 'down') + '</div>' : ''}`;
}
function bibPage() {
  const rows = db.sources.filter(
    (r) => (!projectScope || r.project === projectScope) && RF.matches(r, query),
  );
  visible = rows;
  $('#content').innerHTML = `<div class="heading"><h1>Bibliography</h1>
   <div class="row"><select class="control" id="scope" aria-label="Project scope"><option value="">All projects</option>${options(
     db.projects.map((p) => p.name),
     projectScope,
   )}</select></div></div>
   ${
     !db.sources.length
       ? empty(true)
       : `<div class="bib-layout">
    <section class="panel stack">
      <div class="split wrap"><h3>Sources</h3><div class="row">${btn('selectAll', 'Select visible', '', 'small')}${btn('selectNone', 'Clear', '', 'small')}</div></div>
      <div class="choices">${rows.map((r) => `<label class="row"><input type="checkbox" class="bibcheck" value="${r.id}" ${selected.has(r.id) ? 'checked' : ''}><span>${esc(r.title)}<small>${esc([RF.authorLine(r), r.year].filter(Boolean).join(' · '))}</small></span></label>`).join('') || '<p>No matching sources.</p>'}</div>
    </section>
    <section class="panel stack">
      <div class="split wrap"><h3 id="bibCount"></h3><select style="width:auto" class="control" id="style" aria-label="Citation style">${options(RF.styles, style)}</select></div>
      <pre id="preview"></pre>
      <div class="actions">${btn('bibCopy', 'Copy', 'copy', 'btn primary')}${btn('bibDownload', 'Download', 'download')}</div>
      <small id="quality"></small>
      ${demo ? '<small>Demo sources and quotations are fictional. Use your own records for academic work.</small>' : ''}
    </section>
   </div>`
   }`;
  if ($('#preview')) bibPreview();
}
function chosen() {
  return db.sources.filter((r) => selected.has(r.id) && (!projectScope || r.project === projectScope));
}
function bibPreview() {
  const rows = chosen(),
    missing = rows.filter((r) => !r.year || !r.authors).length;
  $('#bibCount').textContent = plural(rows.length, 'reference');
  $('#preview').className = ['RIS', 'BibTeX'].includes(style) ? 'code' : '';
  $('#preview').textContent = RF.bibliography(rows, style) || 'Select a source to begin.';
  $('#quality').textContent =
    (missing ? missing + ' missing an author or year. ' : '') +
    'Review the metadata and style before submission. Formatted citations are plain-text drafts.';
  document.querySelectorAll('[data-a^="bib"]').forEach((b) => (b.disabled = !rows.length));
}
function details(id) {
  const r = item(id);
  if (!r) return;
  current = id;
  const url = r.url || RF.link(r);
  show(
    'Source details',
    `<div class="inside stack" data-id="${id}">
    <div class="detail-cover"><img alt="" src="${bookplate(r.cover)}"></div>
    <div class="split"><div class="row wrap">${badge(r.project)}<span class="type">${icon(r.type.toLowerCase(), 16)}${r.type} ${esc(r.year)}</span></div>
    <div class="row">${star(r, 'square')}${square('edit', 'Edit source', 'edit')}${square('delete', 'Delete source', 'trash')}</div></div>
    <h2 class="detail-title">${esc(r.title)}</h2>
    <p class="detail-meta">${esc([r.authors, r.venue, r.pages ? 'pp. ' + r.pages : '', r.doi ? 'DOI ' + r.doi : ''].filter(Boolean).join(' · '))}</p>
    ${
      r.tags
        ? '<small>' +
          RF.tags(r)
            .map((t) => '#' + esc(t))
            .join(' &nbsp; ') +
          '</small>'
        : ''
    }
    <div class="actions detail-actions">
      ${url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('external', 15)}Open source</a>` : ''}
      ${btn('cite', 'Cite', 'book', 'btn sm')}${btn('brainSend', r.remote ? 'Update Second Brain' : 'Send to Second Brain', 'brain', 'btn sm')}
    </div>
    ${r.attachment ? btn('pdf', 'Download ' + r.attachment.slice(0, 28), 'download') : ''}
    ${r.snapshot ? '<details><summary>Saved article text</summary><pre>' + esc(r.snapshot) + '</pre></details>' : ''}
    <div class="split wrap"><h3>Quotes & notes</h3>${btn('entryNew', 'Add entry', 'add', 'btn primary sm')}</div>
    ${r.entries.map((e) => entry(e, r, true)).join('') || '<p class="subtle">Add a quotation, a page number or a personal note.</p>'}
    </div>`,
    true,
  );
}
function foot(text, back = 'close', left = '') {
  return `<div class="dialog-actions">${left}${btn(back, 'Cancel')}<button class="btn primary" type="submit">${esc(text)}</button></div>`;
}
function field(name, label, v = '', placeholder = '', opts = '') {
  return `<label class="field">${esc(label)}<input name="${name}" placeholder="${esc(placeholder)}" value="${esc(v)}" maxlength="${RF.limits[name] || 150}" ${opts}></label>`;
}
function entryFields(o = {}) {
  return `<label class="field">Quotation<textarea name="quote" rows="2" maxlength="20000" placeholder="Exact words from the source">${esc(o.quote)}</textarea></label>
    ${field('locator', 'Page or location', o.locator, 'p. 12, section 3, or paragraph 4')}
    <label class="field">Personal note<textarea name="note" rows="${clip ? 2 : 3}" maxlength="20000" placeholder="What stands out to you?">${esc(o.note)}</textarea></label>`;
}
function editEntry(id, eid) {
  current = id;
  const e = item(id).entries.find((x) => x.id === eid);
  show(
    e ? 'Edit entry' : 'Add entry',
    `<form id="entryForm" data-e="${eid || ''}"><div class="inside stack"><strong>${esc(item(id).title)}</strong>${entryFields(e)}</div>${foot('Save entry', 'back')}</form>`,
  );
}
let draft, editing;
function sourceForm(o = {}, id = '') {
  draft = o;
  editing = id;
  current = id;
  const dupe = !id && o.title && RF.duplicate(db.sources, o);
  const projectName = dupe ? dupe.project : o.project || project || '';
  const html = `<form id="sourceForm">
    <div class="inside stack">
      ${!id && !clip && !o.title ? '<div class="split"><span class="subtle small">Adding several references?</span>' + btn('ris', 'Import RIS', 'upload', 'btn sm') + '</div>' : ''}
      ${o.warning ? '<div class="warn">' + esc(o.warning) + '</div>' : ''}
      ${dupe ? '<div class="info">Already saved. New entries attach to the existing source. To change its metadata, edit it in the library.</div>' : ''}
      <label class="field">Title<input name="title" maxlength="240" value="${esc(o.title)}" placeholder="Source title" required ${!o.title ? 'autofocus' : ''}></label>
      <div class="fields">
        <label class="field">Type<select name="type">${options(RF.types, o.type || 'Paper')}</select></label>
        <label class="field">Project<select name="project" id="projectChoice"><option value="">Unfiled</option>${options(
          db.projects.map((p) => p.name),
          projectName,
        )}<option value="+new">+ New project</option></select></label>
      </div>
      <div id="newName" hidden>${field('projectName', 'New project name', '', 'Project name')}</div>
      ${clip ? '' : field('authors', 'Authors · separate with semicolons', o.authors, 'Ada Lovelace; Alan Turing')}
      ${clip ? '' : `<div class="fields">${field('year', 'Year', o.year, '2026', 'inputmode="numeric"')}${field('venue', 'Journal, publication or publisher', o.venue)}</div>`}
      ${!id && clip ? entryFields(o) : ''}
      <details ${clip ? '' : 'open'}><summary>Publication details</summary>
        <div class="stack">
          ${clip ? field('authors', 'Authors · separate with semicolons', o.authors) + field('year', 'Year', o.year) + field('venue', 'Publication', o.venue) : ''}
          ${field('url', 'Source URL', o.url, 'https://…')}
          ${field('doi', 'DOI', o.doi, '10.1000/xyz123')}
          <div class="fields thirds">${field('volume', 'Volume', o.volume)}${field('issue', 'Issue', o.issue)}${field('pages', 'Pages', o.pages)}</div>
          ${field('tags', 'Tags', o.tags, 'memory, reading, review')}
        </div>
      </details>
      ${o.snapshot ? `<label class="row"><input type="checkbox" name="snapshot" ${id ? 'checked' : ''}>Keep extracted article text (${o.snapshot.length.toLocaleString()} characters${o.snapshot.length >= 150000 ? ', capped' : ''})</label>` : ''}
      ${
        clip
          ? ''
          : `<label class="field">Attach a PDF · up to 15 MB, local only<input name="pdf" type="file" accept=".pdf,application/pdf"></label>
      ${o.attachment ? `<label class="row"><input type="checkbox" name="remove">Remove ${esc(o.attachment)}</label>` : ''}`
      }
      ${id || clip ? '' : '<h3>Quotes & notes</h3>' + entryFields(o)}
    </div>
    ${clip ? `<div class="dialog-actions"><button class="btn primary" type="submit">${icon('add', 17)}${dupe ? 'Save to existing source' : 'Save source'}</button></div>` : foot(id ? 'Save changes' : 'Save source', id ? 'back' : 'close')}
  </form>`;
  if (!clip) show(id ? 'Edit source' : o.title ? 'Review capture' : 'Add source', html, true);
  else
    shell.innerHTML = `<div class="top"><div class="brand">${brand}</div>${btn('library', 'Library', 'external', 'btn sm')}</div>${html}`;
}
function newProject(value, color = db.projects.length % pigments.length) {
  const name = value.trim();
  if (!name || name.length > 100 || name === '+new')
    throw Error('Choose a project name of 1–100 characters.');
  if (db.projects.some((p) => RF.fold(p.name) === RF.fold(name)))
    throw Error('This project already exists.');
  return { name, color };
}
function getEntry(f) {
  const quote = f.quote?.trim() || '',
    note = f.note?.trim() || '',
    locator = f.locator?.trim() || '';
  if (!quote && !note && locator) throw Error('Add text for this location.');
  return quote || note ? { id: RF.uid(), quote, note, locator } : null;
}
async function saveSource(f) {
  if (f.quote?.trim().length > 20000 || f.note?.trim().length > 20000)
    throw Error('A quotation or note can contain up to 20,000 characters.');
  const p = f.project === '+new' ? newProject(f.projectName) : null;
  const entry = getEntry(f);
  const r = RF.normalize({
    ...f,
    project: p?.name || f.project,
    snapshot: f.snapshot ? draft.snapshot : '',
    favorite: draft.favorite,
    cover: draft.cover,
    created: draft.created,
  });
  const changes = {};
  if (editing)
    Object.assign(r, {
      id: editing,
      entries: draft.entries,
      remote: draft.remote,
      attachment: draft.attachment,
    });
  const existing = RF.duplicate(db.sources, r);
  if (existing && editing) throw Error('Another source has the same URL or DOI.');
  const addSnapshot = !!(existing && f.snapshot && !existing.snapshot);
  if (existing && (p || f.pdf?.size))
    throw Error('Duplicate source. Edit the existing reference to change its project or attachments.');
  if (existing && !entry && !addSnapshot) {
    if (clip) {
      clipDone(existing, 'Already in your library');
      return;
    }
    details(existing.id);
    notify('This source is already saved.');
    return;
  }
  if (f.remove) {
    changes[r.id] = null;
    r.attachment = '';
  }
  if (f.pdf?.size) {
    await validatePDF(f.pdf);
    changes[r.id] = f.pdf;
    r.attachment = f.pdf.name.slice(-240);
  }
  if (entry && !existing) r.entries.unshift(entry);
  await update((d) => {
    if (p) d.projects.push(p);
    if (existing) {
      const match = d.sources.find((x) => x.id === existing.id);
      if (entry) match.entries.unshift(entry);
      if (addSnapshot) match.snapshot = r.snapshot;
    } else if (editing) d.sources[d.sources.findIndex((x) => x.id === editing)] = r;
    else d.sources.unshift(r);
  }, changes);
  const target = existing || r;
  const msg = existing
    ? entry
      ? 'Entry added to the existing source'
      : 'Article text added to the existing source'
    : editing
      ? 'Source updated'
      : 'Source saved';
  if (clip) {
    clipDone(target, msg);
    return;
  }
  if (editing || existing) details(target.id);
  else route(r.project ? 'project' : 'all', r.project);
  notify(msg);
}
function clipDone(r, msg) {
  current = r.id;
  shell.innerHTML = `<div class="empty"><div class="brand">${brand}</div><h2>${msg}</h2><p class="clamp">${esc(r.title)}</p>${badge(r.project)}
    ${btn('library', 'View in library', 'external', 'btn primary')}</div>`;
}
async function validatePDF(blob) {
  if (blob.size > 15 * 1024 * 1024 || !((await blob.slice(0, 5).text()) === '%PDF-'))
    throw Error('Choose a PDF of up to 15 MB.');
}

let projectIndex = -1,
  returnTo = '',
  pending;
function projectForm(index = -1) {
  projectIndex = index;
  const p = db.projects[index];
  show(
    p ? 'Edit project' : 'New project',
    `<form id="projectForm"><div class="inside stack">
    ${field('project', 'Project name', p?.name, 'e.g. Literature review', 'autofocus required')}
    <div class="field">Folder color<div class="palette">${pigments.map((c, i) => `<input type="radio" name="color" value="${i}" style="--dot:${c}" aria-label="Color ${i + 1}" ${(p?.color ?? db.projects.length % pigments.length) === i ? 'checked' : ''}>`).join('')}</div></div></div>
    ${foot(p ? 'Save changes' : 'Create project', 'close', p ? btn('projectDelete', 'Delete', 'trash', 'btn danger') : '')}</form>`,
  );
}
function ask(title, body, action, callback) {
  pending = callback;
  show(
    title,
    `<div class="inside">${esc(body)}</div><div class="dialog-actions">${btn('close', 'Cancel')}${btn('confirm', action, '', 'btn danger')}</div>`,
  );
}
let risRecords = [];
function importForm() {
  show(
    'Import RIS references',
    `<form id="risForm"><div class="inside stack">
    <p class="subtle">Import titles, authors, journal details, years, URLs, DOIs and keywords from a UTF-8 RIS file. Other fields and attachments are omitted.</p>
    <label class="field">Project<select name="destination"><option value="">Unfiled</option>${options(
      db.projects.map((p) => p.name),
      project,
    )}</select></label>
    <label class="field">RIS file<input name="ris" type="file" accept=".ris,application/x-research-info-systems" required></label>
    <div id="importPreview" class="info" hidden></div></div>
    ${foot('Import sources')}</form>`,
  );
  risRecords = [];
  $('#risForm [type=submit]').disabled = true;
}
async function previewRIS(input) {
  const button = $('#risForm [type=submit]'),
    result = $('#importPreview'),
    file = input.files[0];
  risRecords = [];
  button.disabled = true;
  result.hidden = true;
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) throw Error('Use an RIS file of 5 MB or less.');
  const raw = RF.readRIS(await file.text());
  if (!input.isConnected || input.files[0] !== file) return;
  const accepted = [];
  const urls = new Set(),
    doiSet = new Set(),
    names = new Set();
  for (const [records, isNew] of [
    [db.sources, false],
    [raw, true],
  ]) {
    for (const r of records) {
      const url = RF.canonical(r.url),
        doi = r.doi.toLowerCase(),
        key = JSON.stringify([RF.fold(r.title), RF.fold(r.authors), r.year]);
      if ((url && urls.has(url)) || (doi && doiSet.has(doi)) || (!doi && !url && names.has(key))) continue;
      if (url) urls.add(url);
      if (doi) doiSet.add(doi);
      if (!url && !doi) names.add(key);
      if (isNew) accepted.push(r);
    }
  }
  risRecords = accepted;
  result.textContent =
    plural(accepted.length, 'new source') +
    ' · ' +
    plural(raw.length - accepted.length, 'duplicate') +
    ' skipped';
  result.hidden = false;
  button.disabled = !accepted.length;
}
function settings() {
  show(
    'Settings',
    `<div class="inside stack">
    <div class="brand">${brand}</div>
    <p class="subtle">LKNZMZD · Version 1.1.0</p>
    ${demo ? '<div class="info">This separate demo uses fictional sources and quotations. Install the Chrome extension to capture pages and connect to Second Brain.</div>' : ''}
    <h3>Library backup</h3>
    <p>Save a private JSON copy with projects, notes, quotations, article text and PDF attachments. Tokens and remote links are excluded. Imports keep existing records and skip duplicates.</p>
    <div class="actions">${btn('backup', 'Export backup', 'download')}${btn('import', 'Import backup', 'upload')}</div>
    <input type="file" id="importFile" accept=".json,application/json" hidden>
    <h3>Local storage</h3>
    <p class="subtle">${DB.persistent() ? 'Data is kept in this browser profile. Back up your work before removing the extension or clearing site data.' : 'Storage is disabled here. Export before closing this demo.'}</p>
    <p class="subtle">To cite an organization, enter its name in braces, such as {Open Design Lab}. Separate individual authors with semicolons.</p>
    ${demo ? btn('reset', 'Reset demo library', '', 'btn danger') : btn('brain', 'Second Brain', 'brain')}
  </div>`,
  );
}
function brain(id = '') {
  returnTo = id;
  const r = id ? item(id) : null;
  if (demo || web) {
    show(
      'Second Brain',
      `<div class="inside stack">
      <div class="info">The Chrome extension connects to your local Second Brain server. This page only previews your note. Enter the owner token inside the extension.</div>
      ${web ? '<div class="actions"><a class="btn primary" data-rf-launch="brain" href="../guide/#second-brain">Connect with extension</a><a href="../guide/#move">Move library</a></div>' : ''}
      ${r ? '<h3>' + esc(r.title) + '</h3><pre class="panel note-preview">' + esc(RF.payload(r).body) + '</pre>' + btn('copyPayload', 'Copy note', 'copy') : '<p>Open any source, then choose Send to Second Brain to preview the note.</p>'}
      ${r ? btn('back', 'Back to source') : ''}</div>`,
    );
    return;
  }
  show(
    'Second Brain',
    `<div class="inside stack">
    <div class="row"><i class="dot" style="--dot:${token ? '#1f9f71' : '#adb1c1'}"></i><strong>${token ? 'Connected' : 'Disconnected'}</strong></div>
    <p>${esc(RF.origin)} · Local server</p>
    ${
      token
        ? `<div class="actions"><a class="btn sm" href="${RF.origin}/" target="_blank" rel="noopener noreferrer">Open dashboard ${icon('external', 15)}</a>${btn('disconnect', 'Disconnect', '', 'btn sm')}</div>`
        : `<form id="connectForm" class="stack">
       <p>Start LKNZMZD Second Brain, paste its owner token and allow local access. The token stays in this tab’s memory until you disconnect, reload or close it.</p>
       <label class="field">Owner token<input type="password" name="token" autocomplete="off" minlength="32" required placeholder="SECOND_BRAIN_TOKEN"></label>
       <button class="btn primary" type="submit">Connect</button>
    </form>`
    }
    ${
      r
        ? `<h3>${esc(r.title)}</h3>
      <p class="subtle">${r.remote ? 'Updating replaces the linked research note. Conflicting edits stop the update.' : 'Sending creates a research note.'} Includes the source link, project, tags, favorite status, citation, quotes and notes. PDFs and article text stay in ResearchFlow.</p>
      <pre class="panel note-preview">${esc(RF.payload(r).body)}</pre>
      <div class="actions">${btn('back', 'Back')}${r.remote ? btn('unlink', 'Unlink') : ''}${token ? btn('send', r.remote ? 'Update note' : 'Send note', 'send', 'btn primary') : ''}</div>`
        : '<p class="info">Open a source and choose Send to Second Brain to review it before sending. Changes only transfer when you send them.</p>'
    }
    </div>`,
  );
}
async function connect(value) {
  if (web || demo || !value || !/^[\x21-\x7e]{32,}$/.test(value))
    throw Error('Use the owner token from the local server.');
  const granted = await chrome.permissions.request({ origins: ['http://127.0.0.1/*'] });
  if (!granted) throw Error('Local permission was declined. Your library still works offline.');
  const summary = await RF.api(value, 'summary');
  if (!Number.isInteger(summary.total) || !Array.isArray(summary.projects))
    throw Error('Unexpected Second Brain response.');
  token = value;
  render();
  brain(returnTo);
  notify('Connected to Second Brain');
}
async function sendCurrent() {
  if (web || demo || !token || !returnTo) return;
  const source = item(returnTo);
  if ((await DB.read()).rev !== db.rev) throw Error('Library changed. Reopen this source before sending.');
  const button = $('[data-a="send"]');
  button.disabled = true;
  button.textContent = 'Sending…';
  try {
    const remote = await RF.send(token, source);
    try {
      await update((d) => (d.sources.find((r) => r.id === returnTo).remote = remote));
    } catch {
      throw Error('Sent, but the local link could not be saved. Check Second Brain before sending again.');
    }
    details(source.id);
    notify(source.remote ? 'Research note updated' : 'Research note sent');
  } finally {
    button.disabled = false;
    button.textContent = source.remote ? 'Update note' : 'Send note';
  }
}
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[\\/:?*"<>|]/g, '-');
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    (modal.open ? modal : document.body).append(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    if (!ok) throw Error('Clipboard access unavailable. Select and copy the text manually.');
  }
  notify('Copied to clipboard');
}
async function backup() {
  const data = { format: 'ResearchFlow-1', projects: db.projects, sources: [] };
  for (const record of db.sources) {
    const { id, remote, ...r } = record;
    if (r.attachment) {
      const blob = await DB.read(id, 'files');
      if (!blob) throw Error('An attachment is unavailable. Reload the library before exporting.');
      r.file = await new Promise((ok, no) => {
        const reader = new FileReader();
        reader.onerror = no;
        reader.onload = () => ok(reader.result.split(',')[1]);
        reader.readAsDataURL(blob);
      });
    }
    data.sources.push(r);
  }
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  download(blob, 'ResearchFlow-' + new Date().toISOString().slice(0, 10) + '.json');
}
async function restore(file) {
  let raw;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    throw Error('Choose a ResearchFlow JSON backup.');
  }
  if (raw?.format !== 'ResearchFlow-1' || !Array.isArray(raw.sources) || !Array.isArray(raw.projects))
    throw Error('Invalid ResearchFlow backup.');
  const changes = {},
    records = [],
    projects = structuredClone(db.projects);
  const ensureProject = (name, color = projects.length % pigments.length) => {
    if (!name) return '';
    if (typeof name !== 'string' || !name.trim() || name.length > 100 || name.trim() === '+new')
      throw Error('Invalid project.');
    const known = projects.find((p) => RF.fold(p.name) === RF.fold(name.trim()));
    if (known) return known.name;
    projects.push({ name: name.trim(), color: Number.isInteger(color) && pigments[color] ? color : 0 });
    return name.trim();
  };
  raw.projects.forEach((p) => ensureProject(p.name, p.color));
  for (const record of raw.sources) {
    const r = RF.normalize(record);
    if (RF.duplicate(db.sources, r) || RF.duplicate(records, r)) continue;
    r.project = ensureProject(r.project);
    if (r.attachment) {
      const blob = new Blob([Uint8Array.from(atob(record.file), (x) => x.charCodeAt(0))], {
        type: 'application/pdf',
      });
      await validatePDF(blob);
      changes[r.id] = blob;
      r.attachment = r.attachment.replace(/(\.pdf)?$/i, '.pdf');
    }
    records.push(r);
  }
  await update((d) => {
    d.projects = projects;
    d.sources.push(...records);
  }, changes);
  route();
  notify(`Imported ${records.length}. Skipped ${raw.sources.length - records.length} duplicates.`);
}
async function action(b) {
  const { a, key, i } = b.dataset,
    id = b.closest('[data-id]')?.dataset.id || current,
    eid = b.closest('[data-e]')?.dataset.e;
  const r = item(id);
  switch (a) {
    case 'menu':
      document.body.classList.toggle('showmenu');
      break;
    case 'route':
      route(key);
      break;
    case 'all':
      route();
      break;
    case 'clear':
      route(page, project);
      break;
    case 'project':
      route('project', db.projects[i].name);
      break;
    case 'projectBib':
      route('bib', project);
      break;
    case 'layout':
      layout = key;
      showPage();
      break;
    case 'filter':
      type = key;
      limit = 48;
      showPage();
      break;
    case 'more':
      limit += 48;
      showPage();
      break;
    case 'selectAll':
      visible.forEach((r) => selected.add(r.id));
      bibPage();
      break;
    case 'selectNone':
      selected.clear();
      bibPage();
      break;
    case 'bibCopy':
      await copy(RF.bibliography(chosen(), style));
      break;
    case 'bibDownload':
      download(
        new Blob([RF.bibliography(chosen(), style) + '\n'], { type: 'text/plain;charset=utf-8' }),
        'ResearchFlow-' + style + '.' + ({ RIS: 'ris', BibTeX: 'bib' }[style] || 'txt'),
      );
      break;
    case 'detail':
    case 'back':
      details(id);
      break;
    case 'cite':
      route('bib');
      selected = new Set([id]);
      bibPage();
      break;
    case 'close':
      close();
      break;
    case 'add':
      sourceForm();
      break;
    case 'edit':
      sourceForm(r, id);
      break;
    case 'delete':
      ask(
        'Delete source?',
        'This removes the source, local attachment, quotations and notes. Any note sent to Second Brain stays there.',
        'Delete',
        async () => {
          await update((d) => (d.sources = d.sources.filter((x) => x.id !== id)), { [id]: null });
          close();
          notify('Source deleted');
        },
      );
      break;
    case 'confirm':
      await pending();
      break;
    case 'favorite':
      await update((d) => (d.sources.find((x) => x.id === id).favorite = !r.favorite));
      if (modal.open) details(id);
      break;
    case 'entryNew':
    case 'entryEdit':
      editEntry(id, eid);
      break;
    case 'entryDelete': {
      const detail = modal.open;
      ask(
        'Delete entry?',
        'This removes the selected quotation or note and its annotation from your library.',
        'Delete',
        async () => {
          await update(
            (d) => (d.sources.find((x) => x.id === id).entries = r.entries.filter((e) => e.id !== eid)),
          );
          if (detail) details(id);
          else close();
          notify('Entry deleted');
        },
      );
      break;
    }
    case 'copyEntry': {
      const e = r.entries.find((e) => e.id === eid);
      await copy([e.quote, e.locator, e.note].filter(Boolean).join('\n'));
      break;
    }
    case 'pdf': {
      const file = await DB.read(id, 'files');
      if (!file) throw Error('The saved PDF is unavailable.');
      download(file, r.attachment.replace(/(\.pdf)?$/i, '.pdf'));
      break;
    }
    case 'projectNew':
      projectForm();
      break;
    case 'projectEdit':
      projectForm(Number(i));
      break;
    case 'projectDelete':
      ask(
        'Remove project?',
        'Its sources will stay in your library as unfiled references.',
        'Remove',
        async () => {
          await update((d) => {
            const [p] = d.projects.splice(projectIndex, 1);
            d.sources.filter((r) => r.project === p.name).forEach((r) => (r.project = ''));
          });
          route();
        },
      );
      break;
    case 'library':
      if (clip)
        await chrome.tabs.create({
          url: chrome.runtime.getURL('index.html' + (current ? '?source=' + current : '')),
        });
      break;
    case 'settings':
      settings();
      break;
    case 'ris':
      importForm();
      break;
    case 'backup':
      await backup();
      break;
    case 'import':
      $('#importFile').click();
      break;
    case 'reset':
      if (demo)
        ask(
          'Reset demo?',
          'This deletes any references you added to this demo and restores the fictional examples.',
          'Reset',
          async () => {
            const data = exampleLibrary();
            await update(
              (d) => {
                d.sources = data.sources;
                d.projects = data.projects;
              },
              Object.fromEntries(db.sources.map((r) => [r.id, null])),
            );
            route();
          },
        );
      break;
    case 'brain':
      brain();
      break;
    case 'brainSend':
      brain(id);
      break;
    case 'copyPayload':
      await copy(RF.payload(r).body);
      break;
    case 'send':
      await sendCurrent();
      break;
    case 'unlink':
      ask(
        'Unlink note?',
        'Your existing Second Brain note will remain. Sending this source later will create a separate note.',
        'Unlink',
        async () => {
          await update((d) => delete d.sources.find((x) => x.id === id).remote);
          details(id);
        },
      );
      break;
    case 'disconnect':
      token = '';
      render();
      brain(returnTo);
      break;
  }
}
async function submit(form) {
  const f = Object.fromEntries(new FormData(form));
  switch (form.id) {
    case 'connectForm':
      await connect(f.token.trim());
      break;
    case 'sourceForm':
      await saveSource(f);
      break;
    case 'risForm': {
      if (!risRecords.length) throw Error('Choose a file with new sources.');
      await update((d) => d.sources.unshift(...risRecords.map((r) => ({ ...r, project: f.destination }))));
      route(f.destination ? 'project' : 'all', f.destination);
      notify('Imported ' + plural(risRecords.length, 'source'));
      risRecords = [];
      break;
    }
    case 'entryForm': {
      const e = getEntry(f),
        eid = form.dataset.e;
      if (!e) throw Error('Enter a quotation or note.');
      await update((d) => {
        const entries = d.sources.find((x) => x.id === current).entries;
        if (eid) entries[entries.findIndex((x) => x.id === eid)] = e;
        else entries.unshift(e);
      });
      details(current);
      notify('Entry saved');
      break;
    }
    case 'projectForm': {
      const name = f.project.trim(),
        old = db.projects[projectIndex];
      if (!old || RF.fold(old.name) !== RF.fold(name)) newProject(name);
      const p = { name, color: Number(f.color) };
      await update((d) => {
        if (old) {
          d.projects[projectIndex] = p;
          d.sources.filter((r) => r.project === old.name).forEach((r) => (r.project = name));
        } else d.projects.push(p);
      });
      route('project', name);
      break;
    }
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b) run(() => action(b));
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  run(() => submit(e.target));
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    query = e.target.value;
    limit = 48;
    showPage();
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'ris') run(() => previewRIS(t));
  if (t.id === 'sort') {
    sort = t.value;
    showPage();
  }
  if (t.id === 'style') {
    style = t.value;
    bibPreview();
  }
  if (t.id === 'scope') {
    projectScope = t.value;
    selected = new Set(
      db.sources.filter((r) => !projectScope || r.project === projectScope).map((r) => r.id),
    );
    bibPage();
  }
  if (t.classList.contains('bibcheck')) {
    t.checked ? selected.add(t.value) : selected.delete(t.value);
    bibPreview();
  }
  if (t.id === 'projectChoice') {
    $('#newName').hidden = t.value !== '+new';
    $('#newName input').required = t.value === '+new';
  }
  if (t.id === 'importFile' && t.files[0]) {
    const file = t.files[0];
    t.value = '';
    run(() => restore(file));
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.body.classList.remove('showmenu');
  if (
    e.key === '/' &&
    !clip &&
    !modal.open &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.target.matches('input,textarea,select')
  ) {
    e.preventDefault();
    $('#search')?.focus();
  }
});
async function refresh() {
  if (clip || busy || modal.open || !db) return;
  const newer = await DB.read();
  if (newer && newer.rev > db.rev && !modal.open && !busy) {
    db = newer;
    render();
  }
}
window.addEventListener('focus', refresh);
modal.addEventListener('close', refresh);
async function start() {
  if (clip) document.body.classList.add('clip');
  await DB.open(demo);
  db = await DB.read();
  if (!db) {
    db = demo ? exampleLibrary() : { rev: 0, projects: [], sources: [] };
    try {
      await DB.save(db);
    } catch (err) {
      db = await DB.read();
      if (!db) throw err;
    }
  }
  if (clip) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    sourceForm(await captureTab(tab));
    return;
  }
  render();
  if (demo) return;
  const screen = params.get('open');
  if (screen === 'add') sourceForm();
  if (screen === 'bib') route('bib');
  if (screen === 'project') projectForm();
  if (screen === 'brain') brain();
  if (screen === 'import') importForm();
  if (web) {
    if (location.search) history.replaceState(null, '', location.pathname);
    return;
  }
  if (params.has('source') && item(params.get('source'))) details(params.get('source'));
  const k = params.get('review');
  if (/^draft-[0-9a-f-]{36}$/.test(k)) {
    const saved = (await chrome.storage.session.get(k))[k];
    await chrome.storage.session.remove(k);
    if (saved?.expires > Date.now()) sourceForm(saved.draft);
    else notify('Capture expired. Select the passage again.', true);
  }
  if (location.search) history.replaceState(null, '', 'index.html');
}
start().catch((e) => {
  shell.innerHTML =
    '<div class="empty"><h2>Could not open ResearchFlow</h2><p>' + esc(e.message) + '</p></div>';
});
