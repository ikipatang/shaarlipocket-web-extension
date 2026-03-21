const { openInPopup, shareCurrentTab, showPageAction } = require('../src/background');

// Capture listener callbacks registered at require time
const onActivatedCallback = browser.tabs.onActivated.addListener.mock.calls[0][0];
const onUpdatedCallback = browser.tabs.onUpdated.addListener.mock.calls[0][0];
const onMessageCallback = browser.runtime.onMessage.addListener.mock.calls[0][0];

describe('background', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('openInPopup', () => {
    it('opens a new tab when browser.tabs is available', () => {
      openInPopup('https://example.com', 800, 600);
      expect(browser.tabs.create).toHaveBeenCalledWith({
        active: true,
        url: 'https://example.com',
      });
    });

    it('falls back to popup window when browser.tabs is not available', () => {
      const origTabs = browser.tabs;
      browser.tabs = undefined;

      openInPopup('https://example.com', 800, 600);
      expect(browser.windows.create).toHaveBeenCalledWith({
        url: 'https://example.com',
        type: 'popup',
        allowScriptsToClose: true,
        width: 800,
        height: 600,
      });

      browser.tabs = origTabs;
    });

    it('does nothing when neither tabs nor windows is available', () => {
      const origTabs = browser.tabs;
      const origWindows = browser.windows;
      browser.tabs = undefined;
      browser.windows = undefined;

      openInPopup('https://example.com', 800, 600);

      browser.tabs = origTabs;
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
      expect(browser.tabs.create).toHaveBeenCalledWith(
        expect.objectContaining({ url: expectedUrl }),
      );
    });

    it('opens options page when no URL is configured', async () => {
      browser.storage.local.get.mockResolvedValue({ ...settings, url: '' });
      shareCurrentTab(tab);
      await new Promise(process.nextTick);

      expect(browser.runtime.openOptionsPage).toHaveBeenCalled();
      expect(browser.tabs.create).not.toHaveBeenCalled();
    });

    it('omits title when retrieveDescription is true', async () => {
      browser.storage.local.get.mockResolvedValue({
        ...settings,
        retrieveDescription: true,
      });
      shareCurrentTab(tab);
      await new Promise(process.nextTick);

      expect(browser.tabs.create).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.not.stringContaining('&title='),
        }),
      );
    });

    it('uses URL as title when tab title is missing', async () => {
      browser.storage.local.get.mockResolvedValue(settings);
      shareCurrentTab({ url: 'https://page.example.com' });
      await new Promise(process.nextTick);

      expect(browser.tabs.create).toHaveBeenCalledWith(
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

  describe('listeners', () => {
    it('onActivated listener calls showPageAction', async () => {
      browser.storage.local.get.mockResolvedValue({ pageAction: true });

      onActivatedCallback({ tabId: 10 });
      await new Promise(process.nextTick);

      expect(browser.pageAction.show).toHaveBeenCalledWith(10);
    });

    it('onUpdated listener calls showPageAction on complete', async () => {
      browser.storage.local.get.mockResolvedValue({ pageAction: true });

      onUpdatedCallback(10, { status: 'complete' });
      await new Promise(process.nextTick);

      expect(browser.pageAction.show).toHaveBeenCalledWith(10);
    });

    it('onUpdated listener ignores non-complete status', async () => {
      onUpdatedCallback(10, { status: 'loading' });
      await new Promise(process.nextTick);

      expect(browser.pageAction.show).not.toHaveBeenCalled();
    });

    it('onMessage opens options page for show.settings action', () => {
      onMessageCallback({ action: 'show.settings' });

      expect(browser.runtime.openOptionsPage).toHaveBeenCalled();
    });

    it('onMessage shares current tab for other actions', async () => {
      const tab = { url: 'https://example.com', title: 'Test' };
      browser.tabs.query.mockResolvedValue([tab]);
      browser.storage.local.get.mockResolvedValue({
        url: 'https://shaarli.example.com',
        retrieveDescription: false,
        popupWidth: 800,
        popupHeight: 900,
      });

      onMessageCallback({ action: 'share.main' });
      await new Promise(process.nextTick);
      await new Promise(process.nextTick);

      expect(browser.tabs.query).toHaveBeenCalledWith({ active: true, currentWindow: true });
      expect(browser.tabs.create).toHaveBeenCalled();
    });
  });
});
