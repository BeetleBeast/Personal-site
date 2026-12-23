// @vitest-environment happy-dom
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { site } from '../scripts/content/site'
import type { DotCircle } from '../scripts/main/circle/DotCircle'
import { App } from '../scripts/main/App'
import { MotionController } from '../scripts/main/motion/MotionController'
import { MotionRules } from '../scripts/main/motion/MotionRules'
import { PopupAnimation } from '../scripts/main/motion/PopupAnimation'
import { RotatingTagline } from '../scripts/main/ui/RotatingTagline'
import { device, fakeCircle } from './motionFakes'

test('modes', () => {
    expect(MotionRules.mode(true, 1600)).toBe('still')
    expect(MotionRules.mode(false, 799)).toBe('swipe')
    expect(MotionRules.mode(false, 800)).toBe('full')
})

test('the circle follows its path between stops and holds at both ends', () => {
    const stops = [
        { at: 0, x: 0.5, y: 0.5, radius: 0.4 },
        { at: 100, x: 1, y: 0.5, radius: 0.2 },
    ]
    expect(MotionRules.circleAt(stops, -50)).toEqual({ x: 0.5, y: 0.5, radius: 0.4 })
    expect(MotionRules.circleAt(stops, 50).x).toBeCloseTo(0.75)
    expect(MotionRules.circleAt(stops, 50).radius).toBeCloseTo(0.3)
    expect(MotionRules.circleAt(stops, 500)).toEqual({ x: 1, y: 0.5, radius: 0.2 })
})

let motion: MotionController | null = null

/** Starts the page's motion around a fake circle, as App.start() does around the real one. */
function startMotion(circle: ReturnType<typeof fakeCircle>): void {
    motion?.stop()
    motion = new MotionController(circle as unknown as DotCircle)
    motion.start()
}

function stopMotion(): void {
    motion?.stop()
}

beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>'
    new App(document.querySelector<HTMLElement>('#root')!).render()
    // The demo scenes move by themselves, not through the page's motion; tests/demos.test.ts checks them.
    for (const demo of document.querySelectorAll('.demo')) demo.remove()
})

afterEach(() => {
    vi.restoreAllMocks()
    stopMotion()
})

test('with motion turned off, the circle is drawn once and everything stays in place', () => {
    device(true, 1280)
    const circle = fakeCircle()
    startMotion(circle)

    expect(document.documentElement.dataset['motion']).toBe('still')
    expect(circle.stop).toHaveBeenCalled()
    expect(circle.draw).toHaveBeenCalledTimes(1)
    expect(circle.start).not.toHaveBeenCalled()
    expect(circle.state.form).toBe(1)
    expect(document.querySelector('h1')!.textContent).toBe('BeetleBeast')
    expect(document.querySelector('.pin-spacer')).toBeNull()
    for (const node of document.querySelectorAll<HTMLElement>('main *')) expect(node.style.transform).toBe('')
})

test('a wide screen gets the full motion and the circle runs', () => {
    device(false, 1280)
    const circle = fakeCircle()
    startMotion(circle)

    expect(document.documentElement.dataset['motion']).toBe('full')
    expect(circle.start).toHaveBeenCalled()
    // The intro gathers the dots from a scattered cloud.
    expect(circle.state.form).toBeLessThan(1)
})

test('undoing the motion leaves no mode behind', () => {
    device(false, 390)
    startMotion(fakeCircle())
    expect(document.documentElement.dataset['motion']).toBe('swipe')
    stopMotion()
    expect(document.documentElement.dataset['motion']).toBeUndefined()
})

/** The text a screen reader reaches: everything outside aria-hidden parts. */
function spoken(node: Node): string {
    if (node instanceof Element && node.getAttribute('aria-hidden') === 'true') return ''
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
    return [...node.childNodes].map(spoken).join('')
}
const words = (text: string) => text.replace(/\s+/g, ' ').trim()

