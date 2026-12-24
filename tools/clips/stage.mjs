// Turns sharp stills of an app into a staged loop: the camera goes close to one part at a time, what gets pressed
// lights up, and the next state follows. There is no mouse pointer. Every frame is drawn on its own, so the
// result does not depend on how fast the machine is.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

export const SIZE = { width: 1280, height: 800 }
const FPS = 30

/** Seconds each part of a step takes. */
const TIME = { move: 0.8, fade: 0.35, light: 0.45, push: 0.35, carry: 0.9 }

/** A still of the window as it is now, at three times its size so the camera can go close. */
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
 * Lays the steps out in time. A step is `{ image, view, hold }` and at its end maybe `press` (a rectangle that lights
 * up and is pushed) or `carry: { from, to }` (a part that is lifted and set down elsewhere). `cut` fades to another
 * place instead of moving the camera there. The loop closes with a fade back to the first step.
 */
function schedule(steps) {
    let at = 0
    const timed = steps.map((step, i) => {
        const before = steps[i - 1]
        const moves = before && !step.cut && before.view.some((v, k) => Math.abs(v - step.view[k]) > 1)
        const enter = !before ? 0 : moves ? TIME.move : TIME.fade
        const act = at + enter + step.hold
        const end = act + (step.press ? TIME.light + TIME.push : step.carry ? TIME.light + TIME.carry : 0)
        const entry = { ...step, start: at, enter, moves, act, end }
        at = end
        return entry
    })
    return { timed, length: at + TIME.fade }
}

/** Runs in the page: draws the moment `t`. */
function draw({ t, timed, TIME, width }) {
    const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2 }
    const place = (layer, view, image, opacity) => {
        const scale = width / view[2]
        layer.style.opacity = opacity
        layer.style.transform = `scale(${scale}) translate(${-view[0]}px, ${-view[1]}px)`
        const picture = layer.querySelector('img')
        const wanted = document.getElementById(image)
        if (picture.src !== wanted.src) picture.src = wanted.src
        return scale
    }
    const [under, over] = document.querySelectorAll('.layer')
    const ring = document.querySelector('.ring')
    const lifted = document.querySelector('.lifted')
    const i = timed.findLastIndex((s) => t >= s.start)
    const last = timed.at(-1)
    const closing = t >= last.end
    let step = timed[i]
    const before = timed[i - 1]
    let view = step.view
    if (closing) {
        place(under, last.view, last.image, 1)
        place(over, timed[0].view, timed[0].image, (t - last.end) / TIME.fade)
    } else {
        const since = t - step.start
        if (step.moves) {
            const k = ease(since / step.enter)
            view = step.view.map((v, n) => before.view[n] + (v - before.view[n]) * k)
        }
        place(under, before && !step.moves && step.cut ? before.view : view, before ? before.image : step.image, 1)
        place(over, view, step.image, before ? Math.min(1, since / TIME.fade) : 1)
    }
    // The part being pressed or carried: everything else dims, it lights up, and then it is pushed or moved.
    // Its light then fades over the change it made, if the camera stays.
    const lingers = before && !step.moves && !step.cut && t < step.start + TIME.fade && t < step.act + 0.001 && !closing
    const fading = lingers ? 1 - (t - step.start) / TIME.fade : 1
    if (lingers) step = before
    const part = step.press ?? step.carry?.from
    const acting = part && t >= step.act && !closing
    ring.style.opacity = 0
    lifted.style.opacity = 0
    if (!acting) return
    const scale = width / step.view[2]
    const light = ease((t - step.act) / TIME.light)
    const after = t - step.act - TIME.light
    let [x, y, w, h] = part
    let size = 1
    if (step.press) {
        const push = Math.max(0, Math.min(1, after / TIME.push))
        // A wide part gives as little as a small one does.
        size = 1 - Math.min(0.07, 16 / (w * scale)) * Math.sin(Math.PI * push)
        ring.style.opacity = light * fading
    } else {
        const k = ease(after / TIME.carry)
        x += (step.carry.to[0] - x) * k
        y += (step.carry.to[1] - y) * k
        size = 1 + 0.05 * light * (1 - ease((after - TIME.carry * 0.8) / (TIME.carry * 0.2)))
        ring.style.opacity = light * fading
    }
    const pad = 3
    const toX = (v) => (v - step.view[0]) * scale
    const toY = (v) => (v - step.view[1]) * scale
    Object.assign(ring.style, { left: `${toX(x - pad)}px`, top: `${toY(y - pad)}px`, width: `${(w + 2 * pad) * scale}px`,
        height: `${(h + 2 * pad) * scale}px`, transform: `scale(${size})` })
    // A copy of the part, so it can shrink or travel by itself.
    const image = document.getElementById(step.image)
    Object.assign(lifted.style, { opacity: step.press && lingers ? 0 : fading, left: `${toX(x)}px`, top: `${toY(y)}px`, width: `${w * scale}px`, height: `${h * scale}px`,
        transform: `scale(${size})` })
    const copy = lifted.querySelector('img')
    if (copy.src !== image.src) copy.src = image.src
    copy.style.width = `${image.dataset.width * scale}px`
    copy.style.left = `${-part[0] * scale}px`
    copy.style.top = `${-part[1] * scale}px`
}

/** Draws the steps and writes `<name>.mp4` and its first frame, `<name>.jpg`, into `out`. */
export async function film(browser, { name, steps, colour, window }, out, scratch) {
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
        .layer { position: absolute; inset: 0 auto auto 0; transform-origin: 0 0; }
        .layer img { display: block; width: ${window.width}px; height: ${window.height}px; }
        .ring { position: absolute; border: 5px solid ${colour}; border-radius: 18px; opacity: 0;
            box-shadow: 0 0 0 3000px #05070c8c, 0 0 46px ${colour}; }
        .lifted { position: absolute; overflow: hidden; border-radius: 14px; opacity: 0; }
        .lifted img { position: absolute; display: block; max-width: none; }
        #stills { display: none; }
    </style><div class="layer"><img alt=""></div><div class="layer"><img alt=""></div><div class="ring"></div>
    <div class="lifted"><img alt=""></div>
    <div id="stills">${images.map((src) => `<img id="${id(src)}" data-width="${window.width}" src="${src}">`).join('')}</div>`)
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#stills img')].map((i) => i.decode())))
    const count = Math.round(length * FPS)
    for (let n = 0; n < count; n++) {
        await page.evaluate(draw, { t: n / FPS, timed: plan, TIME, width: SIZE.width })
        await page.evaluate(() => Promise.all([...document.querySelectorAll('.layer img, .lifted img')].filter((i) => i.src).map((i) => i.decode())))
        await page.screenshot({ path: join(frames, `${String(n).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 })
    }
    await context.close()
    const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' })
    ffmpeg('-framerate', String(FPS), '-i', join(frames, '%04d.jpg'), '-vf', 'scale=out_range=tv,format=yuv420p', '-c:v', 'libx264',
        '-preset', 'slow', '-crf', '23', '-movflags', '+faststart', join(out, `${name}.mp4`))
    ffmpeg('-i', join(out, `${name}.mp4`), '-frames:v', '1', '-update', '1', '-q:v', '2', join(out, `${name}.jpg`))
    console.log(`wrote ${name}.mp4 (${length.toFixed(1)} s) and ${name}.jpg`)
}
