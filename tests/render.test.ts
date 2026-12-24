// @vitest-environment happy-dom
import { beforeEach, expect, test } from 'vitest'
import { projects } from '../scripts/content/projects'
import { App } from '../scripts/main/App'
import { ContactSection } from '../scripts/main/ui/ContactSection'

let root: HTMLElement

beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>'
    root = document.querySelector<HTMLElement>('#root')!
    new App(root).render()
})

const open = (slug: string) => root.querySelector<HTMLButtonElement>(`[data-slug="${slug}"] .card-open`)!.click()
const dialog = () => root.querySelector<HTMLDialogElement>('#project-dialog')!

test('five boxes, in order', () => {
    expect([...root.querySelectorAll('.card')].map(c => (c as HTMLElement).dataset['slug']))
        .toEqual(['hermidata', 'tasktracker', 'gatch-tower', 'umbrik', 'marik'])
})

test('mailto carries the subject', () => {
    expect(ContactSection.mailtoHref('xkelleter@gmail.com', 'Website request')).toBe('mailto:xkelleter@gmail.com?subject=Website%20request')
})

test('address is readable without an email program', () => {
    expect(root.querySelector('#contact')!.textContent).toContain('xkelleter@gmail.com')
})

test('private projects link nowhere', () => {
    for (const slug of ['umbrik', 'marik'])
        expect(projects.find(p => p.slug === slug)!.links).toEqual([])
})

test('opening a box shows its pictures and text', () => {
    open('hermidata')
    const d = dialog()
    expect(d.open).toBe(true)
    expect(d.textContent).toContain('Hermidata')
    expect(d.querySelectorAll('.thumbs img')).toHaveLength(projects.find(p => p.slug === 'hermidata')!.images.length)
})

test('a half-hidden box reached by keyboard is scrolled into the row', () => {
    const track = root.querySelector<HTMLElement>('.track')!
    const [first, second] = [...track.children] as [HTMLElement, HTMLElement]
    const button = second.querySelector('button')!
    // There is no layout here: give the row the measurements of a 375 px phone.
    Object.defineProperty(first, 'offsetLeft', { value: 20 })
    Object.defineProperty(second, 'offsetLeft', { value: 339 })
    track.getBoundingClientRect = () => new DOMRect(0, 0, 375, 300)
    second.getBoundingClientRect = () => new DOMRect(339, 0, 295, 300)
    Object.defineProperty(button, 'matches', { value: (selector: string) => selector === ':focus-visible' })

    button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))

    expect(track.scrollLeft).toBe(319)
})

test('the close button closes, and the next box replaces what was shown', () => {
    open('hermidata')
    dialog().querySelector<HTMLButtonElement>('.dialog-close')!.click()
    expect(dialog().open).toBe(false)

    open('marik')
    expect(dialog().textContent).toContain('Marik')
    expect(dialog().textContent).not.toContain('Hermidata')
    expect(dialog().querySelectorAll('.thumbs img')).toHaveLength(0)
    expect(dialog().querySelector('canvas.cover')).not.toBeNull()
    expect(dialog().querySelectorAll('a')).toHaveLength(0)
})

test('each box is named after its project, not its picture', () => {
    for (const project of projects) {
        const button = root.querySelector(`[data-slug="${project.slug}"] .card-open`)!
        const name = root.querySelector(`#${button.getAttribute('aria-labelledby')}`)
        expect(name?.textContent).toBe(project.name)
    }
})

test('each skill has its own scene, one picture to a screen reader', () => {
    const scenes = [...root.querySelectorAll('.skill .demo')]
    expect(scenes).toHaveLength(4)
    for (const scene of scenes) {
        expect(scene.getAttribute('role')).toBe('img')
        expect(scene.querySelector('.demo-stage')!.getAttribute('aria-hidden')).toBe('true')
    }
    expect(new Set(scenes.map(scene => scene.getAttribute('data-demo'))).size).toBe(4)
})
