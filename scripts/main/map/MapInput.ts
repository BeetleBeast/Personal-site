import { MapRules, type Direction, type Place, type PlaceId } from './MapRules'
import { WheelTravel } from './WheelTravel'

export interface MapControls {
    places: readonly Place[]
    current: () => Place
    element: (id: PlaceId) => HTMLElement | undefined
    go: (id: PlaceId) => void
    drift: (dx: number, dy: number) => void
}

/** Keys, wheel and pointer: everything that moves the camera besides links and cards. */
export class MapInput {
    private static readonly ARROWS: Readonly<Record<string, Direction>> = {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    }
    /** The most the view leans with the pointer, in px. */
    private static readonly DRIFT = 12
    /** How far an arrow key scrolls a tall place, in px. */
    private static readonly KEY_STEP = 120

    private readonly wheel = new WheelTravel()

    constructor(private readonly controls: MapControls) {}

    attach(): void {
        window.addEventListener('keydown', this.onKey)
        window.addEventListener('wheel', this.onWheel, { passive: true })
        window.addEventListener('click', this.onClick)
        window.addEventListener('pointermove', this.onPointer)
    }

    detach(): void {
        window.removeEventListener('keydown', this.onKey)
        window.removeEventListener('wheel', this.onWheel)
        window.removeEventListener('click', this.onClick)
        window.removeEventListener('pointermove', this.onPointer)
        delete document.documentElement.dataset['peek']
    }

    private readonly onKey = (event: KeyboardEvent): void => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.defaultPrevented) return
        const target = event.target
        if (target instanceof Element && target.closest('input, textarea, select, [role="slider"], dialog')) return
        const { places, current, go } = this.controls
        const direction = MapInput.ARROWS[event.key]
        // A place longer than the screen is scrolled to its end first.
        const vertical = direction === 'up' ? -1 : direction === 'down' ? 1 : 0
        if (vertical !== 0 && !this.atEdge(vertical)) {
            if (this.scrollFromOutside(target, vertical * MapInput.KEY_STEP)) event.preventDefault()
            return
        }
        const to = event.key === 'Escape' ? MapRules.parent(current().id)
            : direction ? MapRules.neighbour(current().id, direction, places) : null
        if (to) {
            event.preventDefault()
            go(to)
        }
    }

    private readonly onWheel = (event: WheelEvent): void => {
        // Ctrl + wheel is the browser's zoom.
        if (event.ctrlKey || event.deltaY === 0 || document.querySelector('dialog[open]')) return
        const atEdge = this.atEdge(Math.sign(event.deltaY))
        if (!atEdge) this.scrollFromOutside(event.target, event.deltaY)
        const step = this.wheel.push(event.deltaY, performance.now(), atEdge)
        if (step === 0) return
        const { places, current, go } = this.controls
        const to = MapRules.next(current().id, step, places)
        if (to) go(to)
    }

    /** Places out of view are inert, so a click on a peeking one lands on what is behind it. */
    private readonly onClick = (event: MouseEvent): void => {
        const to = this.peeked(event)
        if (to) this.controls.go(to)
    }

    private readonly onPointer = (event: PointerEvent): void => {
        if (this.peeked(event)) document.documentElement.dataset['peek'] = ''
        else delete document.documentElement.dataset['peek']
        const { DRIFT } = MapInput
        this.controls.drift(
            (0.5 - event.clientX / window.innerWidth) * 2 * DRIFT,
            (0.5 - event.clientY / window.innerHeight) * 2 * DRIFT,
        )
    }

    private peeked(event: MouseEvent): PlaceId | null {
        const target = event.target
        if (!(target instanceof Element) || !target.matches('html, body, #root, main')) return null
        const { places, current } = this.controls
        const world = document.querySelector('main')
        const viewport = { width: world?.clientWidth || window.innerWidth, height: world?.clientHeight || window.innerHeight }
        return MapRules.placeAt(event.clientX, event.clientY, current(), viewport, places)
    }

    /**
     * The browser scrolls a place only when the focus or the pointer is inside it; from anywhere
     * else it is done here. Returns whether it was.
     */
    private scrollFromOutside(target: EventTarget | null, top: number): boolean {
        const element = this.controls.element(this.controls.current().id)
        if (!element || (target instanceof Node && element.contains(target))) return false
        element.scrollBy({ top })
        return true
    }

    private atEdge(direction: number): boolean {
        const element = this.controls.element(this.controls.current().id)
        if (!element) return true
        return direction > 0
            ? element.scrollTop + element.clientHeight >= element.scrollHeight - 1
            : element.scrollTop <= 0
    }
}
