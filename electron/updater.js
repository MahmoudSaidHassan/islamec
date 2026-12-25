// Daily "is there a newer release?" check against GitHub Releases. Never throws; null means "nothing to show".
import { isNewer } from '../app/core/semver.js';

export const RELEASES_URL = 'https://api.github.com/repos/MahmoudSaidHassan/islamec/releases/latest';
const RELEASES_PAGE = 'https://github.com/MahmoudSaidHassan/islamec/releases/latest';

export async function checkForUpdate({ currentVersion, fetchImpl, url = RELEASES_URL }) {
  try {
    const res = await fetchImpl(url, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'alwird' } });
    if (!res.ok) return null;
    const json = await res.json();
    const version = String(json?.tag_name ?? '').replace(/^v/, '');
    if (!version || !isNewer(version, currentVersion)) return null;
    return { version, url: typeof json.html_url === 'string' ? json.html_url : RELEASES_PAGE };
  } catch {
    return null;
  }
}
