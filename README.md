# Shaarlipocket

[![CI](https://github.com/ikipatang/shaarlipocket-web-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/ikipatang/shaarlipocket-web-extension/actions/workflows/ci.yml)

Firefox web extension (Manifest V2) that shares links to a [Shaarli](https://github.com/shaarli/Shaarli) instance and displays recent bookmarks from its RSS feed.

This extension is inspired by [in-my-pocket](https://github.com/pabuisson/in-my-pocket/) and is an improvement of [shaarli-web-extension](https://github.com/ikipatang/shaarli-web-extension).

## Features

- Share the current tab to your Shaarli instance with one click
- Browse your recent Shaarli bookmarks from the popup menu
- Search and filter bookmarks by title, tags or date
- Paginated feed with configurable items per page
- Local caching for instant loading
- Page action and browser action modes
- Configurable popup dimensions

## Installation

Requires Firefox 142 or later.

```bash
npm install
```

## Development

```bash
npm start             # Launch Firefox with the extension loaded (web-ext run)
npm run dev           # Development mode with auto-reload
npm run lint          # Run ESLint + web-ext lint
npm test              # Run unit tests (Jest)
npm run build         # Build .zip package in web-ext-artifacts/
```

### Manual testing

1. Open `about:debugging` in Firefox
2. Click "This Firefox"
3. Click "Load Temporary Add-on"
4. Select `manifest.json`

## Configuration

Open the extension preferences to set:

- **Shaarli URL**: your Shaarli instance URL. Saving asks Firefox for access to that host only (see below)
- **Share in a popup window**: share in a popup window of the size set below. When off, sharing opens a tab
- **Width** and **Height**: size of the share popup window
- **Number of items per page**: bookmarks shown per page in the popup
- **Local cache size**: how many bookmarks are kept in the local cache
- **Button in address bar**: show a share button in the address bar
- **Automatically retrieve description**: auto-fill the description field when sharing
- **Log in to Shaarli from the popup**: the key button opens the Shaarli login in a tab (for container extensions). A Logout button sits next to it in the settings

### Permissions and host access

The extension asks for `activeTab` (the tab you share) and `storage` (your settings and cache).

When you click Save with a Shaarli URL, Firefox asks you to allow access to that host only. Without this access the popup shows "Open settings and click Save to allow access". If you refuse, the settings show "Access refused: bookmarks and login will not work".

## Data and privacy

The page address and title are sent only to the Shaarli instance you configure, when you share. Bookmarks are cached locally. No telemetry, nothing is sent to the author.

## License

[GPL-3.0-or-later](LICENSE)
