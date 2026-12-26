# Andika Pramuditya — Portfolio

Minimal, fast-loading static portfolio website built for **Software Engineering**, **IT Support**, and **Systems Administration** roles. Designed for zero-dependency hosting on **GitHub Pages** with all content managed in a single JSON file.

## Features

- **Rebuild & Redesign Records** — Refreshed projects (Ledgerly, TeamWork, Siwida) appear as case cards with a screenshot, stack, and an expandable build-record timeline, alongside the repo, technical notes, and design files.
- **Single JSON Data Source** — Update bio, resume link, disciplines, projects, socials, and contact details in both Indonesian (`id`) and English (`en`) directly in `data/portfolio.json`, with full static HTML fallback when JavaScript is disabled.
- **Bilingual EN / ID Toggle** — Defaults to the visitor's browser language (`navigator.languages`, falling back to `en`) with instant manual toggling in the sticky pill navbar and `localStorage` override persistence.
- **Light & Dark Mode** — Defaults to the visitor's OS/browser color scheme (`prefers-color-scheme`) with live system sync, OKLCH token parity, smooth icon transitions, and zero flash on load.
- **Five-Section Flow** — About, Roles, Skills, Projects, and Contact, linked from both the sticky pill navigation and the footer.
- **Sticky Pill Navigation** — Active section highlight using native CSS `scroll-target-group` with an `IntersectionObserver` fallback and sliding pill animation; collapses into an expandable Menu panel on narrow screens with Escape and outside-click dismissal.
- **Roles Switcher** — Keyboard-accessible tab switcher (`Software engineering`, `IT support`, `IT administration`) that stacks full-width on narrow mobile screens.
- **Skills Matrix** — Grouped capability index covering frontend, backend/data, machine learning, release tooling, and IT operations, driven from `data/portfolio.json`.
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
        ├── dark-pic.png         # Hero portrait cutout (dark mode)
        ├── white-pic.png        # Hero portrait cutout (light mode)
        ├── rfr-sugar-price.png  # Lead project screenshot
        └── projects/            # Rebuild & redesign case screenshots (WebP)
```
