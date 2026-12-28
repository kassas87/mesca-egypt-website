# MESCA Egypt Website

Official static website for MESCA Egypt, deployed on Netlify.

## Website structure

- Five original home/category pages (existing styling and content).
- Eleven model-specific landing pages under oes/, xrf/, xrd/ and xps/.
- Dedicated service, applications and contact privacy pages; custom 404 page.
- assets/site.js and assets/contact.js: navigation and contact form behavior.
- sitemap.xml, robots.txt, site.webmanifest: search and site metadata.
- images/: original MESCA and OEM assets restored from the owner-provided website archive.

## Build and publish

Run `node scripts/build.mjs` from the repository root. Requires Node.js; no packages or dependency installation. It checks that referenced assets exist and copies only public website files to dist/. Netlify configuration points to this checked output directory.

**Assets restored:** All 16 required original website images are present. The four large laboratory photos were resized to web-friendly 1280-pixel maximum dimension and re-encoded without camera metadata; three image files originally encoded as PNG with a .jpg extension were converted to valid JPEG. No unrelated replacement images were used. Original owner archive remains unchanged. Production publishing remains on hold pending review.

The project preserves the production Formspree endpoint and fields, adds validation limits, a provider-supported honeypot, duplicate-submit prevention, and abort/timeout handling. Turnstile is integrated using the owner-provided **public site key**. Only the exact Cloudflare challenge origin is newly allowed for scripts and frames; the rest of the restrictive CSP is preserved. JavaScript is required for the verification token; visitors can contact MESCA by email if verification fails.

### Isolated CAPTCHA testing and coordinated release

- Netlify's production context retains the existing live contact form. All other build contexts use the separate MESCA Security Test form and clearly label submissions as tests. The build rejects a staging ID that matches the live form. Do not add secret keys to source code.
- The site prevents requests without a current Turnstile token and resets verification after every request. Only Formspree's server-side CAPTCHA protection actually enforces the token against direct requests.
- Enable Turnstile using the secret key **in the staging Formspree dashboard only** until the owner confirms a successful real test submission and that missing-token test submissions are rejected. Do not change the live form settings while the current locked deploy is in service.
- Before releasing, coordinate the production deployment and the live Formspree CAPTCHA setting; check contact delivery immediately, and preserve a rollback plan for both site and Formspree settings. The secret is never committed.
- Restrict-to-domain and provider-side spam settings should be reviewed separately, and do not affect the live form without approval.

### Hosting-side abuse protection

- A documented Netlify code-based catch-all rate limit starts at 240 requests per minute per IP and domain (one project rule). This deliberately conservative threshold allows normal page assets and shared networks. Netlify's managed DDoS protections remain separate.
- Confirm the rule was accepted in the Deploy Preview post-processing log; a successful build by itself does not prove that a rate limit was accepted. Check all canonical routes, assets and the custom 404 again. The initial catch-all self-redirect returned HTTP 301 for missing URLs; the rule now explicitly uses the custom 404 page with non-forced routing to retain existing static files. Recheck the actual preview. Monitor legitimate traffic before tuning the threshold. Do not perform high-volume tests against production.
- Netlify throttling does not apply to direct requests to the Formspree service; server-side Turnstile on the form is required separately. WAF is not enabled by this change.
- DNS and company mail authentication changes are deferred to the owner's DNS/mail provider.

## Tests

Run `node --test tests/*.test.mjs` for mocked contact tests and defensive security regression checks (no messages or attack traffic sent). Run `node scripts/build.mjs --check-only` to validate the required assets. Netlify runs these tests before building. The real Turnstile verification, server-side CAPTCHA enforcement, TLS/headers and form delivery checks remain required. Browser mocks are not a penetration test.

## Release checklist

- Original required images and favicon files restored; local clean build passes. Verify the actual Netlify Deploy Preview before release.
- Review OEM product data and contact privacy notice. Confirm privacy retention, data handling and applicable legal requirements before release.
- Confirm mobile/desktop rendering, links, form delivery with approved test data, and external OEM destinations in the Netlify deploy preview.
- Check TLS, HTTP redirects, response headers (including CSP), and DNS/email SPF/DKIM/DMARC through the hosting and email provider. The initial HSTS max-age is intentionally conservative and does not include subdomains.
- Register sitemap and inspect canonical URLs in Search Console. Verify Google Business Profile and analytics with owner accounts; they are not connected or configured in this branch.
- Do not publish the new branch until all blockers are resolved and the owner approves it.

## Website content and usability review — 27 December 2026

- Expanded all eleven existing model pages with model-specific selection and application guidance, key technical characteristics linked to current OEM information, two visible FAQs, quote links, and current-datasheet requests via MESCA's public email. Where verified OEM PDF links are available, provide them as external brochure links; no fabricated specification sheets or prices.
- Added Technical Resources, WDXRF vs EDXRF, XPS vs XRD, an instrument buying checklist and an Arabic overview (five additive pages). Existing canonical routes and the homepage's four-category gateway, original imagery, branding and section order are preserved. The Arabic page is an overview, not a translation of every page.
- Added distinct social metadata, Product structured data without invented offers or ratings, and intrinsic dimensions on the original images. New resources are linked from the homepage and footer; category pages point to relevant guides.
- Improved tablet/mobile navigation, anchor offsets, responsive contact and technical tables, and made the existing WhatsApp contact explicit. No form endpoint, CAPTCHA, rate limit, security header, DNS or production settings were changed. Do not publish a Deploy Preview artifact; review a production-context build before any coordinated release.
- Earlier preview screenshots confirmed that Netlify accepted the rate-limit rule and that all 19 then-canonical routes and sampled assets returned 200, with a missing URL returning 404. Actual throttling at the threshold has not been load-tested.
- Owner should review literature and each quoted configuration; confirm current equipment availability, company claims and privacy notice. Search Console sitemap submission, Business Profile, analytics/lead tracking, verified case studies, backlinks and any further Arabic translations require separate owner/account access or approval. No third-party analytics installed or consent changes made.
