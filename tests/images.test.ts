import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { projects } from '../scripts/content/projects'

test('every project has a drawn cover or at least two pictures, and every listed picture exists', () => {
    for (const p of projects) {
        if (!p.cover) expect(p.images.length, p.slug).toBeGreaterThanOrEqual(2)
        for (const i of p.images) expect(existsSync(join('public', i.src)), i.src).toBe(true)
    }
})
