// @vitest-environment happy-dom
import { expect, test } from 'vitest'
import { projects } from '../scripts/content/projects'
import { site } from '../scripts/content/site'
import { App } from '../scripts/main/App'
import { Gallery } from '../scripts/main/ui/Gallery'
import { NowSection } from '../scripts/main/ui/NowSection'
import { ProjectView } from '../scripts/main/ui/ProjectView'

test('the recap follows About, and goes when it is empty', () => {
    const root = document.createElement('div')
    new App(root).render()
    expect(root.querySelector('#about + #now')).not.toBeNull()
    expect(root.querySelectorAll('.now > li')).toHaveLength(site.now.length)

    const entries = site.now
    site.now = []
    try {
        new App(root).render()
        expect(root.querySelector('#now')).toBeNull()
    } finally {
        site.now = entries
    }
})

test('recap entries are listed under Lately', () => {
    const section = new NowSection([{ date: 'December 2026', title: 'A', text: 'B' }]).render()
    expect(section.id).toBe('now')
    expect(section.querySelector('h2')!.textContent).toBe('Lately')
    expect(section.querySelector('.now')!.textContent).toContain('December 2026')
})

test('a story is shown only for a project that has one', () => {
    expect(ProjectView.build(projects[0]!, new Gallery([]), 't').textContent).not.toContain('The hard part')
    const told = ProjectView.build({ ...projects[0]!, story: { problem: 'P', hard: 'H', solved: 'S' } }, new Gallery([]), 't')
    expect(told.textContent).toContain('The hard part')
    expect(told.querySelector('h2')!.id).toBe('t')
})
