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
    XRD: ['ARL X’TRA Companion', 'ARL X’TRA Pro'],
    PROCESS: ['CB Omni Agile'],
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
  const widget = document.getElementById('turnstile-widget');
  const verificationStatus = document.getElementById('verification-status');
  const mode = form.dataset.submissions;
  const canSubmit = mode === 'production' || mode === 'test';
  const isTest = mode === 'test';
  let pending = false;
  let verificationToken = '';
  let widgetId;

  function updateButton() {
    button.disabled = pending || !canSubmit || !verificationToken;
    button.textContent = pending ? 'Sending…' : isTest ? 'Send Test Message' : 'Send Message';
  }
  function setVerification(token, message) {
    verificationToken = typeof token === 'string' ? token : '';
    verificationStatus.textContent = message;
    updateButton();
  }
  function resetVerification() {
    setVerification('', 'Refreshing security verification…');
    if (widgetId !== undefined && window.turnstile) {
      try { window.turnstile.reset(widgetId); }
      catch { setVerification('', 'Security verification unavailable. Please reload or email us.'); }
    }
  }
  updateButton();
  // Only the public widget key is in the browser. Formspree must verify tokens server-side.
  if (mode !== 'production') document.getElementById('test-form-notice').hidden = false;
  try {
    if (!window.turnstile || !widget.dataset.sitekey) throw new Error('Verification unavailable');
    widgetId = window.turnstile.render(widget, {
      sitekey: widget.dataset.sitekey,
      action: 'contact',
      size: widget.clientWidth < 300 ? 'compact' : 'flexible',
      'response-field': false,
      'refresh-expired': 'auto',
      'refresh-timeout': 'auto',
      callback(token) {
        setVerification(token, canSubmit ? 'Security verification complete.' : 'Verification complete. Test submissions are not configured.');
      },
      'expired-callback'() { setVerification('', 'Refreshing expired security verification…'); },
      'timeout-callback'() { setVerification('', 'Security verification timed out. Please complete the new check.'); },
      'error-callback'() { setVerification('', 'Security verification could not be completed. Please reload or email us.'); },
      'unsupported-callback'() { setVerification('', 'This browser does not support verification. Please email us instead.'); }
    });
  } catch {
    setVerification('', 'Security verification unavailable. Please reload or email us.');
  }

  function show(element) {
    element.hidden = false;
    element.focus({preventScroll: false});
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!canSubmit || pending || !verificationToken || !form.reportValidity()) return;
    // The client prevents accidental unverified sends; the provider must enforce verification.
    const submissionToken = verificationToken;
    pending = true;
    updateButton();
    form.setAttribute('aria-busy', 'true');
    success.hidden = true;
    error.hidden = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const data = new FormData(form);
      data.set('cf-turnstile-response', submissionToken);
      data.set('_replyto', form.elements.email.value);
      data.set('_subject', isTest ? '[SECURITY TEST] MESCA Egypt test submission' : 'New Contact Form Submission - MESCA Egypt');
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: {Accept: 'application/json'},
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Submission was not accepted');
      const result = await response.json();
      if (result.ok !== true) throw new Error('Submission not confirmed');
      form.reset();
      clearModel();
      show(success);
    } catch {
      // Do not expose provider errors, verification tokens or customer data.
      show(error);
    } finally {
      clearTimeout(timeout);
      pending = false;
      // Turnstile tokens are short-lived and single-use, even after a failed request.
      resetVerification();
      form.removeAttribute('aria-busy');
    }
  });
})();

