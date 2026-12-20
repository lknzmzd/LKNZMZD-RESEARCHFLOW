// Isolated-world navigation on one build-time origin. No library reads or external messaging.
(() => {
  const manifest = chrome.runtime.getManifest();
  if (self !== top || location.origin !== new URL(manifest.homepage_url).origin) return;
  const actions = new Set(['library', 'add', 'bib', 'brain', 'project', 'import']);
  document.documentElement.dataset.researchflow = manifest.version;
  for (const el of document.querySelectorAll('[data-rf-mode]')) el.textContent = 'Chrome extension';
  document.addEventListener(
    'click',
    (event) => {
      if (
        !event.isTrusted ||
        event.button !== 0 ||
        event.altKey ||
        event.shiftKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      const link = event.target.closest('a[data-rf-launch]');
      const action = link?.dataset.rfLaunch;
      if (!actions.has(action)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      chrome.runtime.sendMessage({ type: 'navigate', action });
    },
    true,
  );
})();
