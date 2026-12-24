// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { projects } from '../scripts/content/projects'
import { App } from '../scripts/main/App'
import { BoardCover } from '../scripts/main/scenes/BoardCover'
import { CanvasScene } from '../scripts/main/scenes/CanvasScene'
import { CaveCover } from '../scripts/main/scenes/CaveCover'
import { PopupCover } from '../scripts/main/scenes/PopupCover'
import { SightCover } from '../scripts/main/scenes/SightCover'
import { TowerCover } from '../scripts/main/scenes/TowerCover'

const COVERS = [TowerCover, SightCover, CaveCover, PopupCover, BoardCover]

/** A 2D context that accepts every call and every property: enough to run the drawing code. */
class FakeContext {
    static make(): CanvasRenderingContext2D {
        const anything: unknown = new Proxy(function () {}, {
            get: (_target, key) => (key === 'measureText' ? () => ({ width: 10 }) : anything),
            set: () => true,
            apply: () => anything,
        })
        return anything as CanvasRenderingContext2D
    }
}

/** Stands in for IntersectionObserver: the test says when a canvas comes on and off screen. */
class FakeObserver {
    static last: FakeObserver | null = null
    constructor(private readonly callback: IntersectionObserverCallback) {
        FakeObserver.last = this
    }
    observe(): void {}
    disconnect(): void {}
    unobserve(): void {}
    takeRecords(): IntersectionObserverEntry[] { return [] }
    show(onScreen: boolean): void {
        this.callback([{ isIntersecting: onScreen } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
    }
}

/** Counts animation frames asked for and not yet cancelled. */
let pending: Set<number>
let next: number

beforeEach(() => {
    document.body.innerHTML = ''
    pending = new Set()
    next = 0
    vi.stubGlobal('requestAnimationFrame', (_callback: FrameRequestCallback) => {
        pending.add(++next)
        return next
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => { pending.delete(id) })
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    FakeObserver.last = null
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

/** A canvas with a size and, unless told otherwise, a working context. */
const canvas = (context: CanvasRenderingContext2D | null = FakeContext.make()): HTMLCanvasElement => {
    const element = document.createElement('canvas')
    Object.defineProperty(element, 'clientWidth', { value: 640 })
    Object.defineProperty(element, 'clientHeight', { value: 400 })
    element.getContext = (() => context) as HTMLCanvasElement['getContext']
    document.body.append(element)
    return element
}

test.each(COVERS)('%o draws without throwing when there is no canvas support', Cover => {
    const scene = new Cover(canvas(null))
    expect(() => {
        scene.draw(0)
        scene.start()
        scene.stop()
    }).not.toThrow()
    expect(pending.size).toBe(0)
})

test.each(COVERS)('%o draws its frames on a working context', Cover => {
    const scene = new Cover(canvas())
    for (const time of [0, 1000, 5200, 60_000, 600_000]) expect(() => scene.draw(time)).not.toThrow()
})

test.each(COVERS)('%o: start twice, then stop, leaves no frame scheduled', Cover => {
    const scene = new Cover(canvas())
    scene.start()
    scene.start()
    FakeObserver.last!.show(true)
    expect(pending.size).toBe(1)
    scene.stop()
    expect(pending.size).toBe(0)
})

test('the scene clock moves on from frame to frame, and does not jump over a pause', () => {
    const callbacks = new Map<number, FrameRequestCallback>()
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        callbacks.set(++next, callback)
        pending.add(next)
        return next
    })
    const run = (now: number) => {
        const [id, callback] = [...callbacks].at(-1)!
        callbacks.delete(id)
        pending.delete(id)
        callback(now)
    }
    const scene = new TowerCover(canvas())
    scene.start()
    const draw = vi.spyOn(scene, 'draw')
    FakeObserver.last!.show(true)
    run(1000)
    run(1016)
    run(1032)
    expect(draw.mock.calls.map(([time]) => time)).toEqual([CanvasScene.STILL, CanvasScene.STILL + 16, CanvasScene.STILL + 32])
    FakeObserver.last!.show(false)
    FakeObserver.last!.show(true)
    run(60_000)
    run(60_016)
    expect(draw.mock.calls.at(-1)![0]).toBe(CanvasScene.STILL + 48)
    scene.stop()
})

test('an off-screen scene schedules no frames', () => {
    const scene = new TowerCover(canvas())
    scene.start()
    expect(pending.size).toBe(0)
    FakeObserver.last!.show(true)
    expect(pending.size).toBe(1)
    FakeObserver.last!.show(false)
    expect(pending.size).toBe(0)
    scene.stop()
})

test('a hidden tab schedules no frames', () => {
    const scene = new TowerCover(canvas())
    let hidden = false
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
    scene.start()
    FakeObserver.last!.show(true)
    hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    expect(pending.size).toBe(0)
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    expect(pending.size).toBe(1)
    scene.stop()
    Reflect.deleteProperty(document, 'hidden')
})

test('with motion off a scene draws one still frame and schedules none', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
        matches: query.includes('reduce'), media: query, onchange: null,
        addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    }) as MediaQueryList)
    const scene = new TowerCover(canvas())
    const draw = vi.spyOn(scene, 'draw')
    scene.start()
    FakeObserver.last!.show(true)
    expect(pending.size).toBe(0)
    expect(draw).toHaveBeenCalledWith(CanvasScene.STILL)
    scene.stop()
})

