// The TaskTracker clips, from a dev server of the web app (its API is answered from the fixtures).
import { openApp } from '../tasktracker.mjs'
import { film, rect, still } from './stage.mjs'

const WINDOW = { width: 1280, height: 800 }
/** Narrower columns, so two of them fill the picture. */
const NARROW = { width: 980, height: 800 }
const COLOUR = '#3ddc97'
const card = (title) => `.card:has-text("${title}")`

async function open(browser, url, hash, window) {
    const page = await openApp(browser, url, { viewport: window, deviceScaleFactor: 3, reducedMotion: 'reduce' })
    await page.goto(new URL(hash, url).href, { waitUntil: 'load' })
    await page.waitForSelector(card('Water the herbs'))
    await page.waitForTimeout(800)
    return page
}

/** A card is picked up in To do and set down in In progress. */
async function board(browser, url) {
    const page = await open(browser, url, '#/board', NARROW)
    const todo = await rect(page, 'section[aria-label="To do"]')
    const doing = await rect(page, 'section[aria-label="In progress"]')
    const view = [todo[0] - 8, todo[1] - 8, doing[0] + doing[2] - todo[0] + 16]
    const before = await still(page)
    const from = await rect(page, card('Water the herbs'))
    await page.dragAndDrop(card('Water the herbs'), 'section[aria-label="In progress"]')
    await page.waitForSelector(`section[aria-label="In progress"] ${card('Water the herbs')}`)
    await page.mouse.move(0, 0)
    await page.waitForTimeout(800)
    const after = await still(page)
    const to = await rect(page, card('Water the herbs'))
    await page.context().close()
    return [
        { image: before, view, hold: 1.4, carry: { from, to } },
        { image: after, view, hold: 0.7 },
        { image: after, view: [to[0] + to[2] / 2 - 140, doing[1] - 6, 280], hold: 1.8 },
    ]
}

/** A task is opened from the week, its steps and notes are read, and it is completed. */
async function week(browser, url) {
    const page = await open(browser, url, '#/dashboard', WINDOW)
    const task = card('Sketch the homepage')
    const first = await rect(page, '.week .day:nth-child(1)')
    const third = await rect(page, '.week .day:nth-child(3)')
    const view = [first[0] - 8, first[1] - 146, third[0] + third[2] - first[0] + 16]
    const before = await still(page)
    const press = await rect(page, task)
    await page.click(task)
    await page.waitForSelector('.popover')
    await page.mouse.move(0, 0)
    await page.waitForTimeout(800)
    const opened = await still(page)
    const popover = await rect(page, '.popover')
    const complete = await rect(page, 'button:has-text("Complete")')
    await page.click('button:has-text("Complete")')
    await page.waitForSelector(task, { state: 'detached' })
    await page.mouse.move(0, 0)
    await page.waitForTimeout(800)
    const done = await still(page)
    await page.context().close()
    return [
        { image: before, view, hold: 1.5, press },
        { image: opened, view: [popover[0], popover[1], 520], hold: 1.6, cut: true },
        { image: opened, view: [popover[0], complete[1] + complete[3] + 24 - 325, 520], hold: 0.7, press: complete },
        { image: done, view, hold: 1.8, cut: true },
    ]
}

export async function record({ chromium, target: url, out, scratch }) {
    const browser = await chromium.launch({ channel: 'msedge' })
    try {
        await Promise.all([['board-clip', board, NARROW], ['week-clip', week, WINDOW]].map(async ([name, run, window]) =>
            film(browser, { name, steps: await run(browser, url), colour: COLOUR, window }, out, scratch)))
    } finally {
        await browser.close()
    }
}
