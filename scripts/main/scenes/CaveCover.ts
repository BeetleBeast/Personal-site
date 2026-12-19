import { CanvasScene } from './CanvasScene'
import { SeededRandom } from './SeededRandom'

/** One ledge: sticking out from the left or the right wall, at a depth. */
interface Ledge { y: number, left: boolean, from: number, to: number }

/**
 * Marik: a cave seen from the side that never ends. A small explorer with a lamp walks to the
 * end of each ledge and drops to the next one; the view goes down with it. The rock walls are
 * generated as the view reaches them, and the lamp lights the rock around it. Eyes wait in the dark.
 */
export class CaveCover extends CanvasScene {
    static readonly COLOUR = '#b48cff'
    static readonly LABEL = 'Seen from the side, a small explorer with a lamp drops from ledge to ledge down an endless cave'

    private static readonly DESIGN_HEIGHT = 350
    /** Design units between two ledges, and the time to walk one and drop to the next. */
    private static readonly GAP = 96
    private static readonly CYCLE = 2600
    /** The share of a cycle spent walking; the rest is the drop. */
    private static readonly WALK = 0.74
    /** The wall is drawn through a point every so many design units of depth. */
    private static readonly STEP = 9
    /** How far past a ledge's tip a drop carries the explorer. */
    private static readonly HOP = 6
    private static readonly LAMP = 74
    private static readonly PURPLE = '180,140,255'
    private static readonly INK = '214,218,232'
    private static readonly SEED = 23

    protected paint(c: CanvasRenderingContext2D, width: number, height: number, timeMs: number): void {
        const scale = CanvasScene.designScale(height, CaveCover.DESIGN_HEIGHT)
        const w = width / scale
        const h = height / scale
        const centre = w / 2
        const explorer = this.explorer(timeMs, centre)
        // The view goes down at an even pace, keeping the explorer around a little above the middle
        // so more of the way down shows: it walks up the view, then drops back.
        const camera = (timeMs / CaveCover.CYCLE) * CaveCover.GAP - h * 0.42 - CaveCover.GAP * 0.4
        const top = camera - CaveCover.STEP * 2
        const bottom = camera + h + CaveCover.STEP * 2

        c.fillStyle = '#0c0e16'
        c.fillRect(0, 0, width, height)
        c.scale(scale, scale)
        c.translate(0, -camera)

        const left: [number, number][] = []
        const right: [number, number][] = []
        for (let n = Math.floor(top / CaveCover.STEP); n * CaveCover.STEP <= bottom; n++) {
            const y = n * CaveCover.STEP
            left.push([CaveCover.wall(n, true, centre), y])
            right.push([CaveCover.wall(n, false, centre), y])
        }

        this.rock(c, left, 0, top, bottom)
        this.rock(c, right, w, top, bottom)
        this.grain(c, w, top, bottom, centre)

        const ledges = this.ledgesBetween(top, bottom, centre)
        this.drawWalls(c, left, right, ledges, CaveCover.ink(0.42), 1)

        // The lamp: the same rock again in its colour, only within its reach.
        c.save()
        c.beginPath()
        c.arc(explorer.lampX, explorer.lampY, CaveCover.LAMP, 0, Math.PI * 2)
        c.clip()
        const light = c.createRadialGradient(explorer.lampX, explorer.lampY, 0, explorer.lampX, explorer.lampY, CaveCover.LAMP)
        light.addColorStop(0, `rgba(${CaveCover.PURPLE},0.13)`)
        light.addColorStop(1, `rgba(${CaveCover.PURPLE},0)`)
        c.fillStyle = light
        c.fillRect(explorer.lampX - CaveCover.LAMP, explorer.lampY - CaveCover.LAMP, CaveCover.LAMP * 2, CaveCover.LAMP * 2)
        this.drawWalls(c, left, right, ledges, `rgba(${CaveCover.PURPLE},0.95)`, 1.5)
        c.restore()

        this.eyes(c, top, bottom, centre, explorer, timeMs)
        this.depth(c, w, camera, h)
        this.drawExplorer(c, explorer)
    }

    /** The solid rock beyond a wall, a shade lighter than the open cave. */
    private rock(c: CanvasRenderingContext2D, wall: [number, number][], edge: number, top: number, bottom: number): void {
        c.fillStyle = 'rgba(214,218,232,0.035)'
        c.beginPath()
        c.moveTo(edge, top)
        for (const [x, y] of wall) c.lineTo(x, y)
        c.lineTo(edge, bottom)
        c.closePath()
        c.fill()
    }

