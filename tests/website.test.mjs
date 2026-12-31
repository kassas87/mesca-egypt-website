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
 const modelRoutes=urls.filter(u=>/^\/(oes|xrf|xrd|xps)\//.test(u));
 assert.equal(modelRoutes.length,11);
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


test('OEM configuration qualifiers remain explicit on product summary and detail pages',()=>{
 const xrf=read('xrf.html'),xps=read('xps.html'),home=read('index.html');
 assert.match(home,/WDXRF with configurable XRD/);
 assert.match(xrf,/Optional integrated XRD/);
 assert.match(read('xrf/arl-x900.html'),/Optional integrated compact XRD/);
 assert.match(read('xrf/arl-optimx.html'),/Oxygen to uranium with both detectors installed/);
 assert.match(read('xrf/arl-optimx.html'),/Carbon is available on a dedicated fixed channel/);
 assert.match(xps,/additional techniques are optional/);
 assert.match(read('xps/nexsa-g2.html'),/Optional techniques<\/th><td>UPS, ISS, REELS and Raman/);
 assert.match(xps,/Standard XPS, ISS, REELS and EX06/);
 assert.match(read('xps/escalab-qxi.html'),/Standard techniques<\/th><td>XPS, ISS and REELS/);
 assert.match(read('xps/escalab-qxi.html'),/EX06 monatomic source as standard; MAGCIS dual-mode source optional/);
 assert.match(read('xps/hypulse.html'),/Standard ion profiling<\/th><td>MAGCIS dual-mode ion source/);
 assert.match(read('xps/hypulse.html'),/Standard techniques<\/th><td>XPS, ISS and REELS/);
 assert.match(read('xps/hypulse.html'),/Optional technique<\/th><td>UPS/);
});
