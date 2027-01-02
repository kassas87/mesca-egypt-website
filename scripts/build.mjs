import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const allowMissing = process.argv.includes('--check-only');
// A review deploy must never send submissions to MESCA's live form.
const production = process.env.CONTEXT === 'production';
const stagingFormId = 'mljnayal'; // Public Formspree staging form ID, not a CAPTCHA secret.
const liveFormId = 'xlgkwojq';
if (stagingFormId && (!/^[a-z0-9]+$/.test(stagingFormId) || stagingFormId === liveFormId)) {
  throw new Error('Staging form ID must be separate from the production form.');
}
const pages = ['index.html', 'oes.html', 'xrf.html', 'xrd.html', 'xps.html', 'services.html',
  'applications.html', 'privacy.html', 'resources.html', 'wdxrf-vs-edxrf.html', 'xps-vs-xrd.html', 'instrument-buying-guide.html', 'ar.html', 'process-analyzers.html', '404.html'];
for (const dir of ['oes', 'xrf', 'xrd', 'xps', 'process-analyzers', 'industries']) {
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
  for (const match of source.matchAll(/(?:src|srcset|href|content)="(?:https:\/\/mescaegypt\.com)?\/(images\/[^"?#]+|assets\/[^"?#]+|favicon[^"?#]+|apple-touch-icon[^"?#]+|site\.webmanifest)"/g)) {
    required.add(match[1]);
  }
}
// Accept only explicitly intended public paths inside the checkout; avoid following symlinks.
const allowedPublicPath = /^(?:[a-z0-9-]+\.html|(?:oes|xrf|xrd|xps|process-analyzers|industries)\/[a-z0-9-]+\.html|(?:images|assets)\/[a-z0-9-]+\.(?:jpg|png|webp|js|css)|(?:favicon(?:-[0-9]+x[0-9]+)?\.(?:png|ico)|apple-touch-icon\.png|robots\.txt|sitemap\.xml|site\.webmanifest))$/;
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
  if (rel === 'index.html' && !production) {
    let html = fs.readFileSync(path.join(root, rel), 'utf8');
    const action = stagingFormId ? 'https://formspree.io/f/' + stagingFormId : '/#contact';
    const mode = stagingFormId ? 'test' : 'disabled';
    const source = 'action="https://formspree.io/f/' + liveFormId + '" method="POST" data-submissions="production"';
    if (!html.includes(source)) throw new Error('Unexpected production contact form markup.');
    html = html.replace(source, 'action="' + action + '" method="POST" data-submissions="' + mode + '"');
    html = html.replace('id="test-form-notice" hidden', 'id="test-form-notice"');
    html = html.replace('Thank you for contacting MESCA Egypt. Your inquiry was accepted by our contact form provider. Our team will get back to you as soon as possible.', 'Test submission accepted by the staging form. No production inquiry was submitted.');
    fs.writeFileSync(destination, html);
  } else {
    fs.copyFileSync(path.join(root, rel), destination);
  }
}
console.log('Built ' + pages.length + ' HTML pages and ' + (required.size - pages.length) + ' public assets into dist/.');

