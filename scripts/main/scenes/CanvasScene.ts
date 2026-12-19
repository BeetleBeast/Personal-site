import { PlaybackGate } from './PlaybackGate'

/**
 * A drawing that moves on one canvas. It only asks for frames while it is started, on screen,
 * in a visible tab and motion is allowed; otherwise it costs nothing. With motion off it shows
 * one finished frame. Without canvas support it does nothing and the canvas stays empty.
 *
 * Its clock only runs while frames are drawn, so a scene picks up where it was left.
 */
export abstract class CanvasScene {
    /** The scene time shown with motion off, and the time every scene starts from. */
    static readonly STILL = 5200
    /** The most a canvas pixel is scaled for a sharp screen: beyond it the cost outgrows the gain. */
    static readonly MAX_RATIO = 2
    /** A long gap between frames (a dropped tab, a breakpoint) is not played back in one jump. */
    private static readonly MAX_STEP = 100

    protected readonly context: CanvasRenderingContext2D | null
    protected width = 0
    protected height = 0
    private ratio = 0
    private clock = CanvasScene.STILL
    private last: number | null = null
    private frame = 0
    private readonly gate: PlaybackGate
    private resizing: ResizeObserver | null = null

    constructor(protected readonly canvas: HTMLCanvasElement) {
        this.context = CanvasScene.contextOf(canvas)
        this.gate = new PlaybackGate(canvas, motionChanged => {
            if (motionChanged) this.redraw()
            this.update()
        })
    }

    /** Begins watching the canvas, and moving whenever it may. Starting twice changes nothing. */
    start(): void {
        if (this.gate.active || !this.context) return
        this.gate.start()
        if (typeof ResizeObserver !== 'undefined') {
            this.resizing = new ResizeObserver(() => this.redraw())
            this.resizing.observe(this.canvas)
        }
        this.redraw()
        this.update()
    }

    /** Stops asking for frames and lets go of every observer and listener. The last frame stays. */
    stop(): void {
        if (!this.gate.active) return
        this.gate.stop()
        this.resizing?.disconnect()
        this.resizing = null
        this.update()
    }

    /** Draws the scene as it is `timeMs` into its own time. */
    draw(timeMs: number): void {
        const context = this.context
        if (!context || !this.fit()) return
        context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
        this.paint(context, this.width, this.height, timeMs)
    }

    protected abstract paint(ctx: CanvasRenderingContext2D, width: number, height: number, timeMs: number): void

    /**
     * How much to scale a drawing made `designHeight` units tall so it fills `height` pixels:
     * the same picture on a phone box and in a wide popup, within limits so it stays legible.
     */
    protected static designScale(height: number, designHeight: number, min = 0.7, max = 1.6): number {
        return Math.min(max, Math.max(min, height / designHeight))
    }

    /** A thin line in `colour`. */
    protected line(x1: number, y1: number, x2: number, y2: number, colour: string, width = 1): void {
        const context = this.context
        if (!context) return
        context.strokeStyle = colour
        context.lineWidth = width
        context.beginPath()
        context.moveTo(x1, y1)
        context.lineTo(x2, y2)
        context.stroke()
    }

    private get moving(): boolean {
        return this.gate.motionAllowed
    }

    /** Asks for the next frame if the scene should move now, and cancels it if not. */
    private readonly update = (): void => {
        const wanted = this.gate.open
        if (wanted && !this.frame) {
            this.frame = requestAnimationFrame(this.tick)
        } else if (!wanted && this.frame) {
            cancelAnimationFrame(this.frame)
            this.frame = 0
            // The pause is not played back: the clock resumes from where it stopped.
            this.last = null
        }
    }

    private readonly tick = (now: number): void => {
        this.frame = 0
        if (this.last !== null) this.clock += Math.min(CanvasScene.MAX_STEP, Math.max(0, now - this.last))
        this.last = now
        this.draw(this.clock)
        this.update()
    }

    /** A resize clears the canvas: draw it again at once, moving or not. */
    private redraw(): void {
        this.draw(this.moving ? this.clock : CanvasScene.STILL)
    }

    /** Sizes the canvas to its box and the screen. False while it has no size to draw in. */
    private fit(): boolean {
        const width = this.canvas.clientWidth
        const height = this.canvas.clientHeight
        if (width <= 0 || height <= 0) return false
        const ratio = Math.min(window.devicePixelRatio || 1, CanvasScene.MAX_RATIO)
        if (width !== this.width || height !== this.height || ratio !== this.ratio) {
            this.width = width
            this.height = height
            this.ratio = ratio
            this.canvas.width = Math.round(width * ratio)
            this.canvas.height = Math.round(height * ratio)
        }
        return true
    }

    private static contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
        try {
            return canvas.getContext('2d')
        } catch {
            return null
        }
    }
}
