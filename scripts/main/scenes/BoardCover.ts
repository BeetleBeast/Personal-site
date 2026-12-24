import { Maths } from '../shared/Maths'
import { CanvasScene } from './CanvasScene'

/**
 * TaskTracker: a board with two columns. One card is lifted from "To do" and set down in
 * "In progress". Few and large parts, so it reads on a small box.
 */
export class BoardCover extends CanvasScene {
    static readonly COLOUR = '#3ddc97'
    static readonly LABEL = 'A task moving from To do to In progress on a board'

    /** Drawn for this size, then scaled to the canvas. */
    private static readonly WIDTH = 320
    private static readonly HEIGHT = 200
    private static readonly LOOP = 6000
    private static readonly LIFT = 1400
    private static readonly MOVE = 1900
    private static readonly LAND = 2900
    /** From here on it fades back to the start. */
    private static readonly RESET = 5500

    private static readonly COLUMN = 145
    private static readonly LEFT = 10
    private static readonly RIGHT = 165
    private static readonly CARD = 38
    private static readonly GREEN = '61,220,151'
    private static readonly INK = '232,236,244'

    protected paint(c: CanvasRenderingContext2D, width: number, height: number, timeMs: number): void {
        const { WIDTH, HEIGHT, LOOP, LIFT, MOVE, LAND, RESET, LEFT, RIGHT } = BoardCover
        const scale = Math.min(width / WIDTH, height / HEIGHT)
        c.fillStyle = '#0f1216'
        c.fillRect(0, 0, width, height)
        c.translate((width - WIDTH * scale) / 2, (height - HEIGHT * scale) / 2)
        c.scale(scale, scale)

        const t = timeMs % LOOP
        const lifted = Maths.smooth((t - LIFT) / (MOVE - LIFT)) * (1 - Maths.smooth((t - LAND) / 300))
        const moved = Maths.smooth((t - MOVE) / (LAND - MOVE))
        const landed = t >= LAND

        this.column(c, LEFT, 'To do', landed ? 1 : 2)
        this.column(c, RIGHT, 'In progress', landed ? 2 : 1)

        // The cards fade out and in again as the loop starts over.
        const seen = t > RESET ? 1 - Maths.smooth((t - RESET) / (LOOP - RESET)) : Maths.smooth(t / 350)
        c.globalAlpha = seen
        this.card(c, LEFT, BoardCover.slot(1 - moved), 'Plan the ride', 0, 0)
        this.card(c, RIGHT, BoardCover.slot(0), 'Fix the tap', 1, 0)
        const x = Maths.mix(LEFT, RIGHT, moved)
        const y = Maths.mix(BoardCover.slot(0), BoardCover.slot(1), moved) - 10 * Math.sin(Math.PI * moved)
        this.card(c, x, y, 'Water the herbs', landed ? 1 : 0, lifted)
        c.globalAlpha = 1
    }

    private column(c: CanvasRenderingContext2D, x: number, name: string, count: number): void {
        c.fillStyle = '#1b2027'
        c.beginPath()
        c.roundRect(x, 10, BoardCover.COLUMN, 180, 9)
        c.fill()
        c.fillStyle = BoardCover.ink(0.95)
        c.font = '700 15px "Segoe UI", system-ui, sans-serif'
        c.textBaseline = 'middle'
        c.textAlign = 'left'
        c.fillText(name, x + 11, 28)
        c.fillStyle = BoardCover.ink(0.5)
        c.textAlign = 'right'
        c.fillText(String(count), x + BoardCover.COLUMN - 11, 28)
    }

    /** `state`: 0 not begun, 1 begun. `lifted`: how far it is picked up, from 0 to 1. */
    private card(c: CanvasRenderingContext2D, x: number, y: number, title: string, state: 0 | 1, lifted: number): void {
        const { COLUMN, CARD, GREEN } = BoardCover
        const w = COLUMN - 12
        c.save()
        c.translate(x + 6 + w / 2, y + CARD / 2)
        c.scale(1 + 0.05 * lifted, 1 + 0.05 * lifted)
        if (lifted > 0) {
            c.shadowColor = `rgba(${GREEN},${0.55 * lifted})`
            c.shadowBlur = 22
        }
        c.fillStyle = lifted > 0 ? '#222a31' : '#0f1318'
        c.beginPath()
        c.roundRect(-w / 2, -CARD / 2, w, CARD, 7)
        c.fill()
        c.shadowBlur = 0
        c.shadowColor = 'transparent'
        c.strokeStyle = lifted > 0 ? `rgba(${GREEN},${0.3 + 0.7 * lifted})` : BoardCover.ink(0.16)
        c.lineWidth = 1 + lifted
        c.stroke()

        // The app's own marks: an empty circle, then one half full.
        const markX = -w / 2 + 15
        c.strokeStyle = state ? `rgb(${GREEN})` : BoardCover.ink(0.8)
        c.lineWidth = 1.7
        c.beginPath()
        c.arc(markX, 0, 5.5, 0, Math.PI * 2)
        c.stroke()
        if (state) {
            c.fillStyle = `rgb(${GREEN})`
            c.beginPath()
            c.arc(markX, 0, 5.5, -Math.PI / 2, Math.PI / 2)
            c.fill()
        }
        c.fillStyle = BoardCover.ink(0.95)
        c.font = '600 13.5px "Segoe UI", system-ui, sans-serif'
        c.textAlign = 'left'
        c.textBaseline = 'middle'
        c.fillText(title, markX + 12, 0.5)
        c.restore()
    }

    /** The top of a card in the nth place of a column. */
    private static slot(n: number): number {
        return 48 + n * (BoardCover.CARD + 8)
    }

    private static ink(alpha: number): string {
        return `rgba(${BoardCover.INK},${alpha})`
    }
}
