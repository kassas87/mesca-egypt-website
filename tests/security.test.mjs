import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const read=f=>readFileSync(join(root,f),'utf8');
const config=read('netlify.toml');
const pages=['index.html','oes.html','xrf.html','xrd.html','xps.html',
 'services.html','applications.html','privacy.html','resources.html','wdxrf-vs-edxrf.html','xps-vs-xrd.html','instrument-buying-guide.html','ar.html','process-analyzers.html','404.html',
 ...['oes','xrf','xrd','xps','process-analyzers','industries'].flatMap(dir=>readdirSync(join(root,dir)).filter(n=>n.endsWith('.html')).map(n=>dir+'/'+n))];

test('restrictive browser security headers on all paths',()=>{
 assert.match(config,/for = "\/\*"/);
 assert.match(config,/X-Frame-Options = "DENY"/);
 assert.match(config,/X-Content-Type-Options = "nosniff"/);
 assert.match(config,/Referrer-Policy = "strict-origin-when-cross-origin"/);
 assert.match(config,/Permissions-Policy = "camera=\(\), microphone=\(\), geolocation=\(\)"/);
 assert.match(config,/Strict-Transport-Security = "max-age=\d+"/);
 const policy=config.match(/Content-Security-Policy = "([^"]+)"/)?.[1];
 assert.ok(policy);
 const directives=Object.fromEntries(policy.split(';').map(x=>x.trim().split(/\s+/,2)));
 assert.equal(directives['default-src'],"'self'");
 assert.equal(policy.match(/(?:^|;\s*)script-src\s+([^;]+)/)?.[1],"'self' https://challenges.cloudflare.com");
 assert.equal(policy.match(/(?:^|;\s*)frame-src\s+([^;]+)/)?.[1],"https://challenges.cloudflare.com");
 assert.equal(policy.match(/(?:^|;\s*)object-src\s+([^;]+)/)?.[1],"'none'");
 assert.equal(policy.match(/(?:^|;\s*)frame-ancestors\s+([^;]+)/)?.[1],"'none'");
 assert.equal(policy.match(/(?:^|;\s*)base-uri\s+([^;]+)/)?.[1],"'self'");
 assert.equal(policy.match(/(?:^|;\s*)connect-src\s+([^;]+)/)?.[1],"'self' https://formspree.io");
 assert.equal(policy.match(/(?:^|;\s*)form-action\s+([^;]+)/)?.[1],"'self' https://formspree.io");
 assert.match(policy,/upgrade-insecure-requests/);
});

test('all pages use first-party scripts or the exact approved Turnstile script and safe external links',()=>{
 for (const f of pages) {
  const source=read(f);
  for (const m of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
   if (/type=["']application\/ld\+json["']/i.test(m[1])) {
    assert.doesNotThrow(()=>JSON.parse(m[2]),f+': JSON-LD');
   } else {
    const src=m[1].match(/src=["']([^"']+)["']/i)?.[1];
    if (f==='index.html' && src==='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit') {
      assert.match(m[1],/\bdefer\b/);
    } else assert.match(src??'',/^\/assets\/[a-z0-9-]+\.js$/,f+': executable script source');
    assert.equal(m[2].trim(),'');
   }
  }
  assert.doesNotMatch(source,/<[a-z][^>]*\son[a-z]+\s*=/i,f+': inline event handler');
  assert.doesNotMatch(source,/(?:href|src)\s*=\s*["']\s*javascript:/i,f+': unsafe URL');
  for(const m of source.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)){
   assert.match(m[0],/rel=["'][^"']*\bnoopener\b/i,f+': target blank without noopener');
  }
 }
});

test('contact entry point is fixed; no code injection sinks or browser-side credentials',()=>{
 const form=read('index.html');
 assert.match(form,/<form[^>]*action="https:\/\/formspree\.io\/f\/[a-z0-9]+"[^>]*method="POST"/i);
 assert.match(form,/name="_gotcha"[^>]*hidden/);
 assert.match(form,/id="turnstile-widget" data-sitekey="0x4[A-Za-z0-9_-]+"/);
 assert.match(form,/id="form-submit-btn" disabled/);
 assert.match(read('assets/contact.js'),/data\.set\('cf-turnstile-response', submissionToken\)/);
 assert.match(read('scripts/build.mjs'),/const production = process\.env\.CONTEXT === 'production'/);
 assert.match(read('scripts/build.mjs'),/stagingFormId === liveFormId/);
 assert.match(read('scripts/build.mjs'),/const mode = stagingFormId \? 'test' : 'disabled'/);
 for (const f of ['assets/contact.js','assets/site.js']) {
  const source=read(f);
  assert.doesNotMatch(source,/\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval)\b|new\s+Function\b|document\.write\b/);
  assert.doesNotMatch(source,/(?:AKIA[0-9A-Z]{16}|gh[opusr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/);
 }
});

test('canonical pages, sitemap and clean routes remain consistent',()=>{
 const urls=[...read('sitemap.xml').matchAll(/<loc>https:\/\/mescaegypt\.com([^<]*)<\/loc>/g)].map(x=>x[1]||'/');
 const routes=[...config.matchAll(/from = "([^"]+)"\s+to = "([^"]+)"\s+status = 200/g)].map(x=>[x[1],x[2].slice(1)]);
 assert.equal(urls.length,33);
 assert.equal(new Set(urls).size,urls.length);
 assert.deepEqual(new Set(urls),new Set(['/ ',...routes.map(x=>x[0])].map(x=>x.trim())));
 for (const [url,file] of [['/','index.html'],...routes]) {
  assert.ok(existsSync(join(root,file)),file);
  assert.ok(read(file).includes('rel="canonical" href="https://mescaegypt.com'+url+'"'),file);
 }
});


test('site-wide Netlify abuse rule preserves routes and limits per IP and domain',()=> {
 const rule = config.match(/\[\[redirects\]\]\s+from = "\/\*"\s+to = "\/404\.html"\s+status = 404\s+force = false\s+\[redirects\.rate_limit\]\s+window_limit = (\d+)\s+window_size = (\d+)\s+aggregate_by = \["ip", "domain"\]/);
 assert.ok(rule, 'non-forced custom 404 fallback with Netlify rate limit');
 assert.equal(Number(rule[1]), 240);
 assert.equal(Number(rule[2]), 60);
 assert.equal([...config.matchAll(/\[redirects\.rate_limit\]/g)].length,1);
 const redirects = [...config.matchAll(/\[\[redirects\]\]/g)];
 assert.equal(rule.index, redirects.at(-1).index, 'the catch-all must follow explicit redirects');
});

