# Emergent Racing — website

Official site of **Emergent Racing**, a STEM Racing team from Limassol, Cyprus.
Static site, no build step: open `index.html` or host the folder anywhere (GitHub Pages, Netlify, Vercel).

## Structure
- `index.html` – all pages (Home, Team, STEM Racing, The Car, Journey, Partners, Contact); each is a `<section class="page" data-page="...">` switched by the URL hash
- `assets/css/style.css` – design system (colours/fonts at the top in `:root`)
- `assets/js/main.js` – animations & interactions; **`CONFIG`** (contact email) and **`TEAM`** (profile bios) are at the top
- `assets/img/` – logo, favicon, banner

## Things to fill in
- `CONFIG.email` in `assets/js/main.js` → the team's real email (contact form opens a pre-filled email to it)
- Social links in the Contact section of `index.html` (search for `TODO`)
- Partner logos: replace an `.slot` in the *Our partners* grid (example in the HTML comment)
- Journal posts: copy an `<article class="post">` block in *Paddock notes*
- Roadmap: move the `tl--done` / `tl--live` classes as milestones are reached
- Andrei's and Alon's full bios in `TEAM` in `main.js`
