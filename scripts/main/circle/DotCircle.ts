import { Maths } from '../shared/Maths'
import { Colour, type Rgb } from './Colour'
import { SphereGeometry, type Point3 } from './SphereGeometry'

/** x, y: fraction of the viewport; radius: fraction of its smaller side; form: 0 scattered, 1 sphere. */
export interface CircleState { x: number, y: number, radius: number, colour: string, form: number }

interface Dot {
    /** Its place on the sphere. */
    point: Point3
    /** Its place in the scattered cloud, as fractions of the viewport. */
    cloudX: number
    cloudY: number
    cloudDepth: number
    /** Dots do not all set off at once: 0 leaves first, 1 last. */
    delay: number
    phase: number
    tint: number
}

const SPRITE = 64
const STAGGER = 0.6
const CAMERA = 3.4

export class DotCircle {
    /** Starts behind the opening text; a narrow screen needs it relatively larger. */
    readonly state: CircleState = { x: 0.5, y: 0.46, radius: window.innerWidth < 800 ? 0.45 : 0.4, colour: '#6f8cff', form: 1 }

    private readonly canvas: HTMLCanvasElement
    private readonly context: CanvasRenderingContext2D | null
    /** One glowing dot per shade, redrawn only when the colour changes. */
    private readonly sprites = Array.from({ length: 5 }, () => document.createElement('canvas'))
    private dots: Dot[] = []
    private width = 0
    private height = 0
    private ratio = 0
    private rgb: Rgb = [111, 140, 255]
    private painted = ''
    private frame = 0
    private time: number | null = null
    private readonly pointer = { x: 0, y: 0, toX: 0, toY: 0, push: 0, near: false }

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas
        this.context = canvas.getContext('2d')
        if (!this.context) return

