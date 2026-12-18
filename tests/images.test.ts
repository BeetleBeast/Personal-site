import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { projects } from '../scripts/content/projects'

test('every listed image exists', () => {
    for (const p of projects) {
        expect(p.images.length).toBeGreaterThanOrEqual(2)
        for (const i of p.images) expect(existsSync(join('public', i.src)), i.src).toBe(true)
    }
})
