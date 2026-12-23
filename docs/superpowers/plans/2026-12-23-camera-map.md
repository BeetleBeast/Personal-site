# Camera Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On wide screens with motion, turn the scrolling page into one map that a camera flies across.

**Architecture:** The existing `<main>` becomes the world and its sections become places, moved by one transform. Everything the map adds (positions, project places, home cards, corner map, listeners) is made by `MapAnimation` in the `full` motion mode and undone on revert, so the scrolling page's markup stays as it is. Decisions with no DOM live in `MapRules`, as `MotionRules` does today.

**Tech Stack:** TypeScript, Vite, GSAP, Vitest with happy-dom. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-23-camera-map-design.md`

## Global Constraints

- Map only at `width >= MotionRules.NARROW` (800) with motion allowed, which is `MotionMode` `'full'`. `'swipe'` and `'still'` look and behave as today.
- A flight takes about 1 second and can be redirected at any moment.
- Behaviour in classes, content as plain data in `scripts/content/`. Write no content: `now`, `timeline` and `story` stay empty.
- If anything in the map throws while mounting, `MotionController`'s existing revert leaves the plain page.
- **Do not commit.** Leave all changes in the working tree. Where a task would end in a commit, it ends with `npm test && npm run typecheck` passing.

## Review Focus

- Opening `/#about` or `/#projects/hermidata` directly: the camera starts there and the browser's own anchor scroll does not shift the map. (Task 3)
- An unknown address such as `#nope` or `#projects/nope`: home, no error. (Task 1)
- A trackpad's long momentum scroll: one flight, not several. (Task 5)
- Window resized across 800 px while in a project place: the plain page is intact, and widening again returns to that place. (Task 4)
- Arrow keys or wheel while focus is in a control, or with Ctrl held (zoom): the map does not travel. (Task 5)

---

### Task 1: Map decisions

**Files:**
- Create: `scripts/main/map/MapRules.ts`, `scripts/main/map/WheelTravel.ts`
- Test: `tests/map.test.ts`

