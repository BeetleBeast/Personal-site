// The Hermidata clips: the built extension loaded in Edge, filled with the made-up library of hermidata-seed.mjs.
// The extension folder is the repo root, which holds manifest.json and the built dist/ (run `npm run build` there first).
import { mkdtempSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { libraryEntries } from '../hermidata-seed.mjs'
import { film, rect, still } from './stage.mjs'

const WINDOW = { width: 960, height: 600 }
/** The reading list shows its two columns only in a wider window. */
const WIDE = { width: 1280, height: 800 }
/** Fits a whole card under the library's search. */
const TALL = { width: 960, height: 760 }
const COLOUR = '#6f8cff'
const CHAPTER = { url: 'https://inkharbor.example/series/the-lantern-keeper/chapter-143', title: 'The Lantern Keeper Chapter 143 - InkHarbor' }
/** Where the browser drawn around the made-up page has its extension button, and where the popup hangs under it. */
const BUTTON = [914, 8, 32, 32]
const POPUP = { right: 8, top: 52 }

/** A fresh browser with the extension loaded and the library written into its database. */
async function openExtension(chromium, extension, scratch) {
    const context = await chromium.launchPersistentContext(mkdtempSync(join(scratch, 'profile-')), {
        channel: 'msedge',
        headless: false,
        viewport: WINDOW,
        deviceScaleFactor: 3,
        colorScheme: 'dark',
        reducedMotion: 'reduce',
        args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    })
    // The made-up site is answered here; nothing else is reached.
    await context.route(/^https?:/, (route) => route.request().url() === CHAPTER.url
        ? route.fulfill({ contentType: 'text/html', body: `<!doctype html><title>${CHAPTER.title}</title><h1>The Lantern Keeper</h1>` })
        : route.abort())
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
    const base = `${worker.url().split('/').slice(0, 3).join('/')}/dist/pages`
    const page = context.pages()[0] ?? await context.newPage()
    // The first visit makes the database.
    await page.goto(`${base}/Library.html`)
    await page.waitForSelector('#search')
    await page.waitForTimeout(800)
    await page.evaluate(async (entries) => {
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open('Hermidata')
            request.onsuccess = () => resolve(request.result)
            request.onerror = () => reject(request.error)
        })
        await new Promise((resolve, reject) => {
            const tx = db.transaction('hermidata', 'readwrite')
            for (const entry of entries) tx.objectStore('hermidata').put(entry)
            tx.oncomplete = resolve
            tx.onerror = () => reject(tx.error)
        })
        db.close()
    }, libraryEntries())
    context.setDefaultTimeout(8000)
    return { context, page, base }
}

/** Opens the real popup in a tab of its own, told that the made-up chapter is the page in front. */
async function openPopup(context, base) {
    const reader = await context.newPage()
    await reader.goto(CHAPTER.url)
    const popup = await context.newPage()
    await popup.addInitScript((url) => {
        const query = chrome.tabs.query.bind(chrome.tabs)
        chrome.tabs.query = (what, done) => {
            const tabs = query(what.active ? {} : what).then((all) => what.active ? all.filter((tab) => tab.url === url) : all)
            return done ? void tabs.then(done) : tabs
        }
    }, CHAPTER.url)
    await popup.goto(`${base}/popup.html`)
    await popup.waitForFunction(() => document.querySelector('#title')?.value && document.querySelector('#chapter')?.value)
    await popup.waitForTimeout(1200)
    // The guide a new user gets.
    if (await popup.locator('#popupGuide').isVisible()) await popup.click('#popupGuide-skip')
    await popup.waitForTimeout(400)
    return popup
}

/** The popup cut out of its tab. */
async function popupPicture(popup) {
    const [, y, , h] = await rect(popup, '.footer')
    const clip = { x: 0, y: 0, width: 784, height: Math.ceil(y + h + 6) }
    return { src: `data:image/png;base64,${(await popup.screenshot({ clip })).toString('base64')}`, ...clip }
}

