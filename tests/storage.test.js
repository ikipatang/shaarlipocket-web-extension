const { DEFAULT_SETTINGS, checkStoredSettings, onError } = require('../src/storage');

describe('storage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('DEFAULT_SETTINGS', () => {
    it('has expected default values', () => {
      expect(DEFAULT_SETTINGS).toEqual({
        retrieveDescription: true,
        pageAction: true,
        popupWidth: 800,
        popupHeight: 900,
        url: '',
        rssCount: 20,
        cacheSize: 500,
        popupLogin: false,
        sharePopup: false,
      });
    });
  });

  describe('checkStoredSettings', () => {
    it('initializes storage when url is undefined', () => {
      checkStoredSettings({});
      expect(browser.storage.local.set).toHaveBeenCalledWith(DEFAULT_SETTINGS);
    });

    it('preserves existing url when already set', () => {
      checkStoredSettings({ url: 'https://shaarli.example.com' });
      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({ url: 'https://shaarli.example.com' }),
      );
    });

    it('keeps an empty url', () => {
      checkStoredSettings({ url: '' });
      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({ url: '' }),
      );
    });

    it('merges missing defaults on upgrade', () => {
      const oldSettings = { url: 'https://shaarli.example.com', popupWidth: 800, popupHeight: 900 };
      checkStoredSettings(oldSettings);
      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://shaarli.example.com',
          rssCount: 20,
          retrieveDescription: true,
          pageAction: true,
        }),
      );
    });

    it('preserves user values over defaults on upgrade', () => {
      const oldSettings = { ...DEFAULT_SETTINGS, url: 'https://my.shaarli.com', rssCount: 50 };
      checkStoredSettings(oldSettings);
      expect(browser.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://my.shaarli.com',
          rssCount: 50,
        }),
      );
    });
  });

  describe('onError', () => {
    it('logs error to console', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation();
      const error = new Error('test');
      onError(error);
      expect(spy).toHaveBeenCalledWith(error);
      spy.mockRestore();
    });
  });
});
