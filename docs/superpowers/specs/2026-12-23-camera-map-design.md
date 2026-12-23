# Camera map: design

## Intent

The page feels empty, and more content in one long scroll would not help much. The site becomes one large map that a camera flies across. Each place has its own room for content. It should feel very dynamic and seamless.

## Goals

- One connected world: no page loads and no hard cuts.
- Cards move and grow as the visitor travels into them.
- Room to add content as plain data.

## Non-goals

- A 3D world.
- Separate HTML pages.
- Dragging the map freely.
- A new design for phones or for motion turned off.

## Anti-goals

- Visitors get lost, or cannot tell what can be clicked.
- Movement that makes them wait before they can do the next thing.
- Invented content, or empty places.

## Constraints

- TypeScript, Vite and GSAP, no UI framework. Behaviour in classes, content as plain data.
- Links to a place and the browser's Back button work.
- Keyboard and screen reader use works.
- If the motion fails, the page stays readable, as it does now.

## Approaches

| Approach | Trade-off |
|---|---|
| **Flat map with a moving camera (chosen)** | Reuses the text, cards and scenes; depth is suggested, not real |
| Real 3D world | Most striking; much more work, heavier, harder to make accessible |
| Separate pages with a pan transition | Simple and linkable; feels less like one world, and not every browser animates it |

## Who gets the map

Screens 800 px wide or more with motion allowed. Everyone else gets today's scrolling page, including the project popup.

## Places

```
              [ Now ]
                 |
[ About ] --- [ Home ] --- [ Projects ] --- [ one place per project ]
                 |    \
           [ Contact ] [ What I can do ]
```

| Place | Holds |
|---|---|
| Home | Name and the changing line; the corner map is the way on |
| Projects | The project cards, spread out |
| A project | What the popup shows now, with more room, plus its story if written |
| What I can do | The four animated scenes |
| About | The current text and stack, plus a timeline if written |
| Now | What is being built, with dates |
| Contact | As now |
| Having a website made | The four steps, side by side on a wide screen. Exists only while `takingClients` is true |
| Common questions | The questions. Exists only while `takingClients` is true |

While `takingClients` is false, the closed sign has no place in the map; Contact says in one line that no clients are being taken.

## Movement

- Clicking a card or a neighbouring place flies the camera there: it pulls back a little, travels, and settles, in about a second.
- A project card grows into its project place, and shrinks back on the way out.
- A new click during a flight redirects it at once.
- The dot sphere never restarts. It moves slower than the map, for depth, and takes the colour of the project in view.
- When the pointer moves, the view drifts slightly with it. Cards lean toward it, as now.
- Content arrives as the camera does, not after.
- Neighbouring places peek in at the edges and can be clicked.
- The mouse wheel scrolls inside a place. Scrolling past its end flies to the next place, in a fixed tour: Home, Projects, What I can do, About, Now, Contact.
- Arrow keys move to the neighbour in that direction. Escape goes one level up.
- A small map stays in a corner, showing where you are and linking to every place.

## Addresses, keyboard and screen readers

- Each place has an address: `#projects`, `#projects/hermidata`, `#about`, and so on. Opening one starts the camera there.
- Every place is in the document. Those out of view are `inert`. On arrival, focus moves to the place's heading.
- Drawings and scenes move only while in view.

## New content

All optional, in `scripts/content/`. Nothing is shown until written by the site's owner.

- `site.now`: entries of date, title and text. With none, there is no Now place.
- `site.about.timeline`: entries of year and text.
- `Project.story`: the problem, one hard part, and how it was solved.

## What goes

The sideways project row on wide screens, and the circle's wide-screen scroll path. The line through the steps stays on the scrolling page.

## Tests

The map's decisions (positions, tour order, addresses, which places exist) live in a class without DOM or GSAP, tested like `MotionRules`. Existing tests for the scrolling page keep passing.

## Left to the builder

Exact positions and spacing, easing and timing, the look of the corner map, and class layout.
