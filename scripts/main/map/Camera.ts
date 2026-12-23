import { gsap } from 'gsap'
import { MapRules, type Place } from './MapRules'

/** Looks at one cell of the map, by moving the whole world the other way. */
export class Camera {
    /** x, y in cells; dx, dy the pointer's drift in px. */
    readonly state = { x: 0, y: 0, zoom: 1, dx: 0, dy: 0 }

    /** One tween each for as long as the camera lives: the pointer moves far too often for new ones. */
    private readonly driftX: (value: number) => void
    private readonly driftY: (value: number) => void

    constructor(private readonly world: HTMLElement) {
        const vars = { duration: 0.8, ease: 'power3.out', onUpdate: () => this.apply() }
        this.driftX = gsap.quickTo(this.state, 'dx', vars)
        this.driftY = gsap.quickTo(this.state, 'dy', vars)
    }

    flyTo(place: Place, instant = false): void {
        const { state } = this
        const to = { x: place.column, y: place.row }
        if (instant) {
            gsap.killTweensOf(state, 'x,y,zoom')
            Object.assign(state, to, { zoom: 1 })
            this.apply()
            return
        }
        const low = MapRules.flightZoom(Math.hypot(to.x - state.x, to.y - state.y))
        const update = () => this.apply()
        gsap.to(state, { ...to, duration: 1, ease: 'power3.inOut', overwrite: 'auto', onUpdate: update })
        // Pulls back, then settles.
        gsap.to(state, {
            keyframes: [
                { zoom: low, duration: 0.45, ease: 'power2.out' },
                { zoom: 1, duration: 0.55, ease: 'power2.inOut' },
            ],
            overwrite: 'auto',
            onUpdate: update,
        })
    }

    /** Leans the view a little with the pointer. */
    drift(dx: number, dy: number): void {
        this.driftX(dx)
        this.driftY(dy)
    }

    revert(): void {
        gsap.killTweensOf(this.state)
        this.world.style.removeProperty('transform')
        if (this.world.getAttribute('style') === '') this.world.removeAttribute('style')
    }

    private apply(): void {
        const { x, y, zoom, dx, dy } = this.state
        const step = MapRules.PITCH * 100
        this.world.style.transform = `translate(${dx}px, ${dy}px) scale(${zoom}) translate(${-x * step}%, ${-y * step}%)`
    }
}
