import net from 'node:net';

// The app has no login, so the browser is the attack surface: any web page the
// user visits can send requests to localhost. These checks keep the API usable
// only from its own UI (and from non-browser clients such as curl).

function hostnameOf(host) {
  const raw = String(host || '').trim().toLowerCase();
  if (!raw) return '';
  try {
    return new URL(`http://${raw}`).hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
  } catch {
    return '';
  }
}

export function parseAllowedHosts(value) {
  return String(value || '')
    .split(',')
    .map((item) => hostnameOf(item))
    .filter(Boolean);
}

// DNS rebinding needs a public domain name pointed at a local address, so IP
// literals, single-label names and local suffixes are safe to accept.
export function isAllowedHost(host, allowed = []) {
  const name = hostnameOf(host);
  if (!name) return false;
  if (net.isIP(name)) return true;
  if (!name.includes('.')) return true;
  if (name.endsWith('.localhost') || name.endsWith('.local')) return true;
  return allowed.includes(name);
}

/** Returns an error message when the request must be rejected, otherwise ''. */
export function checkRequest({ method = 'GET', pathname = '/', headers = {} }, allowed = []) {
  if (!isAllowedHost(headers.host, allowed)) {
    return 'Host not allowed. Add it to NEWS2FRAME_ALLOWED_HOSTS to use this address.';
  }
  if (!pathname.startsWith('/api/')) return '';
  if (headers['sec-fetch-site'] === 'cross-site') return 'Cross-site request blocked';
  const origin = headers.origin;
  if (!origin || method === 'GET' || method === 'HEAD') return '';
  let originUrl;
  try {
    originUrl = new URL(origin);
  } catch {
    return 'Cross-origin request blocked';
  }
  const sameHost = originUrl.host === String(headers.host || '').toLowerCase();
  if (sameHost || allowed.includes(originUrl.hostname)) return '';
  return 'Cross-origin request blocked';
}
