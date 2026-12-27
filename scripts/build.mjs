import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const allowMissing = process.argv.includes('--check-only');
const pages = ['index.html', 'oes.html', 'xrf.html', 'xrd.html', 'xps.html', 'services.html',
  'applications.html', 'privacy.html', '404.html'];
for (const dir of ['oes', 'xrf', 'xrd', 'xps']) {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    if (name.endsWith('.html')) pages.push(dir + '/' + name);
  }
}
const required = new Set([...pages, 'robots.txt', 'sitemap.xml', 'site.webmanifest',
  'favicon-32x32.png', 'favicon.png', 'favicon.ico', 'favicon-16x16.png',
  'favicon-192x192.png', 'favicon-512x512.png', 'apple-touch-icon.png', 'assets/site.js', 'assets/contact.js']);
for (const page of pages) {
  const source = fs.readFileSync(path.join(root, page), 'utf8');
  // Require images, social images, script and icon assets actually referenced by HTML.
  for (const match of source.matchAll(/(?:src|href|content)="(?:https:\/\/mescaegypt\.com)?\/(images\/[^"?#]+|assets\/[^"?#]+|favicon[^"?#]+|apple-touch-icon[^"?#]+|site\.webmanifest)"/g)) {
    required.add(match[1]);
  }
}
// Accept only explicitly intended public paths inside the checkout; avoid following symlinks.
const allowedPublicPath = /^(?:[a-z0-9-]+\.html|(?:oes|xrf|xrd|xps)\/[a-z0-9-]+\.html|(?:images|assets)\/[a-z0-9-]+\.(?:jpg|png|webp|js|css)|(?:favicon(?:-[0-9]+x[0-9]+)?\.(?:png|ico)|apple-touch-icon\.png|robots\.txt|sitemap\.xml|site\.webmanifest))$/;
const invalid = [...required].filter(rel => !allowedPublicPath.test(rel));
if (invalid.length) {
  console.error('Invalid public asset paths: ' + invalid.join(', '));
  process.exit(1);
}
const missing = [...required].filter(rel => {
  const full = path.join(root, rel);
  return !fs.existsSync(full) || !fs.lstatSync(full).isFile() ||
    !fs.realpathSync(full).startsWith(fs.realpathSync(root) + path.sep);
});
if (missing.length) {
  console.error('Missing required website assets:\n' + missing.map(x => '  - ' + x).join('\n'));
  if (!allowMissing) {
    console.error('Build stopped: recover the original website assets before publishing.');
    process.exit(1);
  }
}
if (allowMissing) {
  console.log('Check-only: ' + pages.length + ' HTML pages; ' + missing.length + ' missing asset(s). No deployment output created.');
  process.exit(missing.length ? 1 : 0);
}
fs.rmSync(dist, {recursive: true, force: true});
for (const rel of required) {
  const destination = path.join(dist, rel);
  fs.mkdirSync(path.dirname(destination), {recursive: true});
  fs.copyFileSync(path.join(root, rel), destination);
}
console.log('Built ' + pages.length + ' HTML pages and ' + (required.size - pages.length) + ' public assets into dist/.');
