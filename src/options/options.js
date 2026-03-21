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
  const popupWidth = document.querySelector('#popupWidth');
  const popupHeight = document.querySelector('#popupHeight');
  const url = document.querySelector('#url');
  const rssCount = document.querySelector('#rssCount');
  const cacheSize = document.querySelector('#cacheSize');

  pageAction.checked = restoredSettings.pageAction;
  retrieveDescription.checked = restoredSettings.retrieveDescription;
  popupWidth.value = restoredSettings.popupWidth;
  popupHeight.value = restoredSettings.popupHeight;
  url.value = restoredSettings.url;
  rssCount.value = restoredSettings.rssCount || 20;
  cacheSize.value = restoredSettings.cacheSize || 500;
}

/**
 * Store options UI using browser.storage.local.
 * @return {void}       -
 */
function storeSettings() {
  const pageAction = document.querySelector('#pageAction');
  const retrieveDescription = document.querySelector('#retrieveDescription');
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
    popupWidth: parseIntDimension(popupWidth.value),
    popupHeight: parseIntDimension(popupHeight.value),
    url: url.value,
    rssCount: Number.isNaN(rssCountVal) || rssCountVal < 1 ? 20 : rssCountVal,
    cacheSize: Number.isNaN(cacheSizeVal) || cacheSizeVal < 1 ? 500 : cacheSizeVal,
  };

  browser.storage.local.set(settings);
  updateUI(settings);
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
  saveButton.addEventListener('click', storeSettings);
} else {
  module.exports = {
    parseIntDimension, updateUI, storeSettings, onError,
  };
}
