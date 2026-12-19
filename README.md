# BeetleBeast

![The opening of the page: the name BeetleBeast in front of a sphere of dots](docs/preview.png)

The source of my personal site. It is one page that shows my projects, says what I can do, and tells people how to have a website made.

Live address: `https://beetlebeast.eu`. **It is not set up yet**; see [Publishing](#publishing).

## The page

From top to bottom:

1. **Opening.** My name and "I build websites / apps / browser extensions / games", in front of a large sphere of dots that follows you down the page.
2. **Projects.** A row of boxes. A box opens a popup with pictures or a moving drawing, what the project is, its features, what it is built with, and links if it is public.
3. **What I can do.** Four boxes, each with a small animated scene: a website, a browser extension, an app and a game. The things in these scenes are made up.
4. **About me.** Who I am, and what I work with.
5. **Having a website made.** Four numbered steps, down one line.
6. **Common questions.** Price, time, domain, phones and later changes.
7. **Contact.** A button that opens an email, the address written out, and my GitHub.

On screens 800 px wide or more, the project row stays in place and moves sideways as you scroll. On narrower screens you swipe it. With motion turned off on the device, everything is shown still: the full sentence under the name, finished frames for the scenes and drawings, and the sphere drawn once.

## Built with

- TypeScript and Vite, as a static page. There is no server, database or UI framework.
- GSAP (with ScrollTrigger and SplitText) for scroll motion and the small scenes.
- Canvas for the dot sphere and the three game drawings; HTML, CSS and SVG for the scenes.
- Vitest with happy-dom for the tests.
- playwright-core, only to take project screenshots.

## Run it

Needs Node 24. Run `npm ci` once, then `npm run dev`.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Run the tests once |
| `npm run typecheck` | Check the types |
| `npm run build` | Check the types and build the page into `dist/` |
| `npm run preview` | Serve the built page from `dist/` |
| `npm run shots -- tasktracker <url>` | Retake the TaskTracker screenshots from a running copy of it |

`npm run shots` uses the installed Microsoft Edge. It writes `1.jpg` and `2.jpg` (1280×800) into `public/projects/tasktracker/`, replacing what is there. Requests to TaskTracker's API are answered from `tools/tasktracker-fixtures.json`, so no real data is used. TaskTracker is the only project it has steps for.

## Folders

```
index.html              The page's shell: title, description, and the text shown without JavaScript
scripts/
  content/              What the page says, as plain data
    projects.ts         The projects
    site.ts             Name, tagline, skills, about me, steps, questions, contact
    types.ts            The shape of a project
  main/
    index.ts            Entry point
    App.ts              Puts the sections, popup, sphere and motion together
    ui/                 Sections, project boxes and popup
    motion/             Scroll and entrance animations
    scenes/             Game drawings; demo/ has the four small scenes
    circle/             The dot sphere
    shared/             Small number helpers
styles/
  main.css              The page
  demos.css             The four small scenes
public/                 Copied as is: icon and project pictures
tests/                  Vitest tests
tools/                  The screenshot script and its sample data
docs/                   The picture at the top of this file
.github/workflows/      Publishing
```

## Classes

Behaviour lives in classes; content stays plain data. `App` builds the page from a list of sections, then starts `DotCircle` (the sphere) and `MotionController`.

**`ui/`**

- `Section` is the base of the seven sections: `OpeningSection`, `ProjectsSection`, `SkillsSection`, `AboutSection`, `ProcessSection`, `QuestionsSection`, `ContactSection`.
- `ProjectCard` is one box. `ProjectDialog` is the popup, one `<dialog>` refilled per project.
- `Gallery` (large picture and thumbnails), `LinkRow`, `Cover` (a game's drawing), `RotatingTagline`, `Icon`, `Dom`.

**`motion/`**

- `Animation` is the base: `mount()` sets it up, `revert()` puts the page back.
- `MotionController` picks the animations for the screen width and motion setting, and sets them up again when either changes. If one fails, all are undone and the page stays readable.
- `MotionRules` holds the decisions that need no page: which mode, how far, where.
- One class per effect: `OpeningAnimation`, `AboutAnimation`, `PinnedRowAnimation` (wide), `SwipeRowAnimation` (narrow), `SkillsAnimation`, `ProcessAnimation`, `QuestionsAnimation`, `ContactAnimation`, `PopupAnimation`, `CircleAnimation`, `CirclePathAnimation`, and the smaller `HeadingAnimation`, `CardFloatAnimation` and `CardTiltAnimation`. `CirclePainter` and `TextSplit` help them.

**`scenes/`**

- `CanvasScene` is the base of the drawings: `TowerCover`, `SightCover` (with its `RoomMap`) and `CaveCover`. `SeededRandom` makes their rooms and walls come out the same on every visit.
- `DemoScene` is the base of the small scenes: `WebsiteScene`, `ExtensionScene`, `AppScene`, `GameScene`.
- `PlaybackGate` lets a drawing or scene move only when it is on screen, in a visible tab and motion is allowed. While the popup is open, the row and the scenes behind it rest.

**`circle/`**: `DotCircle`, `SphereGeometry`, `Colour`.

## Change what the page says

Edit `scripts/content/site.ts`.

**Taking clients or not:** set `takingClients`. With `false`, a "closed" sign hangs over the four steps, the steps turn grey, and the contact section asks people to say hello instead of asking for a website. It takes effect once the change is published.

Three things to keep in step:

- `index.html` repeats the tagline, the name, the email address and the GitHub link, for search results and for visitors without JavaScript.
- `tests/sections.test.ts` repeats the large "About me" lines and the four steps.
- A skill's title picks its scene (`SkillsSection.SCENES`). Rename both together.

## Add a project

1. Add its slug to `Slug` in `scripts/content/types.ts`.
2. Give it pictures or a drawing:
   - **Pictures:** at least two, 1280×800, in `public/projects/<slug>/`.
   - **Drawing:** set `cover` to `'tower'`, `'sight'` or `'cave'`, or [add a new one](#add-a-drawing-for-a-game), and leave `images: []`.
3. Add an entry to `scripts/content/projects.ts`: `slug`, `name`, `kind`, `colour` (`#rrggbb`), `blurb`, `features` (at least four), `builtWith`, `images` with alt text, and `links`. A private project gets `links: []`. The order of the list is the order of the boxes, and the first picture is the one on the box.
4. In `tests/render.test.ts`, add the slug to the expected list of boxes, and to the private list if it is private.

## Add a drawing for a game

1. Add a name to `CoverKind` in `scripts/content/types.ts`.
2. In `scripts/main/scenes/`, write a class that extends `CanvasScene`. Give it a `static readonly LABEL` (what a screen reader hears) and a `paint(ctx, width, height, timeMs)` that draws the whole picture for that moment. With motion off, the frame at `CanvasScene.STILL` is shown.
3. Add it to `Cover.SCENES` in `scripts/main/ui/Cover.ts`.
4. Set `cover` on the project.
5. Add the class to `COVERS` in `tests/covers.test.ts`.

## Add a demo scene

A demo scene belongs to a box under "What I can do".

1. In `scripts/main/scenes/demo/`, write a class that extends `DemoScene`. Pass a name, a label and the markup to `super`. In `compose(loop)`, add the tweens and `loop.addLabel(DemoScene.STILL, time)` at the finished moment. The markup as written must already look like that finished moment.
2. Style it under `.demo-<name>` in `styles/demos.css`. The layout for small boxes goes in the `@container stage` block at the end of that file.
3. Add the skill to `site.skills`, and map its title to the class in `SkillsSection.SCENES`.
4. Add the class to `SCENES` in `tests/demos.test.ts`. The tests in that file and in `tests/render.test.ts` expect four scenes; update the number.

## Publishing

`.github/workflows/pages.yml` publishes to GitHub Pages on every push to `main`, or when run by hand from the Actions tab. It installs, tests, builds and uploads `dist/`. Other branches publish nothing.

### Settings needed once

These are not done yet. Do them in this order.

1. In the repository: **Settings → Pages → Source**, choose **GitHub Actions**.
2. Verify the domain for the GitHub account: account **Settings → Pages → Add a domain**, then add the TXT record GitHub shows at the domain's DNS provider.
3. In the repository: **Settings → Pages → Custom domain**, enter `beetlebeast.eu`.
4. Add these DNS records:

   | Name | Type | Value |
   |---|---|---|
   | `@` | A | `185.199.108.153` |
   | `@` | A | `185.199.109.153` |
   | `@` | A | `185.199.110.153` |
   | `@` | A | `185.199.111.153` |
   | `@` | AAAA | `2606:50c0:8000::153` |
   | `@` | AAAA | `2606:50c0:8001::153` |
   | `@` | AAAA | `2606:50c0:8002::153` |
   | `@` | AAAA | `2606:50c0:8003::153` |
   | `www` | CNAME | `beetlebeast.github.io` |

   Keep the existing mail (MX) records, and the records of other subdomains such as `hermidata`.
5. When GitHub has issued the certificate, tick **Enforce HTTPS** on the same Pages screen.