**Interfaces:**
- Produces:
  - `type PlaceId = 'home' | 'projects' | 'skills' | 'about' | 'now' | 'hire' | 'contact' | \`projects/${Slug}\``
  - `interface Place { id: PlaceId; label: string; column: number; row: number }`
  - `interface MapOptions { takingClients: boolean; hasNow: boolean; projects: readonly Project[] }`
  - `type Direction = 'left' | 'right' | 'up' | 'down'`
  - `MapRules.places(options: MapOptions): Place[]`
  - `MapRules.fromHash(hash: string, places: Place[]): PlaceId` and `MapRules.toHash(id: PlaceId): string` (home is `''`)
  - `MapRules.neighbour(from: PlaceId, direction: Direction, places: Place[]): PlaceId | null`
  - `MapRules.next(from: PlaceId, step: 1 | -1, places: Place[]): PlaceId | null`
  - `MapRules.parent(id: PlaceId): PlaceId | null`
  - `MapRules.PITCH = 0.86` (cell size as a share of the viewport)
  - `MapRules.placeAt(x: number, y: number, current: Place, viewport: { width: number, height: number }, places: Place[]): PlaceId | null` (x, y in viewport pixels)
  - `MapRules.flightZoom(cells: number): number` (lowest zoom during a flight)
  - `MapRules.spot(id: PlaceId): { x: number, y: number, radius: number }` (the sphere's place on screen)
  - `new WheelTravel().push(delta: number, timeMs: number, atEdge: boolean): 1 | -1 | 0`

Cells (column, row): home 0,0 · projects 1,0 · project *i* 2, *i*−2 · skills 1,1 · about −1,0 · now 0,−1 · contact 0,1 · hire −1,1. Labels: Home, Projects, the project's name, What I can do, About, Now, Contact, Having a website made.

Tour for `next`: home, projects, skills, about, now, hire, contact, skipping places that do not exist. From a project place, `1` gives skills and `-1` gives projects.

- [ ] **Step 1: Write the failing tests**

```ts
const base = { takingClients: false, hasNow: false, projects }
const ids = (o = base) => MapRules.places(o).map(p => p.id)

test('optional places exist only when they have something', () => {
    expect(ids()).not.toContain('now')
    expect(ids()).not.toContain('hire')
    expect(ids({ ...base, hasNow: true, takingClients: true })).toEqual(expect.arrayContaining(['now', 'hire']))
    expect(ids()).toContain('projects/hermidata')
})
test('addresses', () => {
    const places = MapRules.places(base)
    expect(MapRules.fromHash('#projects/marik', places)).toBe('projects/marik')
    for (const bad of ['', '#', '#nope', '#projects/nope', '#now']) expect(MapRules.fromHash(bad, places)).toBe('home')
    expect(MapRules.toHash('home')).toBe('')
    expect(MapRules.toHash('about')).toBe('#about')
})
test('moving about', () => {
    const places = MapRules.places(base)
    expect(MapRules.neighbour('home', 'right', places)).toBe('projects')
    expect(MapRules.neighbour('home', 'left', places)).toBe('about')
    expect(MapRules.neighbour('home', 'up', places)).toBeNull()
    expect(MapRules.next('skills', 1, places)).toBe('about')
    expect(MapRules.next('about', 1, places)).toBe('contact')
    expect(MapRules.next('home', -1, places)).toBeNull()
    expect(MapRules.next('projects/marik', 1, places)).toBe('skills')
    expect(MapRules.parent('projects/marik')).toBe('projects')
    expect(MapRules.parent('about')).toBe('home')
    expect(MapRules.parent('home')).toBeNull()
})
test('a peeking neighbour is found under the pointer', () => {
    const places = MapRules.places(base)
    const home = places.find(p => p.id === 'home')!
    const view = { width: 1000, height: 800 }
    expect(MapRules.placeAt(980, 400, home, view, places)).toBe('projects')
    expect(MapRules.placeAt(500, 400, home, view, places)).toBeNull()
})
test('longer flights pull back further, within limits', () => {
    expect(MapRules.flightZoom(3)).toBeLessThan(MapRules.flightZoom(1))
    expect(MapRules.flightZoom(1)).toBeLessThan(1)
    expect(MapRules.flightZoom(20)).toBeGreaterThanOrEqual(0.55)
})
test('one wheel gesture makes one flight', () => {
    const wheel = new WheelTravel()
    expect(wheel.push(400, 0, false)).toBe(0)
    expect(wheel.push(60, 10, true)).toBe(0)
    expect(wheel.push(60, 20, true)).toBe(1)
    for (let t = 30; t < 1500; t += 30) expect(wheel.push(80, t, true)).toBe(0)
    expect(wheel.push(-120, 2000, true)).toBe(-1)
})
```

- [ ] **Step 2:** Run `npx vitest run tests/map.test.ts`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement both classes.** `WheelTravel`: travel once the delta gathered at an edge reaches 100 in one direction, then stay locked until 200 ms pass with no wheel event; a change of direction or `atEdge === false` empties the total.
- [ ] **Step 4:** Run the same command. Expected: PASS. Then `npm run typecheck`.

---

### Task 2: New content on the page

**Files:**
- Modify: `scripts/content/types.ts`, `scripts/content/site.ts`, `scripts/main/ui/AboutSection.ts`, `scripts/main/ui/ProjectDialog.ts`, `scripts/main/App.ts`, `styles/main.css`
- Create: `scripts/main/ui/NowSection.ts`, `scripts/main/ui/ProjectView.ts`
- Test: `tests/content.test.ts`

**Interfaces:**
- Produces:
  - `interface NowEntry { date: string; title: string; text: string }`, `interface TimelineEntry { year: string; text: string }`, `interface ProjectStory { problem: string; hard: string; solved: string }`
  - `site.now: readonly NowEntry[]` and `site.about.timeline: readonly TimelineEntry[]`, both `[]`; `Project.story?: ProjectStory`
  - `new NowSection(entries: readonly NowEntry[])`, section id `now`, `h2` "Now", list `.now`. `App.sections()` includes it after `about`, only when entries exist.
  - `ProjectView.build(project: Project, cover: Cover | null, titleId: string): HTMLElement`, the `.popup` grid without a close button. `ProjectDialog` uses it with `'project-dialog-title'` and adds its close button.

Story headings in `ProjectView`: "The problem", "The hard part", "How I solved it", after the features.

- [ ] **Step 1: Write the failing tests**

```ts
test('an empty Now list adds no section', () => {
    new App(root).render()
    expect(root.querySelector('#now')).toBeNull()
})
test('Now entries are listed', () => {
    const el = new NowSection([{ date: 'December 2026', title: 'A', text: 'B' }]).render()
    expect(el.id).toBe('now')
    expect(el.querySelector('h2')!.textContent).toBe('Now')
    expect(el.querySelector('.now')!.textContent).toContain('December 2026')
})
test('a story is shown only for a project that has one', () => {
    const plain = ProjectView.build(projects[0]!, null, 't')
    expect(plain.textContent).not.toContain('The hard part')
    const told = ProjectView.build({ ...projects[0]!, story: { problem: 'P', hard: 'H', solved: 'S' } }, null, 't')
    expect(told.textContent).toContain('The hard part')
    expect(told.querySelector('h2')!.id).toBe('t')
})
```

- [ ] **Step 2:** Run `npx vitest run tests/content.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** The timeline is a `dl.about-timeline` after the stack, omitted when empty, styled like `.about-stack`.
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: all pass, existing tests unchanged.

---

### Task 3: The map replaces the pinned row

**Files:**
- Create: `scripts/main/map/Camera.ts`, `scripts/main/map/MapBuilder.ts`, `scripts/main/motion/MapAnimation.ts`, `styles/map.css`
- Modify: `scripts/main/motion/MotionController.ts`, `OpeningAnimation.ts`, `CirclePathAnimation.ts`, `CardFloatAnimation.ts`, `MotionRules.ts`, `scripts/main/index.ts` (import `map.css`), `styles/main.css` (remove the `[data-motion="full"]` row rules and `.row-progress`)
- Delete: `scripts/main/motion/PinnedRowAnimation.ts`
- Test: `tests/mapMode.test.ts`; update `tests/motion.test.ts`, `tests/sections.test.ts`

**Interfaces:**
- Consumes: `MapRules`, `Place`, `PlaceId` (Task 1).
- Produces:
  - `new Camera(world: HTMLElement)`; `flyTo(place: Place, instant?: boolean): void`; `readonly state: { x: number, y: number, zoom: number }` (x, y in cells); `revert(): void`
  - `new MapBuilder(main: HTMLElement, places: Place[])`; `build(): Map<PlaceId, HTMLElement>`; `revert(): void`. Each place element gets class `place`, `data-place="<id>"`, `--column`, `--row`. It also adds `nav.place-cards` inside `#opening` (one link per top-level place except home) and `nav.corner-map` on `body` (every top-level place, current one `aria-current="page"`).
  - `new MapAnimation(circle: DotCircle)`; `go(id: PlaceId, instant?: boolean): void`; `readonly current: PlaceId`
- `'full'` mode's animations become `CircleAnimation`, `OpeningAnimation`, `MapAnimation`. `CirclePathAnimation` is for `'swipe'` only: drop its `full` spots, `rowStart`, `rowEnd` and `ROW`. `CardFloatAnimation` loses its `pin` parameter. `OpeningAnimation` skips the scroll-away tweens in `'full'`.

Behaviour:
- `main` is fixed, full screen, `overflow: clip` around it; each place is `PITCH` of the viewport, centred on its cell, scrolling its own overflow.
- `hire` wraps `#process` and `#questions` in one `div`. When there is no `hire` place, both get `hidden`. All of this is undone on revert.
- Every place but the current one is `inert`. After a flight, focus moves to its `h1` or `h2` (`tabindex="-1"`, `preventScroll: true`). No focus move on first load.
- Links with `#…` addresses push history; `popstate` and `hashchange` fly to `MapRules.fromHash`. On mount, scroll positions are reset to 0 and the camera starts at the address, instantly.
- `.track` in the projects place wraps into a grid.

- [ ] **Step 1: Write the failing tests** (`device(false, 1280)`, `fakeCircle()`, as in `motion.test.ts`)

```ts
const place = (id: string) => document.querySelector<HTMLElement>(`[data-place="${id}"]`)!

test('a wide screen gets the map, starting at home', () => {
    start()
    expect(place('home').inert).toBe(false)
    expect(place('about').inert).toBe(true)
    expect(document.querySelector('.pin-spacer')).toBeNull()
    expect(document.querySelector<HTMLElement>('#process')!.closest('[hidden]')).not.toBeNull()
    expect(document.querySelector('.corner-map [aria-current="page"]')!.textContent).toBe('Home')
})
test('a link flies to its place and Back returns', () => {
    start()
    document.querySelector<HTMLAnchorElement>('.corner-map a[href="#about"]')!.click()
    expect(location.hash).toBe('#about')
    expect(place('about').inert).toBe(false)
    history.replaceState(null, '', ' ')
    window.dispatchEvent(new PopStateEvent('popstate'))
    expect(place('home').inert).toBe(false)
})
test('an address opens its place', () => {
    history.replaceState(null, '', '#contact')
    start()
    expect(place('contact').inert).toBe(false)
})
test('stopping the motion gives back the plain page', () => {
    const before = document.querySelector('#root')!.innerHTML
    start()
    motion!.stop()
    expect(document.querySelector('.corner-map')).toBeNull()
    expect(document.querySelectorAll('[inert], [data-place]')).toHaveLength(0)
    expect(document.querySelector('#root')!.innerHTML).toBe(before)
})
```

`afterEach` also resets the address with `history.replaceState(null, '', ' ')`. If an empty `style` or `class` attribute left by the revert breaks the last test, remove the attribute in the revert.

- [ ] **Step 2:** Run `npx vitest run tests/mapMode.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `Camera` tweens `state` with `gsap.to(..., { overwrite: true })`, zoom going down to `MapRules.flightZoom` and back to 1, and writes `main`'s transform on update.
- [ ] **Step 4: Update the old tests.** In `motion.test.ts`: delete the `row travel`, `focused box`, pinned-row colour and floating tests (Task 5 brings colour back) and remove `trackDistance` and `scrollForCard` from `MotionRules`; the popup and "throw in the last animation" tests run at 390; full-mode assertions about `.pin-spacer` become assertions about `.corner-map`. In `sections.test.ts`: every `for (const width of [1280, 390])` becomes a single run at 390, and the scroll-driven about test runs at 390.
- [ ] **Step 5:** Run `npm test && npm run typecheck`. Expected: all pass.

---

### Task 4: A place for each project

**Files:**
- Modify: `scripts/main/map/MapBuilder.ts`, `scripts/main/motion/MapAnimation.ts`, `scripts/main/App.ts`, `styles/map.css`
- Test: `tests/mapMode.test.ts`

**Interfaces:**
- Consumes: `ProjectView.build` (Task 2); `MapAnimation.go` (Task 3).
- Produces: `section.place[data-place="projects/<slug>"]`, built by `MapBuilder` with title id `project-title-<slug>`, a "Back to projects" link, and the project's colour as `--accent`. Covers are started on build and stopped on revert. In the map, a card click goes to the place (`go`) and the popup stays closed; `App` decides by `document.documentElement.dataset['motion'] === 'full'`.

- [ ] **Step 1: Write the failing tests**

```ts
const card = () => document.querySelector<HTMLButtonElement>('[data-slug="hermidata"] .card-open')!

test('a card flies to its project, without the popup', () => {
    start()
    card().click()
    expect(location.hash).toBe('#projects/hermidata')
    expect(place('projects/hermidata').querySelectorAll('.thumbs img')).toHaveLength(6)
    expect(document.querySelector<HTMLDialogElement>('#project-dialog')!.open).toBe(false)
})
test('narrowing removes the project places; widening returns to the same one', () => {
    start()
    card().click()
    device(false, 390)
    start()
    expect(document.querySelectorAll('[data-place]')).toHaveLength(0)
    card().click()
    expect(document.querySelector<HTMLDialogElement>('#project-dialog')!.open).toBe(true)
    document.querySelector<HTMLDialogElement>('#project-dialog')!.close()
    device(false, 1280)
    start()
    expect(place('projects/hermidata').inert).toBe(false)
})
```

(`start` stops any running motion first, as `startMotion` in `motion.test.ts` does. `App` must be built once per test with its card listeners, using `render()`.)

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3: Implement.** `App`'s card handler sets `location.hash` through the same path as a link, so history works the same way.
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: all pass.

---

### Task 5: Wheel, keys, peeking neighbours, sphere

**Files:**
- Create: `scripts/main/map/MapInput.ts`
- Modify: `scripts/main/motion/MapAnimation.ts`, `scripts/main/map/Camera.ts`, `styles/map.css`
- Test: `tests/mapMode.test.ts`

**Interfaces:**
- Consumes: `WheelTravel`, `MapRules.neighbour/next/parent/placeAt/spot` (Task 1); `CirclePainter.paint`, `CardTiltAnimation`.
- Produces: `new MapInput(main: HTMLElement, places: Place[], current: () => Place, go: (id: PlaceId) => void)`; `attach(): void`; `detach(): void`.

Behaviour:
- Arrows use `neighbour`, Escape uses `parent`. Ignored with a modifier key, or when the event's target is inside `input, textarea, select, [role="slider"]`.
- Wheel without Ctrl goes to `WheelTravel`, with `atEdge` read from the current place's scroll position; travel uses `next`.
- A click that reaches `main` itself (inert places let it through) goes to `placeAt`, and the cursor is a pointer over one.
- The view drifts up to 12 px with the pointer.
- The circle tweens to `MapRules.spot(id)` over 1.4 s, so it trails the camera; in a project place it takes the project's colour, elsewhere `MotionRules.HOME`.
- Cards lean as before (`CardTiltAnimation`).

- [ ] **Step 1: Write the failing tests**

```ts
const key = (k: string, init = {}) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }))
const wheel = (deltaY: number, init = {}) => document.querySelector('main')!.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, ...init }))

