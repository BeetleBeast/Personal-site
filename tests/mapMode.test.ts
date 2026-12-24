// @vitest-environment happy-dom
import { gsap } from 'gsap'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { projects } from '../scripts/content/projects'
import { site } from '../scripts/content/site'
import { App } from '../scripts/main/App'
import type { DotCircle } from '../scripts/main/circle/DotCircle'
import { Colour } from '../scripts/main/circle/Colour'
import { Camera } from '../scripts/main/map/Camera'
import { MotionController } from '../scripts/main/motion/MotionController'
import { device, fakeCircle } from './motionFakes'

let motion: MotionController | null = null

function start(width = 1280): ReturnType<typeof fakeCircle> {
    motion?.stop()
    device(false, width)
    const circle = fakeCircle()
    motion = new MotionController(circle as unknown as DotCircle)
    motion.start()
    return circle
}

const place = (id: string) => document.querySelector<HTMLElement>(`[data-place="${id}"]`)!
const shown = (id: string) => !place(id).hasAttribute('inert')
const card = (slug = 'hermidata') => document.querySelector<HTMLButtonElement>(`[data-slug="${slug}"] .card-open`)!
const dialog = () => document.querySelector<HTMLDialogElement>('#project-dialog')!
const key = (k: string, init: KeyboardEventInit = {}) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }))
function wheel(deltaY: number, ctrlKey = false): void {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true })
    // happy-dom leaves the modifier keys out of a WheelEvent.
    Object.defineProperty(event, 'ctrlKey', { value: ctrlKey })
    document.querySelector('main')!.dispatchEvent(event)
}

beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>'
    history.replaceState(null, '', location.pathname)
    new App(document.querySelector<HTMLElement>('#root')!).render()
    for (const demo of document.querySelectorAll('.demo')) demo.remove()
})

afterEach(() => {
    motion?.stop()
    motion = null
    vi.restoreAllMocks()
})

test('a wide screen gets the map, starting at home', () => {
    start()
    expect(shown('home')).toBe(true)
    expect(shown('about')).toBe(false)
    expect(document.querySelector('.pin-spacer')).toBeNull()
    // Taken out, not merely hidden: a style rule can show a hidden section again, on top of the others.
    expect(document.querySelector('#process, #questions')).toBeNull()
    expect([...document.querySelectorAll('main > section:not([data-place])')]).toEqual([])
    expect(document.querySelector('.corner-map [aria-current="page"]')!.textContent).toBe('Home')
})

test('with clients on, the steps and the questions each have a place, and the line draws on arrival', () => {
    const open = site.takingClients
    site.takingClients = true
    try {
        document.body.innerHTML = '<div id="root"></div>'
        new App(document.querySelector<HTMLElement>('#root')!).render()
        for (const demo of document.querySelectorAll('.demo')) demo.remove()
        start()
        expect(place('process').id).toBe('process')
        expect(place('questions').id).toBe('questions')
        document.querySelector<HTMLAnchorElement>('.corner-map a[href="#process"]')!.click()
        expect(shown('process')).toBe(true)
        const fill = place('process').querySelector<HTMLElement>('.step-fill')!
        expect(gsap.getTweensOf(fill)).toHaveLength(1)
        motion!.stop()
        expect(fill.style.transform).toBe('')
    } finally {
        site.takingClients = open
    }
})

test('home offers no buttons of its own: the corner map is always there', () => {
    start()
    expect(document.querySelector('#opening a, #opening button')).toBeNull()
    expect(document.querySelectorAll('.corner-map a').length).toBeGreaterThan(1)
})

test('a link flies to its place and Back returns', () => {
    start()
    document.querySelector<HTMLAnchorElement>('.corner-map a[href="#about"]')!.click()
    expect(location.hash).toBe('#about')
    expect(shown('about')).toBe(true)
    history.replaceState(null, '', location.pathname)
    window.dispatchEvent(new PopStateEvent('popstate'))
    expect(shown('home')).toBe(true)
})

test('an address opens its place, and an unknown one opens home', () => {
    history.replaceState(null, '', '#contact')
    start()
    expect(shown('contact')).toBe(true)
    history.replaceState(null, '', '#nope')
    start()
    expect(shown('home')).toBe(true)
})

test('stopping the motion gives back the plain page', () => {
    const before = document.querySelector('#root')!.innerHTML
    start()
    motion!.stop()
    expect(document.querySelector('.corner-map')).toBeNull()
    expect(document.querySelectorAll('[inert], [data-place]')).toHaveLength(0)
    expect(document.querySelector('#root')!.innerHTML).toBe(before)
})

test('an error in the map leaves the plain page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(Camera.prototype, 'flyTo').mockImplementation(() => { throw new Error('boom') })
    start()
    expect(document.documentElement.dataset['motion']).toBeUndefined()
    expect(document.querySelectorAll('[inert], [data-place], .corner-map')).toHaveLength(0)
})

test('a card flies to its project, without the popup', () => {
    start()
    card().click()
    expect(location.hash).toBe('#projects/hermidata')
    expect(shown('projects/hermidata')).toBe(true)
    expect(place('projects/hermidata').querySelectorAll('.thumbs img')).toHaveLength(projects.find(p => p.slug === 'hermidata')!.images.length)
    expect(dialog().open).toBe(false)
})

