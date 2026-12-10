/**
 * Shaarli redirects /login away when a session exists. The final path is checked,
 * so that an http to https redirect does not count as a session.
 * @param  {string}           url - Shaarli base URL
 * @return {Promise<boolean>}     rejects when the server cannot tell
 */
function isLoggedIn(url) {
  const loginUrl = `${url.replace(/\/$/, '')}/login`;

  return fetch(loginUrl, { cache: 'no-store' }).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    return !new URL(response.url).pathname.replace(/\/$/, '').endsWith('/login');
  });
}

/**
 * Origin pattern of the Shaarli host: host only, no port or path, http or https
 * @param  {string}      url - Shaarli base URL
 * @return {string|null}     null when the URL is empty or not http(s)
 */
function originPattern(url) {
  try {
    const { protocol, hostname } = new URL(url);

    return /^https?:$/.test(protocol) ? `*://${hostname}/*` : null;
  } catch {
    return null;
  }
}

if (typeof module !== 'undefined') {
  module.exports = { isLoggedIn, originPattern };
}
