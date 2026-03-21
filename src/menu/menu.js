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
    if (statusEl) statusEl.textContent = 'No bookmarks found';

    return;
  }

  if (statusEl) statusEl.remove();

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

  if (hideControls) {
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
  const statusEl = document.getElementById('feed-status');

  browser.storage.local.get().then((storage) => {
    if (!storage.url) {
      statusEl.textContent = 'Configure your Shaarli URL in settings';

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

    fetch(rssUrl)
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
          statusEl.textContent = `Failed to load feed: ${err.message}`;
        }
      });
  });
}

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
  loadFeed();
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
