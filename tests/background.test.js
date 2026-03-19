const { openInPopup, shareCurrentTab, showPageAction } = require('../src/background');

describe('background', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('openInPopup', () => {
    it('opens a popup window when browser.windows is available', () => {
      openInPopup('https://example.com', 800, 600);
      expect(browser.windows.create).toHaveBeenCalledWith({
        url: 'https://example.com',
        type: 'popup',
        allowScriptsToClose: true,
        width: 800,
        height: 600,
      });
    });

    it('falls back to tab when browser.windows is not available', () => {
      const origWindows = browser.windows;
      browser.windows = undefined;

      openInPopup('https://example.com', 800, 600);
      expect(browser.tabs.create).toHaveBeenCalledWith({
        active: true,
        url: 'https://example.com',
      });

      browser.windows = origWindows;
    });
  });

  describe('shareCurrentTab', () => {
    const tab = { url: 'https://page.example.com', title: 'Example Page' };
    const settings = {
      url: 'https://shaarli.example.com',
      retrieveDescription: false,
      popupWidth: 800,
      popupHeight: 900,
    };

    it('opens share URL with Shaarli URL', async () => {
      browser.storage.local.get.mockResolvedValue(settings);
      shareCurrentTab(tab);
      await new Promise(process.nextTick);

      const expectedUrl = 'https://shaarli.example.com'
        + `?post=${encodeURIComponent(tab.url)}`
        + '&source=bookmarklet'
        + `&title=${encodeURIComponent(tab.title)}`;
      expect(browser.windows.create).toHaveBeenCalledWith(
        expect.objectContaining({ url: expectedUrl }),
      );
    });

    it('opens options page when no URL is configured', async () => {
      browser.storage.local.get.mockResolvedValue({ ...settings, url: '' });
      shareCurrentTab(tab);
      await new Promise(process.nextTick);

      expect(browser.runtime.openOptionsPage).toHaveBeenCalled();
      expect(browser.windows.create).not.toHaveBeenCalled();
    });

    it('omits title when retrieveDescription is true', async () => {
      browser.storage.local.get.mockResolvedValue({
        ...settings,
        retrieveDescription: true,
      });
      shareCurrentTab(tab);
      await new Promise(process.nextTick);

      expect(browser.windows.create).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.not.stringContaining('&title='),
        }),
      );
    });

    it('uses URL as title when tab title is missing', async () => {
      browser.storage.local.get.mockResolvedValue(settings);
      shareCurrentTab({ url: 'https://page.example.com' });
      await new Promise(process.nextTick);

      expect(browser.windows.create).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining(
            `&title=${encodeURIComponent('https://page.example.com')}`,
          ),
        }),
      );
    });
  });

  describe('showPageAction', () => {
    it('shows page action when setting is enabled', async () => {
      browser.storage.local.get.mockResolvedValue({ pageAction: true });
      showPageAction(42);
      await new Promise(process.nextTick);

      expect(browser.pageAction.show).toHaveBeenCalledWith(42);
    });

    it('hides page action when setting is disabled', async () => {
      browser.storage.local.get.mockResolvedValue({ pageAction: false });
      showPageAction(42);
      await new Promise(process.nextTick);

      expect(browser.pageAction.hide).toHaveBeenCalledWith(42);
    });
  });
});
