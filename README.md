# Muhammad Sayyid — portfolio

The site at **[www.muhammadsayyid.com](https://www.muhammadsayyid.com)**: an application security
engineer's portfolio built as a reading surface, not a brochure. The claim it has to support is
"this person reads code carefully", so the page is built the same way: every number it prints is
measured by the build that ships it, and every finding it lists can be checked against the
repository it came from.

## What is on it

| Surface | What it is |
| --- | --- |
| **The figure** | A character rendered with three.js from primitives only: no model file, no licence, a few kilobytes of geometry. It wakes when it comes into view, blinks on an uneven timer, breathes, and follows the pointer. |
| **SEC-02** | A walkthrough of one broken-object-level-authorization finding in six beats: the request, the check that was missing, the fix, the test that holds it. The code panel stays beside the prose it belongs to. |
| **Try it** | The reader performs the same request themselves, in the browser, against a simulated API. Nothing leaves the page. |
| **Findings** | Two findings written up in full, and the four others closed in the same review listed with their surface, rating and the commit that closed each. |

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, CSS custom properties for the palette |
| 3D | three.js 0.171, geometry built in code |
| Icons | lucide-react |
| Hosting | Vercel, with Analytics and Speed Insights (the only third-party scripts) |
| Offline | Service worker plus an `/offline` route, so the site installs and opens without a network |

## How it builds

`pnpm build` does not call `next build` directly. It runs `scripts/build.mjs`, which:

1. builds,
2. reads that build's HTML and writes the CSP's script hashes (`.csp-routes.json`, `scripts/csp.mjs`),
3. measures that build (`scripts/metrics.mjs`, gzipped JS and CSS, and a contrast gate that fails the build if a text pair drops below AA),
4. writes `src/data/metrics.json` and builds again,
5. repeats until a build measures the same as the files it was built from,
6. checks the policy still describes the HTML it is about to ship, and fails the build if it does not,
7. stamps `public/sw.js` with this build's version.

The CSP needs the second build for the same reason the metrics do: its hashes come from the HTML, and
`next.config.mjs`, which serves the header, is read before that HTML exists. The build id is derived
from the commit rather than left random, so two builds of the same source are byte-identical and the
second pass ships exactly the HTML the hashes were computed from.

The reason is the metrics block on the page: those figures are imported from `metrics.json`, so they
have to be final *before* the build that ships them. A `prebuild` hook could only ever describe the
previous build. A run that cannot measure something warns and ships the numbers it already has; the
contrast gate is the exception and fails the build.

Current figures, from `src/data/metrics.json` (measured 2026-12-14): 407 KB of JavaScript gzipped
(46 KB application, 361 KB framework), 12.7 KB of CSS, and a 4.67 contrast ratio on the lowest text
pair in use.

## Structure

```
src/
  app/            routes: /, /findings, /findings/[slug], /offline
  components/     39 components: the figure, the walkthrough, the cards, the shell
  data/           findings, walkthroughs and metrics, as typed data, not markup
  lib/            structured data, site metadata
public/           icons, manifest, service worker, .well-known/security.txt
scripts/          the measuring build, the metrics pass, the service-worker stamp
```

The findings are data (`src/data/walkthroughs/`), and the pages are built from them: adding a
finding is one new file and one line in the index, and the routes, the sitemap and the cards follow.

## Accessibility and motion

Colour pairs are gated by measurement, not by eye. `prefers-reduced-motion` is honoured in CSS and
in the figure: the animation stops rather than slowing down, and the character holds still. Focus
states are visible on every interactive element, and the mobile navigation is a real menu with
focus handling, not a hover trap.

## Security

- A Content-Security-Policy on every route, with no `'unsafe-inline'` in `script-src`. The inline
  scripts Next.js writes into each page - the React payload, and the GA4 config - are allowed by
  their own SHA-256 hashes, computed from the HTML of the build being served (`scripts/csp.mjs`) and
  checked against it before the build can finish. A page's hashes are its own: `/findings/sec-02`
  does not carry the home page's, and every path the site did not prerender gets the not-found
  document's set.
- The policy also sets `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and
  `frame-ancestors 'none'`.
- `style-src` still allows `'unsafe-inline'`: the page sets 40+ style attributes from React, and
  tightening that to `style-src-attr` is a separate change.
- Third-party origins are named, not wildcarded beyond the providers that need it: Google Analytics 4
  (`G-WGWDPQMLKR`), Vercel Analytics and Speed Insights, and `googletagmanager.com` for gtag.
- `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and
  `X-Frame-Options` live in `vercel.json`. The CSP lives in `next.config.mjs`, because it is the one
  header whose value has to change with every build.
- Outbound links carry `rel="noopener noreferrer"`.
- `X-Powered-By` is off and production source maps are off.
- `/.well-known/security.txt` follows RFC 9116 for vulnerability reports.

The policy is served as `Content-Security-Policy-Report-Only` while it is being watched on a preview
deployment. Making it enforcing is one word in `next.config.mjs`: drop `-Report-Only` from
`CSP_HEADER`.

## Running it locally

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # the measuring build described above
pnpm start        # serve the production build
```

## Licence

© 2026 Muhammad Sayyid. All rights reserved. The code is here to be read; it is not licensed for
reuse or redistribution.
