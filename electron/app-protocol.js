import fs from 'node:fs';
import path from 'node:path';

/**
 * Map an `app://islamec/<path>` request to an absolute file inside `appDir`.
 * `/` maps to `index.html`. Returns null for anything outside `appDir`
 * (path traversal, encoded or not) and for files that do not exist.
 */
export function resolveAppPath(appDir, requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl).pathname);
  } catch {
    return null;
  }
  if (pathname === '/' || pathname === '') pathname = '/index.html';

  const root = path.resolve(appDir);
  const target = path.resolve(root, '.' + path.posix.normalize(pathname));
  if (target !== root && !target.startsWith(root + path.sep)) return null;

  try {
    return fs.statSync(target).isFile() ? target : null;
  } catch {
    return null;
  }
}
