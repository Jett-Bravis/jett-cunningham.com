# jett-cunningham.com

Personal site. The homepage is an interactive 3D page; the original one-pager lives at `/work/`.

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css`, `js/` | **3D homepage.** Hand-written, no build step. three.js 0.160.0 loads from jsDelivr, fonts from Google Fonts. |
| `js/core.js`, `js/main.js` | Shared helpers, and the scroll camera and pointer handling. Each other file in `js/` is one scene. |
| `work/index.html` | **Built page at `/work/`.** Fonts inlined as data URIs. |
| `_src.html` | Editable source for `/work/`, with a `/*__FONTS__*/` marker instead of ~156KB of base64. |
| `fonts.css` | IBM Plex faces, pre-encoded as data URIs. |
| `build.py` | Builds `work/index.html`, and checks both pages against `.blocklist`. |
| `images/` | Product photography and the share image. |
| `CNAME` | Custom domain for GitHub Pages. |

## Editing

Homepage: edit the files directly. Preview with `python3 -m http.server` from this folder.

`/work/`: edit `_src.html`, never `work/index.html`, which gets overwritten.

```bash
python3 build.py
```

Run the build after editing either page. It also asserts that no radio-technology detail leaks into the public pages.

## Adding a photo

Drop the image in `images/`, then set it on the relevant work item in `_src.html`:

```html
<div class="plate has-photo" style="background-image: url('../images/your-photo.jpg')"></div>
```

The `has-photo` class hides the placeholder label. Rebuild afterwards.

## Fonts

IBM Plex Sans, IBM Plex Sans Condensed and IBM Plex Mono, by IBM.
Licensed under the SIL Open Font License 1.1 — https://github.com/IBM/plex/blob/master/LICENSE.txt

## Deployment

Hosted on **Cloudflare Pages**, connected to this GitHub repo. Any push to `main`
redeploys automatically — there is no manual deploy step.

- Live: https://jett-cunningham.com
- DNS: Cloudflare (zone `jett-cunningham.com`), record managed by Pages
- `CNAME` is a leftover from the GitHub Pages route. Inert under Cloudflare Pages; harmless.

```bash
python3 build.py && git add -A && git commit -m "Update site" && git push
```
