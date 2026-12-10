// options.js reads DOM at load time, so DOM must exist before require
document.body.innerHTML = `
  <input type="checkbox" id="pageAction" />
  <input type="checkbox" id="retrieveDescription" />
  <input type="checkbox" id="popupLogin" />
  <input type="checkbox" id="sharePopup" />
  <input type="number" id="popupWidth" />
  <input type="number" id="popupHeight" />
  <input type="url" id="url" />
  <input type="number" id="rssCount" />
  <input type="number" id="cacheSize" />
  <button id="save-button">Save</button>
  <button id="logout-button"></button>
`;

const {
  parseIntDimension, updateUI, storeSettings, showSession, logout, toggleSession, saveMessage,
  requestAccess,
} = require('../src/options/options');

describe('options', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('saveMessage', () => {
    it.each(['', 'http://a.example', 'https://a.example:8080/x/'])('returns Saved for %j', (url) => {
      expect(saveMessage(url)).toBe('Saved');
    });

    it.each(['shaarli.example.com', 'ftp://a.example'])('returns Invalid Shaarli URL for %j', (url) => {
      expect(saveMessage(url)).toBe('Invalid Shaarli URL');
    });
  });

  describe('requestAccess', () => {
    it('asks for the Shaarli host only, without port or path', async () => {
      await requestAccess('http://a.example:8080/x/');

      expect(browser.permissions.request).toHaveBeenCalledWith({ origins: ['*://a.example/*'] });
    });

    it.each(['', 'a.example', 'ftp://a.example'])('requests nothing and resolves true for %j', async (url) => {
      await expect(requestAccess(url)).resolves.toBe(true);

      expect(browser.permissions.request).not.toHaveBeenCalled();
    });

    it('resolves false when access is refused', async () => {
      browser.permissions.request.mockResolvedValueOnce(false);

      await expect(requestAccess('https://a.example')).resolves.toBe(false);
    });
  });

  describe('logout', () => {
    const button = () => document.getElementById('logout-button');

    it.each([
      ['https://shaarli.example.com/', 'Logout'],
      ['https://shaarli.example.com/login', 'Login'],
    ])('reflects the session when /login ends at %s', async (finalUrl, label) => {
      browser.storage.local.get.mockResolvedValue({ url: 'https://shaarli.example.com' });
      global.fetch = jest.fn().mockResolvedValue({ ok: true, url: finalUrl });

      await showSession();

      expect(button().disabled).toBe(false);
      expect(button().textContent).toBe(label);
    });

    it('ends the session and drops the cached links', async () => {
      browser.storage.local.get.mockResolvedValue({ url: 'https://shaarli.example.com/' });
      global.fetch = jest.fn().mockResolvedValue({ ok: true });

      await logout();

      expect(global.fetch).toHaveBeenCalledWith('https://shaarli.example.com/?do=logout', { cache: 'no-store' });
      expect(browser.storage.local.set).toHaveBeenCalledWith({ cachedFeedItems: [] });
      expect(button().textContent).toBe('Login');
    });

    it('opens the login tab when logged out', async () => {
      browser.runtime.getURL = jest.fn((path) => `moz-extension://id/${path}`);
      button().dataset.loggedIn = 'false';

      await toggleSession();

      expect(browser.tabs.create).toHaveBeenCalledWith({ url: 'moz-extension://id/src/menu/menu.html?login' });
    });

    it('logs out when logged in', async () => {
      browser.storage.local.get.mockResolvedValue({ url: 'https://shaarli.example.com' });
      global.fetch = jest.fn().mockResolvedValue({ ok: true });
      button().dataset.loggedIn = 'true';

      await toggleSession();

      expect(global.fetch).toHaveBeenCalledWith('https://shaarli.example.com/?do=logout', { cache: 'no-store' });
    });

    it('keeps the cache and says why when the server fails', async () => {
      browser.storage.local.get.mockResolvedValue({ url: 'https://shaarli.example.com' });
      global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });

      await logout();

      expect(browser.storage.local.set).not.toHaveBeenCalled();
      expect(button().textContent).toBe('Logout failed: HTTP 500');
    });
  });

  describe('showSession without access', () => {
    it('contacts no server and disables the session button', async () => {
      browser.storage.local.get.mockResolvedValue({ url: 'https://shaarli.example.com' });
      browser.permissions.contains.mockResolvedValueOnce(false);
      global.fetch = jest.fn();

      await showSession();

      const button = document.querySelector('#logout-button');
      expect(global.fetch).not.toHaveBeenCalled();
      expect(button.disabled).toBe(true);
      expect(button.textContent).toBe('Login');
    });
  });

  describe('parseIntDimension', () => {
    it('returns parsed integer for valid values', () => {
      expect(parseIntDimension('800')).toBe(800);
      expect(parseIntDimension('100')).toBe(100);
    });

    it('returns 45 for values below minimum', () => {
      expect(parseIntDimension('10')).toBe(45);
      expect(parseIntDimension('0')).toBe(45);
      expect(parseIntDimension('-5')).toBe(45);
    });

    it('returns 45 for NaN values', () => {
      expect(parseIntDimension('abc')).toBe(45);
      expect(parseIntDimension('')).toBe(45);
    });

    it('returns exactly 45 for the boundary value', () => {
      expect(parseIntDimension('45')).toBe(45);
    });

    it('returns 46 for just above minimum', () => {
      expect(parseIntDimension('46')).toBe(46);
    });
  });

  describe('updateUI', () => {
    it('populates form fields from settings', () => {
      const settings = {
        pageAction: false,
        retrieveDescription: true,
        popupLogin: true,
        sharePopup: true,
        popupWidth: 1024,
        popupHeight: 768,
        url: 'https://shaarli.example.com',
        rssCount: 30,
        cacheSize: 200,
      };

      updateUI(settings);

      expect(document.querySelector('#pageAction').checked).toBe(false);
      expect(document.querySelector('#retrieveDescription').checked).toBe(true);
      expect(document.querySelector('#popupLogin').checked).toBe(true);
      expect(document.querySelector('#sharePopup').checked).toBe(true);
      expect(document.querySelector('#popupWidth').value).toBe('1024');
      expect(document.querySelector('#popupHeight').value).toBe('768');
      expect(document.querySelector('#url').value).toBe('https://shaarli.example.com');
      expect(document.querySelector('#rssCount').value).toBe('30');
      expect(document.querySelector('#cacheSize').value).toBe('200');
    });

    it('defaults rssCount to 20 when falsy', () => {
      updateUI({
        pageAction: false,
        retrieveDescription: false,
        popupWidth: 800,
        popupHeight: 900,
        url: '',
        rssCount: 0,
        cacheSize: 0,
      });

      expect(document.querySelector('#rssCount').value).toBe('20');
      expect(document.querySelector('#cacheSize').value).toBe('500');
    });
  });

  describe('storeSettings', () => {
    beforeEach(() => {
      browser.storage.local.get.mockResolvedValue({ url: 'https://shaarli.example.com' });
    });

    it.each([
      ['https://old.example/x/', [{ origins: ['*://old.example/*'] }]],
      ['https://shaarli.example.com/other/', null],
      [undefined, null],
    ])('drops the access to a host no longer used (old URL %s)', async (oldUrl, removed) => {
      browser.storage.local.get.mockResolvedValue({ url: oldUrl });
      document.querySelector('#url').value = 'https://shaarli.example.com';

      await storeSettings();

      if (removed) expect(browser.permissions.remove).toHaveBeenCalledWith(...removed);
      else expect(browser.permissions.remove).not.toHaveBeenCalled();
    });

    it('clears the cached feed when the URL changes', async () => {
      document.querySelector('#url').value = 'https://other.example.com';

      await storeSettings();

      expect(browser.storage.local.get).toHaveBeenCalledWith('url');
      expect(browser.storage.local.set).toHaveBeenCalledWith({ cachedFeedItems: [] });
    });

    it('keeps the cached feed when the URL is unchanged', async () => {
      document.querySelector('#url').value = 'https://shaarli.example.com';

      await storeSettings();

      expect(browser.storage.local.set).not.toHaveBeenCalledWith({ cachedFeedItems: [] });
    });

    it('saves form values to storage', async () => {
      document.querySelector('#pageAction').checked = false;
      document.querySelector('#retrieveDescription').checked = false;
      document.querySelector('#popupLogin').checked = true;
      document.querySelector('#sharePopup').checked = true;
      document.querySelector('#popupWidth').value = '800';
      document.querySelector('#popupHeight').value = '900';
      document.querySelector('#url').value = 'https://shaarli.example.com';
      document.querySelector('#rssCount').value = '25';
      document.querySelector('#cacheSize').value = '300';

      await storeSettings();

      expect(browser.storage.local.set).toHaveBeenCalledWith({
        pageAction: false,
        retrieveDescription: false,
        popupLogin: true,
        sharePopup: true,
        popupWidth: 800,
        popupHeight: 900,
        url: 'https://shaarli.example.com',
        rssCount: 25,
        cacheSize: 300,
      });
    });

    it('defaults rssCount to 20 for invalid values', async () => {
      document.querySelector('#rssCount').value = 'abc';
      document.querySelector('#cacheSize').value = 'abc';
      document.querySelector('#popupWidth').value = '800';
      document.querySelector('#popupHeight').value = '900';

      await storeSettings();

      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({ rssCount: 20, cacheSize: 500 }),
      );
    });

    it('enforces minimum dimension of 45', async () => {
      document.querySelector('#popupWidth').value = '10';
      document.querySelector('#popupHeight').value = '20';
      document.querySelector('#rssCount').value = '20';
      document.querySelector('#cacheSize').value = '500';

      await storeSettings();

      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({ popupWidth: 45, popupHeight: 45 }),
      );
    });
  });
});
