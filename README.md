# MESCA Egypt Website

Official static website for MESCA Egypt, deployed on Netlify.

## Website structure

- Five original home/category pages (existing styling and content).
- Eleven model-specific landing pages under oes/, xrf/, xrd/ and xps/.
- Dedicated service, applications and contact privacy pages; custom 404 page.
- assets/site.js and assets/contact.js: navigation and contact form behavior.
- sitemap.xml, robots.txt, site.webmanifest: search and site metadata.
- images/: original MESCA and OEM assets required for the website (not present in the audited main branch).

## Build and publish

Run `node scripts/build.mjs` from the repository root. Requires Node.js; no packages or dependency installation. It checks that referenced assets exist and copies only public website files to dist/. Netlify configuration points to this checked output directory.

**Release blocked:** The audited repository does not contain the original images/ directory. Recover those actual assets from the current live deploy/archive before deploying. Do not substitute generic equipment images or remove the existing branding. Existing favicon files should be retained.

The project preserves the Formspree endpoint and existing contact form fields. The front end adds an explicit POST fallback, validation limits, a provider-supported honeypot, duplicate-submit prevention, and abort/timeout handling. Provider-side validation, anti-abuse settings, successful delivery and retention policy must be confirmed by the owner.

## Tests

Run `node --test tests/contact.test.mjs` for mocked form tests (no messages sent). Run `node scripts/build.mjs --check-only` to list missing assets. The real browser/deploy-preview, TLS and form delivery checks are still required.

## Release checklist

- Verify original images and favicon files restored; confirm a real clean build.
- Review OEM product data and contact privacy notice. Confirm privacy retention, data handling and applicable legal requirements before release.
- Confirm mobile/desktop rendering, links, form delivery with approved test data, and external OEM destinations in the Netlify deploy preview.
- Check TLS, HTTP redirects, response headers (including CSP), and DNS/email SPF/DKIM/DMARC through the hosting and email provider. The initial HSTS max-age is intentionally conservative and does not include subdomains.
- Register sitemap and inspect canonical URLs in Search Console. Verify Google Business Profile and analytics with owner accounts; they are not connected or configured in this branch.
- Do not publish the new branch until all blockers are resolved and the owner approves it.
