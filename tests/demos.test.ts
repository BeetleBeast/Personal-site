// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from '../scripts/main/App'
import { AppScene } from '../scripts/main/scenes/demo/AppScene'
import type { DemoScene } from '../scripts/main/scenes/demo/DemoScene'
import { ExtensionScene } from '../scripts/main/scenes/demo/ExtensionScene'
import { GameScene } from '../scripts/main/scenes/demo/GameScene'
import { WebsiteScene } from '../scripts/main/scenes/demo/WebsiteScene'

const SCENES = [WebsiteScene, ExtensionScene, AppScene, GameScene]

/** Stands in for IntersectionObserver: the test says when a scene comes on and off screen. */
class FakeObserver {
    static all: FakeObserver[] = []
    constructor(private readonly callback: IntersectionObserverCallback) {
        FakeObserver.all.push(this)
    }
    observe(): void {}
    disconnect(): void {}
    unobserve(): void {}
    takeRecords(): IntersectionObserverEntry[] { return [] }
    show(onScreen: boolean): void {
        this.callback([{ isIntersecting: onScreen } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
    }
    /** Every observer made so far reports the same. */
    static showAll(onScreen: boolean): void {
        for (const observer of FakeObserver.all) observer.show(onScreen)
    }
}

/**
 * The device's reduced-motion setting, as one query that keeps its listeners, so a test can switch
 * it while the page runs, the way a visitor changes the setting in the system.
 */
class FakeMotionSetting {
    private static reduce = false
    private static readonly listeners = new Set<() => void>()

    static install(reduce: boolean): void {
        FakeMotionSetting.reduce = reduce
        FakeMotionSetting.listeners.clear()
        window.matchMedia = ((query: string) => ({
            get matches() { return query.includes('reduce') ? FakeMotionSetting.reduce : !FakeMotionSetting.reduce },
            media: query,
            addListener() {}, removeListener() {},
            addEventListener: (_: string, listener: () => void) => FakeMotionSetting.listeners.add(listener),
            removeEventListener: (_: string, listener: () => void) => FakeMotionSetting.listeners.delete(listener),
        }) as unknown as MediaQueryList) as typeof window.matchMedia
    }

    static change(reduce: boolean): void {
        FakeMotionSetting.reduce = reduce
        for (const listener of [...FakeMotionSetting.listeners]) listener()
    }
}

const scenes: DemoScene[] = []

/** A scene in the page, so it can be watched. */
function make(Scene: new () => DemoScene): DemoScene {
    const scene = new Scene()
    scenes.push(scene)
    document.body.append(scene.element)
    return scene
}

/** The element whose own text (not its children's) is exactly `text`. */
function withText(root: Element, text: string): HTMLElement | undefined {
    return [...root.querySelectorAll<HTMLElement>('*')].find(element =>
        [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('').trim() === text)
}

/** Whether GSAP or the markup hides this element or one around it. */
function hidden(element: HTMLElement, root: Element): boolean {
    for (let node: HTMLElement | null = element; node && node !== root; node = node.parentElement) {
        if (node.style.opacity === '0' || node.style.visibility === 'hidden' || node.style.display === 'none') return true
    }
    return false
}

/** Whether each text is in the scene and showing. */
function showing(scene: DemoScene, ...texts: string[]): boolean[] {
    return texts.map(text => {
        const element = withText(scene.element, text)
        return Boolean(element) && !hidden(element!, scene.element)
    })
}

/**
 * Per scene: what its finished frame shows, and what it does not show at the start of its loop.
 * A finished frame is checked by what is seen, so a scene without its `still` label, or a
 * `finish()` that does nothing, fails.
 */
const FINISHED: [new () => DemoScene, (scene: DemoScene) => boolean[], (scene: DemoScene) => boolean[]][] = [
    [WebsiteScene, scene => showing(scene, 'Book a visit', 'Visit requested'), scene => showing(scene, 'Visit requested')],
    [ExtensionScene, scene => [...showing(scene, 'Saved', 'The Lantern Keeper', 'Chapter 143'), !showing(scene, 'Save')[0]],
        scene => showing(scene, 'Saved')],
    [AppScene, scene => [scene.element.querySelectorAll('.a-new').length === 2,
        ...[...scene.element.querySelectorAll<HTMLElement>('.a-new')].map(row => !hidden(row, scene.element))],
    scene => [...scene.element.querySelectorAll<HTMLElement>('.a-new')].map(row => !hidden(row, scene.element))],
    // The fade covers the whole game between loops, so a finished frame must have it out of the way.
    [GameScene, scene => [scene.element.querySelector('.g-number')?.textContent === '4',
        hidden(scene.element.querySelector<HTMLElement>('.g-fade')!, scene.element)],
    scene => [scene.element.querySelector('.g-number')?.textContent === '4']],
]

beforeEach(() => {
    document.body.innerHTML = ''
    FakeObserver.all = []
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    FakeMotionSetting.install(false)
})

afterEach(() => {
    for (const scene of scenes.splice(0)) scene.destroy()
    vi.unstubAllGlobals()
})

test.each(SCENES)('%o describes itself as one picture and hides its parts', Scene => {
    const scene = make(Scene)
    expect(scene.element.getAttribute('role')).toBe('img')
    expect(scene.element.getAttribute('aria-label')?.trim().length).toBeGreaterThan(10)
    for (const child of scene.element.children) expect(child.getAttribute('aria-hidden')).toBe('true')
})

test.each(FINISHED)('%o: playing starts from the opening frame, finish() jumps to the finished one', (Scene, finishedFrame, notAtStart) => {
    const scene = make(Scene)
    scene.play()
    FakeObserver.showAll(true)
    expect(scene.moving).toBe(true)
    expect(notAtStart(scene).every(Boolean)).toBe(false)

    scene.finish()
    expect(scene.moving).toBe(false)
    expect(scene.finished).toBe(true)
    expect(finishedFrame(scene)).not.toContain(false)
})

test.each(SCENES)('%o: play twice, then pause, leaves the timeline paused', Scene => {
    const scene = make(Scene)
    scene.play()
    scene.play()
    FakeObserver.showAll(true)
    expect(scene.moving).toBe(true)
    scene.pause()
    expect(scene.moving).toBe(false)
})

test.each(SCENES)('%o stays paused after pause(), whatever it is told about the screen', Scene => {
    const scene = make(Scene)
    scene.play()
    FakeObserver.showAll(true)
    scene.pause()
    // An observer report after the pause must not start it again (the popup is still open).
    FakeObserver.showAll(true)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(scene.moving).toBe(false)
})

test.each(SCENES)('%o rests while off screen', Scene => {
    const scene = make(Scene)
    scene.play()
    expect(scene.moving).toBe(false)
    FakeObserver.showAll(true)
    expect(scene.moving).toBe(true)
    FakeObserver.showAll(false)
    expect(scene.moving).toBe(false)
})

test.each(FINISHED)('%o with motion turned off shows its finished frame and stays still', (Scene, finishedFrame) => {
    FakeMotionSetting.install(true)
    const scene = make(Scene)
    scene.play()
    FakeObserver.showAll(true)
    expect(scene.moving).toBe(false)
    expect(scene.finished).toBe(true)
    expect(finishedFrame(scene)).not.toContain(false)
})

test.each(FINISHED)('%o follows the motion setting when it changes while the page is open', (Scene, finishedFrame) => {
    const scene = make(Scene)
    scene.play()
    FakeObserver.showAll(true)
    expect(scene.moving).toBe(true)

    FakeMotionSetting.change(true)
    expect(scene.moving).toBe(false)
    expect(scene.finished).toBe(true)
    expect(finishedFrame(scene)).not.toContain(false)

    FakeMotionSetting.change(false)
    expect(scene.moving).toBe(true)
})

test('the page shows four scenes under What I can do, and they rest while the popup is open', () => {
    document.body.innerHTML = '<div id="root"></div>'
    const app = new App(document.querySelector<HTMLElement>('#root')!)
    app.render()
    const skills = document.querySelectorAll('#skills .skill')
    expect(skills).toHaveLength(4)
    for (const skill of skills) expect(skill.querySelectorAll('.demo[role="img"]')).toHaveLength(1)
    expect(new Set([...skills].map(skill => skill.querySelector<HTMLElement>('.demo')!.dataset['demo'])).size).toBe(4)

    FakeObserver.showAll(true)
    const moving = () => app.skills.scenes.filter(scene => scene.moving).length
    expect(moving()).toBe(4)
    document.querySelector<HTMLButtonElement>('.card-open')!.click()
    expect(moving()).toBe(0)
    FakeObserver.showAll(true)
    expect(moving()).toBe(0)
    app.dialog.element.dispatchEvent(new Event('close'))
    FakeObserver.showAll(true)
    expect(moving()).toBe(4)
    for (const scene of app.skills.scenes) scene.destroy()
})
