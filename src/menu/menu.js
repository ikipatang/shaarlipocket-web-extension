/* global isLoggedIn, originPattern */

// Toolbar buttons
document.getElementById('visit-button').addEventListener('click', () => {
  browser.storage.local.get().then((storage) => {
    if (storage.url) {
      browser.tabs.create({ active: true, url: storage.url });
    } else {
      browser.runtime.sendMessage({ action: 'show.settings' });
    }
    window.close();
  });
});

document.getElementById('settings-button').addEventListener('click', () => {
  browser.runtime.sendMessage({ action: 'show.settings' });
  window.close();
});

document.getElementById('shaarli-button').addEventListener('click', () => {
  browser.runtime.sendMessage({ action: 'share.main' });
  window.close();
});

// Only the tab opened by the key button carries ?login
const inLoginTab = () => window.location.search === '?login';

// Pagination state
let maxCachedItems = 500;
let itemsPerPage = 20;
let currentPage = 0;
let allItems = [];

/**
 * Parse RSS XML and return an array of items
 * @param  {string} xml -
 * @return {Array}      -
 */
function parseRss(xml) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  if (doc.querySelector('parsererror') || !doc.querySelector('rss')) throw new Error('not an RSS feed');
  const items = doc.querySelectorAll('item');
  const results = [];
  items.forEach((item) => {
    const title = item.querySelector('title')?.textContent || 'Untitled';
    const link = item.querySelector('link')?.textContent || '#';
    const pubDate = item.querySelector('pubDate')?.textContent || '';
    const categories = item.querySelectorAll('category');
    const tags = [];
    categories.forEach((cat) => tags.push(cat.textContent));
    results.push({
      title, link, pubDate, tags,
    });
  });

  return results;
}

/**
 * Format a date string for display
 * @param  {string} dateStr -
 * @return {string}         -
 */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Show a message in the feed status line, visible even after items were shown
 * @param  {string} text -
 * @return {void}        -
 */
function setStatus(text) {
  const statusEl = document.getElementById('feed-status');
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.classList.remove('hidden');
}

/**
 * Render feed items into the feed list
 * @param  {Array} items -
 * @return {void}        -
 */
function renderFeed(items) {
  const feedList = document.getElementById('feed-list');
  const statusEl = document.getElementById('feed-status');

  // Clear existing items on re-render
  feedList.querySelectorAll('.feed-item').forEach((feedItem) => feedItem.remove());

  if (items.length === 0) {
    setStatus('No bookmarks found');

    return;
  }

  if (statusEl) statusEl.classList.add('hidden');

  items.forEach((item) => {
    const feedItem = document.createElement('a');
    feedItem.className = 'feed-item';
    feedItem.href = item.link;
    feedItem.target = '_blank';
    feedItem.rel = 'noopener';

    const titleEl = document.createElement('div');
    titleEl.className = 'feed-item-title';
    titleEl.textContent = item.title;
    feedItem.appendChild(titleEl);

    if (item.pubDate || item.tags.length > 0) {
      const metaEl = document.createElement('div');
      metaEl.className = 'feed-item-meta';

      if (item.pubDate) {
        const dateEl = document.createElement('div');
        dateEl.className = 'feed-item-date';
        dateEl.textContent = formatDate(item.pubDate);
        metaEl.appendChild(dateEl);
      }

      if (item.tags.length > 0) {
        const tagsEl = document.createElement('div');
        tagsEl.className = 'feed-item-tags';
        item.tags.forEach((tag) => {
          const tagSpan = document.createElement('span');
          tagSpan.textContent = tag;
          tagsEl.appendChild(tagSpan);
        });
        metaEl.appendChild(tagsEl);
      }

      feedItem.appendChild(metaEl);
    }

    feedList.appendChild(feedItem);
  });
}

/**
 * Render the current page of items
 * @return {void}
 */
function renderPage() {
  const start = currentPage * itemsPerPage;
  const pageItems = allItems.slice(start, start + itemsPerPage);
  renderFeed(pageItems);
}

/**
 * Update pagination controls visibility and state
 * @param  {boolean} hideControls - hide pagination (e.g. during search)
 * @return {void}
 */
function updatePagination(hideControls) {
  const paginationEl = document.getElementById('pagination');
  if (!paginationEl) return;

  // A late feed response must not show the pagination over the login view
  if (hideControls || document.getElementById('feed-list').classList.contains('hidden')) {
    paginationEl.classList.add('hidden');

    return;
  }

  const totalPages = Math.ceil(allItems.length / itemsPerPage);
  if (totalPages <= 1) {
    paginationEl.classList.add('hidden');

    return;
  }

  paginationEl.classList.remove('hidden');
  document.getElementById('page-info').textContent = `${currentPage + 1} / ${totalPages}`;
  document.getElementById('prev-btn').disabled = currentPage === 0;
  document.getElementById('next-btn').disabled = currentPage >= totalPages - 1;
}

