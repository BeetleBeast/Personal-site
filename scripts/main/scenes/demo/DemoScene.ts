import { gsap } from 'gsap'
import { PlaybackGate } from '../PlaybackGate'

/** A place on the stage, in percent of its width (`left`) and height (`top`). */
export interface StagePoint { left: number, top: number }

/**
 * A small made-up interface that shows one kind of work: a browser, an extension, an app, a game.
 * It is built from fixed markup and moved by one looping GSAP timeline, sized in container units
 * so its text stays sharp at any width. A small stage gets its own layout (styles/demos.css); the
 * cursor aims at the parts where they are, so the loop is built again when the layout changes.
 *
 * Like the game covers it only moves while it is playing, on screen, in a visible tab and motion
 * is allowed; otherwise it rests where it is. With motion off it shows its finished frame, the
 * timeline's `still` label. Its markup and styles are that finished frame too, so a scene whose
 * timeline fails to build still shows something whole.
 */
export abstract class DemoScene {
    /** The timeline label of the finished frame. Every scene adds it. */
    protected static readonly STILL = 'still'

    /** A pointer, with the ring it leaves on a click. Scenes that use it add it last, so it is on top. */
    protected static readonly CURSOR = `
        <div class="demo-cursor">
            <span class="demo-ring demo-pulse"></span>
            <span class="demo-arrow"><svg viewBox="0 0 16 22"><path d="M1.5 1.5v16.2l4.2-3.9 3 6.6 2.7-1.2-3-6.5h5.8z"/></svg></span>
        </div>`

    readonly element: HTMLElement
    protected readonly stage: HTMLElement
    /** The picture: everything is placed and measured in it. */
    private readonly canvas: HTMLElement
    private readonly gate: PlaybackGate
    private loop: gsap.core.Timeline | null = null
    /** The layout (`--layout` in the styles) the loop was built for. */
    private builtFor = ''
    private broken = false
    private resizing: ResizeObserver | null = null

    /** `name`: what the scene is, for styles; `label`: what it shows, for screen readers. */
    protected constructor(name: string, label: string, markup: string) {
        this.element = document.createElement('div')
        this.element.className = 'demo'
        this.element.dataset['demo'] = name
        this.element.setAttribute('role', 'img')
        this.element.setAttribute('aria-label', label)

        this.stage = document.createElement('div')
        this.stage.className = `demo-stage demo-${name}`
        this.stage.setAttribute('aria-hidden', 'true')
        this.canvas = document.createElement('div')
        this.canvas.className = 'demo-canvas'
        // Fixed markup from the scene's own class, never content.
        this.canvas.innerHTML = markup
        this.stage.append(this.canvas)
        this.element.append(this.stage)

        // Starts a little after the scene comes into view, so its opening is seen.
        this.gate = new PlaybackGate(this.element, () => this.update(), '0px 0px -12% 0px')
    }

    /** Whether the timeline is running now. */
    get moving(): boolean {
        return Boolean(this.loop && !this.loop.paused())
    }

    /** Whether it rests on its finished frame. */
    get finished(): boolean {
        const loop = this.loop
        return Boolean(loop?.paused() && Math.abs(loop.time() - DemoScene.stillTime(loop)) < 0.001)
    }

    /** Lets it move whenever it may. Playing twice changes nothing. */
    play(): void {
        this.gate.start()
        if (!this.resizing && typeof ResizeObserver !== 'undefined') {
            this.resizing = new ResizeObserver(() => this.update())
            this.resizing.observe(this.stage)
        }
        this.update()
    }

    /** Stops it where it is and stops watching. */
    pause(): void {
        this.gate.stop()
        this.resizing?.disconnect()
        this.resizing = null
        this.loop?.pause()
    }

    /** Stops it for good and lets go of its timeline. */
    destroy(): void {
        this.pause()
        this.loop?.kill()
        this.loop = null
    }

    /** Jumps to the finished frame and rests there. */
    finish(): void {
        this.fitLayout()
        const loop = this.timeline()
        loop?.pause(DemoScene.stillTime(loop), false)
    }

    /** Adds the scene's tweens to its loop, and the `still` label at its finished frame. */
    protected abstract compose(loop: gsap.core.Timeline): void

