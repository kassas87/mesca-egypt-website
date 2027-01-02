import {readFileSync, existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const urls=[...read('sitemap.xml').matchAll(/<loc>https:\/\/mescaegypt\.com([^<]*)<\/loc>/g)].map(m=>m[1]||'/');
const paths=new Map(urls.map(url=>[url,url==='/'?'index.html':url.slice(1)+'.html']));
paths.set('/404','404.html');

test('every indexable page has unique title and description, canonical, social preview and one H1',()=>{
 const titles=new Set(),descriptions=new Set();
 for(const [url,path] of paths){
  if(url==='/404') continue;
  const s=read(path);
  const title=s.match(/<title>([^<]+)<\/title>/)?.[1];
  const desc=s.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title&&desc,path);
  assert.ok(!titles.has(title),path+' duplicate title');
  assert.ok(!descriptions.has(desc),path+' duplicate description');
  titles.add(title);descriptions.add(desc);
  assert.equal([...s.matchAll(/<h1\b/g)].length,1,path);
  assert.ok(s.includes('rel="canonical" href="https://mescaegypt.com'+url+'"'),path);
  assert.ok(s.includes('property="og:image" content="https://mescaegypt.com/images/'),path);
  assert.ok(s.includes('name="twitter:image" content="https://mescaegypt.com/images/'),path);
 }
});

test('all site-owned links, anchors and local assets resolve',()=>{
 for(const [url,path] of paths){
  const s=read(path);
  for(const m of s.matchAll(/\b(?:href|src)="([^"]+)"/g)){
   const value=m[1].replaceAll('&amp;','&');
   if(!value.startsWith('/')&&!value.startsWith('#'))continue;
   const target=new URL(value,'https://mescaegypt.com'+url);
   const resource=paths.get(target.pathname);
   if(resource){
    if(target.hash)assert.ok(read(resource).includes('id="'+target.hash.slice(1)+'"'),path+' '+value);
   }else assert.ok(existsSync(resolve(root,target.pathname.slice(1))),path+' '+value);
  }
 }
});

