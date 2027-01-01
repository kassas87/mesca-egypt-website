import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = f => readFileSync(resolve(root, f),'utf8');

test('optional attachments, receipt and preview separation', () => {
 const html = read('index.html');
 for (const id of ['attachment','attachment-2']) {
  const tag = html.match(new RegExp('<input type="file" id="' + id + '"[^>]*>'))?.[0];
  assert.ok(tag);
  assert.doesNotMatch(tag,/\brequired\b|\bmultiple\b/);
  assert.match(tag,/accept="\.pdf,\.docx,\.xlsx,\.pptx,\.csv,\.txt,\.jpg,\.jpeg,\.png"/);
 }
 assert.match(html,/Maximum 6 MB total/);
 assert.match(read('contact-sent.html'),/name="robots" content="noindex, follow"/);
 assert.doesNotMatch(read('sitemap.xml'),/contact-sent/);
 assert.match(read('scripts/build.mjs'),/html\.replace\(source, 'name="' \+ stagingFormName/);
 assert.match(read('privacy.html'),/anyone with a file link may be able to access/);
});

function setup() {
 const listeners = {};
 const el = (props={}) => ({hidden:false,textContent:'',value:'',disabled:false,addEventListener(){},setAttribute(){},removeAttribute(){},focus(){},...props});
 const token = el({value:'verified-test-token'});
 const file = id => el({id,files:[],setCustomValidity(message){this.validationMessage=message;}});
 const f1=file('attachment'), f2=file('attachment-2');
 const button=el(), status=el(), fileError=el();
 const form=el({dataset:{submissions:'test'},querySelector(sel){return sel.includes('g-recaptcha-response') ? token : el();},addEventListener(type, fn){listeners[type]=fn;},reportValidity(){return !f1.validationMessage && !f2.validationMessage;}});
 const elements={'contact-form':form,'form-submit-btn':button,'interest':el({options:[]}),model:el(),'quote-model':el(),'verification-status':status,attachment:f1,'attachment-2':f2,'attachment-error':fileError,'test-form-notice':el()};
 vm.runInNewContext(read('assets/contact.js'), {document:{getElementById:id=>elements[id]},window:{location:{search:''},addEventListener(){}},URLSearchParams});
 return {f1,f2,button,status,fileError,token, submit(){let prevented=false;listeners.submit({preventDefault(){prevented=true;}});return prevented;}};
}

test('normal submission with no attachment is permitted only with verification',()=>{
 const a=setup(); assert.equal(a.submit(),false); assert.equal(a.button.disabled,true);
 const b=setup(); b.token.value=''; assert.equal(b.submit(),true); assert.match(b.status.textContent,/complete the security verification/i);
});
test('valid file passes, disallowed or oversized selections are rejected',()=>{
 const a=setup(); a.f1.files=[{name:'specification.pdf',size:5000}]; assert.equal(a.submit(),false);
 const b=setup(); b.f1.files=[{name:'unsafe.exe',size:1000}]; assert.equal(b.submit(),true); assert.equal(b.fileError.hidden,false);
 const c=setup(); c.f1.files=[{name:'a.pdf',size:4*1024*1024}]; c.f2.files=[{name:'b.xlsx',size:3*1024*1024}]; assert.equal(c.submit(),true); assert.match(c.fileError.textContent,/6 MB/);
});
