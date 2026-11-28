# allenop.github.io

Personal portfolio of **Allen H Snowlon**, an AI full-stack developer.

It's plain HTML, CSS and vanilla JS: no build step and no dependencies. It's hosted free on GitHub Pages.

## Files

| File | Purpose |
|---|---|
| `index.html` | All page content (edit text here) |
| `styles.css` | Theme colours live in `:root` at the top |
| `script.js` | Animations: network canvas, typing, counters, tilt, reveals |
| `resume.pdf` | The file behind the "Download resume" buttons (replace to update) |

## Run locally

```bash
python3 -m http.server 8000
```
Then open http://localhost:8000

## Deploy to GitHub Pages

1. Create a **public** repo named exactly `allenop.github.io`.
2. Push these files to the `main` branch.
3. In the repo, open **Settings → Pages**. Under **Source**, choose *Deploy from a branch*, then pick `main` / `root`.
4. The site goes live at **https://allenop.github.io** in about a minute. Every push redeploys it.

## Common edits

- **Add LinkedIn:** in `index.html`, find the commented `LinkedIn` link in the Contact section and uncomment it.
- **Change the rotating roles:** edit the `roles` array in `script.js`.
- **Change colours:** edit `--indigo`, `--violet` and `--orange` in `styles.css`.