test('model pages provide technical details, manufacturer sources, specific quote and documentation requests',()=>{
 const modelRoutes=urls.filter(u=>/^\/(oes|xrf|xrd|xps|process-analyzers)\//.test(u));
 assert.equal(modelRoutes.length,13);
 for(const url of modelRoutes){
  const s=read(paths.get(url));
  assert.match(s,/class="detail-panel technical-specs"/,url);
  assert.match(s,/class="detail-panel model-faq"/,url);
  assert.match(s,/href="\/\?interest=[A-Z]+&amp;model=[^"]+#contact"/,url);
  assert.match(s,/href="mailto:info@mescaegypt.com\?subject=Datasheet%20request%3A/,url);
  assert.match(s,/href="https:\/\/(?:www\.|documents\.)thermofisher\.com\//,url);
  const json=[...s.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(m=>JSON.parse(m[1]));
  const page=json.find(x=>x['@type']==='WebPage');
  assert.ok(page&&page.url==='https://mescaegypt.com'+url,url);
  assert.ok(page.name&&page.description&&page.image&&page.about?.name,url+' descriptive model page schema');
  assert.ok(json.some(x=>x['@type']==='BreadcrumbList'),url+' breadcrumb schema');
 }
});

test('technical resources and Arabic overview are discoverable and have appropriate language',()=>{
 for(const page of ['/resources','/wdxrf-vs-edxrf','/xps-vs-xrd','/instrument-buying-guide','/ar'])assert.ok(paths.has(page),page);
 const home=read('index.html');
 assert.ok(home.includes('href="/resources"')&&home.includes('href="/ar"'));
 const ar=read('ar.html');
 assert.match(ar,/<html lang="ar">/);
 assert.match(ar,/<main id="main-content" dir="rtl">/);
 assert.ok(!ar.includes('hreflang='));
});

test('quotation-only pages do not claim Product rich results or fabricated offers or ratings',()=>{
 const visit=(obj,path)=>{
  if(!obj||typeof obj!=='object')return;
  if(Array.isArray(obj)){for(const value of obj)visit(value,path);return;}
  const types=[obj['@type']].flat();
  assert.ok(!types.some(t=>typeof t==='string'&&/(^|[/:#])(Product|ProductModel|Offer|AggregateOffer|Review|AggregateRating)$/.test(t)),path+' unsupported commercial or review schema');
  for(const value of Object.values(obj))visit(value,path);
 };
 for(const [url,path] of paths){
  for(const match of read(path).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))visit(JSON.parse(match[1]),url);
 }
});


test('new OEM products are discoverable and quote actions preselect supported models',()=>{
 const home=read('index.html'),contact=read('assets/contact.js');
 for (const [route,model,interest,image] of [
  ['/xrd/arl-xtra-pro','ARL X’TRA Pro','XRD','arl-xtra-pro.webp'],
  ['/process-analyzers/cb-omni-agile','CB Omni Agile','PROCESS','cb-omni-agile.webp']
 ]) {
  const page=read(paths.get(route));
  assert.ok(home.includes('href="'+route+'"'));
  assert.ok(page.includes('/?interest='+interest+'&amp;model='+encodeURIComponent(model)+'#contact'));
  assert.ok(home.includes('value="'+interest+'"'));
  assert.ok(contact.includes("'"+model+"'"));
  assert.ok(existsSync(resolve(root,'images/'+image)));
  assert.ok(page.includes('thermofisher.com/'));
 }
 assert.ok(read('xrd.html').includes('href="/xrd/arl-xtra-pro"'));
 assert.ok(read('process-analyzers.html').includes('href="/process-analyzers/cb-omni-agile"'));
});

test('homepage displays five technology categories without a separate featured section',()=>{
 const home=read('index.html');
 const products=home.split('<section id="products" class="products">')[1].split('</section>')[0];
 assert.doesNotMatch(home,/featured-instruments|Featured instruments/);
 const cards=[...products.matchAll(/<article class="product-card">([\s\S]*?)<\/article>/g)].map(m=>m[1]);
 assert.equal(cards.length,5);
 for(const [route,model,category] of [
  ['/xrd/arl-xtra-pro','ARL X’TRA Pro','XRD'],
  ['/process-analyzers/cb-omni-agile','CB Omni Agile','PROCESS']
 ]){
  const found=cards.filter(card=>card.includes('href="'+route+'"'));
  assert.equal(found.length,1);
  assert.ok(found[0].includes('>'+category+'</span>'));
  assert.ok(found[0].includes('>'+model+'</a> <span class="new-model-label">New</span>'));
 }
 assert.ok(read('xrd.html').includes('ARL X’TRA Pro</a> <span class="new-model-label">New</span>'));
 assert.ok(read('process-analyzers.html').includes('CB Omni Agile</a> <span class="new-model-label">New</span>'));
});

test('industry landing pages are indexable, discoverable, sourced and link to relevant model pages',()=>{
 const home=read('index.html'), hub=read('applications.html'), css=read('assets/website-enhancements.css');
 const routes=[
  ['/industries/cement',['/xrf/arl-x900','/xrd/arl-xtra-pro','/process-analyzers/cb-omni-agile']],
  ['/industries/steel-metals',['/oes/arl-ispark-plus','/oes/arl-easyspark','/xrf/arl-performx']],
  ['/industries/mining-minerals',['/xrf/arl-optimx','/xrf/arl-quantx','/xrd/arl-xtra-pro']],
  ['/industries/universities-research',['/xps/nexsa-g2','/xps/k-alpha','/xrd/arl-xtra-companion']],
  ['/industries/oil-gas',['/xrf/arl-optimx','/xrf/arl-performx']],
  ['/industries/pharmaceuticals',['/xrd/arl-xtra-companion','/xrf/arl-quantx','/xps/nexsa-g2']]
 ];
 assert.equal((home.match(/class="industry-card"/g)||[]).length,routes.length);
 assert.equal((home.match(/class="industry-card"[^>]*>.*?class="industry-link"/g)||[]).length,routes.length);
 assert.equal((hub.match(/class="industry-directory-card"/g)||[]).length,routes.length);
 for(const [url,models] of routes){
  assert.ok(paths.has(url),url);
  for(const page of [home,hub])assert.ok(page.includes('href="'+url+'"'),url+' missing in industry navigation');
  const s=read(paths.get(url));
  assert.match(s,/<meta name="robots" content="index, follow">/);
  assert.match(s,/href="\/#contact" class="btn-primary"/);
  assert.match(s,/href="https:\/\/(?:www\.|documents\.)thermofisher\.com\//);
  assert.equal((s.match(/class="industry-instrument"/g)||[]).length,models.length);
  for(const model of models){
   assert.ok(s.includes('href="'+model+'"'),url+' missing '+model);
   assert.ok(read(paths.get(model)).includes('href="'+url+'"'),model+' missing '+url);
  }
  const json=[...s.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(m=>JSON.parse(m[1]));
  assert.ok(json.some(x=>x['@type']==='BreadcrumbList'&&x.itemListElement.at(-1).item==='https://mescaegypt.com'+url));
  assert.ok(json.some(x=>x['@type']==='WebPage'&&x.url==='https://mescaegypt.com'+url));
 }
 assert.match(css,/\.industry-directory-grid,\.industry-instrument-grid,\.industry-workflow\s*\{\s*grid-template-columns:\s*minmax\(0,1fr\)/);
});

test('below-the-fold images defer loading, while primary logo remains eagerly available',()=>{
 for(const [url,path] of paths){
  if(url==='/404')continue;
  const s=read(path);
  assert.match(s,/<div class="footer-brand">\s*<img loading="lazy"/);
  assert.doesNotMatch(s,/<a href="\/" class="logo"[^>]*>\s*<img[^>]*loading="lazy"/);
 }
});

test('optimized WebP photos retain original JPEG fallback and are smaller',()=>{
 for(const name of ['arl-performx','k-alpha','baisch-lab-1','baisch-lab-2','baisch-lab-3','baisch-lab-4']){
  const original=readFileSync(resolve(root,'images/'+name+'.jpg'));
  const optimized=readFileSync(resolve(root,'images/'+name+'.webp'));
  assert.ok(optimized.length<original.length,name);
  assert.equal(optimized.subarray(0,4).toString(),'RIFF');
  assert.equal(optimized.subarray(8,12).toString(),'WEBP');
  const pages=[...paths.values()].map(read);
  assert.ok(pages.some(x=>x.includes('<source srcset="/images/'+name+'.webp" type="image/webp"><img src="/images/'+name+'.jpg"')),name);
 }
});

test('external technical references use only official Thermo Fisher domains',()=>{
 // These are operational links, not technical references or manufacturer citations.
 const operational=new Map([
  ['https://goo.gl/maps/HVnRkRMfawoCNWQP6',null],
  ['https://baischegypt.com','/'],
  ['https://wa.me/201222290737','/'],
  ['https://formspree.io/legal/privacy-policy/','/privacy'],
  ['https://www.cloudflare.com/privacypolicy/','/privacy']
 ]);
 for(const [route,path] of paths){
  const source=read(path);
  for(const match of source.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)){
   const href=match[1].replaceAll('&amp;','&');
   if(!/^https?:\/\/|^\/\//i.test(href))continue;
   const url=new URL(href,'https://mescaegypt.com');
   if(url.hostname==='mescaegypt.com' || url.hostname==='thermofisher.com'||url.hostname.endsWith('.thermofisher.com'))continue;
   const allowed=operational.has(href)&&(operational.get(href)===null||operational.get(href)===route);
   assert.ok(allowed,route+' has a non-Thermo Fisher external reference: '+href);
  }
 }
});
