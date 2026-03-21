// options.js reads DOM at load time, so DOM must exist before require
document.body.innerHTML = `
  <input type="checkbox" id="pageAction" />
  <input type="checkbox" id="retrieveDescription" />
  <input type="number" id="popupWidth" />
  <input type="number" id="popupHeight" />
  <input type="url" id="url" />
  <input type="number" id="rssCount" />
  <input type="number" id="cacheSize" />
  <button id="save-button">Save</button>
`;

const { parseIntDimension, updateUI, storeSettings } = require('../src/options/options');

describe('options', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
        popupWidth: 1024,
        popupHeight: 768,
        url: 'https://shaarli.example.com',
        rssCount: 30,
        cacheSize: 200,
      };

      updateUI(settings);

      expect(document.querySelector('#pageAction').checked).toBe(false);
      expect(document.querySelector('#retrieveDescription').checked).toBe(true);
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
    it('saves form values to storage', () => {
      document.querySelector('#pageAction').checked = false;
      document.querySelector('#retrieveDescription').checked = false;
      document.querySelector('#popupWidth').value = '800';
      document.querySelector('#popupHeight').value = '900';
      document.querySelector('#url').value = 'https://shaarli.example.com';
      document.querySelector('#rssCount').value = '25';
      document.querySelector('#cacheSize').value = '300';

      storeSettings();

      expect(browser.storage.local.set).toHaveBeenCalledWith({
        pageAction: false,
        retrieveDescription: false,
        popupWidth: 800,
        popupHeight: 900,
        url: 'https://shaarli.example.com',
        rssCount: 25,
        cacheSize: 300,
      });
    });

    it('defaults rssCount to 20 for invalid values', () => {
      document.querySelector('#rssCount').value = 'abc';
      document.querySelector('#cacheSize').value = 'abc';
      document.querySelector('#popupWidth').value = '800';
      document.querySelector('#popupHeight').value = '900';

      storeSettings();

      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({ rssCount: 20, cacheSize: 500 }),
      );
    });

    it('enforces minimum dimension of 45', () => {
      document.querySelector('#popupWidth').value = '10';
      document.querySelector('#popupHeight').value = '20';
      document.querySelector('#rssCount').value = '20';
      document.querySelector('#cacheSize').value = '500';

      storeSettings();

      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({ popupWidth: 45, popupHeight: 45 }),
      );
    });
  });
});
