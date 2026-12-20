importScripts('capture.js');
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    for (const [id, title, context] of [
      ['quote', 'Save quotation to ResearchFlow', 'selection'],
      ['page', 'Save page to ResearchFlow', 'page'],
    ])
      chrome.contextMenus.create({
        id,
        title,
        contexts: [context],
        documentUrlPatterns: ['https://*/*', 'http://*/*'],
      });
  });
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!['quote', 'page'].includes(info.menuItemId)) return;
  const draft = await captureTab(tab, info);
  const key = 'draft-' + crypto.randomUUID();
  const old = await chrome.storage.session.get(null);
  await chrome.storage.session.remove(
    Object.keys(old).filter((k) => k.startsWith('draft-') && old[k].expires < Date.now()),
  );
  await chrome.storage.session.set({ [key]: { draft, expires: Date.now() + 600000 } });
  await chrome.tabs.create({ url: chrome.runtime.getURL('index.html?review=' + key) });
});

// Open only predefined screens. Never accept a URL or return stored data.
chrome.runtime.onMessage.addListener((message, sender) => {
  if (
    sender.id !== chrome.runtime.id ||
    !sender.tab ||
    sender.frameId !== 0 ||
    !sender.url ||
    new URL(sender.url).origin !== new URL(chrome.runtime.getManifest().homepage_url).origin
  )
    return;
  if (
    message?.type !== 'navigate' ||
    !['library', 'add', 'bib', 'brain', 'project', 'import'].includes(message.action)
  )
    return;
  chrome.tabs.create({ url: chrome.runtime.getURL('index.html?open=' + message.action) });
});
