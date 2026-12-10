/* global isLoggedIn, originPattern */

/**
 * ParseInt with minimum dimension of 45px
 * @param  {string} dimension -
 * @return {int}              -
 */
function parseIntDimension(dimension) {
  const minDimension = 45;
  let parsedDimension = parseInt(dimension, 10);
  if (Number.isNaN(parsedDimension) || parsedDimension < minDimension) {
    parsedDimension = minDimension;
  }

  return parsedDimension;
}

/**
 * Update the options UI with the settings values retrieved from storage,
 * or the default settings if the stored settings are empty.
 * @param  {object} restoredSettings  -
 * @return {void}                     -
 */
function updateUI(restoredSettings) {
  const pageAction = document.querySelector('#pageAction');
  const retrieveDescription = document.querySelector('#retrieveDescription');
  const popupLogin = document.querySelector('#popupLogin');
  const sharePopup = document.querySelector('#sharePopup');
  const popupWidth = document.querySelector('#popupWidth');
  const popupHeight = document.querySelector('#popupHeight');
  const url = document.querySelector('#url');
  const rssCount = document.querySelector('#rssCount');
  const cacheSize = document.querySelector('#cacheSize');

  pageAction.checked = restoredSettings.pageAction;
  retrieveDescription.checked = restoredSettings.retrieveDescription;
  popupLogin.checked = restoredSettings.popupLogin;
  sharePopup.checked = restoredSettings.sharePopup;
  popupWidth.value = restoredSettings.popupWidth;
  popupHeight.value = restoredSettings.popupHeight;
  url.value = restoredSettings.url;
  rssCount.value = restoredSettings.rssCount || 20;
  cacheSize.value = restoredSettings.cacheSize || 500;
}

/**
 * Store options UI using browser.storage.local. A changed URL drops the cached feed.
 * @return {Promise<void>} -
 */
function storeSettings() {
  const pageAction = document.querySelector('#pageAction');
  const retrieveDescription = document.querySelector('#retrieveDescription');
  const popupLogin = document.querySelector('#popupLogin');
  const sharePopup = document.querySelector('#sharePopup');
  const popupWidth = document.querySelector('#popupWidth');
  const popupHeight = document.querySelector('#popupHeight');
  const url = document.querySelector('#url');
  const rssCount = document.querySelector('#rssCount');
  const cacheSize = document.querySelector('#cacheSize');

  const rssCountVal = parseInt(rssCount.value, 10);
  const cacheSizeVal = parseInt(cacheSize.value, 10);

  const settings = {
    pageAction: pageAction.checked,
    retrieveDescription: retrieveDescription.checked,
    popupLogin: popupLogin.checked,
    sharePopup: sharePopup.checked,
    popupWidth: parseIntDimension(popupWidth.value),
    popupHeight: parseIntDimension(popupHeight.value),
    url: url.value,
    rssCount: Number.isNaN(rssCountVal) || rssCountVal < 1 ? 20 : rssCountVal,
    cacheSize: Number.isNaN(cacheSizeVal) || cacheSizeVal < 1 ? 500 : cacheSizeVal,
  };

  // Read the old URL before the new one overwrites it
  const newPattern = originPattern(settings.url);

  return browser.storage.local.get('url').then((stored) => {
    const urlChanged = stored.url !== settings.url;

    return browser.storage.local.set(settings)
      .then(() => urlChanged && browser.storage.local.set({ cachedFeedItems: [] }))
      .then(() => {
        const oldPattern = originPattern(stored.url);

        // Keep no access to a host that is no longer used
        return oldPattern && oldPattern !== newPattern
          && browser.permissions.remove({ origins: [oldPattern] });
      })
      .then(() => updateUI(settings));
  });
}

/**
 * Message shown after Save: the URL must be empty or an http(s) address
 * @param  {string} url -
 * @return {string}     -
 */
function saveMessage(url) {
  return !url || originPattern(url) ? 'Saved' : 'Invalid Shaarli URL';
}

/**
 * Ask the browser for access to the Shaarli host; resolves false only on refusal
 * @param  {string}           url -
 * @return {Promise<boolean>}     -
 */
function requestAccess(url) {
  const pattern = originPattern(url);
  if (!pattern) return Promise.resolve(true);

  return browser.permissions.request({ origins: [pattern] });
}

/**
 * Turn the session button into a login or a logout button
 * @param  {boolean} loggedIn -
 * @return {void}
 */
function setSessionButton(loggedIn) {
  const button = document.querySelector('#logout-button');
  button.dataset.loggedIn = loggedIn;
  button.textContent = loggedIn ? 'Logout' : 'Login';
}

/**
 * Make the session button reflect the session
 * @return {Promise<void>}
 */
function showSession() {
  const button = document.querySelector('#logout-button');

  return browser.storage.local.get().then(async (storage) => {
    const pattern = originPattern(storage.url);
    // Without access to the Shaarli host, send it no request
    const allowed = !pattern || await browser.permissions.contains({ origins: [pattern] });
    button.disabled = !storage.url || !allowed;
    if (button.disabled) return setSessionButton(false);

    return isLoggedIn(storage.url)
      .then(setSessionButton)
      .catch(() => setSessionButton(true)); // cannot tell: offer to log out
  });
}

/**
 * End the Shaarli session of the extension and drop the cached private links
 * @return {Promise<void>}
 */
function logout() {
  const button = document.querySelector('#logout-button');

  return browser.storage.local.get()
    .then((storage) => fetch(`${storage.url.replace(/\/$/, '')}/?do=logout`, { cache: 'no-store' }))
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setSessionButton(false);

      return browser.storage.local.set({ cachedFeedItems: [] });
    })
    .catch((err) => { button.textContent = `Logout failed: ${err.message}`; });
}

/**
 * Log in from a tab, or log out, depending on what the button shows
 * @return {Promise<void>}
 */
function toggleSession() {
  if (document.querySelector('#logout-button').dataset.loggedIn !== 'false') return logout();

  return browser.tabs.create({ url: browser.runtime.getURL('src/menu/menu.html?login') });
}

/**
 * Display on error
 * @param  {object} error -
 * @return {void}   -
 */
/* istanbul ignore next */
function onError(err) {
  console.error(err);
}

/* istanbul ignore next */
if (typeof module === 'undefined') {
  const gettingStoredSettings = browser.storage.local.get();
  gettingStoredSettings.then(updateUI, onError);

  const saveButton = document.querySelector('#save-button');
  saveButton.addEventListener('click', () => {
    // First, inside the click: Firefox shows the access prompt only in the user action
    const url = document.querySelector('#url').value;
    const access = requestAccess(url);
    const saved = storeSettings();
    Promise.all([access, saved]).then(([granted]) => {
      document.querySelector('#status').textContent = granted
        ? saveMessage(url)
        : 'Access refused: bookmarks and login will not work';
      showSession();
    });
  });
  showSession();
  document.querySelector('#logout-button').addEventListener('click', toggleSession);
  // The session may change in another tab: refresh when the options show again
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) showSession();
  });
} else {
  module.exports = {
    parseIntDimension,
    updateUI,
    storeSettings,
    showSession,
    logout,
    toggleSession,
    onError,
    saveMessage,
    requestAccess,
  };
}
