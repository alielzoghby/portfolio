# Ali Darwish, portfolio site

A static, deployable portfolio for Ali Darwish, senior frontend engineer (Angular / React).
No framework, no CMS, no runtime dependencies fetched from the network.

## Run it

Any static server works:

```bash
npm run serve          # python3 -m http.server 8080
# open http://localhost:8080
```

Serve it rather than double-clicking `index.html`: browsers restrict `file://` for fonts and
modules, so a local server is the honest test of what a visitor sees.

## Build

`assets/js/app.js` is a bundle of `src/main.js` + `src/hero.js` + Three.js (aliased to
`vendor/three.module.min.js`). Rebuild after editing anything in `src/`:

```bash
npm install            # esbuild + puppeteer-core (dev only)
npm run build
```

HTML and CSS are plain files (`index.html`, `assets/css/style.css`), editable directly.

## Deploy

Upload the folder to any static host: Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3.
Nothing server-side is required. `node_modules/`, `src/`, `shots.js` and `package*.json` are
build-only and can be left out of the upload (keep `index.html`, `assets/`, `vendor/`).

## What is in it

- `index.html` all content, one page: hero, selected work, experience, toolkit, about, contact.
- `assets/css/style.css` design tokens, layout, motion, both themes, reduced-motion fallbacks.
- `assets/css/fonts.css` + `assets/fonts/` self-hosted Inter Tight, Instrument Serif, JetBrains Mono.
- `src/hero.js` the Three.js scene: a fibonacci-distributed point shell displaced in a vertex
  shader, tinted between two palette colours, moved by pointer and scroll.
- `src/main.js` theme toggle (View Transitions API circular reveal), scroll reveals, nav state,
  progress bar, card pointer glow, copy-email, custom cursor.
- `shots.js` headless screenshot script used for visual checks.

## Notes

- Theme is stored in `localStorage` (`ad-theme`) and defaults to the system preference.
  `?theme=light` or `?theme=dark` forces one for previews and screenshots.
- Motion respects `prefers-reduced-motion`; the shader renders a single frame instead of looping.
- Content comes from Ali's CV (FlowCV) and the projects he confirmed building. Improvement
  percentages were left out on his instruction, and his phone number is not published.
