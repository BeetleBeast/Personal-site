import { CanvasScene } from './CanvasScene'
import { SeededRandom } from './SeededRandom'

interface Point { x: number, y: number }
interface Room { x: number, y: number, w: number, h: number, centre: Point }
/** One stretch of the walk: from a point to the next, then maybe a pause to look around. */
interface Leg { from: Point, to: Point, start: number, walk: number, pause: number }

/**
 * Rooms and corridors on a grid of tiles, generated from a seed: rooms in a loose grid, joined
 * by two-tile corridors along a random tree. Knows which tiles are floor, where the walls run,
 * and the walk that visits every room and comes back.
 */
export class RoomMap {
    private static readonly CELLS_X = 4
    private static readonly CELLS_Y = 3
    private static readonly CELL_W = 13
    private static readonly CELL_H = 11
    /** What a tile is. */
    private static readonly SOLID = 0
    private static readonly ROOM = 1
    private static readonly CORRIDOR = 2

    readonly columns = RoomMap.CELLS_X * RoomMap.CELL_W + 2
    readonly rows = RoomMap.CELLS_Y * RoomMap.CELL_H + 2
    readonly rooms: Room[] = []
    /** Wall lines in tile units, joined into the longest straight runs. */
    readonly walls: [Point, Point][] = []
    /** The tour, in tile units: through every room and back to the first. */
    readonly route: Point[] = []
    /** Points of the route that are room centres, where the walker stops to look around. */
    readonly stops = new Set<Point>()
    private readonly floor: Uint8Array

    constructor(seed: number) {
        const random = new SeededRandom(seed)
        this.floor = new Uint8Array(this.columns * this.rows)
        for (let cy = 0; cy < RoomMap.CELLS_Y; cy++) {
            for (let cx = 0; cx < RoomMap.CELLS_X; cx++) this.rooms.push(this.carveRoom(cx, cy, random))
        }
        this.tour(0, new Set([0]), random)
        for (const room of this.rooms) this.placePillars(room, random)
        this.traceWalls()
    }

    isFloor(x: number, y: number): boolean {
        return x >= 0 && y >= 0 && x < this.columns && y < this.rows && this.floor[y * this.columns + x] !== RoomMap.SOLID
    }

