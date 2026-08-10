# jett-cunningham.com

Personal site. Single static page, no build step required to deploy.

## Files

| File | Purpose |
|---|---|
| `index.html` | **The deployed page.** Fonts inlined as data URIs — self-contained, no external requests. |
| `_src.html` | Editable source. Same page, but with a `/*__FONTS__*/` marker instead of ~156KB of base64. |
| `fonts.css` | IBM Plex faces, pre-encoded as data URIs. |
| `build.py` | Substitutes `fonts.css` into `_src.html` to produce `index.html`. |
| `images/` | Product photography for the work section. |
| `CNAME` | Custom domain for GitHub Pages. |

## Editing

Edit `_src.html`, never `index.html` — it gets overwritten.

```bash
python3 build.py
```

Then commit both files. The build also asserts that no radio-technology detail leaks into the public page.

## Adding a photo

Drop the image in `images/`, then set it on the relevant work item in `_src.html`:

```html
<div class="plate has-photo" style="background-image: url('images/your-photo.jpg')"></div>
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
