import { Maths } from '../shared/Maths'
import { CanvasScene } from './CanvasScene'

/**
 * Hermidata: a page being read, with the extension's popup opening over it. The chapter goes
 * from 142 to 143 and it is saved. Few and large parts, so it reads on a small box.
 */
export class PopupCover extends CanvasScene {
    static readonly COLOUR = '#6f8cff'
    static readonly LABEL = 'A popup over a page, saving that chapter 143 has been read'

    /** Drawn for this size, then scaled to the canvas. */
    private static readonly WIDTH = 320
    private static readonly HEIGHT = 200
    private static readonly LOOP = 7000
    /** When each thing happens. */
    private static readonly AT = { button: 700, open: 1100, count: 2000, press: 3100, saved: 3500, close: 6300 }

    private static readonly BLUE = '111,140,255'
    private static readonly GREEN = '61,220,151'
    private static readonly INK = '232,236,244'
    /** The extension's button in the browser's bar, by its middle. */
    private static readonly BUTTON = { x: 301, y: 16 }
    private static readonly POPUP = { x: 96, y: 38, w: 214, h: 150 }

    protected paint(c: CanvasRenderingContext2D, width: number, height: number, timeMs: number): void {
        const { WIDTH, HEIGHT, LOOP, AT } = PopupCover
        const scale = Math.min(width / WIDTH, height / HEIGHT)
        c.fillStyle = '#141824'
        c.fillRect(0, 0, width, height)
        c.translate((width - WIDTH * scale) / 2, (height - HEIGHT * scale) / 2)
        c.scale(scale, scale)
        c.textBaseline = 'middle'

        const t = timeMs % LOOP
        const open = Maths.smooth((t - AT.open) / 350) * (1 - Maths.smooth((t - AT.close) / 300))
        this.page(c)
        this.button(c, Maths.smooth((t - AT.button) / 250) * (1 - Maths.smooth((t - AT.close) / 300)))
        if (open > 0) this.popup(c, t, open)
    }

    /** The browser's bar and the chapter under it. */
    private page(c: CanvasRenderingContext2D): void {
        c.fillStyle = '#262c3d'
        c.fillRect(0, 0, PopupCover.WIDTH, 32)
        c.fillStyle = '#141824'
        c.beginPath()
        c.roundRect(10, 8, 268, 16, 8)
        c.fill()
        c.fillStyle = PopupCover.ink(0.9)
        c.font = '700 21px Georgia, serif'
        c.textAlign = 'left'
        c.fillText('Chapter 143', 16, 58)
        c.fillStyle = PopupCover.ink(0.17)
        for (const [i, w] of [286, 270, 282, 180, 278, 288, 262].entries()) {
            c.beginPath()
            c.roundRect(16, 82 + i * 16, w, 6, 3)
            c.fill()
        }
    }

    private button(c: CanvasRenderingContext2D, lit: number): void {
        const { x, y } = PopupCover.BUTTON
        c.fillStyle = `rgba(${PopupCover.BLUE},${0.3 + 0.7 * lit})`
        c.beginPath()
        c.roundRect(x - 10, y - 10, 20, 20, 5)
        c.fill()
        c.fillStyle = '#fff'
        c.font = '700 14px Georgia, serif'
        c.textAlign = 'center'
        c.fillText('H', x, y + 0.5)
    }

    /** Grows out of the button. */
    private popup(c: CanvasRenderingContext2D, t: number, open: number): void {
        const { AT, BLUE, GREEN, BUTTON } = PopupCover
        const { x, y, w, h } = PopupCover.POPUP
        c.save()
        c.globalAlpha = open
        c.translate(BUTTON.x, y)
        c.scale(0.8 + 0.2 * open, 0.8 + 0.2 * open)
        c.translate(-BUTTON.x, -y)
        c.shadowColor = 'rgba(0,0,0,.6)'
        c.shadowBlur = 24
        c.fillStyle = '#0c1019'
        c.beginPath()
        c.roundRect(x, y, w, h, 10)
        c.fill()
        c.shadowBlur = 0
        c.shadowColor = 'transparent'
        c.strokeStyle = `rgba(${BLUE},.55)`
        c.lineWidth = 1.3
        c.stroke()

        const middle = x + w / 2
        c.textAlign = 'center'
        c.fillStyle = PopupCover.ink(0.75)
        c.font = '600 15px "Segoe UI", system-ui, sans-serif'
        c.fillText('The Lantern Keeper', middle, y + 23)
        this.chapter(c, middle, y + 66, Maths.smooth((t - AT.count) / 500))

        // The save button is pushed, and then says that it is done.
        const saved = Maths.smooth((t - AT.saved) / 250)
        const push = Math.sin(Math.PI * Maths.clamp((t - AT.press) / (AT.saved - AT.press)))
        c.translate(middle, y + h - 29)
        c.scale(1 - 0.06 * push, 1 - 0.06 * push)
        c.beginPath()
        c.roundRect(-w / 2 + 14, -17, w - 28, 34, 8)
        c.fillStyle = `rgb(${BLUE})`
        c.fill()
        c.fillStyle = `rgba(${GREEN},${saved})`
        c.fill()
        c.fillStyle = '#0c1019'
        c.font = '700 17px "Segoe UI", system-ui, sans-serif'
        if (saved < 0.5) {
            c.fillText('Save', 0, 0.5)
        } else {
            c.fillText('Saved', 9, 0.5)
            c.strokeStyle = '#0c1019'
            c.lineWidth = 2.6
            c.beginPath()
            c.moveTo(-32, 0)
            c.lineTo(-27, 5)
            c.lineTo(-18, -5)
            c.stroke()
        }
        c.restore()
    }

    /** "Ch. 142", whose last digit rolls over to 3. */
    private chapter(c: CanvasRenderingContext2D, x: number, y: number, rolled: number): void {
        c.save()
        c.font = '700 34px "Segoe UI", system-ui, sans-serif'
        c.textAlign = 'left'
        const start = 'Ch. 14'
        const digit = c.measureText('3').width
        const from = x - (c.measureText(start).width + digit) / 2
        const last = from + c.measureText(start).width
        c.fillStyle = PopupCover.ink(1)
        c.fillText(start, from, y)
        c.beginPath()
        c.rect(last - 1, y - 20, digit + 4, 40)
        c.clip()
        c.fillText('2', last, y - 40 * rolled)
        c.fillStyle = `rgb(${PopupCover.BLUE})`
        c.fillText('3', last, y + 40 * (1 - rolled))
        c.restore()
    }

    private static ink(alpha: number): string {
        return `rgba(${PopupCover.INK},${alpha})`
    }
}
