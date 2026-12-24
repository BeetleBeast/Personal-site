// Makes the recordings of a project: `npm run clips -- tasktracker <web url>` or `npm run clips -- hermidata <extension folder>`.
// Each one is a real run through the app in a 1280x800 window, cut to a short silent loop, written to
// public/projects/<slug>/<name>.mp4 with <name>.jpg, the picture that stands in until it plays.
// Uses the installed Microsoft Edge and ffmpeg (on the PATH).
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const [slug, target] = process.argv.slice(2)
const projects = {
    tasktracker: () => import('./clips/tasktracker.mjs'),
    hermidata: () => import('./clips/hermidata.mjs'),
}

if (!projects[slug] || !target) {
    console.error('usage: npm run clips -- tasktracker <web url>\n       npm run clips -- hermidata <extension folder>')
    process.exit(1)
}

const out = join(root, 'public', 'projects', slug)
mkdirSync(out, { recursive: true })
const scratch = mkdtempSync(join(tmpdir(), 'clips-'))
try {
    const { record } = await projects[slug]()
    await record({ chromium, target, out, scratch })
} finally {
    // Edge can hold on to its profile for a moment; a leftover temporary folder must not hide a real error.
    try {
        rmSync(scratch, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 })
    } catch {
        console.warn(`left behind: ${scratch}`)
    }
}
