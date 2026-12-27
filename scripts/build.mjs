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
  'favicon-32x32.png', 'favicon.png', 'apple-touch-icon.png', 'assets/site.js', 'assets/contact.js']);
for (const page of pages) {
  const source = fs.readFileSync(path.join(root, page), 'utf8');
  // Require images, social images, script and icon assets actually referenced by HTML.
  for (const match of source.matchAll(/(?:src|href|content)="(?:https:\/\/mescaegypt\.com)?\/(images\/[^"?#]+|assets\/[^"?#]+|favicon[^"?#]+|apple-touch-icon[^"?#]+|site\.webmanifest)"/g)) {
    required.add(match[1]);
  }
}
const missing = [...required].filter(rel => !fs.existsSync(path.join(root, rel)) || !fs.statSync(path.join(root, rel)).isFile());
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