// Search filter
document.getElementById('search-input').addEventListener('input', (event) => {
  const query = event.target.value.toLowerCase();
  if (query) {
    const filtered = allItems.filter((item) => {
      const text = (`${item.title} ${item.tags.join(' ')} ${item.pubDate}`).toLowerCase();

      return text.includes(query);
    });
    renderFeed(filtered);
    updatePagination(true);
  } else {
    currentPage = 0;
    renderPage();
    updatePagination(false);
  }
});

/**
 * Set all items, render first page, update pagination
 * @param  {Array} items -
 * @return {void}
 */
function setItems(items) {
  allItems = items;
  currentPage = 0;
  renderPage();
  updatePagination(false);
}

/**
 * Fetch RSS feed from Shaarli, render it, and cache locally (max 100 items)
 * @return {void}
 */
function loadFeed() {
  browser.storage.local.get().then(async (storage) => {
    // Without access to the Shaarli host, the popup sends it no request
    const pattern = storage.url && originPattern(storage.url);
    const allowed = !pattern || await browser.permissions.contains({ origins: [pattern] });
    // The key only shows when there is no session (or the server cannot tell)
    const loginButton = document.getElementById('login-button');
    if (storage.popupLogin && storage.url && allowed) {
      isLoggedIn(storage.url)
        .then((loggedIn) => loginButton.classList.toggle('hidden', loggedIn))
        .catch(() => loginButton.classList.remove('hidden'));
    } else {
      // The login tab keeps its key: it is the only way back to the login view
      loginButton.classList.toggle('hidden', !inLoginTab());
    }

    if (!storage.url) {
      setStatus('Configure your Shaarli URL in settings');

      return;
    }

    if (!allowed) {
      setStatus('Open settings and click Save to allow access');

      return;
    }

    itemsPerPage = storage.rssCount || 20;
    maxCachedItems = storage.cacheSize || 500;

    // Render cached items immediately
    if (storage.cachedFeedItems && storage.cachedFeedItems.length > 0) {
      setItems(storage.cachedFeedItems);
    }

    // Fetch latest bookmarks in background
    const rssUrl = `${storage.url.replace(/\/$/, '')}/?do=rss&nb=${maxCachedItems}`;

    fetch(rssUrl, { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        return response.text();
      })
      .then((xml) => {
        const items = parseRss(xml).slice(0, maxCachedItems);
        browser.storage.local.set({ cachedFeedItems: items });
        setItems(items);
      })
      .catch((err) => {
        if (!storage.cachedFeedItems || storage.cachedFeedItems.length === 0) {
          setStatus(`Failed to load feed: ${err.message}`);
        }
      });
  });
}

// Login view, in its own tab: opened outside any container, so the popup sees the Shaarli cookie
document.getElementById('login-button').addEventListener('click', () => {
  // Password managers take the focus, which closes the popup: log in from a tab
  if (!inLoginTab()) {
    browser.tabs.create({ url: browser.runtime.getURL('src/menu/menu.html?login') });
    window.close();

    return;
  }

  const frame = document.getElementById('login-frame');
  const opening = frame.classList.contains('hidden');
  frame.classList.toggle('hidden', !opening);
  document.getElementById('login-button').title = opening ? 'Back to bookmarks' : 'Log in to Shaarli';
  document.getElementById('feed-list').classList.toggle('hidden', opening);
  if (opening) {
    document.getElementById('pagination').classList.add('hidden');
    browser.storage.local.get().then((storage) => {
      // A second click may have closed the view in the meantime
      if (!frame.classList.contains('hidden')) frame.src = `${storage.url.replace(/\/$/, '')}/?do=login`;
    });
  } else {
    frame.removeAttribute('src');
    document.getElementById('search-input').value = '';
    loadFeed(); // restores the list and pagination through setItems
  }
});

// Pagination buttons
document.getElementById('prev-btn').addEventListener('click', () => {
  if (currentPage > 0) {
    currentPage -= 1;
    renderPage();
    updatePagination(false);
  }
});

document.getElementById('next-btn').addEventListener('click', () => {
  const totalPages = Math.ceil(allItems.length / itemsPerPage);
  if (currentPage < totalPages - 1) {
    currentPage += 1;
    renderPage();
    updatePagination(false);
  }
});

// Init
/* istanbul ignore next */
document.addEventListener('DOMContentLoaded', () => {
  if (!inLoginTab()) {
    loadFeed();

    return;
  }

  // No loadFeed here: the list is behind the login view, and closing the view loads it
  document.body.classList.add('login-tab');
  document.getElementById('shaarli-button').classList.add('hidden'); // would share this tab
  document.getElementById('login-button').classList.remove('hidden');
  document.getElementById('login-button').click();
});

if (typeof module !== 'undefined') {
  module.exports = {
    parseRss,
    formatDate,
    renderFeed,
    renderPage,
    updatePagination,
    setItems,
    loadFeed,
    get maxCachedItems() { return maxCachedItems; },
    set maxCachedItems(val) { maxCachedItems = val; },
    get itemsPerPage() { return itemsPerPage; },
    set itemsPerPage(val) { itemsPerPage = val; },
  };
}