test('a scene stops when its popup closes', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(FakeContext.make() as never)
    const root = document.createElement('div')
    document.body.append(root)
    new App(root).render()
    // The tower box's own cover is in the row too; only the popup's is watched from here on.
    root.querySelector<HTMLButtonElement>('[data-slug="gatch-tower"] .card-open')!.click()
    const dialog = root.querySelector<HTMLDialogElement>('#project-dialog')!
    expect(dialog.querySelector('canvas.cover')).not.toBeNull()
    FakeObserver.last!.show(true)
    expect(pending.size).toBe(1)
    dialog.close()
    expect(pending.size).toBe(0)
})

test('the two games without pictures show a drawn cover', () => {
    const root = document.createElement('div')
    document.body.append(root)
    new App(root).render()
    for (const slug of ['gatch-tower', 'marik']) {
        const project = projects.find(p => p.slug === slug)!
        expect(project.cover).toBeDefined()
        expect(project.images).toEqual([])
        const card = root.querySelector(`[data-slug="${slug}"]`)!
        expect(card.querySelector('.card-shot canvas.cover')).not.toBeNull()
        expect(card.querySelector('.card-shot img')).toBeNull()

        card.querySelector<HTMLButtonElement>('.card-open')!.click()
        const dialog = root.querySelector<HTMLDialogElement>('#project-dialog')!
        expect(dialog.querySelector('.gallery-frame canvas.cover')).not.toBeNull()
        expect(dialog.querySelector('.gallery-frame canvas.cover')!.getAttribute('aria-label')).toBeTruthy()
        expect(dialog.querySelector('.thumbs')).toBeNull()
        dialog.close()
    }
})

test('a project with a cover and pictures shows the cover on its box and the pictures when opened', () => {
    const root = document.createElement('div')
    document.body.append(root)
    new App(root).render()
    for (const slug of ['hermidata', 'tasktracker']) {
        const card = root.querySelector(`[data-slug="${slug}"]`)!
        expect(card.querySelector('.card-shot canvas.cover')).not.toBeNull()
        expect(card.querySelector('.card-shot video')).toBeNull()
        card.querySelector<HTMLButtonElement>('.card-open')!.click()
        const dialog = root.querySelector<HTMLDialogElement>('#project-dialog')!
        expect(dialog.querySelector('.gallery-frame canvas.cover')).toBeNull()
        expect(dialog.querySelector('.gallery-frame video')).not.toBeNull()
        dialog.close()
    }
})
