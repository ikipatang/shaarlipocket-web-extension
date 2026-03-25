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

- **Shaarli URL** — your Shaarli instance URL
- **Popup dimensions** — width and height of the share window
- **RSS count** — number of bookmarks per page
- **Show menu** — toggle the browser action popup
- **Page action** — show a share button in the address bar
- **Retrieve description** — auto-fill the description field

## License

[GPL-3.0](LICENSE)