test('arrows and Escape move about', () => {
    start()
    key('ArrowRight')
    expect(location.hash).toBe('#projects')
    key('Escape')
    expect(location.hash).toBe('')
    key('ArrowRight', { ctrlKey: true })
    expect(location.hash).toBe('')
})
test('the wheel follows the tour, not while zooming', () => {
    start()
    wheel(200, { ctrlKey: true })
    expect(location.hash).toBe('')
    wheel(200)
    wheel(200)
    expect(location.hash).toBe('#projects')
})
test('the sphere takes the colour of the project in view', () => {
    const circle = start()
    document.querySelector<HTMLButtonElement>('[data-slug="marik"] .card-open')!.click()
    for (const tween of gsap.getTweensOf(circle.state)) tween.progress(1)
    expect(Colour.parse(circle.state.colour)).toEqual(Colour.parse('#b48cff'))
})
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: all pass.

---

### Task 6: Seamless arrivals

**Files:**
- Create: `scripts/main/map/CardFlight.ts`, `scripts/main/map/Arrival.ts`
- Modify: `scripts/main/motion/MapAnimation.ts`, `styles/map.css`
- Test: `tests/mapMode.test.ts`

**Interfaces:**
- Produces: `new CardFlight(context: gsap.Context).fly(from: HTMLElement, to: HTMLElement): void` and `revert(): void`; `new Arrival(context: gsap.Context).play(place: HTMLElement): void` and `revert(): void`. `MapAnimation` takes the context as a second constructor argument, as `PopupAnimation` does.

