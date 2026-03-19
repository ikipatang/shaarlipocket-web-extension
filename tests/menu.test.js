// menu.js attaches event listeners at load time, so DOM must exist before require
document.body.innerHTML = `
  <button id="visit-button"></button>
  <input type="text" id="search-input">
  <button id="settings-button"></button>
  <button id="shaarli-button"></button>
  <div id="feed-list"></div>
  <div id="feed-status">Loading...</div>
  <div id="pagination" class="hidden">
    <button id="prev-btn" disabled></button>
    <span id="page-info">1 / 1</span>
    <button id="next-btn" disabled></button>
  </div>
`;

const menu = require('../src/menu/menu');

const {
  parseRss,
  formatDate,
  renderFeed,
  updatePagination,
  setItems,
  MAX_CACHED_ITEMS,
} = menu;

function makeItems(count) {
  return Array.from({ length: count }, (_, idx) => ({
    title: `Post ${idx + 1}`,
    link: `https://example.com/${idx + 1}`,
    pubDate: '',
    tags: [],
  }));
}

describe('menu', () => {
  describe('parseRss', () => {
    it('parses valid RSS with multiple items', () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
        <rss version="2.0">
          <channel>
            <item>
              <title>First Post</title>
              <link>https://example.com/1</link>
              <pubDate>Mon, 10 Feb 2025 12:00:00 +0000</pubDate>
              <category>tag1</category>
              <category>tag2</category>
            </item>
            <item>
              <title>Second Post</title>
              <link>https://example.com/2</link>
              <pubDate>Tue, 11 Feb 2025 14:00:00 +0000</pubDate>
            </item>
          </channel>
        </rss>`;

      const items = parseRss(xml);
      expect(items).toHaveLength(2);

      expect(items[0]).toEqual({
        title: 'First Post',
        link: 'https://example.com/1',
        pubDate: 'Mon, 10 Feb 2025 12:00:00 +0000',
        tags: ['tag1', 'tag2'],
      });

      expect(items[1]).toEqual({
        title: 'Second Post',
        link: 'https://example.com/2',
        pubDate: 'Tue, 11 Feb 2025 14:00:00 +0000',
        tags: [],
      });
    });

    it('returns empty array for RSS with no items', () => {
      const xml = `<?xml version="1.0"?>
        <rss version="2.0"><channel></channel></rss>`;
      expect(parseRss(xml)).toEqual([]);
    });

    it('defaults title to "Untitled" and link to "#" when missing', () => {
      const xml = `<?xml version="1.0"?>
        <rss version="2.0"><channel>
          <item></item>
        </channel></rss>`;

      const items = parseRss(xml);
      expect(items[0].title).toBe('Untitled');
      expect(items[0].link).toBe('#');
    });
  });

  describe('formatDate', () => {
    it('returns empty string for falsy input', () => {
      expect(formatDate('')).toBe('');
      expect(formatDate(null)).toBe('');
      expect(formatDate(undefined)).toBe('');
    });

    it('formats a valid date string', () => {
      const result = formatDate('Mon, 10 Feb 2025 12:00:00 +0000');
      expect(result).toContain('2025');
      expect(result).toContain('Feb');
      expect(result).toContain('10');
    });

    it('returns original string for invalid date', () => {
      expect(formatDate('not-a-date')).toBe('not-a-date');
    });
  });

  describe('constants', () => {
    it('has default itemsPerPage of 20', () => {
      expect(menu.itemsPerPage).toBe(20);
    });

    it('has MAX_CACHED_ITEMS of 500', () => {
      expect(MAX_CACHED_ITEMS).toBe(500);
    });
  });

  describe('renderFeed', () => {
    beforeEach(() => {
      document.getElementById('feed-list').innerHTML = '';
      const status = document.createElement('div');
      status.id = 'feed-status';
      status.textContent = 'Loading...';
      document.getElementById('feed-list').appendChild(status);
    });

    it('shows "No bookmarks found" when items is empty', () => {
      renderFeed([]);
      expect(document.getElementById('feed-status').textContent).toBe('No bookmarks found');
      expect(document.querySelectorAll('.feed-item')).toHaveLength(0);
    });

    it('renders feed items correctly', () => {
      const items = [
        {
          title: 'Test Post',
          link: 'https://example.com',
          pubDate: 'Mon, 10 Feb 2025 12:00:00 +0000',
          tags: ['js', 'web'],
        },
      ];

      renderFeed(items);

      const feedItems = document.querySelectorAll('.feed-item');
      expect(feedItems).toHaveLength(1);

      const el = feedItems[0];
      expect(el.tagName).toBe('A');
      expect(el.href).toBe('https://example.com/');
      expect(el.target).toBe('_blank');
      expect(el.rel).toBe('noopener');
      expect(el.querySelector('.feed-item-title').textContent).toBe('Test Post');
      expect(el.querySelector('.feed-item-meta')).not.toBeNull();
      expect(el.querySelector('.feed-item-date')).not.toBeNull();
      const tagSpans = el.querySelectorAll('.feed-item-tags span');
      expect(tagSpans).toHaveLength(2);
      expect(tagSpans[0].textContent).toBe('js');
      expect(tagSpans[1].textContent).toBe('web');
    });

    it('omits meta element when no pubDate and no tags', () => {
      renderFeed(
        [
          {
            title: 'No Meta', link: '#', pubDate: '', tags: [],
          },
        ],
      );
      const el = document.querySelector('.feed-item');
      expect(el.querySelector('.feed-item-meta')).toBeNull();
    });

    it('omits date element when pubDate is empty', () => {
      renderFeed(
        [
          {
            title: 'No Date', link: '#', pubDate: '', tags: ['tag1'],
          },
        ],
      );
      const el = document.querySelector('.feed-item');
      expect(el.querySelector('.feed-item-meta')).not.toBeNull();
      expect(el.querySelector('.feed-item-date')).toBeNull();
    });

    it('omits tags element when tags array is empty', () => {
      renderFeed(
        [
          {
            title: 'No Tags', link: '#', pubDate: 'Mon, 10 Feb 2025 12:00:00 +0000', tags: [],
          },
        ],
      );
      const el = document.querySelector('.feed-item');
      expect(el.querySelector('.feed-item-meta')).not.toBeNull();
      expect(el.querySelector('.feed-item-tags')).toBeNull();
    });

    it('removes status element after rendering items', () => {
      renderFeed(
        [
          {
            title: 'Post', link: '#', pubDate: '', tags: [],
          },
        ],
      );
      expect(document.getElementById('feed-status')).toBeNull();
    });

    it('clears previous items on re-render', () => {
      renderFeed(
        [
          {
            title: 'First', link: '#', pubDate: '', tags: [],
          },
        ],
      );

      renderFeed(
        [
          {
            title: 'Second', link: '#', pubDate: '', tags: [],
          },
          {
            title: 'Third', link: '#', pubDate: '', tags: [],
          },
        ],
      );
      const feedItems = document.querySelectorAll('.feed-item');
      expect(feedItems).toHaveLength(2);
      expect(feedItems[0].querySelector('.feed-item-title').textContent).toBe('Second');
    });
  });

  describe('pagination', () => {
    beforeEach(() => {
      menu.itemsPerPage = 20;
      document.getElementById('feed-list').innerHTML = '';
      const status = document.createElement('div');
      status.id = 'feed-status';
      document.getElementById('feed-list').appendChild(status);
      document.getElementById('pagination').classList.add('hidden');
    });

    it('hides pagination when items fit on one page', () => {
      setItems(makeItems(10));
      expect(document.getElementById('pagination').classList.contains('hidden')).toBe(true);
    });

    it('shows pagination when items exceed one page', () => {
      setItems(makeItems(25));
      expect(document.getElementById('pagination').classList.contains('hidden')).toBe(false);
      expect(document.getElementById('page-info').textContent).toBe('1 / 2');
    });

    it('renders only itemsPerPage items per page', () => {
      setItems(makeItems(30));
      const feedItems = document.querySelectorAll('.feed-item');
      expect(feedItems).toHaveLength(20);
      expect(feedItems[0].querySelector('.feed-item-title').textContent).toBe('Post 1');
    });

    it('paginates based on rssCount setting', () => {
      menu.itemsPerPage = 5;
      setItems(makeItems(12));

      const feedItems = document.querySelectorAll('.feed-item');
      expect(feedItems).toHaveLength(5);
      expect(document.getElementById('page-info').textContent).toBe('1 / 3');
    });

    it('disables prev button on first page', () => {
      setItems(makeItems(25));
      expect(document.getElementById('prev-btn').disabled).toBe(true);
      expect(document.getElementById('next-btn').disabled).toBe(false);
    });

    it('disables next button on last page', () => {
      setItems(makeItems(25));
      document.getElementById('next-btn').click();
      expect(document.getElementById('prev-btn').disabled).toBe(false);
      expect(document.getElementById('next-btn').disabled).toBe(true);
      expect(document.getElementById('page-info').textContent).toBe('2 / 2');
    });

    it('renders correct items on second page', () => {
      menu.itemsPerPage = 5;
      setItems(makeItems(12));
      document.getElementById('next-btn').click();
      const feedItems = document.querySelectorAll('.feed-item');
      expect(feedItems).toHaveLength(5);
      expect(feedItems[0].querySelector('.feed-item-title').textContent).toBe('Post 6');
    });

    it('resets to first page on setItems', () => {
      setItems(makeItems(50));
      document.getElementById('next-btn').click();
      expect(document.getElementById('page-info').textContent).toBe('2 / 3');

      setItems(makeItems(30));
      expect(document.getElementById('page-info').textContent).toBe('1 / 2');
    });

    it('hides pagination during search', () => {
      setItems(makeItems(25));
      expect(document.getElementById('pagination').classList.contains('hidden')).toBe(false);
      updatePagination(true);
      expect(document.getElementById('pagination').classList.contains('hidden')).toBe(true);
    });
  });
});
