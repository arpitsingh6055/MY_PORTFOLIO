# Arpit Singh · Portfolio

Static site, no build step. Vercel serves it as-is.

## Deploy on Vercel
1. Commit and push this folder to `github.com/arpitsingh6055/MY_PORTFOLIO`.
2. On vercel.com: Add New → Project → import `MY_PORTFOLIO`.
3. Framework preset: **Other**. Leave build command and output directory empty. Deploy.
4. After the first deploy, replace both `https://YOUR-DOMAIN.vercel.app/` placeholders (canonical link and og:image) in `index.html` with the real URL.

## Preview locally
`python -m http.server 8000` in this folder, then open http://localhost:8000
(Opening index.html directly as a file breaks the root-relative paths.)

## Files
- `index.html` – all content
- `styles.css` – design tokens at the top; light and dark themes follow the visitor's system setting
- `main.js` – scroll reveals, count-up numbers, active nav, copy-email. Everything is visible without JS, and motion is off when the visitor has "reduce motion" enabled
- `assets/img/` – photos (WebP) and project screenshots taken from each project's own site; `assets/og.jpg` social preview; CV PDF
