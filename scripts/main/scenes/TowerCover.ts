import { CanvasScene } from './CanvasScene'

type Room = 'door' | 'creature' | 'chest' | 'event' | 'ring'

/**
 * Gatch Tower: a line drawing of a tower. The climber walks the zigzag stairs floor by floor,
 * the view follows, and each floor holds its room: a door, a creature, a chest, an event, a ring.
 */
export class TowerCover extends CanvasScene {
    static readonly COLOUR = '#ffb454'
    static readonly LABEL = 'A figure climbing a tower floor by floor'

    /** Drawn for this height, then scaled to the canvas. */
    private static readonly DESIGN_HEIGHT = 350
    private static readonly FLOOR = 78
    /** One floor climbed every so many milliseconds. */
    private static readonly PER_FLOOR = 2600
    private static readonly STEPS = 7
    private static readonly AMBER = '255,180,84'
    private static readonly RED = '255,106,118'
    private static readonly INK = '214,218,232'
    private static readonly ROOMS: readonly Room[] = ['door', 'creature', 'chest', 'event', 'ring']
    private static readonly STARS = Array.from({ length: 70 }, (_, i) => ({
        x: (i * 0.618034) % 1,
        y: (i * 0.381966 * 7.3) % 1,
        size: i % 9 === 0 ? 2 : 1,
    }))

    protected paint(c: CanvasRenderingContext2D, width: number, height: number, timeMs: number): void {
        const scale = CanvasScene.designScale(height, TowerCover.DESIGN_HEIGHT)
        c.scale(scale, scale)
        const w = width / scale
        const h = height / scale
        const F = TowerCover.FLOOR
        const climbed = timeMs / TowerCover.PER_FLOOR
        const camera = climbed * F
        const groundY = h * 0.66
        const yOf = (floor: number) => Math.round(groundY - floor * F + camera) + 0.5
        const left = Math.round(w * 0.3) + 0.5
        const right = Math.round(w * 0.7) + 0.5

        c.fillStyle = '#0c0e16'
        c.fillRect(0, 0, w, h)
        c.fillStyle = TowerCover.ink(0.28)
        for (const star of TowerCover.STARS) c.fillRect(star.x * w, (star.y * h + camera * 0.18) % h, star.size, star.size)

        const current = Math.floor(climbed)
        for (let f = Math.max(0, current - 3); f <= current + 5; f++) {
            const y = yOf(f)
            const top = y - F
            const lit = Math.max(0, Math.min(1, (climbed - f) * 1.6 + 0.4))
            c.fillStyle = `rgba(${TowerCover.AMBER},${0.07 * lit})`
            c.fillRect(left, top, right - left, F)
            this.line(left, y, right, y, TowerCover.ink(0.55))
            this.line(left, top, left, y, TowerCover.ink(0.8), 1.5)
            this.line(right, top, right, y, TowerCover.ink(0.8), 1.5)

            this.stairs(c, f, y, left, right)
            this.room(c, TowerCover.ROOMS[f % TowerCover.ROOMS.length]!, f % 2 ? right - 34 : left + 34, y - 20, lit)

            // Window slits outside the walls.
            this.line(left - 10.5, y - 46, left - 10.5, y - 30, TowerCover.ink(0.25 + 0.5 * lit))
            this.line(right + 10.5, y - 46, right + 10.5, y - 30, TowerCover.ink(0.25 + 0.5 * lit))

            c.fillStyle = TowerCover.ink(0.25 + 0.55 * lit)
            c.font = '12px "Cascadia Mono", Consolas, monospace'
            c.textAlign = 'right'
            c.fillText(String(f + 1).padStart(2, '0'), left - 26, y - 6)
        }

        this.climber(c, climbed, yOf, left, right)
    }

    /** The stairs of one floor, alternating sides so the climb zigzags. */
    private stairs(c: CanvasRenderingContext2D, floor: number, y: number, left: number, right: number): void {
        const [from, to] = TowerCover.stair(floor, left, right)
        const { STEPS, FLOOR } = TowerCover
        c.strokeStyle = TowerCover.ink(0.3)
        c.lineWidth = 1
        c.beginPath()
        c.moveTo(from, y)
        for (let i = 1; i <= STEPS; i++) {
            const next = y - (FLOOR * i) / STEPS
            c.lineTo(from + ((to - from) * (i - 1)) / STEPS, next)
            c.lineTo(from + ((to - from) * i) / STEPS, next)
        }
        c.stroke()
    }

    /** The climber, on the stair of the floor it is on. */
    private climber(c: CanvasRenderingContext2D, climbed: number, yOf: (floor: number) => number, left: number, right: number): void {
        const floor = Math.floor(climbed)
        const part = climbed - floor
        const [from, to] = TowerCover.stair(floor, left, right)
        const x = from + (to - from) * part
        const y = yOf(floor) - TowerCover.FLOOR * (Math.floor(part * TowerCover.STEPS + 1) / TowerCover.STEPS)
        const halo = c.createRadialGradient(x, y - 8, 0, x, y - 8, 42)
        halo.addColorStop(0, `rgba(${TowerCover.AMBER},.35)`)
        halo.addColorStop(1, `rgba(${TowerCover.AMBER},0)`)
        c.fillStyle = halo
        c.fillRect(x - 42, y - 50, 84, 84)
        c.fillStyle = `rgb(${TowerCover.AMBER})`
        c.fillRect(Math.round(x) - 3, Math.round(y) - 12, 6, 8)
        c.beginPath()
        c.arc(Math.round(x), Math.round(y) - 16, 3.5, 0, Math.PI * 2)
        c.fill()
    }

    /** What waits on a floor, drawn in a few strokes. */
    private room(c: CanvasRenderingContext2D, kind: Room, x: number, y: number, lit: number): void {
        c.save()
        c.translate(Math.round(x), Math.round(y))
        c.lineWidth = 1.5
        const colour = kind === 'creature' ? TowerCover.RED : TowerCover.AMBER
        c.strokeStyle = kind === 'creature' ? `rgba(${colour},${0.35 + 0.65 * lit})` : `rgba(${colour},${0.3 + 0.7 * lit})`
        c.beginPath()
        if (kind === 'door') {
            c.rect(-18, -16, 14, 28)
            c.rect(4, -16, 14, 28)
        } else if (kind === 'creature') {
            c.moveTo(0, -14)
            c.lineTo(13, 0)
            c.lineTo(0, 12)
            c.lineTo(-13, 0)
            c.closePath()
            c.rect(-5, -3, 2, 2)
            c.rect(3, -3, 2, 2)
        } else if (kind === 'chest') {
            c.rect(-14, -2, 28, 14)
            c.moveTo(-14, -2)
            c.quadraticCurveTo(0, -18, 14, -2)
            c.rect(-2, 0, 4, 5)
        } else if (kind === 'event') {
            c.arc(0, -5, 8, Math.PI, Math.PI * 2.4)
            c.lineTo(0, 5)
            c.moveTo(0, 10)
            c.lineTo(0, 12)
        } else {
            c.arc(0, -2, 14, 0, Math.PI * 2)
            c.moveTo(0, -2)
            c.arc(0, -2, 8, -1.6, 2.2)
        }
        c.stroke()
        c.restore()
    }

    /** Where a floor's stair starts and ends. */
    private static stair(floor: number, left: number, right: number): [number, number] {
        const near = left + (right - left) * 0.3
        const far = left + (right - left) * 0.7
        return floor % 2 ? [far, near] : [near, far]
    }

    private static ink(alpha: number): string {
        return `rgba(${TowerCover.INK},${alpha})`
    }
}