/** A browser window around the made-up chapter, with the popup hanging from its button if there is one. */
async function browserStill(browser, icon, popup) {
    const page = await browser.newPage({ viewport: WINDOW, deviceScaleFactor: 3 })
    const lines = (...widths) => widths.map((w) => `<i style="width:${w}%"></i>`).join('')
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
        * { margin: 0; box-sizing: border-box; }
        body { width: 960px; height: 600px; overflow: hidden; background: #ece7dc; font-family: 'Segoe UI', sans-serif; }
        .bar { height: 48px; background: #1f2433; display: flex; align-items: center; padding: 0 14px; gap: 10px; }
        .url { flex: 1; margin-right: 46px; padding: 6px 14px; border-radius: 8px; background: #10141f; color: #c3cbe0; font-size: 14px; }
        .button { position: absolute; left: ${BUTTON[0]}px; top: ${BUTTON[1]}px; width: 32px; height: 32px; padding: 4px; border-radius: 7px; background: #333b52; }
        .button img { width: 24px; height: 24px; display: block; }
        main { padding: 44px 64px; color: #2a2723; }
        small { font-size: 15px; color: #8b8375; } h1 { font: 700 38px Georgia, serif; } h2 { font: 400 21px Georgia, serif; color: #5d564b; margin-bottom: 26px; }
        i { display: block; height: 10px; margin-top: 14px; border-radius: 5px; background: #d2cabb; }
        .popup { position: absolute; right: ${POPUP.right}px; top: ${POPUP.top}px; border-radius: 10px; box-shadow: 0 18px 50px #000a, 0 0 0 1px #33405e; }
    </style><div class="bar"><div class="url">${CHAPTER.url.slice(8)}</div></div><div class="button"><img src="${icon}" alt=""></div>
    <main><small>InkHarbor</small><h1>The Lantern Keeper</h1><h2>Chapter 143</h2>${lines(92, 88, 95, 60)}<br>${lines(90, 94, 85, 91, 40)}</main>
    ${popup ? `<img class="popup" src="${popup.src}" width="${popup.width}" height="${popup.height}" alt="">` : ''}`, { waitUntil: 'load' })
    const picture = await still(page)
    await page.close()
    return picture
}

/** The main thing it does: save the chapter from the popup on its page, and find it in the library. */
async function save({ context, page, base }, browser, icon) {
    await page.setViewportSize(WINDOW)
    const popup = await openPopup(context, base)
    const picture = await popupPicture(popup)
    const [left, top] = [WINDOW.width - POPUP.right - picture.width, POPUP.top]
    const [x, y, w, h] = await rect(popup, '#save')
    const closed = popup.waitForEvent('close')
    // It saves, then closes itself.
    await popup.click('#save', { noWaitAfter: true })
    await closed
    const [popupOpen, chapter] = await Promise.all([browserStill(browser, icon, picture), browserStill(browser, icon)])

    await page.bringToFront()
    await page.goto(`${base}/Library.html`)
    await page.click('#library-entries-ViewMode-grid')
    await page.waitForTimeout(600)
    const title = page.locator('text="The Lantern Keeper"').first()
    await title.evaluate((e) => e.scrollIntoView({ block: 'end' }))
    await page.mouse.wheel(0, 60)
    await page.mouse.move(0, 0)
    await page.waitForTimeout(600)
    const library = await still(page)
    const [tx, ty] = await rect(page, 'text="The Lantern Keeper"')

    const whole = [left - 4, top - 4, 540]
    return [
        { image: popupOpen, view: whole, hold: 1.1 },
        // The chapter it found and the Save button, near enough to read on a small box.
        { image: popupOpen, view: [left, y + top + h + 8 - 320 * 0.625, 320], hold: 1.2, press: [x + left, y + top, w, h] },
        { image: chapter, view: [0, 0, WINDOW.width], hold: 0.5, cut: true },
        { image: library, view: [Math.min(tx - 40, WINDOW.width - 310), ty + 66 - 310 * 0.625, 310], hold: 1.9, cut: true },
        { image: chapter, view: [0, 0, WINDOW.width], hold: 0.7, press: BUTTON, cut: true },
        { image: popupOpen, view: whole, hold: 0.1 },
    ]
}

/** A title is looked up in the library. */
async function library({ page, base }) {
    await page.setViewportSize(TALL)
    await page.goto(`${base}/Library.html`)
    await page.click('#library-entries-ViewMode-grid')
    await page.mouse.move(0, 0)
    await page.waitForTimeout(800)
    const search = await rect(page, '#search-container')
    const view = [0, search[1] - 20, 600]
    const all = await still(page)
    await page.click('#search')
    const typed = []
    for (const part of ['g', 'l', 'a', 's', 's']) {
        await page.keyboard.type(part)
        await page.mouse.move(0, 0)
        await page.waitForTimeout(500)
        typed.push(await still(page))
    }
    const found = await rect(page, ':text-is("Glass Kingdom"):below(#library-entries-ViewMode-grid)')
    return [
        { image: all, view, hold: 1.6, press: search },
        ...typed.map((image, i) => ({ image, view, hold: i < typed.length - 1 ? 0 : 0.8 })),
        { image: typed.at(-1), view: [0, found[1] + 62 - 480 * 0.625, 480], hold: 1.8 },
    ]
}

/** What to read next, then only the titles that matter most. */
async function reading({ page, base }) {
    await page.setViewportSize(WIDE)
    await page.goto(`${base}/ReadingList.html`)
    await page.waitForSelector('#queue-list li')
    await page.waitForTimeout(800)
    const all = await still(page)
    const next = await rect(page, '#up-next')
    const high = await rect(page, '#filter-priority label:has-text("High")')
    await page.click('#filter-priority label:has-text("High")')
    await page.mouse.move(0, 0)
    await page.waitForTimeout(600)
    const matches = await still(page)
    return [
        { image: all, view: [next[0] - 12, next[1] + next[3] + 12 - 640 * 0.625, 640], hold: 1.7 },
        { image: all, view: [high[0] - 70, high[1] - 24, 600], hold: 0.8, press: high },
        { image: matches, view: [20, high[1] - 24, 640], hold: 2.2 },
    ]
}

export async function record({ chromium, target, out, scratch }) {
    const icon = `data:image/png;base64,${readFileSync(join(target, 'assets', 'icon', 'icon48.png')).toString('base64')}`
    const browser = await chromium.launch({ channel: 'msedge' })
    try {
        const extension = await openExtension(chromium, target, scratch)
        const takes = {}
        try {
            // The save comes last: it changes the library the others show.
            takes['reading-clip'] = { steps: await reading(extension), window: WIDE }
            takes['library-clip'] = { steps: await library(extension), window: TALL }
            takes['save-clip'] = { steps: await save(extension, browser, icon), window: WINDOW }
        } finally {
            await extension.context.close()
        }
        await Promise.all(Object.entries(takes).map(([name, take]) => film(browser, { name, ...take, colour: COLOUR }, out, scratch)))
    } finally {
        await browser.close()
    }
}
