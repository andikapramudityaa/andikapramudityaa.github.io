# Andika Pramuditya — Portfolio

Minimal, fast-loading static portfolio website built for **Software Engineering**, **IT Support**, and **Systems Administration** roles. Designed for zero-dependency hosting on **GitHub Pages** with all content managed in a single JSON file.

## Features

- **Single JSON Data Source** — Update bio, resume link, disciplines, projects, socials, and contact details in both Indonesian (`id`, default) and English (`en`) directly in `data/portfolio.json`, with full static Indonesian HTML fallback when JavaScript is disabled.
- **Bilingual EN / ID Toggle** — Instant language switching in the sticky pill navbar with `localStorage` persistence and automatic indicator realignment.
- **Light & Dark Mode** — OKLCH dark-blue default and light-mode token parity with smooth icon transitions and `localStorage` persistence (no flash on load).
- **Sticky Pill Navigation** — Active section highlight using native CSS `scroll-target-group` with an `IntersectionObserver` fallback and sliding pill animation.
- **Discipline Switcher** — Keyboard-accessible tab switcher (`Software engineering`, `IT support`, `IT administration`) that stacks full-width on narrow mobile screens.
- **Zero Build Step** — Plain HTML, CSS, and vanilla JavaScript for instant page loads and low maintenance.
- **Accessible & Motion-Aware** — Focus-visible rings, semantic landmarks, ARIA states, and full `prefers-reduced-motion` support.

## Project Structure

```text
.
├── index.html                   # Page markup and static fallback content
├── tokens.css                   # Design tokens (Dark/Light OKLCH colors, typography, spacing)
├── base.css                     # Base reset, layout container, and focus/motion defaults
├── styles.css                   # Section layouts, animations, and responsive rules
├── js/
│   └── app.js                   # Theme toggle, scrollspy, tabs, copy-email, JSON hydration
├── data/
│   └── portfolio.json           # Single source of truth for all portfolio content
└── assets/
    ├── document/
    │   └── CV.pdf               # Resume PDF linked from Hero and Contact
    └── images/
        ├── my-pic.png           # Hero portrait cutout
        └── rfr-sugar-price.png  # Lead project screenshot
```

## Local Preview

Because `js/app.js` loads `data/portfolio.json` via `fetch()`, preview the site through a local static server rather than opening `index.html` directly via `file://`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Updating Content

1. **Profile, disciplines, projects, and contact**: Edit `data/portfolio.json`.
2. **Portrait or project screenshots**: Place images in `assets/images/` and update the paths in `data/portfolio.json` (and `index.html` fallback `<img>` tags if desired).
3. **Resume**: Replace `assets/document/CV.pdf` or point `profile.resumeUrl` in `data/portfolio.json` to a new file/URL.

## Deploying to GitHub Pages

1. Push your default branch (e.g., `main`) to GitHub.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select your branch (`main`) and folder **`/ (root)`**, then click **Save**.
5. GitHub Pages will publish the site at:
   - `https://<username>.github.io/` (if the repository is named `<username>.github.io`), or
   - `https://<username>.github.io/<repository-name>/` (for a project repository).

All asset and JSON paths are relative (`./styles.css`, `./js/app.js`, `./data/portfolio.json`, `assets/...`), so the site works cleanly on both root user pages and subpath project pages without extra configuration.
