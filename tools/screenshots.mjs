// Takes the two project screenshots for one project: `npm run shots -- <slug> <url>`.
// Writes public/projects/<slug>/1.jpg and 2.jpg (1280x800, JPEG quality 85).
// Uses the installed Microsoft Edge, so no browser is downloaded.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const [slug, url] = process.argv.slice(2)

/**
 * Per project: the steps that reach a screen worth showing.
 * A step is { click }, { press }, { tap }, { hold, ms }, { down }, { up }, { mouse: [x, y] }, { move: [x, y] },
 * { hash }, { seekDoor }, { wait } or { shot }.
 */
const plans = {
    'gatch-tower': {
        // Random events roll below 0.5; a fixed roll keeps the unfinished test event out of the picture.
        init: 'Math.random = () => 0.75',
        steps: [
            { click: 'text=Start a new game' },
            { click: "button:has-text('Next')" },
            { click: "button:has-text('Next')" },
            { click: "button:has-text('Piercing blue')" },
            { click: "button:has-text('cascading waves')" },
            { click: "button:has-text('Olive-toned')" },
            { click: "button:has-text('Lean and athletic')" },
            { click: "button:has-text('Weathered and worn')" },
            { click: "button:has-text('Feminine')" },
            { click: "button:has-text('Next')" },
            { click: "button:has-text('Next')" },
            { wait: 2500 },
            { shot: true },
            { click: "button:has-text('The Mossy Passage')" },
            { click: "button:has-text('Confront the cave crawler')" },
            { wait: 1500 },
            { shot: true },
        ],
    },
    // The seeded map: the start room, then through its door and along the corridors to a junction.
    // Walls stop the player, so each leg is held a little longer than it needs.
    'project-b': {
        steps: [
            { click: 'text=Start seeded game' },
            { wait: 1500 },
            { move: [1200, 100] },
            { wait: 200 },
            { shot: true },
            { move: [900, 0] },
            { seekDoor: { below: 110 } },
            { tap: 'KeyE' },
            { hold: 'KeyW', ms: 1500 },
            { hold: 'KeyD', ms: 2000 },
            { hold: 'KeyW', ms: 3500 },
            { hold: 'KeyA', ms: 1000 },
            { hold: 'KeyW', ms: 2500 },
            { hold: 'KeyA', ms: 400 },
            { move: [0, 400] },
            { wait: 200 },
            { shot: true },
        ],
    },
    // The board first, then the dashboard; the API answers come from tasktracker-fixtures.json.
    tasktracker: {
        steps: [
            { hash: '#/board' },
            { wait: 2000 },
            { shot: true },
            { hash: '#/dashboard' },
            { wait: 2000 },
            { shot: true },
        ],
    },
    // The cave is generated from Math.random; a seeded one gives the same open cave every time.
    marik: {
        init: `(() => {
            let a = 2654435761 >>> 0
            Math.random = () => {
                a = (a + 0x6d2b79f5) | 0
                let t = Math.imul(a ^ (a >>> 15), 1 | a)
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296
            }
        })()`,
        steps: [
            { wait: 800 },
            { down: 'KeyD' },
            { wait: 600 },
            { press: 'Space' },
            { wait: 300 },
            { shot: true },
            { wait: 600 },
            { press: 'Space' },
            { wait: 1100 },
            { down: 'KeyE' },
            { wait: 300 },
            { shot: true },
            { up: 'KeyE' },
            { up: 'KeyD' },
        ],
    },
}

/** Where the player (blue) and the nearest door (brown) are on screen, read from a screenshot. */
async function locate(page) {
    const png = (await page.screenshot()).toString('base64')
    return page.evaluate(async (png) => {
        const image = new Image()
        image.src = `data:image/png;base64,${png}`
        await image.decode()
        const canvas = new OffscreenCanvas(image.width, image.height)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image, 0, 0)
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
        const sum = { player: [0, 0, 0], door: [0, 0, 0] }
        for (let i = 0; i < data.length; i += 4) {
            const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
            const x = (i / 4) % canvas.width
            const y = Math.floor(i / 4 / canvas.width)
            const which = r < 10 && g < 10 && b >= 100 ? 'player' : r === 95 && g === 47 && b === 14 ? 'door' : null
            if (which) sum[which] = [sum[which][0] + x, sum[which][1] + y, sum[which][2] + 1]
        }
        const centre = ([x, y, n]) => (n ? [x / n, y / n] : null)
        return { player: centre(sum.player), door: centre(sum.door) }
    }, png)
}

/** Walks the player to a point just below the door on screen, in short key presses. */
async function seekDoor(page, below) {
    for (let tries = 0; tries < 60; tries++) {
        const { player, door } = await locate(page)
        if (!player || !door) throw new Error('seekDoor: player or door not on screen')
        const dx = door[0] - player[0]
        const dy = door[1] + below - player[1]
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return
        const keys = []
        if (Math.abs(dx) >= 12) keys.push(dx > 0 ? 'KeyD' : 'KeyA')
        if (Math.abs(dy) >= 12) keys.push(dy > 0 ? 'KeyS' : 'KeyW')
        for (const key of keys) await page.keyboard.down(key)
        await page.waitForTimeout(Math.min(250, Math.max(30, Math.max(Math.abs(dx), Math.abs(dy)) * 1.5)))
        for (const key of keys) await page.keyboard.up(key)
        await page.waitForTimeout(80)
    }
    throw new Error('seekDoor: did not reach the door')
}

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

const plan = plans[slug]
if (!plan || !url) {
    console.error(`usage: npm run shots -- <${Object.keys(plans).join('|')}> <url>`)
    process.exit(1)
}

const out = join(root, 'public', 'projects', slug)
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ channel: 'msedge' })
try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' })
    if (slug === 'tasktracker') await tasktrackerRoutes(context, new URL(url).origin)
    if (plan.init) await context.addInitScript(plan.init)
    const page = await context.newPage()
    page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
    await page.goto(url, { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    let shot = 0
    for (const step of plan.steps) {
        if (step.click) {
            await page.click(step.click, { timeout: 10_000 })
            await page.waitForTimeout(400)
        }
        if (step.press) await page.keyboard.press(step.press)
        if (step.down) await page.keyboard.down(step.down)
        if (step.up) await page.keyboard.up(step.up)
        if (step.mouse) await page.mouse.click(step.mouse[0], step.mouse[1])
        if (step.move) await page.mouse.move(step.move[0], step.move[1])
        if (step.tap) {
            // Held for one frame: the game toggles the door on every frame the key is down.
            await page.keyboard.down(step.tap)
            await page.waitForTimeout(20)
            await page.keyboard.up(step.tap)
        }
        if (step.hold) {
            await page.keyboard.down(step.hold)
            await page.waitForTimeout(step.ms)
            await page.keyboard.up(step.hold)
        }
        if (step.hash) await page.evaluate((hash) => { location.hash = hash }, step.hash)
        if (step.seekDoor) await seekDoor(page, step.seekDoor.below)
        if (step.wait) await page.waitForTimeout(step.wait)
        if (step.shot) {
            const path = join(out, `${++shot}.jpg`)
            await page.screenshot({ path, type: 'jpeg', quality: 85 })
            console.log(`wrote ${slug}/${shot}.jpg`)
        }
    }
} finally {
    await browser.close()
}
