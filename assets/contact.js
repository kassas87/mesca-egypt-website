(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  if (!form) return;
  const button = document.getElementById('form-submit-btn');
  const success = document.getElementById('form-success');
  const error = document.getElementById('form-error');
  const interest = document.getElementById('interest');
  const model = document.getElementById('model');
  const modelLabel = document.getElementById('quote-model');
  const allowedModels = {
    OES: ['ARL iSpark Plus', 'ARL easySpark'],
    XRF: ['ARL PERFORM’X', 'ARL X900', 'ARL OPTIM’X', 'ARL QUANT’X'],
    XRD: ['ARL X’TRA Companion'],
    XPS: ['Nexsa G2', 'ESCALAB QXi', 'K-Alpha', 'Hypulse']
  };
  const params = new URLSearchParams(window.location.search);
  const requestedInterest = params.get('interest');
  const requestedModel = params.get('model');
  function clearModel() {
    model.value = '';
    modelLabel.textContent = '';
    modelLabel.hidden = true;
  }
  if (Array.from(interest.options).some(option => option.value === requestedInterest)) {
    interest.value = requestedInterest;
    if (Object.hasOwn(allowedModels, requestedInterest) && allowedModels[requestedInterest].includes(requestedModel)) {
      model.value = requestedModel;
      modelLabel.textContent = 'Selected model: ' + requestedModel;
      modelLabel.hidden = false;
    }
  }
  interest.addEventListener('change', clearModel);
  let pending = false;
  function show(element) {
    element.hidden = false;
    element.focus({preventScroll: false});
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    // No client-side validation can substitute for validation and spam controls at the provider.
    pending = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    success.hidden = true;
    error.hidden = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const data = new FormData(form);
      data.set('_replyto', form.elements.email.value);
      data.set('_subject', 'New Contact Form Submission - MESCA Egypt');
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: {Accept: 'application/json'},
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Submission was not accepted');
      form.reset();
      clearModel();
      show(success);
    } catch {
      // Do not expose provider errors or customer data in the page or console.
      show(error);
    } finally {
      clearTimeout(timeout);
      pending = false;
      button.disabled = false;
      button.textContent = 'Send Message';
      form.removeAttribute('aria-busy');
    }
  });
})();