    /**
     * Up to two single-tile pillars near a room's corners, for the sight cone to cast shadows
     * behind. Never on or beside a corridor, so the walk is never blocked.
     */
    private placePillars(room: Room, random: SeededRandom): void {
        const spots = [
            { x: room.x + 2, y: room.y + 2 }, { x: room.x + room.w - 3, y: room.y + 2 },
            { x: room.x + 2, y: room.y + room.h - 3 }, { x: room.x + room.w - 3, y: room.y + room.h - 3 },
        ].sort(() => random.next() - 0.5)
        let placed = 0
        for (const spot of spots) {
            if (placed === 2) break
            let clear = true
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (this.floor[(spot.y + dy) * this.columns + spot.x + dx] !== RoomMap.ROOM) clear = false
                }
            }
            if (!clear) continue
            this.floor[spot.y * this.columns + spot.x] = RoomMap.SOLID
            placed++
        }
    }

    /**
     * How far a ray from (x, y) in tile units goes before it meets a wall, at most `range` tiles.
     * Steps from tile edge to tile edge, so a long ray costs a few dozen steps.
     */
    cast(x: number, y: number, angle: number, range: number): { distance: number, hit: boolean } {
        const dx = Math.cos(angle)
        const dy = Math.sin(angle)
        let tileX = Math.floor(x)
        let tileY = Math.floor(y)
        const stepX = dx > 0 ? 1 : -1
        const stepY = dy > 0 ? 1 : -1
        const deltaX = dx === 0 ? Infinity : Math.abs(1 / dx)
        const deltaY = dy === 0 ? Infinity : Math.abs(1 / dy)
        let nextX = dx === 0 ? Infinity : (dx > 0 ? tileX + 1 - x : x - tileX) * deltaX
        let nextY = dy === 0 ? Infinity : (dy > 0 ? tileY + 1 - y : y - tileY) * deltaY
        let distance = 0
        while (distance < range) {
            if (nextX < nextY) {
                distance = nextX
                nextX += deltaX
                tileX += stepX
            } else {
                distance = nextY
                nextY += deltaY
                tileY += stepY
            }
            if (!this.isFloor(tileX, tileY)) return distance < range ? { distance, hit: true } : { distance: range, hit: false }
        }
        return { distance: range, hit: false }
    }

    private carveRoom(cx: number, cy: number, random: SeededRandom): Room {
        const w = random.int(6, 10)
        const h = random.int(5, 8)
        const x = 1 + cx * RoomMap.CELL_W + random.int(1, RoomMap.CELL_W - w - 1)
        const y = 1 + cy * RoomMap.CELL_H + random.int(1, RoomMap.CELL_H - h - 1)
        this.fill(x, y, w, h, RoomMap.ROOM)
        return { x, y, w, h, centre: { x: x + Math.round(w / 2), y: y + Math.round(h / 2) } }
    }

    /** A random depth-first walk over the cells: each step carves a corridor and adds it to the route. */
    private tour(index: number, seen: Set<number>, random: SeededRandom): void {
        const room = this.rooms[index]!
        if (this.route.length === 0) this.visit(room.centre)
        const cx = index % RoomMap.CELLS_X
        const cy = Math.floor(index / RoomMap.CELLS_X)
        const next = [[1, 0], [-1, 0], [0, 1], [0, -1]]
            .map(([dx, dy]) => [cx + dx!, cy + dy!] as const)
            .filter(([x, y]) => x >= 0 && y >= 0 && x < RoomMap.CELLS_X && y < RoomMap.CELLS_Y)
            .map(([x, y]) => y * RoomMap.CELLS_X + x)
            .sort(() => random.next() - 0.5)
        for (const other of next) {
            if (seen.has(other)) continue
            seen.add(other)
            const target = this.rooms[other]!
            const corner = { x: target.centre.x, y: room.centre.y }
            this.corridor(room.centre, corner)
            this.corridor(corner, target.centre)
            // Rooms side by side, or one above the other, join in a straight line with no corner.
            const bends = corner.y !== target.centre.y && corner.x !== room.centre.x
            if (bends) this.route.push(corner)
            this.visit(target.centre)
            this.tour(other, seen, random)
            if (bends) this.route.push(corner)
            this.visit(room.centre)
        }
    }

    private visit(centre: Point): void {
        // Each visit is its own point, so a stop is a stop only where the tour arrives in a room.
        const point = { ...centre }
        this.route.push(point)
        this.stops.add(point)
    }

    /** A straight corridor two tiles wide, centred on the line between two tile corners. */
    private corridor(a: Point, b: Point): void {
        const x0 = Math.min(a.x, b.x)
        const y0 = Math.min(a.y, b.y)
        if (a.y === b.y) this.fill(x0 - 1, a.y - 1, Math.abs(b.x - a.x) + 2, 2, RoomMap.CORRIDOR)
        else this.fill(a.x - 1, y0 - 1, 2, Math.abs(b.y - a.y) + 2, RoomMap.CORRIDOR)
    }

    private fill(x: number, y: number, w: number, h: number, kind: number): void {
        for (let j = y; j < y + h; j++) {
            for (let i = x; i < x + w; i++) {
                if (i > 0 && j > 0 && i < this.columns - 1 && j < this.rows - 1) this.floor[j * this.columns + i] = kind
            }
        }
    }

    /** Every edge between a floor tile and a solid one, joined into straight runs. */
    private traceWalls(): void {
        for (let y = 0; y <= this.rows; y++) {
            let start = -1
            for (let x = 0; x <= this.columns; x++) {
                const edge = x < this.columns && this.isFloor(x, y) !== this.isFloor(x, y - 1)
                if (edge && start < 0) start = x
                if (!edge && start >= 0) {
                    this.walls.push([{ x: start, y }, { x, y }])
                    start = -1
                }
            }
        }
        for (let x = 0; x <= this.columns; x++) {
            let start = -1
            for (let y = 0; y <= this.rows; y++) {
                const edge = y < this.rows && this.isFloor(x, y) !== this.isFloor(x - 1, y)
                if (edge && start < 0) start = y
                if (!edge && start >= 0) {
                    this.walls.push([{ x, y: start }, { x, y }])
                    start = -1
                }
            }
        }
    }
}

/**
 * Project B: dark rooms seen from above in thin lines. A figure walks from room to room,
 * stopping to look around; its sight cone sweeps ahead and lights the walls and whatever
 * waits in the rooms. Nothing outside the cone is seen.
 */
export class SightCover extends CanvasScene {
    static readonly COLOUR = '#ff5d73'
    static readonly LABEL = 'Seen from above, a figure walks through dark rooms, its sight cone lighting the walls ahead'