test('narrowing removes the project places; widening returns to the same one', () => {
    start()
    card().click()
    start(390)
    expect(document.querySelectorAll('[data-place]')).toHaveLength(0)
    card().click()
    expect(dialog().open).toBe(true)
    dialog().close()
    start()
    expect(shown('projects/hermidata')).toBe(true)
})

test('arrows and Escape move about, not with a modifier', () => {
    start()
    key('ArrowRight')
    expect(location.hash).toBe('#projects')
    key('Escape')
    expect(location.hash).toBe('')
    key('ArrowRight', { ctrlKey: true })
    expect(location.hash).toBe('')
})

test('the wheel follows the tour, not while zooming', () => {
    start()
    wheel(200, true)
    expect(location.hash).toBe('')
    wheel(200)
    wheel(200)
    expect(location.hash).toBe('#projects')
})

test('clicking a peeking neighbour flies there', () => {
    start()
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: window.innerWidth - 10, clientY: window.innerHeight / 2 }))
    expect(location.hash).toBe('#projects')
})

test('the sphere takes the colour of the project in view', () => {
    const circle = start()
    card('marik').click()
    for (const tween of gsap.getTweensOf(circle.state)) tween.progress(1)
    expect(Colour.parse(circle.state.colour)).toEqual(Colour.parse('#b48cff'))
})

test('redirecting mid-flight leaves no card copy or hidden content behind', () => {
    start()
    key('ArrowRight')
    card().click()
    expect(document.querySelectorAll('.card-flight')).toHaveLength(1)
    key('Escape')
    key('Escape')
    expect(document.querySelectorAll('.card-flight').length).toBeLessThanOrEqual(1)
    motion!.stop()
    expect(document.querySelector('.card-flight')).toBeNull()
    for (const node of document.querySelectorAll<HTMLElement>('main *')) expect(node.style.opacity).toBe('')
})

/** happy-dom has no layout: gives a place more to show than it has room for. */
function makeTall(id: string): ReturnType<typeof vi.fn> {
    const element = place(id)
    Object.defineProperty(element, 'scrollHeight', { configurable: true, value: 2000 })
    Object.defineProperty(element, 'clientHeight', { configurable: true, value: 500 })
    const scrollBy = vi.fn()
    element.scrollBy = scrollBy as never
    return scrollBy
}

test('a tall place is scrolled by keys and wheel from outside it, before any travel', () => {
    start()
    const scrollBy = makeTall('home')
    key('ArrowDown')
    expect(scrollBy).toHaveBeenCalledTimes(1)
    wheel(200)
    expect(scrollBy).toHaveBeenCalledTimes(2)
    // Inside the place the browser scrolls it by itself.
    place('home').querySelector('h1')!.dispatchEvent(new WheelEvent('wheel', { deltaY: 200, bubbles: true }))
    expect(scrollBy).toHaveBeenCalledTimes(2)
    expect(location.hash).toBe('')
})

test('moving the pointer makes no new tweens', () => {
    start()
    const to = vi.spyOn(gsap, 'to')
    for (let i = 0; i < 20; i++) window.dispatchEvent(new PointerEvent('pointermove', { clientX: i, clientY: i }))
    expect(to).not.toHaveBeenCalled()
})

test('a travelling card hides what it stands for, and a redirect carries on from where it was', () => {
    start()
    key('ArrowRight')
    card().click()
    const shot = card().querySelector<HTMLElement>('.card-shot')!
    const frame = place('projects/hermidata').querySelector<HTMLElement>('.gallery-frame')!
    expect([shot.style.visibility, frame.style.visibility]).toEqual(['hidden', 'hidden'])

    document.querySelector<HTMLElement>('.card-flight')!.getBoundingClientRect = () => new DOMRect(500, 300, 100, 60)
    key('Escape')
    const copy = document.querySelector<HTMLElement>('.card-flight')!
    expect([gsap.getProperty(copy, 'x'), gsap.getProperty(copy, 'y')]).toEqual([500, 300])

    motion!.stop()
    expect([shot.style.visibility, frame.style.visibility]).toEqual(['', ''])
})

test('a peeking neighbour is found by the map\'s own size, which leaves room for the corner map', () => {
    start()
    const main = document.querySelector('main')!
    Object.defineProperty(main, 'clientWidth', { configurable: true, value: 1000 })
    Object.defineProperty(main, 'clientHeight', { configurable: true, value: 600 })
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 990, clientY: 300 }))
    expect(location.hash).toBe('#projects')
})

const edge = (side: string) => document.querySelector<HTMLAnchorElement>(`.edge-button[data-side="${side}"]`)!

test('buttons at the sides name their neighbour, fly there, and go with the map', () => {
    start()
    expect(edge('right').textContent).toBe('Projects')
    expect(edge('right').getAttribute('aria-label')).toBe('Go to Projects')
    edge('right').click()
    expect(location.hash).toBe('#projects')
    expect(edge('left').textContent).toBe('Home')
    // Nothing above the projects, so no button there.
    expect(edge('up').hidden).toBe(true)
    motion!.stop()
    expect(document.querySelector('.edge-button')).toBeNull()
})