Behaviour:
- `CardFlight` moves a copy (`.card-flight`, `aria-hidden`) of the card's `.card-shot` to the project place's `.gallery-frame` during the flight, and back on leaving. A canvas cover is copied by drawing it onto the copy's canvas. The copy is removed when done, or at once when another flight starts.
- `Arrival` brings the place's heading and blocks in, starting while the camera is still moving (at about 0.4 s) and clearing its inline styles when done.

- [ ] **Step 1: Write the failing test**

```ts
test('redirecting mid-flight leaves no card copy or hidden content behind', () => {
    start()
    document.querySelector<HTMLButtonElement>('[data-slug="hermidata"] .card-open')!.click()
    key('Escape')
    key('Escape')
    expect(document.querySelectorAll('.card-flight').length).toBeLessThanOrEqual(1)
    motion!.stop()
    expect(document.querySelector('.card-flight')).toBeNull()
    for (const node of document.querySelectorAll<HTMLElement>('main *')) expect(node.style.opacity).toBe('')
})
```

- [ ] **Step 2:** Run it. Expected: FAIL (no `.card-flight` handling; the opacity assertion guards `Arrival`).
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: all pass.

---

### Task 7: README and hand-over

**Files:**
- Modify: `README.md` (The page, Screen size and motion, Change what the page says, How it is put together, Tests)

- [ ] **Step 1:** Describe the map, the three new content fields, the `map/` folder and the new test files. Remove mentions of the pinned row.
- [ ] **Step 2:** Run `npm test && npm run build`. Expected: all pass, build succeeds.
- [ ] **Step 3:** Ask the owner to try `npm run dev`: flight feel, sphere trailing, wheel on a trackpad and a mouse, a short window, and both sides of 800 px. Tests cannot judge these.
