// Makes the TaskTracker pictures: `npm run shots -- tasktracker <web url> <phone url>`.
// Each one is a slide (headline, a line under it, the app on a dark background), written to
// public/projects/tasktracker/<name>.jpg at 1280x800. The phone url is the same app in vite mode "phone".
// Uses the installed Microsoft Edge, so no browser is downloaded.
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { openApp } from './tasktracker.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const [slug, url, phoneUrl] = process.argv.slice(2)

/** The window the web app is pictured in, and the phone. */
const DESKTOP = { width: 1200, height: 720 }
const PHONE = { width: 390, height: 760 }

/**
 * One slide each, in the order the site shows them. Each pictures one thing, cut out of the app so it stays
 * readable when the slide is shown small. `open` presses what brings it up; `element` is pictured whole.
 */
const slides = [
    { name: 'task', title: 'A task holds the whole job', text: 'Steps, dates and notes in one place', hash: '#/dashboard',
        open: 'text=Sketch the homepage', element: '.popover' },
]

/** The phone screens of the last slide, each with what is pressed to reach it. */
const phoneScreens = [
    { press: [] },
    { press: ['nav >> text=Progress'] },
]

if (slug !== 'tasktracker' || !url || !phoneUrl) {
    console.error('usage: npm run shots -- tasktracker <web url> <phone url>')
    process.exit(1)
}

const dataUrl = (png) => `data:image/png;base64,${png.toString('base64')}`

/** Waits for the page to settle, with the mouse out of the way. */
async function settle(page) {
    await page.mouse.move(0, 0)
    await page.waitForTimeout(1500)
}

async function appScreen(browser, slide) {
    const page = await openApp(browser, url, { viewport: DESKTOP, deviceScaleFactor: 3 })
    await page.goto(new URL(slide.hash, url).href, { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    await page.click(slide.open, { timeout: 10_000 })
    await settle(page)
    const picture = await page.locator(slide.element).screenshot()
    await page.context().close()
    return dataUrl(picture)
}

async function phoneScreen(browser, screen) {
    const page = await openApp(browser, phoneUrl, { viewport: PHONE, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    await page.goto(phoneUrl, { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    for (const target of screen.press) await page.click(target, { timeout: 10_000 })
    await settle(page)
    const picture = await page.screenshot()
    await page.context().close()
    return dataUrl(picture)
}

function slideHtml(title, text, body) {
    return `<!doctype html><meta charset="utf-8"><style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { width: 1280px; height: 800px; overflow: hidden; text-align: center; font-family: 'Segoe UI', system-ui, sans-serif;
            background: radial-gradient(900px 520px at 88% -8%, #1d4a3a, transparent 70%),
                radial-gradient(700px 500px at -5% 108%, #2b2150, transparent 70%), #0c1118; }
        .brand { margin-top: 30px; font-size: 19px; font-weight: 600; color: #3ddc97; }
        h1 { margin-top: 6px; font-size: 44px; line-height: 1.2; color: #fff; }
        p { margin-top: 4px; font-size: 21px; color: #b9c2d6; }
        .stage { height: 590px; display: flex; align-items: center; justify-content: center; gap: 72px; }
        .panel { padding: 16px; background: #17181c; border: 1px solid #2c3646; border-radius: 16px; box-shadow: 0 30px 70px #0009; }
        .panel img { display: block; max-width: 940px; max-height: 470px; }
        .phone { width: 250px; border: 7px solid #232c3a; border-radius: 34px; overflow: hidden; box-shadow: 0 30px 70px #0009; }
        .phone img { display: block; width: 100%; }
    </style><div class="brand">TaskTracker</div><h1>${title}</h1><p>${text}</p>${body}`
}

const out = join(root, 'public', 'projects', slug)
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ channel: 'msedge' })
try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const write = async (name, title, text, body) => {
        await page.setContent(slideHtml(title, text, body), { waitUntil: 'load' })
        await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 88 })
        console.log(`wrote ${slug}/${name}.jpg`)
    }
    // Each screen has a context of its own, so they are all taken at once.
    const [screens, phones] = await Promise.all([
        Promise.all(slides.map((slide) => appScreen(browser, slide))),
        Promise.all(phoneScreens.map((screen) => phoneScreen(browser, screen))),
    ])
    for (const [i, slide] of slides.entries()) {
        await write(slide.name, slide.title, slide.text, `<div class="stage"><div class="panel"><img src="${screens[i]}" alt=""></div></div>`)
    }
    await write('phone', 'And in your pocket', 'An Android app for your week and your progress',
        `<div class="stage">${phones.map((p) => `<div class="phone"><img src="${p}" alt=""></div>`).join('')}</div>`)
} finally {
    await browser.close()
}
