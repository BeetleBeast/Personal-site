// @vitest-environment happy-dom
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { DotCircle } from '../scripts/main/circle/DotCircle'
import { App } from '../scripts/main/App'
import { MotionController } from '../scripts/main/motion/MotionController'
import { device, fakeCircle } from './motionFakes'

const ABOUT = 'I started building software at 15 and haven\'t stopped. I like learning new tools, figuring out how they work and experimenting with them.'

const STEPS = [
    ['1', 'Talk', 'You tell me what you need and who it is for.'],
    ['2', 'Design', 'I sketch it and we change it until it fits.'],
    ['3', 'Build', 'You can follow along while it takes shape.'],
    ['4', 'Online', 'I put it on your own domain.'],
]

let motion: MotionController | null = null

beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>'
    new App(document.querySelector<HTMLElement>('#root')!).render()
    // The demo scenes move by themselves; tests/demos.test.ts checks them.
    for (const demo of document.querySelectorAll('.demo')) demo.remove()
})

afterEach(() => {
    motion?.stop()
    motion = null
    vi.restoreAllMocks()
})

function startMotion(reduce: boolean, width: number): ReturnType<typeof fakeCircle> {
    device(reduce, width)
    const circle = fakeCircle()
    motion = new MotionController(circle as unknown as DotCircle)
    motion.start()
    return circle
}

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
/** happy-dom has no layout, so SplitText may misplace a space between words; compare the letters. */
const letters = (text: string | null) => (text ?? '').replace(/\s+/g, '')

/** The tween or timeline the scroll drives for this element. */
function scrubbed(trigger: Element): gsap.core.Animation {
    return ScrollTrigger.getAll().find(scroll => scroll.trigger === trigger && scroll.vars.scrub)!.animation!
}

test('the page runs opening, about, projects, skills, process, contact', () => {
    expect(all('main > section').map(section => section.id))
        .toEqual(['opening', 'about', 'projects', 'skills', 'process', 'contact'])
})

test('about me says it in my words', () => {
    expect(find('#about h2').textContent).toBe('About me')
    expect(find('#about p').textContent).toBe(ABOUT)
})

test('having a website made is four numbered steps, in order', () => {
    expect(find('#process h2').textContent).toBe('Having a website made')
    const steps = all('#process ol > li').map(step => [
        step.querySelector('.step-number')!.textContent,
        step.querySelector('h3')!.textContent,
        step.querySelector('p')!.textContent,
    ])
    expect(steps).toEqual(STEPS)
})

test('with motion turned off, nothing in either section is hidden, moved or split', () => {
    startMotion(true, 1280)

    for (const id of ['about', 'process']) {
        const nodes = all(`#${id}, #${id} *`)
        expect(nodes.length).toBeGreaterThan(1)
        for (const node of nodes) {
            expect(node.hidden).toBe(false)
            expect([node.className, node.style.opacity, node.style.visibility, node.style.display, node.style.transform])
                .toEqual([node.className, '', '', '', ''])
        }
    }
    expect(find('#about p').children).toHaveLength(0)
    expect(ScrollTrigger.getAll()).toHaveLength(0)
})

test('the about words brighten with the scroll, and a screen reader hears them all', () => {
    startMotion(false, 1280)
    const paragraph = find('#about p')
    const words = [...paragraph.children] as HTMLElement[]

    expect(words.length).toBeGreaterThan(20)
    expect(paragraph.querySelector('[aria-hidden]')).toBeNull()
    expect(paragraph.hasAttribute('aria-label')).toBe(false)
    expect(letters(paragraph.textContent)).toBe(letters(ABOUT))

    const brightness = () => words.map(word => Number(word.style.opacity || 1))
    const scroll = scrubbed(paragraph)
    scroll.progress(0)
    expect(Math.max(...brightness())).toBeLessThan(0.3)
    scroll.progress(0.5)
    expect(brightness()[0]).toBe(1)
    expect(brightness().at(-1)).toBeLessThan(0.3)
    scroll.progress(1)
    expect(Math.min(...brightness())).toBe(1)

    motion!.stop()
    expect(paragraph.textContent).toBe(ABOUT)
    expect(paragraph.children).toHaveLength(0)
})