    /** Short strata marks in the rock, fixed to their depth so they scroll with it. */
    private grain(c: CanvasRenderingContext2D, w: number, top: number, bottom: number, centre: number): void {
        c.strokeStyle = CaveCover.ink(0.09)
        c.lineWidth = 1
        c.beginPath()
        const row = 22
        for (let n = Math.floor(top / row); n * row < bottom; n++) {
            for (let k = 0; k < 6; k++) {
                const x = SeededRandom.at(n * 7 + k, CaveCover.SEED) * w
                const y = n * row + SeededRandom.at(n * 7 + k, 91) * row
                const step = Math.round(y / CaveCover.STEP)
                const inRock = x < CaveCover.wall(step, true, centre) - 8 || x > CaveCover.wall(step, false, centre) + 8
                if (!inRock) continue
                const length = 6 + SeededRandom.at(n * 7 + k, 17) * 14
                c.moveTo(Math.round(x) + 0.5, Math.round(y) + 0.5)
                c.lineTo(Math.round(x + length) + 0.5, Math.round(y) + 0.5)
            }
        }
        c.stroke()
    }

    private drawWalls(c: CanvasRenderingContext2D, left: [number, number][], right: [number, number][], ledges: Ledge[], colour: string, width: number): void {
        c.strokeStyle = colour
        c.lineWidth = width
        c.lineJoin = 'round'
        c.beginPath()
        for (const wall of [left, right]) {
            wall.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)))
        }
        for (const ledge of ledges) {
            // A slab of rock: flat on top, tapering underneath back into the wall.
            const wallX = ledge.left ? ledge.from : ledge.to
            const tipX = ledge.left ? ledge.to : ledge.from
            const y = Math.round(ledge.y) + 0.5
            c.moveTo(wallX, y)
            c.lineTo(tipX, y)
            c.lineTo(tipX + (ledge.left ? -6 : 6), y + 7)
            c.lineTo(wallX, y + 16)
            // Two drips of rock hanging from its underside.
            for (const along of [0.3, 0.62]) {
                const x = tipX + (wallX - tipX) * along
                const under = y + 7 + 9 * along
                const length = 4 + CaveCover.dripLength(ledge.y, along)
                c.moveTo(x - 2.5, under)
                c.lineTo(x, under + length)
                c.lineTo(x + 2.5, under)
            }
        }
        c.stroke()
    }

    /** Pairs of eyes in the dark beside some ledges; they blink, and only the lamp's reach shows them fully. */
    private eyes(c: CanvasRenderingContext2D, top: number, bottom: number, centre: number, lamp: { lampX: number, lampY: number }, timeMs: number): void {
        for (let k = Math.floor(top / CaveCover.GAP); k * CaveCover.GAP < bottom; k++) {
            if (SeededRandom.at(k, 41) > 0.45) continue
            const ledge = CaveCover.ledge(k, centre)
            // On the open side of the ledge, a little above it.
            const x = ledge.left ? ledge.to + 26 + SeededRandom.at(k, 5) * 30 : ledge.from - 26 - SeededRandom.at(k, 5) * 30
            const y = ledge.y - 10 - SeededRandom.at(k, 6) * 18
            const blink = (timeMs / 1000 + SeededRandom.at(k, 7) * 9) % 4.5 < 0.14
            if (blink) continue
            const near = Math.max(0, 1 - Math.hypot(x - lamp.lampX, y - lamp.lampY) / (CaveCover.LAMP * 1.6))
            c.fillStyle = `rgba(${CaveCover.PURPLE},${0.3 + 0.7 * near})`
            c.fillRect(Math.round(x) - 4, Math.round(y), 2, 2)
            c.fillRect(Math.round(x) + 2, Math.round(y), 2, 2)
        }
    }

    /** A depth gauge down the left edge, in metres, ten design units to the metre. */
    private depth(c: CanvasRenderingContext2D, w: number, camera: number, h: number): void {
        const x = Math.round(Math.min(28, w * 0.05)) + 0.5
        c.strokeStyle = CaveCover.ink(0.28)
        c.fillStyle = CaveCover.ink(0.42)
        c.lineWidth = 1
        c.font = '11px "Cascadia Mono", Consolas, monospace'
        c.textAlign = 'left'
        c.beginPath()
        for (let m = Math.ceil(camera / 10); m * 10 < camera + h; m++) {
            const y = m * 10 + 0.5
            const major = m % 10 === 0
            c.moveTo(x, y)
            c.lineTo(x + (major ? 8 : 3), y)
            if (major && m >= 0) c.fillText(`${m} m`, x + 12, y + 4)
        }
        c.stroke()
    }

    private drawExplorer(c: CanvasRenderingContext2D, e: { x: number, y: number, facing: number, stride: number, falling: boolean, lampX: number, lampY: number }): void {
        const x = Math.round(e.x) + 0.5
        const feet = e.y
        c.strokeStyle = CaveCover.ink(0.95)
        c.lineWidth = 1.5
        c.lineCap = 'round'
        c.beginPath()
        // Legs: a stride while walking, together while dropping.
        const swing = e.falling ? 1.5 : Math.sin(e.stride) * 3.5
        c.moveTo(x, feet - 7)
        c.lineTo(x - swing, feet)
        c.moveTo(x, feet - 7)
        c.lineTo(x + swing, feet)
        // Body, and the arm holding the lamp out in front.
        c.moveTo(x, feet - 7)
        c.lineTo(x, feet - 14)
        c.moveTo(x, feet - 12)
        c.lineTo(e.lampX, e.lampY)
        c.stroke()
        c.beginPath()
        c.arc(x, feet - 17, 2.6, 0, Math.PI * 2)
        c.stroke()
        c.fillStyle = `rgb(${CaveCover.PURPLE})`
        c.fillRect(Math.round(e.lampX) - 1.5, Math.round(e.lampY) - 1.5, 3, 3)
        c.lineCap = 'butt'
    }

    /**
     * Where the explorer is at a time. Each cycle it walks from where it landed to the tip of its
     * ledge, then drops to the next ledge, which sticks out from the other wall and reaches under the tip.
     */
    private explorer(timeMs: number, centre: number): { x: number, y: number, facing: number, stride: number, falling: boolean, lampX: number, lampY: number } {
        const cycle = timeMs / CaveCover.CYCLE
        const k = Math.floor(cycle)
        const part = cycle - k
        const ledge = CaveCover.ledge(k, centre)
        const above = CaveCover.ledge(k - 1, centre)
        // Lands where the drop from the ledge above ends: past its tip by the hop.
        const landed = k > 0 ? CaveCover.tip(above) + (above.left ? CaveCover.HOP : -CaveCover.HOP) : CaveCover.wallEnd(ledge)
        const tip = CaveCover.tip(ledge)
        const facing = tip > landed ? 1 : -1
        let x: number
        let y: number
        const falling = part >= CaveCover.WALK
        if (!falling) {
            const walk = CaveCover.ease(part / CaveCover.WALK)
            x = landed + (tip - landed) * walk
            y = ledge.y
        } else {
            // A small hop off the edge, then a fall that speeds up onto the next ledge.
            const fall = (part - CaveCover.WALK) / (1 - CaveCover.WALK)
            x = tip + facing * CaveCover.HOP * Math.sin(fall * Math.PI * 0.5)
            y = ledge.y - 8 * Math.sin(fall * Math.PI) * (1 - fall) + CaveCover.GAP * fall * fall
        }
        const stride = (x - landed) * 0.45
        // The lamp swings a little with each step and is held up while falling.
        const lampX = x + facing * 7
        const lampY = y - (falling ? 15 : 11 + Math.sin(stride) * 0.8)
        return { x, y, facing, stride, falling, lampX, lampY }
    }

    private ledgesBetween(top: number, bottom: number, centre: number): Ledge[] {
        const ledges: Ledge[] = []
        for (let k = Math.max(0, Math.floor(top / CaveCover.GAP)); k * CaveCover.GAP < bottom + 20; k++) ledges.push(CaveCover.ledge(k, centre))
        return ledges
    }

    /**
     * Ledge `k`: from the left wall when `k` is even, the right when odd, reaching well past the
     * middle of the cave so the one below always catches a drop from the tip of the one above.
     */
    private static ledge(k: number, centre: number): Ledge {
        const y = k * CaveCover.GAP
        const step = Math.round(y / CaveCover.STEP)
        const left = k % 2 === 0
        const middle = CaveCover.middle(y, centre)
        const reach = 30 + SeededRandom.at(k, 3) * 14
        return left
            ? { y, left, from: CaveCover.wall(step, true, centre), to: middle + reach }
            : { y, left, from: middle - reach, to: CaveCover.wall(step, false, centre) }
    }

    /** Where a drop leaves a ledge: a little short of its tip. */
    private static tip(ledge: Ledge): number {
        return ledge.left ? ledge.to - 5 : ledge.from + 5
    }

    /** Where the first ledge's walk starts: near the wall it sticks out from. */
    private static wallEnd(ledge: Ledge): number {
        return ledge.left ? ledge.from + 12 : ledge.to - 12
    }

    /** The middle of the cave at a depth: it wanders slowly from side to side. */
    private static middle(y: number, centre: number): number {
        return centre + Math.sin(y * 0.0041 + 1.3) * 34 + Math.sin(y * 0.0013 + 0.4) * 46
    }

    /** The wall's x at depth point `n`: a slow width change plus a rough, fixed edge. */
    private static wall(n: number, left: boolean, centre: number): number {
        const y = n * CaveCover.STEP
        const half = 118 + Math.sin(y * 0.0031 + (left ? 0.7 : 2.1)) * 26 + Math.sin(y * 0.011 + (left ? 3 : 5)) * 9
        const rough = (SeededRandom.at(n, left ? CaveCover.SEED : CaveCover.SEED + 1) - 0.5) * 5
        const middle = CaveCover.middle(y, centre)
        return Math.round(left ? middle - half + rough : middle + half + rough) + 0.5
    }

    /** A fixed length for the drip at a place under a ledge. */
    private static dripLength(y: number, along: number): number {
        return SeededRandom.at(Math.round(y + along * 100), 63) * 7
    }

    private static ease(t: number): number {
        return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
    }

    private static ink(alpha: number): string {
        return `rgba(${CaveCover.INK},${alpha})`
    }
}
