// @vitest-environment happy-dom
import { beforeEach, expect, test } from 'vitest'
import { projects } from '../scripts/content/projects'
import { ProjectDialog } from '../scripts/main/ui/ProjectDialog'

let dialog: ProjectDialog

beforeEach(() => {
    document.body.innerHTML = ''
    dialog = new ProjectDialog()
    document.body.append(dialog.element)
})

/** The pointer goes down on an element. */
const press = (target: Element) => target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
/**
 * The pointer comes up over `upOn` and the browser sends the click to `target`: the element under
 * it, or the common ancestor when the press and the release were on different elements.
 */
const click = (target: Element, upOn: Element = target) => {
    upOn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    target.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

test('a click on the backdrop closes', () => {
    dialog.open(projects[0]!); press(dialog.element); click(dialog.element)
    expect(dialog.element.open).toBe(false)
})

test('a click inside stays open', () => {
    dialog.open(projects[0]!); const title = dialog.element.querySelector('h2')!
    press(title); click(title); expect(dialog.element.open).toBe(true)
})

test('a drag from inside to the backdrop stays open', () => {
    dialog.open(projects[0]!); press(dialog.element.querySelector('h2')!); click(dialog.element)
    expect(dialog.element.open).toBe(true)
})

test('a drag from the backdrop into the popup stays open', () => {
    dialog.open(projects[0]!); press(dialog.element); click(dialog.element, dialog.element.querySelector('h2')!)
    expect(dialog.element.open).toBe(true)
})

test('a keyboard click with no pointer press stays open', () => {
    dialog.open(projects[0]!); dialog.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(dialog.element.open).toBe(true)
})

test('a thumbnail switches the picture', () => {
    const { images } = projects[0]!
    const still = images.findIndex((image, i) => i > 0 && !image.video)
    dialog.open(projects[0]!); const thumbs = dialog.element.querySelectorAll<HTMLButtonElement>('.thumbs button')
    thumbs[still]!.click(); expect(thumbs[still]!.getAttribute('aria-current')).toBe('true')
    expect(thumbs[0]!.getAttribute('aria-current')).toBe('false')
    expect(dialog.element.querySelector<HTMLImageElement>('.gallery-main')!.getAttribute('src')).toBe(images[still]!.src)
})

test('the popup shows kind, features and what it is built with', () => {
    const hermidata = projects[0]!
    dialog.open(hermidata)
    const text = dialog.element.textContent!
    expect(text).toContain(hermidata.kind)
    for (const feature of hermidata.features) expect(text).toContain(feature)
    expect(text).toContain(hermidata.builtWith.join(', '))
    expect(dialog.element.querySelectorAll('.links a')).toHaveLength(hermidata.links.length)
})

test('the close icon is drawn, not typed', () => {
    dialog.open(projects[0]!)
    const close = dialog.element.querySelector('.dialog-close')!
    expect(close.querySelector('svg')).not.toBeNull()
    expect(close.textContent!.trim()).toBe('')
    expect(close.getAttribute('aria-label')).toBe('Close')
})

test('a project without links shows no link row', () => {
    dialog.open(projects.find(p => p.slug === 'marik')!)
    expect(dialog.element.querySelector('.links')).toBeNull()
})

test('the popup itself takes focus on opening', () => {
    dialog.open(projects[0]!)
    expect(document.activeElement).toBe(dialog.element)
})

test('every project has its kind, features and tools', () => {
    for (const p of projects) {
        expect(p.kind.length).toBeGreaterThan(0)
        expect(p.features.length).toBeGreaterThanOrEqual(4)
        expect(p.builtWith.length).toBeGreaterThan(0)
    }
})
