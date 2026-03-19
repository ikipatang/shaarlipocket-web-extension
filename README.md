# Shaarlipocket

Firefox web extension (Manifest V2) that shares links to a [Shaarli](https://github.com/shaarli/Shaarli) instance and displays recent bookmarks from its RSS feed.

Inspired by [shaarli-web-extension](https://github.com/ikipatang/shaarli-web-extension).

## Features

- Share the current tab to your Shaarli instance with one click
- Browse your recent Shaarli bookmarks from the popup menu
- Optional alternate Shaarli URL support
- Page action and browser action modes
- Configurable popup dimensions

## Installation

```bash
npm install
```

## Development

```bash
npm start             # Launch Firefox with the extension loaded (web-ext run)
npm run lint          # Run ESLint + web-ext lint
npm run lint:js       # Run ESLint only
npm run lint:fix      # Run ESLint with auto-fix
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
- **Alt Shaarli URL** — optional secondary Shaarli instance
- **Popup dimensions** — width and height of the share window
- **Show menu** — toggle the browser action popup
- **Page action** — show a share button in the address bar
- **Retrieve description** — auto-fill the description field

## License

[GPL-3.0](LICENSE)
