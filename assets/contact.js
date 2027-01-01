(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  if (!form) return;
  const button = document.getElementById('form-submit-btn');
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
  const verificationStatus = document.getElementById('verification-status');
  const isTest = form.dataset.submissions === 'test';
  const canSubmit = isTest || form.dataset.submissions === 'production';
  const files = [document.getElementById('attachment'), document.getElementById('attachment-2')];
  const fileError = document.getElementById('attachment-error');
  const maxTotalBytes = 6 * 1024 * 1024;
  const acceptedExtensions = /\.(pdf|docx|xlsx|pptx|csv|txt|jpe?g|png)$/i;
  let pending = false;
  function resetButton() {
    pending = false;
    button.disabled = !canSubmit;
    button.textContent = isTest ? 'Send Test Message' : 'Send Message';
    form.removeAttribute('aria-busy');
  }
  if (isTest) document.getElementById('test-form-notice').hidden = false;
  function validateAttachments() {
    let bytes = 0;
    let message = '';
    for (const input of files) {
      input.setCustomValidity('');
      const file = input.files[0];
      if (!file) continue;
      bytes += file.size;
      if (!acceptedExtensions.test(file.name) || file.size === 0) {
        message = 'Please select a non-empty PDF, Office document, CSV, TXT, JPG or PNG file.';
        input.setCustomValidity(message);
      }
    }
    if (bytes > maxTotalBytes) {
      message = 'The combined attachment size must be 6 MB or less.';
      const selected = files.find(input => input.files.length);
      if (selected) selected.setCustomValidity(message);
    }
    fileError.textContent = message;
    fileError.hidden = !message;
    return !message;
  }
  for (const input of files) {
    const clear = form.querySelector('[data-clear-file="' + input.id + '"]');
    input.addEventListener('change', () => {
      clear.hidden = !input.files.length;
      validateAttachments();
    });
    clear.addEventListener('click', () => {
      input.value = '';
      clear.hidden = true;
      validateAttachments();
      input.focus();
    });
  }
  resetButton();
  window.addEventListener('pageshow', resetButton);
  form.addEventListener('submit', event => {
    if (!canSubmit || pending || !validateAttachments() || !form.reportValidity()) {
      event.preventDefault();
      form.reportValidity();
      return;
    }
    // Netlify enforces reCAPTCHA and the honeypot on its servers. This check is only for user feedback.
    const token = form.querySelector('[name="g-recaptcha-response"]');
    if (!token || !token.value.trim()) {
      event.preventDefault();
      verificationStatus.textContent = 'Please complete the security verification. If it is unavailable, email MESCA directly.';
      verificationStatus.setAttribute('tabindex', '-1');
      verificationStatus.focus();
      return;
    }
    pending = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    // Native multipart POST transfers files and the CAPTCHA token together. Netlify redirects to the receipt only after processing.
  });
})();
