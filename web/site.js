'use strict';
const one = (s) => document.querySelector(s);
const custom = {
  github:
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .7a11.5 11.5 0 0 0-3.63 22.41c.58.11.79-.25.79-.56v-2.22c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.04 1.77 2.71 1.26 3.37.96.11-.75.41-1.26.74-1.55-2.57-.29-5.27-1.28-5.27-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.48.11-3.06 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.18-1.49 3.15-1.18 3.15-1.18.63 1.58.24 2.77.12 3.06.74.81 1.18 1.84 1.18 3.1 0 4.42-2.7 5.39-5.28 5.68.42.36.79 1.06.79 2.15v3.26c0 .31.2.68.8.56A11.5 11.5 0 0 0 12 .7z"/></svg>',
  chrome:
    '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4.3"/><path d="M12 7.7H21M8.3 14.2 3.8 6.4M15.7 14.2 11.3 22"/></svg>',
  play: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.7" fill="none"/><path d="M10 7.5 16.4 12 10 16.5Z" fill="currentColor"/></svg>',
};
glyphs.paperPlus = 'M14 3H5v18h14V8z M14 3v6h5 M9 14h6m-3-3v6';
for (const el of document.querySelectorAll('[data-icon]')) {
  el.innerHTML =
    custom[el.dataset.icon] ||
    icon(el.dataset.icon, el.closest('.actions') ? 25 : el.closest('.hint,.mode') ? 16 : 19);
}
one('#toggle').onclick = () => {
  const open = one('#nav').classList.toggle('open');
  one('#toggle').setAttribute('aria-expanded', String(open));
};
one('#nav').onclick = () => {
  one('#nav').classList.remove('open');
  one('#toggle').setAttribute('aria-expanded', 'false');
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') one('#nav').click();
});
const form = one('#reference'),
  format = one('#format');
let output = '';
function renderReference() {
  const raw = Object.fromEntries(new FormData(form)),
    ref = raw.identifier.trim();
  if (/^10\.|^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:)/i.test(ref)) raw.doi = ref;
  else raw.url = ref;
  try {
    output = RF.citation(RF.normalize(raw), format.value);
    one('#result').textContent = output;
  } catch (e) {
    output = '';
    one('#result').textContent = raw.title ? e.message : 'Enter a title to start your citation.';
  }
  one('#result').classList.toggle('mono', ['BibTeX', 'RIS'].includes(format.value));
  one('#copy').disabled = one('#export').disabled = !output;
}
async function clipboard(value, button) {
  const before = button.innerHTML;
  try {
    await navigator.clipboard.writeText(value);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Select and copy manually';
  }
  setTimeout(() => (button.innerHTML = before), 1800);
}
form.addEventListener('submit', (e) => e.preventDefault());
form.oninput = renderReference;
format.onchange = renderReference;
one('#copy').onclick = () => clipboard(output, one('#copy'));
one('#export').onclick = () => {
  if (!output) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([output + '\n'], { type: 'text/plain;charset=utf-8' }));
  a.download =
    'ResearchFlow-' + format.value + '.' + ({ BibTeX: 'bib', RIS: 'ris' }[format.value] || 'txt');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
one('#example').onclick = () => {
  form.reset();
  for (const [key, value] of Object.entries({
    title: 'Pride and Prejudice',
    authors: 'Jane Austen',
    type: 'Book',
    year: '1813',
    venue: 'T. Egerton',
  }))
    form.elements.namedItem(key).value = value;
  renderReference();
};
one('#download').onclick = () => one('#install').showModal();
one('#close').onclick = () => one('#install').close();
one('#copyurl').onclick = () => clipboard('chrome://extensions', one('#copyurl'));
renderReference();