        for (const sprite of this.sprites) sprite.width = sprite.height = SPRITE
        this.resize()
        window.addEventListener('resize', () => {
            this.resize()
            // A stopped circle still has to fit the new window.
            if (this.time !== null) this.draw(this.time)
        })
    }

    start(): void {
        if (!this.context || this.frame) return
        window.addEventListener('pointermove', this.onPointer)
        window.addEventListener('pointerdown', this.onPointer)
        window.addEventListener('pointerup', this.onRelease)
        window.addEventListener('pointercancel', this.onLeave)
        document.documentElement.addEventListener('pointerleave', this.onLeave)
        const loop = (timeMs: number) => {
            this.draw(timeMs)
            this.frame = requestAnimationFrame(loop)
        }
        this.frame = requestAnimationFrame(loop)
    }

    stop(): void {
        cancelAnimationFrame(this.frame)
        this.frame = 0
        this.pointer.near = false
        this.pointer.push = 0
        window.removeEventListener('pointermove', this.onPointer)
        window.removeEventListener('pointerdown', this.onPointer)
        window.removeEventListener('pointerup', this.onRelease)
        window.removeEventListener('pointercancel', this.onLeave)
        document.documentElement.removeEventListener('pointerleave', this.onLeave)
    }

    draw(timeMs: number): void {
        const context = this.context
        if (!context) return

        const elapsed = this.time === null ? 0 : Math.min(100, Math.max(0, timeMs - this.time))
        this.time = timeMs
        this.easePointer(elapsed)
        this.paint()

        const { width, height, pointer } = this
        const form = Maths.clamp(this.state.form)
        const radius = this.state.radius * Math.min(width, height)
        const centreX = this.state.x * width
        const centreY = this.state.y * height

        context.clearRect(0, 0, width, height)
        context.globalCompositeOperation = 'lighter'
        this.drawGlow(context, centreX, centreY, radius, form)

        const seconds = timeMs / 1000
        const spin = seconds * 0.14
        const tilt = 0.42 + Math.sin(seconds * 0.23) * 0.12
        const cosSpin = Math.cos(spin), sinSpin = Math.sin(spin)
        const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt)
        const cosRoll = Math.cos(-0.22), sinRoll = Math.sin(-0.22)
        const size = 4 + radius * 0.022
        const reach = Math.min(180, Math.max(80, radius * 0.45))

        for (const dot of this.dots) {
            const { x: px, y: py, z: pz } = dot.point

            // Two waves cross the surface; the crests of the large one light up.
            const wave = Math.sin((px * 0.5 + py * 0.8 + pz * 0.33) * 5.2 - seconds * 1.5)
            const ripple = Math.sin((px * -0.7 + py * 0.2 + pz * 0.68) * 8 + seconds * 1.1)
            const swell = 1 + wave * 0.065 + ripple * 0.028
            const crest = Math.max(0, wave) ** 6

            const spunX = px * cosSpin + pz * sinSpin
            const spunZ = pz * cosSpin - px * sinSpin
            const tiltedY = py * cosTilt - spunZ * sinTilt
            const z = (py * sinTilt + spunZ * cosTilt) * swell
            const x = (spunX * cosRoll - tiltedY * sinRoll) * swell
            const y = (spunX * sinRoll + tiltedY * cosRoll) * swell

            const perspective = CAMERA / (CAMERA - z)
            const sphereX = centreX + x * perspective * radius
            const sphereY = centreY + y * perspective * radius

            const joined = Maths.smooth(form * (1 + STAGGER) - dot.delay * STAGGER)
            const cloudX = dot.cloudX * width + Math.sin(seconds * 0.31 + dot.phase) * 18
            const cloudY = dot.cloudY * height + Math.cos(seconds * 0.27 + dot.phase * 1.7) * 18
            // A sideways bend on the way, so the cloud spirals in instead of sliding in straight.
            const bend = Math.sin(joined * Math.PI) * 0.22
            let screenX = Maths.mix(cloudX, sphereX, joined) - (sphereY - cloudY) * bend
            let screenY = Maths.mix(cloudY, sphereY, joined) + (sphereX - cloudX) * bend

            const depth = Maths.mix(dot.cloudDepth, Maths.clamp((z + 1) / 2), joined)
            // Text usually sits in the middle of the circle: keep the dots there quiet.
            const fromCentre = Math.hypot(screenX - centreX, screenY - centreY) / (radius || 1)
            const calm = 0.3 + 0.7 * Maths.smooth((fromCentre - 0.4) / 0.55)
            let alpha = (0.14 + 0.86 * depth * depth + crest * 0.3 * depth) * calm
            let diameter = size * (0.4 + depth * 0.85) * (1 + crest * 0.5)

            if (pointer.push > 0.001) {
                const awayX = screenX - pointer.x
                const awayY = screenY - pointer.y
                const away = Math.hypot(awayX, awayY)
                if (away > 0 && away < reach) {
                    const force = (1 - away / reach) ** 2 * pointer.push
                    screenX += awayX / away * force * reach * 0.6
                    screenY += awayY / away * force * reach * 0.6
                    diameter *= 1 + force * 0.7
                    alpha += force * 0.6
                }
            }

            const shade = crest > 0.55 ? 4 : crest > 0.15 ? 3 : dot.tint
            context.globalAlpha = Math.min(1, alpha)
            context.drawImage(this.sprites[shade]!, screenX - diameter / 2, screenY - diameter / 2, diameter, diameter)
        }
        context.globalAlpha = 1
    }

    /** A faint haze behind the dots gives the sphere a body. */
    private drawGlow(context: CanvasRenderingContext2D, x: number, y: number, radius: number, form: number): void {
        const outer = radius * 1.7
        const glow = context.createRadialGradient(x, y, 0, x, y, outer)
        glow.addColorStop(0, Colour.rgba(this.rgb, 0.05))
        glow.addColorStop(0.55, Colour.rgba(this.rgb, 0.11))
        glow.addColorStop(1, Colour.rgba(this.rgb, 0))
        context.globalAlpha = 0.35 + 0.65 * form
        context.fillStyle = glow
        context.fillRect(x - outer, y - outer, outer * 2, outer * 2)
    }

    private paint(): void {
        this.rgb = Colour.parse(this.state.colour) ?? this.rgb
        const key = this.rgb.join()
        if (key === this.painted) return
        this.painted = key

        const white = Colour.WHITE
        const shades: Rgb[] = [
            Colour.rotateHue(this.rgb, 46),
            this.rgb,
            Colour.rotateHue(this.rgb, -34),
            Colour.blend(this.rgb, white, 0.35),
            Colour.blend(this.rgb, white, 0.7),
        ]
        shades.forEach((shade, i) => {
            const context = this.sprites[i]!.getContext('2d')
            if (!context) return
            const half = SPRITE / 2
            const gradient = context.createRadialGradient(half, half, 0, half, half, half)
            gradient.addColorStop(0, Colour.rgba(Colour.blend(shade, white, 0.55), 1))
            gradient.addColorStop(0.22, Colour.rgba(shade, 0.95))
            gradient.addColorStop(0.38, Colour.rgba(shade, 0.24))
            gradient.addColorStop(1, Colour.rgba(shade, 0))
            context.clearRect(0, 0, SPRITE, SPRITE)
            context.fillStyle = gradient
            context.fillRect(0, 0, SPRITE, SPRITE)
        })
    }

    private resize(): void {
        const count = SphereGeometry.dotCount(window.innerWidth)
        if (count !== this.dots.length) this.dots = DotCircle.makeDots(count)

        const width = this.canvas.clientWidth || window.innerWidth
        const height = this.canvas.clientHeight || window.innerHeight
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        // Sizing a canvas clears it, and a phone's address bar sends resizes that change nothing here.
        if (width === this.width && height === this.height && ratio === this.ratio) return
        this.width = width
        this.height = height
        this.ratio = ratio
        this.canvas.width = Math.round(width * ratio)
        this.canvas.height = Math.round(height * ratio)
        this.context?.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    private easePointer(elapsed: number): void {
        const { pointer } = this
        const step = Math.min(1, elapsed / 140)
        pointer.x += (pointer.toX - pointer.x) * step
        pointer.y += (pointer.toY - pointer.y) * step
        pointer.push += ((pointer.near ? 1 : 0) - pointer.push) * step
    }

    private readonly onPointer = (event: PointerEvent): void => {
        const { pointer } = this
        pointer.toX = event.clientX
        pointer.toY = event.clientY
        // Arriving from nowhere: start where the pointer is, not where it last was.
        if (pointer.push < 0.05) {
            pointer.x = event.clientX
            pointer.y = event.clientY
        }
        pointer.near = true
    }

    /** A finger is gone once lifted; a mouse is still there after a click. */
    private readonly onRelease = (event: PointerEvent): void => {
        if (event.pointerType !== 'mouse') this.pointer.near = false
    }

    private readonly onLeave = (): void => {
        this.pointer.near = false
    }

    private static makeDots(count: number): Dot[] {
        const random = DotCircle.seeded(7)
        return SphereGeometry.fibonacciSphere(count).map(point => ({
            point,
            cloudX: random() * 1.1 - 0.05,
            cloudY: random() * 1.1 - 0.05,
            cloudDepth: 0.1 + random() * 0.65,
            delay: random(),
            phase: random() * Math.PI * 2,
            // Three bands of colour across the sphere, with ragged edges.
            tint: Math.floor(Maths.clamp((point.x * 0.55 + point.y * 0.75 + point.z * 0.37 + 1) / 2 + (random() - 0.5) * 0.3) * 2.999),
        }))
    }

    /** The same cloud on every visit (mulberry32). */
    private static seeded(seed: number): () => number {
        return () => {
            seed = (seed + 0x6d2b79f5) | 0
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296
        }
    }
}
