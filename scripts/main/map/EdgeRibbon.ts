import { Colour, type Rgb } from '../circle/Colour'
import { DotSprite } from '../circle/DotSprite'
import { SphereGeometry } from '../circle/SphereGeometry'

/** The big sphere pulled long and thin: the same dots and waves, filling one edge button. */
export class EdgeRibbon {
    private static readonly POINTS = SphereGeometry.fibonacciSphere(240)

    /** 0 at rest, 1 under the pointer: eased, so the ribbon swells and settles. */
    private swell = 0
    /** Where along the ribbon the pointer is, from -1 to 1. */
    private along = 0
    private hovered = false

    private readonly context: CanvasRenderingContext2D | null

    constructor(private readonly button: HTMLElement, private readonly canvas: HTMLCanvasElement) {
        this.context = canvas.getContext('2d')
        button.addEventListener('pointermove', this.onMove)
        button.addEventListener('pointerleave', this.onLeave)
        button.addEventListener('focus', this.onFocus)
        button.addEventListener('blur', this.onLeave)
    }

    draw(seconds: number, sprite: HTMLCanvasElement, colour: Rgb): void {
        const { context, canvas } = this
        const width = canvas.clientWidth
        const height = canvas.clientHeight
        if (!context || !width || !height) return
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
            canvas.width = Math.round(width * ratio)
            canvas.height = Math.round(height * ratio)
        }
        context.setTransform(ratio, 0, 0, ratio, 0, 0)
        context.clearRect(0, 0, width, height)
        context.globalCompositeOperation = 'lighter'
        this.swell += ((this.hovered ? 1 : 0) - this.swell) * 0.09

        const upright = height > width
        const length = (upright ? height : width) / 2 * 0.9
        const thick = (upright ? width : height) / 2
        const spin = seconds * 0.5
        const cos = Math.cos(spin), sin = Math.sin(spin)

        const haze = context.createRadialGradient(0, 0, 0, 0, 0, 1)
        haze.addColorStop(0, Colour.rgba(colour, 0.1 + this.swell * 0.16))
        haze.addColorStop(1, Colour.rgba(colour, 0))
        context.save()
        context.translate(width / 2, height / 2)
        context.scale(upright ? thick : length, upright ? length : thick)
        context.fillStyle = haze
        context.fillRect(-1, -1, 2, 2)
        context.restore()

        for (const { x, y, z } of EdgeRibbon.POINTS) {
            // y runs along the ribbon; x and z go round it.
            const wave = Math.sin(y * 7 - seconds * 1.8 + x * 2)
            const crest = Math.max(0, wave) ** 6
            const bulge = this.swell * Math.max(0, 1 - Math.abs(y - this.along) * 2.2)
            const depth = (z * cos - x * sin + 1) / 2
            const across = (x * cos + z * sin) * thick * (0.42 + wave * 0.14 + bulge * 0.4)
                + Math.sin(y * 4 + seconds * 1.3) * thick * 0.18
            const down = y * length
            const size = (3 + depth * 5) * (1 + crest * 0.6 + bulge * 0.7)
            context.globalAlpha = Math.min(1, 0.12 + depth * depth * (0.55 + this.swell * 0.35) + crest * 0.3)
            context.drawImage(sprite, 0, 0, DotSprite.SIZE, DotSprite.SIZE,
                (upright ? width / 2 + across : width / 2 + down) - size / 2,
                (upright ? height / 2 + down : height / 2 + across) - size / 2,
                size, size)
        }
        context.globalAlpha = 1
    }

    private readonly onMove = (event: PointerEvent): void => {
        const box = this.button.getBoundingClientRect()
        const along = box.height > box.width
            ? (event.clientY - box.top) / box.height
            : (event.clientX - box.left) / box.width
        this.along = along * 2 - 1
        this.hovered = true
    }

    private readonly onFocus = (): void => {
        this.along = 0
        this.hovered = true
    }

    private readonly onLeave = (): void => {
        this.hovered = false
    }
}
