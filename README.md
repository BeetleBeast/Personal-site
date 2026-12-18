# Personal site

The source of [beetlebeast.eu](https://beetlebeast.eu): one very animated page that shows my projects, what I can do, and how to reach me.

It is a static page built with Vite and TypeScript, animated with GSAP and a dot sphere drawn on a canvas. There is no server or database. With motion turned off on the device, everything is shown still.

## Scripts

Needs Node 24. Run `npm ci` once.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Run the tests |
| `npm run typecheck` | Check the types |
| `npm run build` | Check the types and build into `dist/` |
| `npm run preview` | Serve the built page |
| `npm run shots -- <slug> <url>` | Take a project's two screenshots from a running copy of it (uses Microsoft Edge) |

A push to `main` tests, builds and publishes the page to GitHub Pages.

## Add a project

1. Add its slug to `Slug` in `scripts/content/types.ts`.
2. Put at least two images in `public/projects/<slug>/`.
3. Add an entry to `scripts/content/projects.ts`: name, colour (`#rrggbb`), blurb, images with alt text, and links. A private project gets `links: []`. The order of the list is the order on the page, and the first image is the cover.
4. Add the slug to the expected list in `tests/render.test.ts`.

`npm run shots` only knows the projects listed in `tools/screenshots.mjs`. To use it for a new one, add its steps there, or take the images yourself.

## Where things are

| Path | What is in it |
|---|---|
| `scripts/content/` | What the page says: projects, skills, contact address |
| `scripts/main/` | Rendering, the project dialog, motion and the dot sphere |
| `styles/main.css` | All styling |
| `public/` | Screenshots and the icon |
