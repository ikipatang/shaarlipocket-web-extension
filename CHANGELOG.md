## 1.0.1 (2026-12-10)

First version listed on addons.mozilla.org. No change in the extension itself.

## 1.0.0 (2026-12-10)

### Features

* **options:** add configurable local cache size setting ([28b9279](https://github.com/ikipatang/shaarlipocket-web-extension/commit/28b92799eac4d8d42009d2ea4f0114df57a34f4f))
* share, search, filter and visit shaarli ([5448391](https://github.com/ikipatang/shaarlipocket-web-extension/commit/5448391f39c81a8b4373bf18c1c9df057eb61732))
* **options:** share in a popup window is a setting, off by default (opens a tab)
* **options:** ask for access to the Shaarli host only, when saving the URL
* **options:** confirm the save and flag an invalid Shaarli URL
* **options:** changing the Shaarli URL empties the cached bookmarks

### Bug Fixes

* **share:** share only on request and ignore a missing active tab
* **menu:** keep "No bookmarks found" after the first render
* **menu:** a response that is not an RSS feed is an error and does not replace the cache
* **a11y:** label the search field and pagination buttons, darker grey for dates and status
* **manifest:** request activeTab instead of tabs, declare browsing activity, require Firefox 142
* **license:** GPL-3.0-or-later