for (const [width, way, drawn, still] of [[1280, 'across', 'scaleX', 'scaleY'], [390, 'down', 'scaleY', 'scaleX']] as const) {
    test(`at ${width} px the line draws ${way} through the steps, lighting each in turn`, () => {
        startMotion(false, width)
        const list = find('#process ol')
        const lines = all('#process .step-fill')
        const texts = all('#process h3')
        const length = () => lines.map(line => gsap.getProperty(line, drawn) as number)
        const bright = () => texts.map(text => Number(text.style.opacity || 1))
        const scroll = scrubbed(list)

        expect(lines).toHaveLength(4)
        scroll.progress(0)
        expect(length()).toEqual([0, 0, 0, 0])
        expect(Math.max(...bright())).toBeLessThan(0.4)

        // Half way: the line has passed two steps and not reached the last two.
        scroll.progress(0.5)
        expect(length()).toEqual([1, 1, 0, 0])
        expect(bright()[0]).toBe(1)
        expect(bright()[3]).toBeLessThan(0.4)
        for (const line of lines) expect(gsap.getProperty(line, still)).toBe(1)

        scroll.progress(1)
        expect(length()).toEqual([1, 1, 1, 1])
        expect(bright()).toEqual([1, 1, 1, 1])
    })
}

for (const width of [1280, 390]) {
    test(`at ${width} px titles and texts of the steps wait unlit, also after the page is measured again`, () => {
        // Far below the screen: happy-dom has no layout of its own.
        vi.spyOn(find('#process ol'), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 5000, 300, 300))
        startMotion(false, width)
        const brightest = () => Math.max(...all('#process h3, #process .step p').map(text => Number(text.style.opacity || 1)))
        expect(brightest()).toBeLessThan(0.4)

        // Beside the pinned row a browser can lose these; happy-dom cannot, so take them off by hand.
        for (const text of all('#process h3, #process .step p')) text.style.opacity = ''
        ScrollTrigger.refresh()
        expect(brightest()).toBeLessThan(0.4)
    })
}

for (const width of [1280, 390]) {
    test(`at ${width} px the line can finish drawing on a screen too tall to scroll that far`, () => {
        const list = find('#process ol')
        // The steps sit just above the end of the page, so their usual end point cannot be reached.
        vi.spyOn(list, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 5000, 300, 300))
        for (const page of [document.documentElement, document.body]) {
            vi.spyOn(page, 'scrollHeight', 'get').mockReturnValue(5400)
        }
        startMotion(false, width)
        ScrollTrigger.refresh()

        const trigger = ScrollTrigger.getAll().find(candidate => candidate.trigger === list)!
        expect(trigger.end).toBeGreaterThan(trigger.start)
        expect(trigger.end).toBeLessThanOrEqual(ScrollTrigger.maxScroll(window))
    })
}

/** A page 1000 px per section: happy-dom has no layout of its own. */
function layOutPage(): void {
    for (const [i, section] of all('main > section').entries()) {
        vi.spyOn(section, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, i * 1000 - window.scrollY, 1000, 800))
    }
    vi.spyOn(ScrollTrigger, 'maxScroll').mockReturnValue(5200)
}

/** Scrolls until the section is in the middle of the screen and lets the circle arrive. */
function restBehind(circle: ReturnType<typeof fakeCircle>, id: string): { x: number, y: number } {
    const box = find(`#${id}`).getBoundingClientRect()
    window.scrollTo(0, box.top + window.scrollY + (box.height - window.innerHeight) / 2)
    ScrollTrigger.update()
    gsap.ticker.tick()
    return { x: circle.state.x, y: circle.state.y }
}

for (const width of [1280, 390]) {
    test(`at ${width} px the circle moves to its own spot behind each new section`, () => {
        // As if enough frames pass for the circle to arrive.
        vi.spyOn(gsap.ticker, 'deltaRatio').mockReturnValue(200)
        layOutPage()
        const circle = startMotion(false, width)

        const opening = { x: circle.state.x, y: circle.state.y }
        const about = restBehind(circle, 'about')
        const process = restBehind(circle, 'process')

        expect(about).not.toEqual(opening)
        expect(process).not.toEqual(opening)
        expect(process).not.toEqual(about)
        // Off to the side of the words.
        expect(about.x).toBeGreaterThan(0.75)
        expect(process.x).toBeGreaterThan(0.75)

        motion!.stop()
        const left = circle.state.x
        window.scrollTo(0, 0)
        gsap.ticker.tick()
        expect(circle.state.x).toBe(left)
    })
}

for (const width of [1280, 390]) {
    test(`at ${width} px the circle holds its spot while the line draws`, () => {
        vi.spyOn(gsap.ticker, 'deltaRatio').mockReturnValue(200)
        layOutPage()
        const circle = startMotion(false, width)
        const top = find('#process').getBoundingClientRect().top + window.scrollY

        const restAt = (scroll: number) => {
            window.scrollTo(0, scroll)
            ScrollTrigger.update()
            gsap.ticker.tick()
            return { x: circle.state.x, y: circle.state.y }
        }
        // From the section filling the lower screen until its steps have been read.
        const arriving = restAt(top - window.innerHeight * 0.3)
        const read = restAt(top + 30)
        expect(read.x).toBeCloseTo(arriving.x)
        expect(read.y).toBeCloseTo(arriving.y)
        expect(arriving.x).toBeGreaterThan(0.75)
    })
}
