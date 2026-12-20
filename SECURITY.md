# Security measures

## Website (GitHub Pages)
- Static files only; no third-party scripts, styles or fonts (the Baloo 2 font is self-hosted under the SIL Open Font Licence, `fonts/OFL.txt`).
- Content-Security-Policy (meta tag): scripts, styles, fonts and images from this site only; network calls only to the Apps Script data service; no plugins, no `<base>`, no form posts.
- `referrer` set to `no-referrer`; `robots.txt` and a `noindex` meta tag keep the site out of search engines.
- The site refuses to run inside another site's frame (script check, since Pages cannot send frame headers).
- Question text is always inserted as plain text; only figures drawn by the site's own code are inserted as SVG markup.
- The service worker caches only this site's own files; data-service calls are never cached.
- HTTPS is enforced by GitHub Pages for `*.github.io`.

## Data service (Apps Script)
- Child PIN (4 digits) and parent PIN (6 digits) stored only as salted SHA-256 hashes in Script Properties.
- Lockout after 5 wrong PINs: 15 min, then 1 h, then 24 h; each lockout is logged in the `Security` tab. A parent login clears a child lockout.
- Each login carries a proof of work (about 65,000 SHA-256 attempts in the browser, under a second); a proof is valid for 10 minutes and once only.
- Rate limits per minute: 240 requests in total, 20 login attempts in total, 60 requests per signed-in browser.
- Random session tokens, valid 6 hours, held in the script cache; the parent page needs a parent token.
- Requests over 300,000 characters are refused; batch ids, row counts, field types and string lengths are checked; text that starts with `=`, `+`, `-` or `@` is stored as text, never as a formula.
- The Sheet holds a first name, class, scores and timestamps only.

## Limits of this setup
- GitHub Pages cannot set server headers (HSTS is GitHub's own; frame and CSP headers are replaced by the meta tag and script check above) and offers no firewall or IP blocking.
- Apps Script does not expose caller IP addresses, so limits apply per token and in total, not per device. A person who copies the data-service address from the public code can trigger the PIN lockout and keep the child out for up to 24 hours; the parent PIN clears it.
- A 4-digit PIN keeps siblings and casual visitors out; it is not suitable for sensitive data, which is why none is stored.
