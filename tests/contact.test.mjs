import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../assets/contact.js', import.meta.url), 'utf8');
function fixture({query='?interest=XPS&model=Hypulse', fetchImpl=async () => ({ok:true})}={}) {
  const events = new Map();
  function el(value='') {
    return {value, hidden:true, disabled:false, textContent:'', focus(){this.focused=true},
      addEventListener(type,fn){events.set(type,fn)}};
  }
  const controls = {
    'contact-form': {action:'https://formspree.io/f/test-only', elements:{email:{value:'test@example.invalid'}},
      addEventListener(t,fn){events.set(t,fn)}, reportValidity(){return true}, reset(){this.resetCalled=true},
      setAttribute(){}, removeAttribute(){}},
    'form-submit-btn':el(), 'form-success':el(), 'form-error':el(), 'interest':{...el(),options:[{value:'XPS'},{value:'OES'}]},
    model:el(), 'quote-model':el()
  };
  class FakeFormData {
    constructor(){this.values = new Map([['model',controls.model.value]])}
    set(key,val){this.values.set(key,val)}
  }
  const requests=[];
  vm.runInNewContext(source,{
    document:{getElementById:id=>controls[id]}, window:{location:{search:query}},
    URLSearchParams, FormData:FakeFormData, AbortController,
    fetch:async(url,opts)=>{requests.push([url,opts]);return fetchImpl()},
    setTimeout, clearTimeout
  });
  return {controls,requests,submit:()=>events.get('submit')({preventDefault(){}}),change:()=>events.get('change')()};
}
test('known model preselects and appears in submitted data; provider success resets', async()=>{
  const f=fixture();
  assert.equal(f.controls.interest.value,'XPS');
  assert.equal(f.controls.model.value,'Hypulse');
  assert.equal(f.controls['quote-model'].hidden,false);
  await f.submit();
  assert.equal(f.requests.length,1);
  assert.equal(f.requests[0][1].body.values.get('model'),'Hypulse');
  assert.equal(f.controls['form-success'].hidden,false);
  assert.equal(f.controls['form-error'].hidden,true);
  assert.equal(f.controls['form-submit-btn'].disabled,false);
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
    assert.equal(f.controls['form-submit-btn'].disabled,false);
  }
});
test('concurrent submit prevented',async()=>{
  let resolve;
  const pending=new Promise(r=>resolve=r);const f=fixture({fetchImpl:()=>pending});
  const first=f.submit();await f.submit();
  assert.equal(f.requests.length,1);
  assert.equal(f.controls['form-submit-btn'].disabled,true);
  resolve({ok:true});await first;
  assert.equal(f.controls['form-submit-btn'].disabled,false);
});
