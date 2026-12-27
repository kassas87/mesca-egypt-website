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

The project preserves the Formspree endpoint and existing contact form fields. The front end adds an explicit POST fallback, validation limits, a provider-supported honeypot, duplicate-submit prevention, and abort/timeout handling. Provider-side validation, anti-abuse settings, successful delivery and retention policy must be confirmed by the owner.

## Tests

Run `node --test tests/*.test.mjs` for mocked contact tests and defensive security regression checks (no messages or attack traffic sent). Run `node scripts/build.mjs --check-only` to validate the required assets. Netlify runs these tests before building. The real browser/deploy-preview, TLS and form delivery checks remain required.

## Release checklist

- Original required images and favicon files restored; local clean build passes. Verify the actual Netlify Deploy Preview before release.
- Review OEM product data and contact privacy notice. Confirm privacy retention, data handling and applicable legal requirements before release.
- Confirm mobile/desktop rendering, links, form delivery with approved test data, and external OEM destinations in the Netlify deploy preview.
- Check TLS, HTTP redirects, response headers (including CSP), and DNS/email SPF/DKIM/DMARC through the hosting and email provider. The initial HSTS max-age is intentionally conservative and does not include subdomains.
- Register sitemap and inspect canonical URLs in Search Console. Verify Google Business Profile and analytics with owner accounts; they are not connected or configured in this branch.
- Do not publish the new branch until all blockers are resolved and the owner approves it.
