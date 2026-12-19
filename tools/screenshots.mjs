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
 * { hash }, { wait } or { shot }. The three games have drawn covers instead of screenshots.
 */
const plans = {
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
