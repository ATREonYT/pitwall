# Emergent Racing — website

Official site of **Emergent Racing**, a STEM Racing team from Limassol, Cyprus.
Static site, no build step: open `index.html` or host the folder anywhere (GitHub Pages, Netlify, Vercel).

## Structure
- `index.html` – all pages (Home, Team, STEM Racing, Journey, Partners, Contact); each is a `<section class="page" data-page="...">` switched by the URL hash
- `assets/css/style.css` – design system (colours/fonts at the top in `:root`)
- `assets/js/main.js` – animations & interactions; **`CONFIG`** (contact email) and **`TEAM`** (profile bios) are at the top
- `assets/img/` – logo, favicon, banner

## Updating the site
- Contact details: `CONFIG` in `assets/js/main.js`, plus the contact page, menu and footer in `index.html` (ak@emergentracing.com, +357 96737009)
- Social links: none are shown yet; add them to the menu and contact page once the profiles are ready
- Roadmap: move the `tl--done` / `tl--live` classes as milestones are reached
- Packages: *Partners* section in `index.html`. Keep them in line with the sponsor leaflet, but never put prices, budgets or car designs on the site: everything in this repo is public
- STEM Racing photos are from Wikimedia Commons; keep the credit line under them in `index.html`
