# Andika Pramuditya — Portfolio

Minimal, fast-loading static portfolio website built for **Software Engineering**, **IT Support**, and **Systems Administration** roles. Designed for zero-dependency hosting on **GitHub Pages** with all content managed in a single JSON file.

## Features

- **Role-Focused Pages** — `/software-engineer/`, `/it-support/`, and `/it-administrator/` present only the matching role, CV, contact copy, and relevant projects with role-specific descriptions; `/` remains the all-round portfolio.
- **Role-Specific CVs** — Each focused page links its own PDF from the hero and Contact section; the root page lists all three CVs in Contact.
- **Rebuild & Redesign Records** — Refreshed projects (Ledgerly, TeamWork, Siwida) appear as case cards with a screenshot, stack, and an expandable build-record timeline, alongside the repo and technical notes.
- **Click-to-Enlarge Project Shots** — Project images are links that open a native dialog lightbox with title and description, keyboard support, Esc/backdrop closing, and focus return; without JavaScript they open the full image directly.
- **Single JSON Data Source** — Update bio, role pages and CV paths, disciplines, projects, socials, and contact details in both Indonesian (`id`) and English (`en`) directly in `data/portfolio.json`, with full static HTML fallback when JavaScript is disabled.
- **Bilingual EN / ID Toggle** — Defaults to the visitor's browser language (`navigator.languages`, falling back to `en`) with instant manual toggling in the sticky pill navbar and `localStorage` override persistence.
- **Fixed Dark Console Theme** — Dark blue OKLCH palette with soft blue accent kept as the single visual identity; native UI controls follow the dark color-scheme.
- **Four-Section Flow** — About, Roles, Projects, and Contact, linked from both the sticky pill navigation and the footer.
- **Sticky Pill Navigation** — Active section highlight using native CSS `scroll-target-group` with an `IntersectionObserver` fallback and sliding pill animation; collapses into an expandable Menu panel on narrow screens with Escape and outside-click dismissal.
- **Roles Switcher** — Keyboard-accessible tab switcher (`Software engineering`, `IT support`, `IT administration`) describing shipped project and operational work; stacks full-width on narrow mobile screens.
- **Zero-Dependency Static Hosting** — Plain HTML, CSS, and vanilla JavaScript for instant page loads; the three role pages are regenerated from `data/portfolio.json` with a small zero-dependency Node script.
- **Accessible & Motion-Aware** — Focus-visible rings, semantic landmarks, ARIA states, and full `prefers-reduced-motion` support.

## Project Structure

```text
.
├── index.html                   # All-round portfolio page + static fallback content
├── software-engineer/index.html # Generated role-focused page
├── it-support/index.html        # Generated role-focused page
├── it-administrator/index.html  # Generated role-focused page
├── tokens.css                   # Design tokens (dark OKLCH colors, typography, spacing)
├── base.css                     # Base reset, layout container, and focus/motion defaults
├── styles.css                   # Section layouts, animations, and responsive rules
├── js/
│   └── app.js                   # Language toggle, scrollspy, expandable nav, tabs, copy-email, JSON hydration
├── scripts/
│   └── build-role-pages.mjs     # Rebuilds the three role pages from portfolio.json + index.html
├── data/
│   └── portfolio.json           # Single source of truth for all portfolio content
└── assets/
    ├── document/
    │   ├── CV-Andika-Pramuditya-Software-Engineer.pdf
    │   ├── CV-Andika-Pramuditya-IT-Support.pdf
    │   └── CV-Andika-Pramuditya-IT-Administrator.pdf
    └── images/
        ├── dark-pic.png         # Hero portrait cutout (dark theme)
        ├── rfr-sugar-price.png  # Lead project screenshot
        └── projects/            # Rebuild & redesign case screenshots (WebP)
```

After changing role-page copy, CV paths, or shared header/footer markup, regenerate the focused pages:

```bash
node scripts/build-role-pages.mjs
```