    /** The stage element matching `selector`. A missing part is a mistake in the scene's markup. */
    protected part(selector: string): HTMLElement {
        const element = this.stage.querySelector<HTMLElement>(selector)
        if (!element) throw new Error(`Demo scene part missing: ${selector}`)
        return element
    }

    protected parts(selector: string): HTMLElement[] {
        return [...this.stage.querySelectorAll<HTMLElement>(selector)]
    }

    /**
     * Where the middle of `element` is on the stage now, measured without transforms. Measured
     * while the scene shows its markup, the finished frame. Until the stage has a size: its middle.
     */
    protected centreOf(element: HTMLElement): StagePoint {
        const { canvas } = this
        let left = element.offsetWidth / 2
        let top = element.offsetHeight / 2
        let node: Element | null = element
        while (node instanceof HTMLElement && node !== canvas) {
            left += node.offsetLeft
            top += node.offsetTop
            node = node.offsetParent
        }
        if (node !== canvas || canvas.clientWidth === 0 || canvas.clientHeight === 0) return { left: 50, top: 50 }
        return { left: (left / canvas.clientWidth) * 100, top: (top / canvas.clientHeight) * 100 }
    }

    /**
     * Moves the cursor from one point to another. Across and down ease differently, so it travels
     * on a slight curve, the way a hand moves a mouse, and settles at the end.
     */
    protected glide(loop: gsap.core.Timeline, from: StagePoint, to: StagePoint, at: number, duration = 0.9): void {
        const cursor = this.part('.demo-cursor')
        const options = { duration, immediateRender: false }
        loop.fromTo(cursor, { left: `${from.left}%` }, { left: `${to.left}%`, ease: 'power3.inOut', ...options }, at)
            .fromTo(cursor, { top: `${from.top}%` }, { top: `${to.top}%`, ease: 'power2.inOut', ...options }, at)
    }

    /** A click at `at`: the pointer dips, a ring spreads from its tip and `target` gives a little. */
    protected click(loop: gsap.core.Timeline, at: number, target?: HTMLElement): void {
        loop.to(this.part('.demo-arrow'), { scale: 0.86, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at)
            .fromTo(this.part('.demo-ring'), { scale: 0.3, autoAlpha: 0.7 },
                { scale: 1, autoAlpha: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, at)
        if (target) loop.to(target, { scale: 0.96, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at)
    }

    /** The loop, built the first time it is needed; null if it could not be built. */
    private timeline(): gsap.core.Timeline | null {
        if (this.loop || this.broken) return this.loop
        const loop = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'power2.inOut' } })
        this.builtFor = this.layout()
        try {
            // Click rings and touches are only seen while they happen.
            const pulses = this.parts('.demo-pulse')
            if (pulses.length > 0) loop.set(pulses, { autoAlpha: 0 }, 0)
            this.compose(loop)
            // Through to the end and back: every part starts from the opening frame, whatever order it was written in.
            loop.progress(1, true).progress(0, true)
            this.loop = loop
        } catch (error) {
            // Motion is decoration: the markup, the finished frame, stays.
            console.error('Demo scene left still after an error:', error)
            loop.revert()
            this.broken = true
        }
        return this.loop
    }

    /** The stage's layout now, as its styles name it. */
    private layout(): string {
        return getComputedStyle(this.canvas).getPropertyValue('--layout').trim()
    }

    /** Builds the loop again, at the same moment, if the stage has changed layout since it was built. */
    private fitLayout(): void {
        const old = this.loop
        if (!old || this.layout() === this.builtFor) return
        const time = old.time()
        const paused = old.paused()
        // Back to the markup, where the parts are measured.
        old.revert()
        old.kill()
        this.loop = null
        const loop = this.timeline()
        loop?.pause(time, false)
        if (loop && !paused) loop.play()
    }

    /** Moves or rests as the gate says; with motion off, rests on the finished frame. */
    private update(): void {
        if (!this.gate.active) return
        this.fitLayout()
        if (!this.gate.motionAllowed) {
            this.finish()
            return
        }
        const loop = this.timeline()
        if (!loop) return
        if (this.gate.open) loop.play()
        else loop.pause()
    }

    private static stillTime(loop: gsap.core.Timeline): number {
        return loop.labels[DemoScene.STILL] ?? loop.duration()
    }
}
