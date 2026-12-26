// Keeps a most-recently-used list of tab IDs for each window.
// Session storage survives service worker shutdowns and
// clears when the browser closes.
const KEY = "history";
const MAX_TABS = 50;

// Run updates one at a time so quick tab changes don't overwrite each other.
let queue = Promise.resolve();

function withHistory(fn) {
  queue = queue
    .then(async () => {
      const stored = await chrome.storage.session.get(KEY);
      const savedHistory = stored[KEY];
      const history = savedHistory ?? (await seedHistory());
      const changed = await fn?.(history);
      if (savedHistory == null || changed) {
        await chrome.storage.session.set({ [KEY]: history });
      }
    })
    .catch(console.error);
}

async function seedHistory() {
  const history = {};
  for (const tab of await chrome.tabs.query({ active: true })) {
    history[tab.windowId] = [tab.id];
  }
  return history;
}

function remember(history, windowId, tabId) {
  const tabs = history[windowId] ?? [];
  const others = tabs.filter((id) => id !== tabId);
  const next = [tabId, ...others].slice(0, MAX_TABS);
  if (next.length === tabs.length && next.every((id, index) => id === tabs[index])) {
    return false;
  }
  history[windowId] = next;
  return true;
}

function forget(history, tabId) {
  let changed = false;
  for (const windowId of Object.keys(history)) {
    const tabs = history[windowId];
    const remaining = tabs.filter((id) => id !== tabId);
    if (remaining.length !== tabs.length) {
      history[windowId] = remaining;
      changed = true;
    }
  }
  return changed;
}

chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
  withHistory((history) => remember(history, windowId, tabId));
});

chrome.tabs.onRemoved.addListener((tabId) => {
  withHistory((history) => forget(history, tabId));
});

// A tab was dragged out of its window.
chrome.tabs.onDetached.addListener((tabId) => {
  withHistory((history) => forget(history, tabId));
});

chrome.tabs.onReplaced.addListener((newId, oldId) => {
  withHistory((history) => {
    if (newId === oldId) return false;
    let changed = false;
    for (const windowId of Object.keys(history)) {
      const tabs = history[windowId];
      if (tabs.includes(oldId)) {
        history[windowId] = tabs.map((id) => (id === oldId ? newId : id));
        changed = true;
      }
    }
    return changed;
  });
});

chrome.windows.onRemoved.addListener((windowId) => {
  withHistory((history) => {
    if (!(windowId in history)) return false;
    delete history[windowId];
    return true;
  });
});

// Fires for both the toolbar icon and the keyboard shortcut.
chrome.action.onClicked.addListener(({ windowId }) => {
  withHistory(async (history) => {
    const [activeTab] = await chrome.tabs.query({ active: true, windowId });
    if (activeTab?.id == null) return false;

    let changed = remember(history, windowId, activeTab.id);
    for (const id of history[windowId].slice(1)) {
      try {
        await chrome.tabs.update(id, { active: true });
        break;
      } catch {
        changed = forget(history, id) || changed;
      }
    }
    return changed;
  });
});

// Start tracking as soon as the extension loads.
withHistory();