    private static readonly DESIGN_HEIGHT = 350
    /** One tile, in design units. */
    private static readonly TILE = 14
    private static readonly SPEED = 3.4
    private static readonly PAUSE = 1400
    /** How long, in ms, half of a turn at a corner takes. */
    private static readonly CORNER = 350
    private static readonly RANGE = 11
    private static readonly HALF_CONE = 0.62
    private static readonly RAYS = 72
    private static readonly RED = '255,93,115'
    private static readonly INK = '214,218,232'

    private readonly map = new RoomMap(11)
    private readonly legs: Leg[] = []
    private readonly loop: number
    /** One creature in each room but the first, a little off its centre. */
    private readonly creatures: Point[]

    constructor(canvas: HTMLCanvasElement) {
        super(canvas)
        let start = 0
        const { route, stops } = this.map
        for (let i = 0; i < route.length - 1; i++) {
            const from = route[i]!
            const to = route[i + 1]!
            const walk = (Math.hypot(to.x - from.x, to.y - from.y) / SightCover.SPEED) * 1000
            const pause = stops.has(to) ? SightCover.PAUSE : 0
            this.legs.push({ from, to, start, walk, pause })
            start += walk + pause
        }
        this.loop = start
        const random = new SeededRandom(5)
        this.creatures = this.map.rooms.slice(1).map(room => {
            let spot = room.centre
            for (let tries = 0; tries < 8; tries++) {
                spot = { x: room.x + 1 + random.next() * (room.w - 2), y: room.y + 1 + random.next() * (room.h - 2) }
                if (this.map.isFloor(Math.floor(spot.x), Math.floor(spot.y))) break
            }
            return spot
        })
    }

    protected paint(c: CanvasRenderingContext2D, width: number, height: number, timeMs: number): void {
        const scale = CanvasScene.designScale(height, SightCover.DESIGN_HEIGHT)
        const T = SightCover.TILE
        const w = width / scale
        const h = height / scale
        const walker = this.walker(timeMs)

        c.fillStyle = '#0c0e16'
        c.fillRect(0, 0, width, height)
        c.scale(scale, scale)
        // The view follows the walker, on whole design units so the lines do not shimmer.
        c.translate(Math.round(w / 2 - walker.x * T), Math.round(h / 2 - walker.y * T))

        c.strokeStyle = SightCover.ink(0.16)
        c.lineWidth = 1
        c.beginPath()
        for (const [a, b] of this.map.walls) {
            c.moveTo(a.x * T + 0.5, a.y * T + 0.5)
            c.lineTo(b.x * T + 0.5, b.y * T + 0.5)
        }
        c.stroke()

        const hits = this.sight(walker)
        c.save()
        c.beginPath()
        c.moveTo(walker.x * T, walker.y * T)
        for (const hit of hits) c.lineTo(hit.x * T, hit.y * T)
        c.closePath()
        c.fillStyle = `rgba(${SightCover.RED},0.06)`
        c.fill()
        c.clip()
        this.lightFloor(c, walker)
        this.drawCreatures(c, timeMs)
        c.restore()

        // The lit walls: consecutive rays that hit close together trace the wall they hit.
        c.strokeStyle = `rgba(${SightCover.RED},0.9)`
        c.lineWidth = 1.25
        c.beginPath()
        for (let i = 1; i < hits.length; i++) {
            const a = hits[i - 1]!
            const b = hits[i]!
            if (a.hit && b.hit && Math.hypot(a.x - b.x, a.y - b.y) < 1.1) {
                c.moveTo(a.x * T, a.y * T)
                c.lineTo(b.x * T, b.y * T)
            }
        }
        c.stroke()

        this.drawWalker(c, walker)
    }

    /** The end of every ray across the cone, in tile units. */
    private sight(walker: { x: number, y: number, angle: number }): { x: number, y: number, hit: boolean }[] {
        const { RAYS, HALF_CONE, RANGE } = SightCover
        const hits = []
        for (let i = 0; i <= RAYS; i++) {
            const angle = walker.angle - HALF_CONE + (2 * HALF_CONE * i) / RAYS
            const ray = this.map.cast(walker.x, walker.y, angle, RANGE)
            hits.push({ x: walker.x + Math.cos(angle) * ray.distance, y: walker.y + Math.sin(angle) * ray.distance, hit: ray.hit })
        }
        return hits
    }

    /** Dots on the floor tiles in reach; the clip keeps only those in the cone. Nearer ones are brighter. */
    private lightFloor(c: CanvasRenderingContext2D, walker: Point): void {
        const T = SightCover.TILE
        const range = SightCover.RANGE
        for (let y = Math.floor(walker.y - range); y <= walker.y + range; y++) {
            for (let x = Math.floor(walker.x - range); x <= walker.x + range; x++) {
                if (!this.map.isFloor(x, y)) continue
                const near = 1 - Math.hypot(x + 0.5 - walker.x, y + 0.5 - walker.y) / range
                if (near <= 0) continue
                c.fillStyle = SightCover.ink(0.08 + 0.32 * near)
                c.fillRect(Math.round((x + 0.5) * T), Math.round((y + 0.5) * T), 1, 1)
            }
        }
    }

