// Makes the TaskTracker pictures: `npm run shots -- tasktracker <web url> <phone url>`.
// Each one is a slide (headline, a line under it, the app on a dark background), written to
// public/projects/tasktracker/<name>.jpg at 1280x800. The phone url is the same app in vite mode "phone".
// Uses the installed Microsoft Edge, so no browser is downloaded.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const [slug, url, phoneUrl] = process.argv.slice(2)

/** The window the web app is pictured in, and the phone. */
const DESKTOP = { width: 1200, height: 720 }
const PHONE = { width: 390, height: 760 }

/**
 * One slide each, in the order the site shows them. Each pictures one thing, cut out of the app so it stays
 * readable when the slide is shown small. `open` presses what brings it up; `element` is pictured whole;
 * `span` pictures from the first of the matching parts to the last.
 */
const slides = [
    { name: 'week', title: 'Your week, at a glance', text: 'What is due, planned and waiting', hash: '#/dashboard', span: '.week .day:nth-child(-n+3)' },
    { name: 'board', title: 'From to-do to done', text: 'Drag tasks along as they move', hash: '#/board', size: { width: 1000, height: 420 },
        span: 'section[aria-label="To do"], section[aria-label="In progress"], section[aria-label="Waiting"]' },
    { name: 'task', title: 'A task holds the whole job', text: 'Steps, dates and notes in one place', hash: '#/dashboard',
        open: 'text=Sketch the homepage', element: '.popover' },
]

/** The phone screens of the last slide, each with what is pressed to reach it. */
const phoneScreens = [
    { press: [] },
    { press: ['nav >> text=Progress'] },
]

/** The fixtures, with {{today}}, {{today+3}} and {{today-2}} turned into dates relative to today. */
function tasktrackerFixtures() {
    const text = readFileSync(join(root, 'tools', 'tasktracker-fixtures.json'), 'utf8')
    const fixtures = JSON.parse(text.replace(/\{\{today([+-]\d+)?\}\}/g, (_, days) => {
        const date = new Date()
        date.setDate(date.getDate() + Number(days ?? 0))
        const pad = (n) => String(n).padStart(2, '0')
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }))
    fixtures.tasks = fixtures.tasks.map((task) => ({ ...fixtures.taskDefaults, ...task }))
    return fixtures
}

const OPEN = ['Backlog', 'ToDo', 'InProgress', 'Waiting', 'InReview']

/** GET /api/Tasks: the fixture tasks, filtered, sorted and paged the way the API describes it. */
function listTasks(tasks, query) {
    const day = (value) => value?.slice(0, 10) ?? null
    const within = (value, from, to) => {
        const d = day(value)
        if ((from || to) && !d) return false
        return (!from || d >= from) && (!to || d <= to)
    }
    const all = (name) => query.getAll(name)
    const one = (name) => query.get(name)
    const now = new Date().toISOString().slice(0, 19)
    let items = tasks.filter((t) =>
        (!all('status').length || all('status').includes(t.status))
        && all('groupId').every((id) => t.groupIds.includes(Number(id)))
        && all('tag').every((tag) => t.tags.includes(tag.toLowerCase()))
        && (one('parentId') === null || t.parentId === Number(one('parentId')))
        && (one('topLevel') !== 'true' || t.parentId === null)
        && (one('milestoneId') === null || t.milestoneId === Number(one('milestoneId')))
        && (one('linkedTaskId') === null || t.linkedTaskId === Number(one('linkedTaskId')))
        && within(t.dueDate, one('dueFrom'), one('dueTo'))
        && within(t.scheduledDate, one('scheduledFrom'), one('scheduledTo'))
        && within(t.followUpDate, one('followUpFrom'), one('followUpTo'))
        && (one('overdue') !== 'true' || (OPEN.includes(t.status) && t.dueDate !== null && t.dueDate < now))
        && (one('blocked') === null || t.blocked === (one('blocked') === 'true'))
        && (one('minPriority') === null || (t.priority ?? -1) >= Number(one('minPriority')))
        && (one('maxPriority') === null || (t.priority !== null && t.priority <= Number(one('maxPriority'))))
        && (!one('assignee') || t.assignee?.toLowerCase() === one('assignee').toLowerCase())
        && (!one('search') || `${t.title} ${t.description ?? ''}`.toLowerCase().includes(one('search').toLowerCase())))
    const field = { duedate: 'dueDate', scheduleddate: 'scheduledDate', priority: 'priority', createdat: 'createdAt',
        updatedat: 'updatedAt', title: 'title', rank: 'rank' }[(one('sort') ?? 'DueDate').toLowerCase()] ?? 'dueDate'
    const direction = (one('order') ?? 'Asc').toLowerCase() === 'desc' ? -1 : 1
    items = items.toSorted((a, b) => {
        if (a[field] === null || b[field] === null) return a[field] === b[field] ? a.id - b.id : a[field] === null ? 1 : -1
        return (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : a.id - b.id) * direction
    })
    const offset = Number(one('offset') ?? 0)
    return { items: items.slice(offset, offset + Number(one('limit') ?? 100)), total: items.length }
}

