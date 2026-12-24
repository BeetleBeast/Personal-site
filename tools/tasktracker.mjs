// What the TaskTracker pictures and recordings share: made-up data for its API, and a page of the app that uses it.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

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
 * database is reached. Changing or completing a task changes it for that page only. A request with no fixture gets a 404 and a log line. Only the dev server's own files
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
            const change = /^(?:PATCH \/api\/Tasks\/(\d+)|POST \/api\/Tasks\/(\d+)\/complete)$/i.exec(key)
            const changed = change && fixtures.tasks.find((t) => t.id === Number(change[1] ?? change[2]))
            if (changed) {
                Object.assign(changed, change[1] ? request.postDataJSON() : { status: 'Done', completedAt: new Date().toISOString().slice(0, 19) })
                return json(changed)
            }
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

/** A page of the app in the dark theme, in English, with its API answered from the fixtures. */
export async function openApp(browser, address, options) {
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
