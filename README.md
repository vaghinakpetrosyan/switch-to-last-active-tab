# LastActive - Switch to Last Active Tab

A small Microsoft Edge extension that jumps between your current tab and the
last one you used, like the "Last/Recall" button on a TV remote.

## Features

- Switch with **Ctrl+Shift+Z** (Control+Shift+Z on Mac) or the toolbar icon,
  and repeat to switch back
- Tracks tabs separately in each window
- If your last tab was closed, goes to the one you used before it
- No ads, tracking or data collection

## Install from source

1. Download or clone this repository.
2. Open `edge://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.

## Change the shortcut

Go to `edge://extensions/shortcuts`.

On Windows and Linux, Ctrl+Shift+Z is also Redo in many apps. If you use it
for that, choose a different shortcut here. If the shortcut does nothing,
another extension may already be using it.

## Permissions and privacy

The only permission is `storage`. It holds numeric tab and window IDs for the
current browser session. The extension can't read your pages, web addresses or
browsing history, and it sends no data anywhere.

## How it works

`background.js` is a Manifest V3 service worker that keeps a
most-recently-used list of up to 50 tab IDs per window. The list is stored in
`chrome.storage.session`, so it survives service worker restarts and clears
when the browser closes.

## Limitations

- Switches within the current window only
- History starts fresh each time the browser starts

## Development

| File | Purpose |
|---|---|
| `manifest.json` | Name, permission, shortcut and toolbar button |
| `background.js` | Tab tracking and switching |
| `icons/` | Extension icons |
| `store/` | Store listing text and logo (not included in the zip) |
| `build.bat` | Creates the store zip in `dist/` |

After changing the code, click **Reload** on the extension's card in
`edge://extensions`. If you change the default shortcut, remove the extension
and load it again.

### Manual test checklist

- [ ] Ctrl+Shift+Z and the toolbar icon both switch back and forth
- [ ] Pressing Ctrl+Shift+Z rapidly works
- [ ] Shortcut behavior in text boxes and Google Docs is acceptable (Redo)
- [ ] Each window keeps its own history
- [ ] Works after dragging a tab to another window
- [ ] Works after closing the last active tab
- [ ] Works after several idle minutes

### Package for the store

Zip `manifest.json`, `background.js` and `icons/` with `manifest.json` at the
top level of the zip. Increase `version` in `manifest.json` for every update.
