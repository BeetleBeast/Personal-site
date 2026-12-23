import { Colour, type Rgb } from './Colour'

/** One glowing dot, drawn once and then stamped wherever it is needed. */
export class DotSprite {
    static readonly SIZE = 64

    static paint(canvas: HTMLCanvasElement, shade: Rgb): void {
        canvas.width = canvas.height = DotSprite.SIZE
        const context = canvas.getContext('2d')
        if (!context) return
        const half = DotSprite.SIZE / 2
        const gradient = context.createRadialGradient(half, half, 0, half, half, half)
        gradient.addColorStop(0, Colour.rgba(Colour.blend(shade, Colour.WHITE, 0.55), 1))
        gradient.addColorStop(0.22, Colour.rgba(shade, 0.95))
        gradient.addColorStop(0.38, Colour.rgba(shade, 0.24))
        gradient.addColorStop(1, Colour.rgba(shade, 0))
        context.fillStyle = gradient
        context.fillRect(0, 0, DotSprite.SIZE, DotSprite.SIZE)
    }
}
