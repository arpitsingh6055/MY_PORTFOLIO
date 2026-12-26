# Arpit Singh · Portfolio

Static site: HTML, one stylesheet, one script. No build step. Vercel serves the folder as it is.

## Preview locally

Run `python -m http.server 8000` in this folder and open http://localhost:8000. Opening `index.html` as a file breaks the root-relative paths.

## Files

| File | What it holds |
|---|---|
| `index.html` | Home page: products, Oracle, background, outdoors, contact |
| `work/<product>/index.html` | Case pages for Referral Scout, SheCare and Teleprompter |
| `styles.css` | All styles. Colours and spacing are at the top; each product has its own colour |
| `main.js` | Teleprompter view switch, photo viewer, copy email, SheCare estimate demo. The pages read in full without it |
| `assets/` | Photos, screenshots, CV, self-hosted font (Instrument Sans, SIL Open Font License) |
| `vercel.json` | Caching and security headers. The content security policy allows only this site's own files, so inline styles and scripts are blocked |

The header and footer are repeated in each page, so change them in all four. A new page also needs a line in `sitemap.xml`. If the domain changes, update the canonical and `og:` links, `sitemap.xml` and `robots.txt`.

## Where the facts come from

SheCare and Teleprompter figures come from the READMEs and docs in their repositories, and the Referral Scout research from its product site. The Coursera AI Study Assistant text comes from its code and README, and its screenshots from its own test pages. The SheCare demo in `main.js` is a port of `app/lib/cycle_engine.dart` for three to six cycles; update it if that method changes.
