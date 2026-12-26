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
      const history = stored[KEY] ?? (await seedHistory());
      await fn(history);
      await chrome.storage.session.set({ [KEY]: history });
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
  const others = (history[windowId] ?? []).filter((id) => id !== tabId);
  history[windowId] = [tabId, ...others].slice(0, MAX_TABS);
}

function forget(history, tabId) {
  for (const windowId of Object.keys(history)) {
    history[windowId] = history[windowId].filter((id) => id !== tabId);
  }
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
    for (const windowId of Object.keys(history)) {
      history[windowId] = history[windowId].map((id) =>
        id === oldId ? newId : id
      );
    }
  });
});

chrome.windows.onRemoved.addListener((windowId) => {
  withHistory((history) => {
    delete history[windowId];
  });
});

// Fires for both the toolbar icon and the keyboard shortcut.
chrome.action.onClicked.addListener((tab) => {
  withHistory(async (history) => {
    remember(history, tab.windowId, tab.id);
    for (const id of history[tab.windowId].slice(1)) {
      try {
        await chrome.tabs.update(id, { active: true });
        return;
      } catch {
        forget(history, id); // Tab no longer exists; try the next one.
      }
    }
  });
});

// Start tracking as soon as the extension loads.
withHistory(() => {});
