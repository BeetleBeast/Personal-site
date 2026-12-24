// Turns stills of an app into a staged loop: what gets pressed lights up, and the next state follows. There is no
// mouse pointer. The whole window is always shown; it is made readable with browser zoom, so the page lays itself
// out for its size and nothing is cut off. Every frame is drawn on its own, so the result does not depend on how
// fast the machine is.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

export const SIZE = { width: 1280, height: 800 }
const FPS = 30

/** Seconds each part of a step takes. */
const TIME = { fade: 0.35, light: 0.45, push: 0.35, carry: 0.9 }

/**
 * The window at a browser zoom: at 160% a 1280x800 window has room for 800x500 CSS pixels, each drawn larger.
 * Stills are taken at twice the size of the clip.
 */
export function zoomed(percent) {
    const viewport = { width: Math.round(SIZE.width * 100 / percent), height: Math.round(SIZE.height * 100 / percent) }
    return { viewport, deviceScaleFactor: 2 * SIZE.width / viewport.width }
}

/** The window as it is now. */
export async function still(page) {
    return `data:image/png;base64,${(await page.screenshot()).toString('base64')}`
}

/** The rectangle of the first thing that matches, `[x, y, width, height]`. */
export async function rect(page, selector) {
    const box = await page.locator(selector).first().boundingBox()
    if (!box) throw new Error(`nothing here: ${selector}`)
    return [box.x, box.y, box.width, box.height]
}

/**
 * Lays the steps out in time. A step is `{ image, hold }` and at its end maybe `press` (a rectangle that lights up and
 * is pushed) or `carry: { from, to }` (a part that is lifted and set down elsewhere). Each step fades into the next,
 * and the last one back into the first.
 */
function schedule(steps) {
    let at = 0
    const timed = steps.map((step, i) => {
        const act = at + (i ? TIME.fade : 0) + step.hold
        const end = act + (step.press ? TIME.light + TIME.push : step.carry ? TIME.light + TIME.carry : 0)
        const entry = { ...step, start: at, act, end }
        at = end
        return entry
    })
    return { timed, length: at + TIME.fade }
}

/** Runs in the page: draws the moment `t`. `scale` is the browser zoom. */
function draw({ t, timed, TIME, scale }) {
    const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2 }
    const show = (picture, image) => {
        const { src } = document.getElementById(image)
        if (picture.src !== src) picture.src = src
    }
    const [under, over] = document.querySelectorAll('.layer')
    const ring = document.querySelector('.ring')
    const lifted = document.querySelector('.lifted')
    const last = timed.at(-1)
    const closing = t >= last.end
    const i = timed.findLastIndex((s) => t >= s.start)
    const step = closing ? timed[0] : timed[i]
    const before = closing ? last : timed[i - 1]
    const fade = before ? Math.min(1, (t - (closing ? last.end : step.start)) / TIME.fade) : 1
    show(under, (before ?? step).image)
    show(over, step.image)
    over.style.opacity = fade

    // The part being pressed or carried: everything else dims, it lights up, and then it is pushed or moved.
    // Its light then fades over the change it made.
    const fading = fade < 1
    const acting = fading ? before : step
    const part = acting.press ?? acting.carry?.from
    ring.style.opacity = 0
    lifted.style.opacity = 0
    if (!part || t < acting.act) return
    const strength = fading ? 1 - fade : 1
    const light = ease((t - acting.act) / TIME.light)
    const after = t - acting.act - TIME.light
    let [x, y, w, h] = part
    let size = 1
    if (acting.press) {
        const push = Math.max(0, Math.min(1, after / TIME.push))
        // A wide part gives as little as a small one does.
        size = 1 - Math.min(0.07, 16 / (w * scale)) * Math.sin(Math.PI * push)
    } else {
        const k = ease(after / TIME.carry)
        x += (acting.carry.to[0] - x) * k
        y += (acting.carry.to[1] - y) * k
        size = 1 + 0.05 * light * (1 - ease((after - TIME.carry * 0.8) / (TIME.carry * 0.2)))
    }
    const pad = 3
    Object.assign(ring.style, { opacity: light * strength, left: `${(x - pad) * scale}px`, top: `${(y - pad) * scale}px`,
        width: `${(w + 2 * pad) * scale}px`, height: `${(h + 2 * pad) * scale}px`, transform: `scale(${size})` })
    // A copy of the part, so it can shrink or travel by itself.
    Object.assign(lifted.style, { opacity: acting.press && fading ? 0 : strength, left: `${x * scale}px`, top: `${y * scale}px`,
        width: `${w * scale}px`, height: `${h * scale}px`, transform: `scale(${size})` })
    const copy = lifted.querySelector('img')
    show(copy, acting.image)
    copy.style.left = `${-part[0] * scale}px`
    copy.style.top = `${-part[1] * scale}px`
}

/** Draws the steps and writes `<name>.mp4` and its first frame, `<name>.jpg`, into `out`. */
export async function film(browser, { name, steps, colour, percent }, out, scratch) {
    const { timed, length } = schedule(steps)
    const images = [...new Set(steps.map((s) => s.image))]
    const id = (image) => `still-${images.indexOf(image)}`
    const plan = timed.map((s) => ({ ...s, image: id(s.image) }))
    const frames = join(scratch, `${name}-frames`)
    mkdirSync(frames, { recursive: true })
    const context = await browser.newContext({ viewport: SIZE })
    const page = await context.newPage()
    await page.setContent(`<!doctype html><style>
        * { margin: 0; box-sizing: border-box; }
        body { width: ${SIZE.width}px; height: ${SIZE.height}px; overflow: hidden; background: #0b0d12; position: relative; }
        .layer { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
        .ring { position: absolute; border: 5px solid ${colour}; border-radius: 18px; opacity: 0;
            box-shadow: 0 0 0 3000px #05070c8c, 0 0 46px ${colour}; }
        .lifted { position: absolute; overflow: hidden; border-radius: 14px; opacity: 0; }
        .lifted img { position: absolute; display: block; max-width: none; width: ${SIZE.width}px; }
        #stills { display: none; }
    </style><img class="layer" alt=""><img class="layer" alt=""><div class="ring"></div>
    <div class="lifted"><img alt=""></div>
    <div id="stills">${images.map((src) => `<img id="${id(src)}" src="${src}">`).join('')}</div>`)
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#stills img')].map((i) => i.decode())))
    const count = Math.round(length * FPS)
    for (let n = 0; n < count; n++) {
        await page.evaluate(draw, { t: n / FPS, timed: plan, TIME, scale: percent / 100 })
        await page.evaluate(() => Promise.all([...document.querySelectorAll('.layer, .lifted img')].filter((i) => i.src).map((i) => i.decode())))
        await page.screenshot({ path: join(frames, `${String(n).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 })
    }
    await context.close()
    const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' })
    ffmpeg('-framerate', String(FPS), '-i', join(frames, '%04d.jpg'), '-vf', 'scale=out_range=tv,format=yuv420p', '-c:v', 'libx264',
        '-preset', 'slow', '-crf', '23', '-movflags', '+faststart', join(out, `${name}.mp4`))
    ffmpeg('-i', join(out, `${name}.mp4`), '-frames:v', '1', '-update', '1', '-q:v', '2', join(out, `${name}.jpg`))
    console.log(`wrote ${name}.mp4 (${length.toFixed(1)} s) and ${name}.jpg`)
}