/**
 * TaskTracker: every API request is answered here from the fixtures and never passed on, so no real API or
 * database is reached. A request with no fixture gets a 404 and a log line. Only the dev server's own files
 * (not under /api or /health) go through.
 */
function tasktrackerRoutes(context, origin) {
    const fixtures = tasktrackerFixtures()
    return context.route('**/*', async (route) => {
        const request = route.request()
        const address = new URL(request.url())
        const api = address.pathname.startsWith('/api') || address.pathname.startsWith('/health')
        if (address.origin === origin && !api) return route.continue()
        const key = `${request.method()} ${address.pathname}`
        const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
        if (address.origin === origin) {
            const task = /^GET \/api\/Tasks\/(\d+)$/i.exec(key)
            const found = task && fixtures.tasks.find((t) => t.id === Number(task[1]))
            const answer = /^GET \/api\/Tasks$/i.test(key) ? listTasks(fixtures.tasks, address.searchParams)
                : found ?? fixtures.routes[key]
            if (answer !== undefined) {
                console.log(`fixture: ${key}${address.search}`)
                return json(answer)
            }
        }
        console.log(`no fixture, 404: ${key}${address.search} (${address.origin})`)
        return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' })
    })
}

if (slug !== 'tasktracker' || !url || !phoneUrl) {
    console.error('usage: npm run shots -- tasktracker <web url> <phone url>')
    process.exit(1)
}

/** A page of the app in the dark theme, in English, with its API answered from the fixtures. */
async function openApp(browser, address, options) {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme: 'dark', locale: 'en-GB', ...options })
    await tasktrackerRoutes(context, new URL(address).origin)
    await context.addInitScript(() => {
        localStorage.setItem('tasktracker.theme', 'dark')
        localStorage.setItem('tasktracker.language', 'en')
    })
    const page = await context.newPage()
    page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
    return page
}

const dataUrl = (png) => `data:image/png;base64,${png.toString('base64')}`

/** Waits for the page to settle, with the mouse out of the way. */
async function settle(page) {
    await page.mouse.move(0, 0)
    await page.waitForTimeout(1500)
}

/** The rectangle around every part that matches. */
async function around(page, selector) {
    const boxes = await Promise.all((await page.locator(selector).all()).map((part) => part.boundingBox()))
    if (boxes.length === 0) throw new Error(`nothing to picture: ${selector}`)
    const x = Math.min(...boxes.map((b) => b.x))
    const y = Math.min(...boxes.map((b) => b.y))
    return { x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x, height: Math.max(...boxes.map((b) => b.y + b.height)) - y }
}

async function appScreen(browser, slide) {
    const page = await openApp(browser, url, { viewport: slide.size ?? DESKTOP, deviceScaleFactor: 3 })
    await page.goto(new URL(slide.hash, url).href, { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    if (slide.open) await page.click(slide.open, { timeout: 10_000 })
    await settle(page)
    const picture = slide.element
        ? await page.locator(slide.element).screenshot()
        : await page.screenshot({ clip: await around(page, slide.span) })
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
