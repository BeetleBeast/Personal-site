// The TaskTracker clips, from a dev server of the web app (its API is answered from the fixtures).
import { openApp } from '../tasktracker.mjs'
import { film, rect, still, zoomed } from './stage.mjs'

/** Browser zoom of each clip: the board shows three whole columns, the week all of its days. */
const ZOOM = { board: 176, week: 133 }
const COLOUR = '#3ddc97'
const card = (title) => `.card:has-text("${title}")`

async function open(browser, url, hash, percent) {
    const page = await openApp(browser, url, { ...zoomed(percent), reducedMotion: 'reduce' })
    await page.goto(new URL(hash, url).href, { waitUntil: 'load' })
    await page.waitForSelector(card('Water the herbs'))
    await page.waitForTimeout(800)
    return page
}

/** A card is picked up in To do and set down in In progress. */
async function board(browser, url) {
    const page = await open(browser, url, '#/board', ZOOM.board)
    const before = await still(page)
    const from = await rect(page, card('Water the herbs'))
    await page.dragAndDrop(card('Water the herbs'), 'section[aria-label="In progress"]')
    await page.waitForSelector(`section[aria-label="In progress"] ${card('Water the herbs')}`)
    // The message about the move covers a card until it goes away.
    await page.mouse.move(0, 0)
    await page.locator('button:has-text("Undo")').waitFor({ state: 'hidden', timeout: 20_000 })
    await page.waitForTimeout(800)
    const after = await still(page)
    const to = await rect(page, card('Water the herbs'))
    await page.context().close()
    return [
        { image: before, hold: 1.6, carry: { from, to } },
        { image: after, hold: 2.4 },
    ]
}

/** A task is opened from the week, its steps and notes are read, and it is completed. */
async function week(browser, url) {
    const page = await open(browser, url, '#/dashboard', ZOOM.week)
    const task = card('Sketch the homepage')
    const before = await still(page)
    const press = await rect(page, task)
    await page.click(task)
    await page.waitForSelector('.popover')
    await page.mouse.move(0, 0)
    await page.waitForTimeout(800)
    const opened = await still(page)
    const complete = await rect(page, 'button:has-text("Complete")')
    await page.click('button:has-text("Complete")')
    await page.waitForSelector(task, { state: 'detached' })
    await page.mouse.move(0, 0)
    await page.waitForTimeout(800)
    const done = await still(page)
    await page.context().close()
    return [
        { image: before, hold: 1.8, press },
        { image: opened, hold: 2.6, press: complete },
        { image: done, hold: 2 },
    ]
}

export async function record({ chromium, target: url, out, scratch }) {
    const browser = await chromium.launch({ channel: 'msedge' })
    try {
        await Promise.all([['board-clip', board, ZOOM.board], ['week-clip', week, ZOOM.week]].map(async ([name, run, percent]) =>
            film(browser, { name, steps: await run(browser, url), colour: COLOUR, percent }, out, scratch)))
    } finally {
        await browser.close()
    }
}
