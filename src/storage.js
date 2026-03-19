/*
Default settings. Initialize storage to these values.
*/
const DEFAULT_SETTINGS = {
  showMenu: true,
  retrieveDescription: true,
  pageAction: true,
  popupWidth: 800,
  popupHeight: 900,
  url: '',
  rssCount: 20,
};

/**
 * Generic error logger.
 * @param  {object} err -
 * @return {void}       -
 */
function onError(err) {
  console.error(err);
}

/**
 * On startup, check whether we have stored settings.
 * If we don't, then store the default settings.
 * @param  {object} storedSettings  -
 * @return {void}                   -
 */
function checkStoredSettings(storedSettings) {
  const merged = { ...DEFAULT_SETTINGS, ...storedSettings };
  browser.storage.local.set(merged);
}

if (typeof module !== 'undefined') {
  module.exports = { DEFAULT_SETTINGS, checkStoredSettings, onError };
} else {
  const gettingStoredSettings = browser.storage.local.get();
  gettingStoredSettings.then(checkStoredSettings, onError);
}
