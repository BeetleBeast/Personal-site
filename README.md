# BeetleBeast

![The opening of the page: the name BeetleBeast in front of a sphere of dots](docs/preview.png)

The source of my personal site, live at **[beetlebeast.eu](https://beetlebeast.eu/)**. It is one page that shows my projects, says what I can do, and explains how having a website made works.

- [The page](#the-page)
- [Projects on it](#projects-on-it)
- [Built with](#built-with)
- [Run it](#run-it)
- [Change what the page says](#change-what-the-page-says)
- [Head tags, link preview and icons](#head-tags-link-preview-and-icons)
- [Add a project](#add-a-project)
- [Add a drawing](#add-a-drawing)
- [Add a demo scene](#add-a-demo-scene)
- [How it is put together](#how-it-is-put-together)
- [Tests](#tests)
- [Publishing](#publishing)

## The page

On a wide screen the page is one map that a camera flies across: home, projects (with a place for each one), what I can do, about me, now and contact. Project cards, the long thin buttons at the sides, the small map at the bottom, arrow keys, the mouse wheel and the peeking neighbours all move the camera, and each place has its own address, such as `beetlebeast.eu/#projects`. On a narrow screen, or with motion turned off, it is one scrolling page.

The scrolling page, from top to bottom:

1. **Opening.** My name and "I build websites / apps / browser extensions / games", in front of a large sphere of dots that follows you down the page.
2. **Projects.** A row of boxes. A box opens a popup with pictures or a moving drawing, what the project is, its features, what it is built with, and links if it has any.
3. **What I can do.** Four boxes, each with a small animated scene: a website, a browser extension, an app and a game. The things in these scenes are made up.
4. **About me.** Who I am, and what I work with.
5. **Having a website made.** Four numbered steps, joined by one line that draws itself as you scroll.
6. **Common questions.** Price, time, domain, phones and later changes.
7. **Contact.** A button that opens an email, the address written out, and my GitHub.

The page is currently set to **not taking clients**: a "closed" sign hangs over the four steps and the contact section asks people to say hello. See [Change what the page says](#change-what-the-page-says).

### Screen size and motion

| Device | What happens |
|---|---|
| 800 px wide or more | The map. A card opens its project's own place |
| Narrower | A scrolling page; you swipe the project row, and a box opens a popup |
| Motion turned off | A scrolling page with everything still: the full sentence under the name, finished frames for the scenes and drawings, and the sphere drawn once |

In the map, scrolling inside a place scrolls it; scrolling past its end flies on to the next one. Arrow keys move to the neighbour in that direction and Escape goes one level up.

Drawings and scenes only move while they are on screen, in a visible tab and not behind the popup. If an animation fails to start, all motion is undone and the page stays readable. Without JavaScript the page shows my name, one line about what I build, my email address and my GitHub.

## Projects on it

| Project | What it is | Shown with | Links on the page |
|---|---|---|---|
| Hermidata | Browser extension for Chrome and Firefox | Drawing of its popup on the box; recordings and pictures when opened | [Website](https://hermidata.beetlebeast.eu/), [Chrome](https://chromewebstore.google.com/detail/hermidata/pdamdoiakmlbfeaiiebcjbpcmhhejfhg), [Firefox](https://addons.mozilla.org/firefox/addon/hermidata/), [GitHub](https://github.com/BeetleBeast/Hermidata) |
| TaskTracker | Self-hosted web and Android app | Drawing of a board on the box; recordings and pictures when opened | [GitHub](https://github.com/BeetleBeast/TaskTracker) |
| Gatch Tower | Story game | Drawing of a tower | [GitHub](https://github.com/BeetleBeast/Gatch_Tower) |
| Umbrik | Stealth heist game | Recordings of the game and pictures | None, it is private |
| Marik | Exploration game | Drawing of a cave | None, it is private |

## Built with

- **TypeScript** and **Vite**, as a static page. There is no server, database or UI framework.
- **GSAP**, with ScrollTrigger and SplitText, for the scroll motion and the small scenes.
- **Canvas** for the dot sphere and the drawings; HTML, CSS and SVG for the scenes.
- **Vitest** with happy-dom for the tests.
- **playwright-core** and **ffmpeg**, only to take project screenshots and recordings.

## Run it

You need Node 24, the version the publishing workflow uses.

```sh
npm ci
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Run the tests once |
| `npm run typecheck` | Check the types |
| `npm run build` | Check the types and build the page into `dist/` |
| `npm run preview` | Serve the built page from `dist/` |
| `npm run shots -- tasktracker <web url> <phone url>` | Retake the TaskTracker pictures from a running copy of it |
| `npm run clips -- tasktracker <web url>` | Record the TaskTracker clips from a running copy of it |
| `npm run clips -- hermidata <extension folder>` | Record the Hermidata clips from a built copy of the extension |

`npm run shots` uses the installed Microsoft Edge. It writes two slides, `task` and `phone`, (1280×800) into `public/projects/tasktracker/`, replacing what is there; their headlines are in `tools/screenshots.mjs`. Requests to TaskTracker's API are answered from `tools/tasktracker-fixtures.json`, so no real data is used. TaskTracker is the only project it has steps for.

`npm run clips` films the apps in stages. It takes stills of the real app at every step, with browser zoom so the text is large and the whole page still fits, then lights up what is pressed and fades to the next step. There is no mouse pointer. Each clip becomes a silent 1280×800 MP4 loop with its first frame as a JPEG next to it, in `public/projects/<slug>/`: `board-clip` and `week-clip` for TaskTracker, `save-clip`, `library-clip` and `reading-clip` for Hermidata. It needs `ffmpeg` on the PATH and the installed Microsoft Edge. The steps of each clip are in `tools/clips/`, and `stage.mjs` there does the drawing.

- **TaskTracker** uses the same web address and fixtures as the pictures above, so no real data is used.
- **Hermidata** loads the extension folder (its repo root, with `manifest.json` and a built `dist/`, so run `npm run build` there first) into a fresh Edge profile and writes a made-up library into it first: fictional titles with drawn covers, from `tools/hermidata-seed.mjs`. Your own library is never touched. The popup is the real one, shown over a made-up chapter page. A window opens while it films.

The two addresses are dev servers started in TaskTracker's `TaskTracker.Web` folder (the API is not needed), here in PowerShell, each in its own terminal:

```powershell
npm run dev                                                                  # web: http://127.0.0.1:5173/
$env:VITE_API_BASE = 'http://127.0.0.1:5198'; npx vite --mode phone --port 5198   # phone: http://127.0.0.1:5198/
```

## Change what the page says

Most of the words are plain data in two files:

| File | Holds |
|---|---|
| `scripts/content/site.ts` | Name, tagline, email, GitHub, skills, about me, steps, common questions, taking clients |
| `scripts/content/projects.ts` | The projects |

Some short lines are written in the classes in `scripts/main/ui/` instead, such as the headings "Projects" and "What I can do", the text of the contact section and the closed sign.

**Extra content,** each shown only once written:

| Field | Where it shows |
|---|---|
| `site.now`: `{ date, title, text }` | A "Lately" recap section and place |
| `site.about.timeline`: `{ year, text }` | Under "About me" |
| `story` on a project: `{ problem, hard, solved }` | In that project's popup and place |

**Taking clients or not:** set `takingClients` in `site.ts`. With `false`, a "closed" sign hangs over the four steps, the steps turn grey, and the contact section asks people to say hello. With `true`, the sign goes, the contact section asks them to ask for a website, and the map gets one place for the steps and one for the questions. While `false`, the map leaves those out. The change shows once it is published.

**Keep these in step:**

| If you change | Also change |
|---|---|
| The name, tagline, email address or GitHub link | `index.html`, which repeats them for search results, shared links and visitors without JavaScript |
| The name or the look of the opening | `docs/preview.png` and `public/og-image.png` |
| The large "About me" lines, or the four steps | `tests/sections.test.ts`, which repeats them |
| The number of questions or "About me" paragraphs, or the stack labels | The expected values in `tests/sections.test.ts` |
| A skill's title | `SkillsSection.SCENES`, which picks its scene by that title |

## Head tags, link preview and icons

`index.html` holds the tab title, the description, the canonical address `https://beetlebeast.eu/`, the Open Graph and Twitter card tags used when the link is shared, and a short schema.org `Person` block for search engines.

| File | What it is | Made from |
|---|---|---|
| `public/favicon.svg` | Tab icon | The SVG is the source |
| `public/apple-touch-icon.png` | iPhone home screen icon, 180×180 | `favicon.svg` |
| `public/og-image.png` | Picture on a shared link, 1200×630 | `docs/preview.png`, cropped |

No command makes these two PNGs, so remake them by hand when their source changes.

- The sharing tags need absolute addresses. If the domain changes, update every `https://beetlebeast.eu/` in `index.html`.
- `theme-color` is the same colour as `--bg` in `styles/main.css`.

## Add a project

1. Add its slug to `Slug` in `scripts/content/types.ts`.
2. Give it pictures or a drawing:
   - **Pictures:** at least two, 1280×800, in `public/projects/<slug>/`. A picture can also get a `video`: a short silent looping MP4 of the same size, with its first frame as the picture. It plays on the box and in the large frame, and with motion off the picture stays.
   - **Drawing:** set `cover` to `'tower'`, `'cave'`, `'popup'` or `'board'`, or [add a new one](#add-a-drawing). It moves on the box. With `images: []` it is also shown when the project is opened; otherwise the pictures are.
3. Add an entry to `scripts/content/projects.ts`: `slug`, `name`, `kind`, `colour` (`#rrggbb`), `blurb`, `features` (at least four), `builtWith`, `images` with alt text, and `links`. A private project gets `links: []`. The order of the list is the order of the boxes, and the first picture is the one on the box.
4. In `tests/render.test.ts`, add the slug to the expected list of boxes, and to the private list if it is private.
5. Add it to the table under [Projects on it](#projects-on-it).

## Add a drawing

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

## How it is put together

```
index.html              The page's shell: head tags, and the text shown without JavaScript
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
    map/                The wide screen's map: places, camera and controls
    scenes/             Game drawings; demo/ has the four small scenes
    circle/             The dot sphere
    shared/             Small number helpers
styles/
  main.css              The page
  demos.css             The four small scenes
  map.css               The wide screen's map
public/                 Copied as is: icons, link preview picture and project pictures
tests/                  Vitest tests
tools/                  The screenshot and recording scripts and their sample data
docs/                   The picture at the top of this file
.github/workflows/      Publishing
```

Behaviour lives in classes; content stays plain data. `App` builds the page from a list of sections, then starts `DotCircle` (the sphere) and `MotionController`. A new section goes in `App.sections()`, and its animation in `MotionController`.

**`ui/`**

- `Section` is the base of the seven sections: `OpeningSection`, `ProjectsSection`, `SkillsSection`, `AboutSection`, `ProcessSection`, `QuestionsSection`, `ContactSection`.
- `ProjectCard` is one box. `ProjectDialog` is the popup, one `<dialog>` refilled per project.
- `Gallery` (large picture and thumbnails), `Clip` (a looping recording), `PauseButton` (pauses everything that `PlaybackGate` governs), `LinkRow`, `Cover` (a game's drawing), `ClosedSign`, `RotatingTagline`, `Icon`, `Dom`.

**`motion/`**

- `Animation` is the base: `mount()` sets it up, `revert()` puts the page back.
- `MotionController` picks the animations for the screen width and motion setting, and sets them up again when either changes.
- `MotionRules` holds the decisions that need no page: which mode, how far, where.
- One class per effect: `OpeningAnimation`, `MapAnimation` (wide), and for the narrow scrolling page `SwipeRowAnimation`, `AboutAnimation`, `SkillsAnimation`, `ProcessAnimation`, `QuestionsAnimation`, `ContactAnimation`, `PopupAnimation`, `CircleAnimation`, `CirclePathAnimation`, and the smaller `HeadingAnimation`, `CardFloatAnimation` and `CardTiltAnimation`. `CirclePainter` and `TextSplit` help them.

**`map/`**

- `MapRules` holds where every place is and where a move leads; `WheelTravel` turns wheel events into single moves.
- `MapBuilder` turns the sections into places, `Camera` moves them, `MapInput` handles keys, wheel and pointer, and `CardFlight` and `Arrival` carry things into view. `EdgeButtons` puts a button on each side that leads somewhere; `EdgeRibbon` draws the sphere pulled thin inside it.

**`scenes/`**

- `CanvasScene` is the base of the drawings: `TowerCover`, `CaveCover`, `PopupCover` and `BoardCover`. `SeededRandom` makes the cave's walls come out the same on every visit.
- `DemoScene` is the base of the small scenes: `WebsiteScene`, `ExtensionScene`, `AppScene`, `GameScene`.
- `PlaybackGate` decides when a drawing, scene or recording may move, and holds the visitor's own pause for all of them.

**`circle/`**: `DotCircle`, `SphereGeometry`, `DotSprite`, `Colour`.

## Tests

`npm test` runs them all.

| File in `tests/` | Covers |
|---|---|
| `render.test.ts` | The project boxes, the popup, the contact address and the scenes |
| `sections.test.ts` | Section order, "About me", the steps, the questions and their motion |
| `clients.test.ts` | The page with `takingClients` on and off |
| `images.test.ts` | Every project has a drawing or two pictures, and each listed picture exists |
| `dialog.test.ts` | The popup |
| `clip.test.ts` | When recordings play, pause and stop, on the box and in the popup |
| `motion.test.ts` | The scroll and entrance motion (`motionFakes.ts` stands in for the device) |
| `map.test.ts` | Where places are and where moves lead |
| `mapMode.test.ts` | Moving around the map |
| `content.test.ts` | The "Lately" recap and project stories |
| `circle.test.ts` | The dot sphere |
| `covers.test.ts` | The game drawings |
| `demos.test.ts` | The small scenes |
| `tagline.test.ts` | The changing word under the name |

## Publishing

`.github/workflows/pages.yml` publishes to GitHub Pages on every push to `main`, or when run by hand from the Actions tab. It installs, tests, builds and uploads `dist/`, so a failing test or build publishes nothing. Pushes to other branches publish nothing.

The domain `beetlebeast.eu` is set in the repository's Pages settings, with HTTPS enforced. Vite builds with relative paths (`base: './'`), so the built page also works from a subfolder.
