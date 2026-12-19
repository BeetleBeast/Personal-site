/**
 * Decides whether a moving picture may move now: its owner wants it to, it is on screen, the tab is
 * visible and motion is allowed. It watches all four and tells its owner whenever the answer may
 * have changed; the owner asks `open` and moves or rests. Used by the game covers and the demo scenes,
 * so each costs nothing while nobody can see it move.
 */
export class PlaybackGate {
    private started = false
    /** Unknown until the observer says; without one, assumed in view. */
    private onScreen = PlaybackGate.NO_OBSERVER
    private readonly motionQuery: MediaQueryList | null
    private intersection: IntersectionObserver | null = null

    private static get NO_OBSERVER(): boolean {
        return typeof IntersectionObserver === 'undefined'
    }

    /**
     * `onChange(motionChanged)`: something changed; `motionChanged` when it was the motion setting.
     * `rootMargin`: grows or shrinks the screen it counts as on, as for IntersectionObserver.
     */
    constructor(
        private readonly target: Element,
        private readonly onChange: (motionChanged: boolean) => void,
        private readonly rootMargin = '0px',
    ) {
        this.motionQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
    }

    /** Whether the owner has started it. */
    get active(): boolean {
        return this.started
    }

    /** Whether the device allows motion at all. */
    get motionAllowed(): boolean {
        return !this.motionQuery?.matches
    }

    /** Whether the picture may move right now. */
    get open(): boolean {
        return this.started && this.motionAllowed && this.onScreen && !document.hidden
    }

    /** Begins watching. Starting twice changes nothing. Does not call `onChange` itself. */
    start(): void {
        if (this.started) return
        this.started = true
        if (!PlaybackGate.NO_OBSERVER) {
            this.intersection = new IntersectionObserver(entries => {
                const entry = entries[entries.length - 1]
                if (entry) this.onScreen = entry.isIntersecting
                this.onChange(false)
            }, { rootMargin: this.rootMargin })
            this.intersection.observe(this.target)
        }
        document.addEventListener('visibilitychange', this.onVisibility)
        this.motionQuery?.addEventListener('change', this.onMotion)
    }

    /** Lets go of every observer and listener; `open` is false until started again. */
    stop(): void {
        if (!this.started) return
        this.started = false
        this.intersection?.disconnect()
        this.intersection = null
        // A new observer reports again on the next start.
        this.onScreen = PlaybackGate.NO_OBSERVER
        document.removeEventListener('visibilitychange', this.onVisibility)
        this.motionQuery?.removeEventListener('change', this.onMotion)
    }

    private readonly onVisibility = (): void => this.onChange(false)
    private readonly onMotion = (): void => this.onChange(true)
}