test('split paragraphs stay readable to screen readers', () => {
    device(false, 1280)
    const invitation = document.querySelector('.contact-line')!.textContent!
    startMotion(fakeCircle())

    const paragraphs = [...document.querySelectorAll('main p')]
    expect(document.querySelector('.tagline .char')).not.toBeNull()
    for (const p of paragraphs) expect(p.hasAttribute('aria-label')).toBe(false)
    expect(words(spoken(document.querySelector('.tagline')!))).toBe(site.tagline)
    // happy-dom has no layout, so SplitText may misplace a space between words; compare the letters.
    const letters = (text: string) => text.replace(/\s+/g, '')
    const skills = document.querySelectorAll('.skill p')
    site.skills.forEach(({ text }, i) => {
        expect(skills[i]!.querySelector('[aria-hidden]')).toBeNull()
        expect(letters(spoken(skills[i]!))).toBe(letters(text))
    })
    expect(document.querySelector('.contact-line [aria-hidden]')).toBeNull()
    expect(letters(spoken(document.querySelector('.contact-line')!))).toBe(letters(invitation))

    stopMotion()
    expect(document.querySelector('.tagline')!.textContent).toBe(site.tagline)
    expect(document.querySelector('.tagline')!.children).toHaveLength(0)
})

test('a motion error mid-setup leaves the page as it was, every box reachable', () => {
    device(false, 390)
    // Fails after the pin and the row tween already exist.
    vi.spyOn(ScrollTrigger, 'addEventListener').mockImplementation(() => { throw new Error('boom') })
    const circle = fakeCircle()
    startMotion(circle)

    expect(document.documentElement.dataset['motion']).toBeUndefined()
    expect(document.querySelector('.pin-spacer')).toBeNull()
    expect(document.querySelector('.row-progress')).toBeNull()
    expect(document.querySelector('.char')).toBeNull()
    expect(circle.state.form).toBe(1)
    for (const node of document.querySelectorAll<HTMLElement>('main *')) {
        expect(node.style.transform).toBe('')
        expect(node.style.opacity).toBe('')
    }
})

test('a throw in the last animation undoes every animation before it', () => {
    device(false, 390)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(PopupAnimation.prototype, 'mount').mockImplementation(() => { throw new Error('boom') })
    const circle = fakeCircle()
    startMotion(circle)

    expect(document.documentElement.dataset['motion']).toBeUndefined()
    expect(document.querySelector('.pin-spacer')).toBeNull()
    expect(document.querySelector('.row-progress')).toBeNull()
    expect(document.querySelector('.char')).toBeNull()
    expect(document.querySelector('.tagline')!.textContent).toBe(site.tagline)
    expect(circle.state.form).toBe(1)
    for (const node of document.querySelectorAll<HTMLElement>('main *')) {
        expect(node.style.transform).toBe('')
        expect(node.style.opacity).toBe('')
    }
})

test('opening a popup without thumbnails gives GSAP nothing missing to warn about', async () => {
    device(false, 390)
    startMotion(fakeCircle())
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    document.querySelector<HTMLButtonElement>('[data-slug="gatch-tower"] .card-open')!.click()
    // The popup's animation starts from a MutationObserver: let it run.
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(document.querySelector<HTMLElement>('#project-dialog')!.style.opacity).not.toBe('')
    expect(warn).not.toHaveBeenCalled()
})

test('undoing full motion leaves no transform, map or split behind', () => {
    device(false, 1280)
    startMotion(fakeCircle())
    expect(document.querySelector('.corner-map')).not.toBeNull()
    stopMotion()
    expect(document.querySelector('.corner-map')).toBeNull()
    expect(document.querySelector('.char')).toBeNull()
    for (const node of document.querySelectorAll<HTMLElement>('main *')) expect(`${node.className} ${node.style.transform}`).toBe(`${node.className} `)
})

test('with motion, the line under the name shows one word at a time; screen readers keep the sentence', () => {
    device(false, 1280)
    startMotion(fakeCircle())

    const tagline = document.querySelector('.tagline')!
    const shown = tagline.querySelector('[aria-hidden="true"]')!
    expect(shown.textContent!.replace(/\s+/g, '')).toBe('Ibuildwebsites.')
    expect(tagline.querySelector('.tagline-word')).not.toBeNull()
    expect(words(spoken(tagline))).toBe(site.tagline)
})

test('the words start changing as the line appears, not when the dots have gathered', () => {
    device(false, 1280)
    const start = vi.spyOn(RotatingTagline.prototype, 'start')
    const circle = fakeCircle()
    startMotion(circle)
    const intro = gsap.getTweensOf(circle.state)[0]!.parent!

    intro.time(1.1)
    expect(start).not.toHaveBeenCalled()
    intro.time(1.5)
    expect(start).toHaveBeenCalled()
    // The dots are still gathering: otherwise the first word stays much longer than the rest.
    expect(intro.progress()).toBeLessThan(1)
})
