import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { projects } from '../scripts/content/projects'

test('every project has a drawn cover or at least two pictures, and every listed file exists', () => {
    for (const p of projects) {
        if (!p.cover) expect(p.images.length, p.slug).toBeGreaterThanOrEqual(2)
        for (const file of p.images.flatMap(i => i.video ? [i.src, i.video] : [i.src]))
            expect(existsSync(join('public', file)), file).toBe(true)
    }
})