    /** Small crosses that turn slowly; only the cone shows them. */
    private drawCreatures(c: CanvasRenderingContext2D, timeMs: number): void {
        const T = SightCover.TILE
        c.strokeStyle = `rgb(${SightCover.RED})`
        c.lineWidth = 1.5
        c.beginPath()
        this.creatures.forEach((creature, i) => {
            const turn = timeMs / 900 + i
            for (const quarter of [0, Math.PI / 2]) {
                const dx = Math.cos(turn + quarter) * 5
                const dy = Math.sin(turn + quarter) * 5
                c.moveTo(creature.x * T - dx, creature.y * T - dy)
                c.lineTo(creature.x * T + dx, creature.y * T + dy)
            }
        })
        c.stroke()
    }

    private drawWalker(c: CanvasRenderingContext2D, walker: { x: number, y: number, angle: number }): void {
        const T = SightCover.TILE
        const x = walker.x * T
        const y = walker.y * T
        c.fillStyle = `rgb(${SightCover.RED})`
        c.beginPath()
        c.arc(x, y, 3.5, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = SightCover.ink(0.9)
        c.lineWidth = 1.5
        c.beginPath()
        c.moveTo(x + Math.cos(walker.angle) * 5, y + Math.sin(walker.angle) * 5)
        c.lineTo(x + Math.cos(walker.angle) * 10, y + Math.sin(walker.angle) * 10)
        c.stroke()
        c.strokeStyle = `rgba(${SightCover.RED},0.45)`
        c.lineWidth = 1
        c.beginPath()
        c.arc(x, y, 7.5, 0, Math.PI * 2)
        c.stroke()
    }

    /**
     * Where the walker is at a time, in tile units, and where it looks: ahead while walking,
     * turning at corners, and sweeping the room from side to side while it stands still.
     */
    private walker(timeMs: number): { x: number, y: number, angle: number } {
        const t = ((timeMs % this.loop) + this.loop) % this.loop
        let index = this.legs.findIndex(leg => t < leg.start + leg.walk + leg.pause)
        if (index < 0) index = this.legs.length - 1
        const leg = this.legs[index]!
        const following = this.legs[(index + 1) % this.legs.length]!
        const previous = this.legs[(index + this.legs.length - 1) % this.legs.length]!
        const heading = SightCover.heading(leg)
        const onward = SightCover.heading(following)
        const into = t - leg.start
        const sway = Math.sin(timeMs / 700) * 0.18
        const corner = SightCover.CORNER

        if (into < leg.walk) {
            const along = into / leg.walk
            const x = leg.from.x + (leg.to.x - leg.from.x) * along
            const y = leg.from.y + (leg.to.y - leg.from.y) * along
            // Round a corner without stopping: half the turn before it, half after.
            let angle = heading
            if (previous.pause === 0 && into < corner) {
                angle = SightCover.turn(SightCover.heading(previous), heading, 0.5 + 0.5 * SightCover.smooth(into / corner))
            } else if (leg.pause === 0 && into > leg.walk - corner) {
                angle = SightCover.turn(heading, onward, 0.5 * SightCover.smooth((into - (leg.walk - corner)) / corner))
            }
            return { x, y, angle: angle + sway }
        }
        // Standing in a room: look one way, then the other, then set off.
        const look = (into - leg.walk) / Math.max(1, leg.pause)
        const scan = Math.sin(look * Math.PI * 2) * 1.1
        const angle = SightCover.turn(heading, onward, SightCover.smooth((look - 0.55) / 0.45)) + scan * (1 - look) + sway
        return { x: leg.to.x, y: leg.to.y, angle }
    }

    private static heading(leg: Leg): number {
        return Math.atan2(leg.to.y - leg.from.y, leg.to.x - leg.from.x)
    }

    /** The angle `amount` of the way from `from` to `to`, the short way round. */
    private static turn(from: number, to: number, amount: number): number {
        const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from))
        return from + diff * amount
    }

    private static smooth(t: number): number {
        const x = Math.min(1, Math.max(0, t))
        return x * x * (3 - 2 * x)
    }

    private static ink(alpha: number): string {
        return `rgba(${SightCover.INK},${alpha})`
    }
}
