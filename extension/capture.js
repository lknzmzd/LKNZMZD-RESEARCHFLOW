// Self-contained: Chrome serializes this function into the active page's isolated world.
async function captureTab(tab, info) {
  function extract() {
    const meta = (...keys) => {
      for (const k of keys) {
        const values = [
          ...document.querySelectorAll('meta[name="' + k + '" i], meta[property="' + k + '" i]'),
        ]
          .map((m) => m.content.trim())
          .filter(Boolean);
        if (values.length) return [...new Set(values)].join('; ');
      }
      return '';
    };
    let schema = {};
    for (const node of document.querySelectorAll('script[type="application/ld+json"]')) {
      if (node.textContent.length > 500000) continue;
      try {
        const raw = JSON.parse(node.textContent);
        const found = [raw]
          .flat()
          .flatMap((x) => x?.['@graph'] || [x])
          .find((x) =>
            /^(ScholarlyArticle|Article|NewsArticle|BlogPosting|Book|Report)$/i.test(x?.['@type']),
          );
        if (found) {
          schema = found;
          break;
        }
      } catch {
        /* ignore invalid publisher markup */
      }
    }
    const names = [schema.author || []]
      .flat()
      .map((x) => (typeof x === 'string' ? x : x?.name))
      .filter(Boolean);
    const journal = meta('citation_journal_title', 'citation_conference_title', 'prism.publicationName');
    const doi = meta('citation_doi', 'prism.doi', 'dc.identifier', 'doi') || location.pathname;
    const date =
      meta('citation_publication_date', 'citation_date', 'article:published_time', 'dc.date', 'date') ||
      schema.datePublished;
    const pageStart = meta('citation_firstpage'),
      pageEnd = meta('citation_lastpage');
    let url = location.href;
    const canonical = document.querySelector('link[rel="canonical"]')?.href;
    try {
      if (canonical && new URL(canonical).origin === location.origin) url = canonical;
    } catch {}
    const article = document.querySelector('article') || document.querySelector('main');
    const field = document.activeElement;
    const restricted = field?.matches('input,textarea,[contenteditable=true]') || field?.isContentEditable;
    const selection = restricted ? '' : String(window.getSelection()).trim();
    return {
      warning:
        selection.length > 20000
          ? 'The selection exceeds 20,000 characters. Only the first 20,000 are shown.'
          : '',
      title: String(
        meta('citation_title', 'dc.title', 'og:title') || schema.headline || schema.name || document.title,
      ).slice(0, 240),
      authors: (
        meta('citation_author', 'dc.creator') ||
        names.join('; ') ||
        meta('author', 'article:author')
      ).slice(0, 2000),
      venue: (
        journal ||
        meta('og:site_name', 'citation_publisher', 'dc.publisher') ||
        schema.publisher?.name ||
        location.hostname
      )
        .toString()
        .slice(0, 300),
      type:
        schema['@type'] === 'Book'
          ? 'Book'
          : journal ||
              meta('citation_title') ||
              schema['@type'] === 'ScholarlyArticle' ||
              /\.pdf$/i.test(location.pathname)
            ? 'Paper'
            : article || schema.headline || meta('og:type') === 'article'
              ? 'Article'
              : 'Website',
      year: String(date).match(/\b(1\d{3}|20\d\d|21\d\d)\b/)?.[0] || '',
      doi: doi.match(/10\.\d{4,9}\/[^\s]+/i)?.[0].slice(0, 250) || '',
      volume: meta('citation_volume'),
      issue: meta('citation_issue'),
      pages: [pageStart, pageEnd].filter(Boolean).join('–'),
      quote: selection.slice(0, 20000),
      url,
      snapshot: article
        ? [...article.querySelectorAll('h1,h2,h3,p,blockquote:not(:has(p)),li:not(:has(p))')]
            .filter(
              (p) =>
                !p.closest('form,nav,footer,aside,[contenteditable=true],li li') &&
                p.getClientRects().length,
            )
            .map((p) => p.innerText.trim())
            .filter(Boolean)
            .join('\n\n')
            .slice(0, 150000)
        : '',
    };
  }
  const url = tab?.url || info?.pageUrl || '';
  if (!/^https?:\/\//i.test(url))
    return { warning: 'Chrome cannot read this page. You can enter a reference manually.' };
  let draft;
  try {
    const [frame] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extract });
    if (frame?.result && new URL(frame.result.url).origin === new URL(url).origin) draft = frame.result;
  } catch {
    /* Restricted pages and some PDF viewers only provide the tab URL. */
  }
  if (!draft)
    draft = {
      title: tab.title || '',
      url,
      type: /\.pdf\b/i.test(url) ? 'Paper' : 'Website',
      warning: 'Only basic details were available. Check the title, author and date.',
    };
  if (info?.selectionText) {
    draft.quote = info.selectionText.slice(0, 20000);
    if (info.selectionText.length > 20000)
      draft.warning = 'The selection exceeds 20,000 characters. Only the first 20,000 are shown.';
  }
  return draft;
}
