import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../assets/contact.js', import.meta.url), 'utf8');
const ok = async () => ({ok:true,json:async()=>({ok:true})});
function fixture({query='?interest=XPS&model=Hypulse', fetchImpl=ok, mode='production', verify=true, provider=true}={}) {
  const events = new Map();
  function el(value='') {
    return {value, hidden:true, disabled:false, textContent:'', focus(){this.focused=true},
      addEventListener(type,fn){events.set(type,fn)}};
  }
  const controls = {
    'contact-form': {action:'https://formspree.io/f/test-only', dataset:{submissions:mode}, elements:{email:{value:'test@example.invalid'}},
      addEventListener(t,fn){events.set(t,fn)}, reportValidity(){return true}, reset(){this.resetCalled=true},
      setAttribute(){}, removeAttribute(){}},
    'form-submit-btn':el(), 'form-success':el(), 'form-error':el(), 'interest':{...el(),options:[{value:'XPS'},{value:'OES'}]},
    model:el(), 'quote-model':el(), 'turnstile-widget':{dataset:{sitekey:'public-test-only'},clientWidth:400},
    'verification-status':el(), 'test-form-notice':el()
  };
  class FakeFormData {
    constructor(){this.values = new Map([['model',controls.model.value]])}
    set(key,val){this.values.set(key,val)}
  }
  const requests=[];
  let callbacks;
  let resets=0;
  const turnstile = provider ? {
    render(widget, config){callbacks=config;return 'mock-widget';},
    reset(id){assert.equal(id,'mock-widget');resets++;}
  } : undefined;
  vm.runInNewContext(source,{
    document:{getElementById:id=>controls[id]}, window:{location:{search:query},turnstile},
    URLSearchParams, FormData:FakeFormData, AbortController,
    fetch:async(url,opts)=>{requests.push([url,opts]);return fetchImpl()},
    setTimeout, clearTimeout
  });
  if (verify && callbacks) callbacks.callback('simulated-token');
  return {controls,requests,callbacks,get resets(){return resets},submit:()=>events.get('submit')({preventDefault(){}}),change:()=>events.get('change')()};
}
test('known model preselects and appears in submitted data; provider success resets', async()=>{
  const f=fixture();
  assert.equal(f.controls.interest.value,'XPS');
  assert.equal(f.controls.model.value,'Hypulse');
  assert.equal(f.controls['quote-model'].hidden,false);
  await f.submit();
  assert.equal(f.requests.length,1);
  assert.equal(f.requests[0][1].body.values.get('model'),'Hypulse');
  assert.equal(f.requests[0][1].body.values.get('cf-turnstile-response'),'simulated-token');
  assert.equal(f.controls['form-success'].hidden,false);
  assert.equal(f.controls['form-error'].hidden,true);
  assert.equal(f.controls['form-submit-btn'].disabled,true);
  assert.equal(f.resets,1);
  assert.equal(f.controls.model.value,'');
  assert.equal(f.controls['contact-form'].resetCalled,true);
});
test('unknown model rejected and changing interest clears selection',()=>{
  const f=fixture({query:'?interest=XPS&model=unknown'});
  assert.equal(f.controls.model.value,'');
  assert.equal(f.controls['quote-model'].hidden,true);
  const g=fixture();g.change();
  assert.equal(g.controls.model.value,'');
  assert.equal(g.controls['quote-model'].hidden,true);
});
test('non-2xx and network failure show error, retain input and restore button',async()=>{
  for(const fetchImpl of [async()=>({ok:false}),async()=>{throw new Error('simulated network failure')}]) {
    const f=fixture({fetchImpl});await f.submit();
    assert.equal(f.controls['form-error'].hidden,false);
    assert.equal(f.controls['form-success'].hidden,true);
    assert.equal(f.controls['contact-form'].resetCalled,undefined);
    assert.equal(f.controls['form-submit-btn'].disabled,true);
  assert.equal(f.resets,1);
  }
});
test('concurrent submit prevented',async()=>{
  let resolve;
  const pending=new Promise(r=>resolve=r);const f=fixture({fetchImpl:()=>pending});
  const first=f.submit();await f.submit();
  assert.equal(f.requests.length,1);
  assert.equal(f.controls['form-submit-btn'].disabled,true);
  resolve({ok:true,json:async()=>({ok:true})});await first;
  assert.equal(f.controls['form-submit-btn'].disabled,true);
  assert.equal(f.resets,1);
});

test('unverified, expired, timed out and unavailable widget block fetch',async()=>{
  const f=fixture({verify:false});
  await f.submit();
  assert.equal(f.requests.length,0);
  assert.equal(f.controls['form-submit-btn'].disabled,true);
  for (const event of ['expired-callback','timeout-callback','error-callback','unsupported-callback']) {
    f.callbacks.callback('fresh-token');
    assert.equal(f.controls['form-submit-btn'].disabled,false);
    f.callbacks[event]();
    await f.submit();
    assert.equal(f.requests.length,0);
    assert.equal(f.controls['form-submit-btn'].disabled,true);
  }
  const g=fixture({provider:false}); await g.submit();
  assert.equal(g.requests.length,0);
  assert.match(g.controls['verification-status'].textContent,/unavailable/);
});
test('preview requests are labeled and unconfigured preview cannot submit',async()=>{
  const f=fixture({mode:'test'});
  await f.submit();
  assert.equal(f.requests.length,1);
  assert.match(f.requests[0][1].body.values.get('_subject'),/SECURITY TEST/);
  assert.equal(f.controls['test-form-notice'].hidden,false);
  const g=fixture({mode:'disabled'});await g.submit();
  assert.equal(g.requests.length,0);
  assert.equal(g.controls['form-submit-btn'].disabled,true);
});
test('after a request, require a new token even if the previous request failed',async()=>{
  for(const fetchImpl of [ok,async()=>({ok:false})]){
    const f=fixture({fetchImpl});
    await f.submit();await f.submit();
    assert.equal(f.requests.length,1);
    assert.equal(f.resets,1);
    f.callbacks.callback('next-token');
    await f.submit();
    assert.equal(f.requests.length,2);
    assert.equal(f.requests[1][1].body.values.get('cf-turnstile-response'),'next-token');
  }
});
test('non-JSON and unconfirmed HTTP 200 responses are not success',async()=>{
  for(const fetchImpl of [async()=>({ok:true,json:async()=>{throw new Error('HTML')}}),async()=>({ok:true,json:async()=>({ok:false})})]){
    const f=fixture({fetchImpl});await f.submit();
    assert.equal(f.controls['form-error'].hidden,false);
    assert.equal(f.controls['form-success'].hidden,true);
  }
});
