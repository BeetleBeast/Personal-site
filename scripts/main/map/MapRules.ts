import type { Project, Slug } from '../../content/types'

export type PlaceId = 'home' | 'projects' | 'skills' | 'about' | 'now' | 'process' | 'questions' | 'contact' | `projects/${Slug}`

/** One spot on the map: its cell, one viewport-sized step per column and row. */
export interface Place { id: PlaceId, label: string, column: number, row: number }

export interface MapOptions { takingClients: boolean, hasNow: boolean, projects: readonly Project[] }

export type Direction = 'left' | 'right' | 'up' | 'down'

/** Where the circle sits on screen: fractions of the viewport; radius of its smaller side. */
export interface Spot { x: number, y: number, radius: number }

/** The pure decisions behind the map: what is where, and where a move leads. No DOM, no GSAP. */
export class MapRules {
    /** A cell's size as a share of the viewport: what is left over shows the neighbours. */
    static readonly PITCH = 0.86

    /** The order scrolling walks through. */
    private static readonly TOUR: readonly PlaceId[] = ['home', 'projects', 'skills', 'about', 'now', 'process', 'questions', 'contact']

    private static readonly STEPS: Readonly<Record<Direction, readonly [number, number]>> = {
        left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1],
    }

    private static readonly SPOTS: Readonly<Record<string, Spot>> = {
        home: { x: 0.5, y: 0.46, radius: 0.4 },
        projects: { x: 0.2, y: 0.55, radius: 0.34 },
        skills: { x: 0.5, y: 0.52, radius: 0.48 },
        about: { x: 0.82, y: 0.52, radius: 0.4 },
        now: { x: 0.2, y: 0.4, radius: 0.34 },
        process: { x: 0.5, y: 0.55, radius: 0.48 },
        questions: { x: 0.1, y: 0.25, radius: 0.34 },
        contact: { x: 0.5, y: 0.38, radius: 0.3 },
        project: { x: 0.97, y: 0.2, radius: 0.34 },
    }

    static places({ takingClients, hasNow, projects }: MapOptions): Place[] {
        const place = (id: PlaceId, label: string, column: number, row: number): Place => ({ id, label, column, row })
        return [
            place('home', 'Home', 0, 0),
            place('projects', 'Projects', 1, 0),
            ...projects.map((project, i) => place(`projects/${project.slug}`, project.name, 2, i - 2)),
            place('skills', 'What I can do', 1, 1),
            place('about', 'About', -1, 0),
            ...(hasNow ? [place('now', 'Lately', 0, -1)] : []),
            ...(takingClients
                ? [place('process', 'Having a website made', -1, 1), place('questions', 'Common questions', -2, 1)]
                : []),
            place('contact', 'Contact', 0, 1),
        ]
    }

    /** The place an address names; home for anything unknown. */
    static fromHash(hash: string, places: readonly Place[]): PlaceId {
        const name = hash.replace(/^#/, '')
        return places.find(place => place.id === name)?.id ?? 'home'
    }

    static toHash(id: PlaceId): string {
        return id === 'home' ? '' : `#${id}`
    }

    static neighbour(from: PlaceId, direction: Direction, places: readonly Place[]): PlaceId | null {
        const here = places.find(place => place.id === from)
        if (!here) return null
        const [across, down] = MapRules.STEPS[direction]
        return places.find(place => place.column === here.column + across && place.row === here.row + down)?.id ?? null
    }

    /** The next or previous stop of the tour. A project counts as just after the projects. */
    static next(from: PlaceId, step: 1 | -1, places: readonly Place[]): PlaceId | null {
        const tour = MapRules.TOUR.filter(id => places.some(place => place.id === id))
        if (from.startsWith('projects/')) {
            return step === -1 ? 'projects' : tour[tour.indexOf('projects') + 1] ?? null
        }
        return tour[tour.indexOf(from) + step] ?? null
    }

    /** Where each side of the screen leads from a place; a side with nowhere to go is left out. */
    static edges(from: PlaceId, places: readonly Place[]): Partial<Record<Direction, PlaceId>> {
        const edges: Partial<Record<Direction, PlaceId>> = {}
        for (const side of Object.keys(MapRules.STEPS) as Direction[]) {
            const to = MapRules.neighbour(from, side, places)
            if (to) edges[side] = to
        }
        // The projects stand in their own column, so most have no neighbour towards the boxes.
        if (from.startsWith('projects/')) edges.left = 'projects'
        return edges
    }

    static parent(id: PlaceId): PlaceId | null {
        if (id === 'home') return null
        return id.startsWith('projects/') ? 'projects' : 'home'
    }

    /** The other place showing at this point of the screen, if any. */
    static placeAt(
        x: number,
        y: number,
        current: Place,
        viewport: { width: number, height: number },
        places: readonly Place[],
    ): PlaceId | null {
        const column = current.column + Math.round((x - viewport.width / 2) / (viewport.width * MapRules.PITCH))
        const row = current.row + Math.round((y - viewport.height / 2) / (viewport.height * MapRules.PITCH))
        const found = places.find(place => place.column === column && place.row === row)
        return found && found.id !== current.id ? found.id : null
    }

    /** The lowest zoom of a flight over this many cells. */
    static flightZoom(cells: number): number {
        return Math.max(0.55, 1 - 0.14 * cells)
    }

    static spot(id: PlaceId): Spot {
        return MapRules.SPOTS[id.startsWith('projects/') ? 'project' : id]!
    }
}
