/**
 * Open the given url in a popup
 * @param  {string} url     -
 * @param  {number} width   -
 * @param  {number} height  -
 * @return {void}           -
 */
function openInPopup(url, width, height) {
  if (browser.tabs) {
    browser.tabs.create({
      active: true,
      url,
    });
  } else if (browser.windows) {
    browser.windows.create({
      url,
      type: 'popup',
      allowScriptsToClose: true,
      width,
      height,
    });
  }
}

/**
 * Share Current Tab
 * @param  {object}  tab
 * @return {void}       -
 */
function shareCurrentTab(tab) {
  const url = tab.url;
  const title = tab.title || url;
  browser.storage.local.get().then((storage) => {
    if (!storage.url) {
      browser.runtime.openOptionsPage();

      return;
    }
    let shareUrl = `${storage.url}?post=${encodeURIComponent(url)}&source=bookmarklet`;
    if (!storage.retrieveDescription) {
      shareUrl += `&title=${encodeURIComponent(title)}`;
    }
    openInPopup(shareUrl, storage.popupWidth, storage.popupHeight);
  });
}

/**
 * Show Page Action on current page if activated
 * @param  {number} tabId
 */
function showPageAction(tabId) {
  browser.storage.local.get().then((storage) => {
    if (storage.pageAction) {
      browser.pageAction.show(tabId);
    } else {
      browser.pageAction.hide(tabId);
    }
  });
}

/*
Initialize
 */
browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
  showPageAction(tabs[0].id);
});

/*
Listeners
 */
browser.tabs.onActivated.addListener((activeInfo) => {
  showPageAction(activeInfo.tabId);
});

browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'complete') {
    showPageAction(tabId);
  }
});

browser.pageAction.onClicked.addListener(shareCurrentTab);

browser.runtime.onMessage.addListener((message) => {
  if (message.action === 'show.settings') {
    browser.runtime.openOptionsPage();

    return;
  }

  browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    shareCurrentTab(tabs[0]);
  });
});

/* istanbul ignore else */
if (typeof module !== 'undefined') {
  module.exports = { openInPopup, shareCurrentTab, showPageAction };
}
