import { gsap } from 'gsap'
import { projects } from '../../content/projects'
import { site } from '../../content/site'
import type { DotCircle } from '../circle/DotCircle'
import { Arrival } from '../map/Arrival'
import { Camera } from '../map/Camera'
import { CardFlight } from '../map/CardFlight'
import { EdgeButtons } from '../map/EdgeButtons'
import { MapBuilder } from '../map/MapBuilder'
import { MapInput } from '../map/MapInput'
import { MapRules, type Place, type PlaceId } from '../map/MapRules'
import { Animation } from './Animation'
import { CardTiltAnimation } from './CardTiltAnimation'
import { CirclePainter } from './CirclePainter'
import { MotionRules } from './MotionRules'

/** Wide screens: the page is one map, and a camera flies between its places. */
export class MapAnimation extends Animation {
    private places: Place[] = []
    private elements = new Map<PlaceId, HTMLElement>()
    private here: PlaceId = 'home'
    private camera!: Camera
    private edges!: EdgeButtons
    private readonly painter: CirclePainter
    private readonly arrival: Arrival
    private readonly flight: CardFlight

    constructor(private readonly circle: DotCircle, private readonly context: gsap.Context) {
        super()
        this.painter = new CirclePainter(circle)
        this.arrival = new Arrival(context)
        this.flight = new CardFlight(context)
    }

    get current(): PlaceId {
        return this.here
    }

    mount(): void {
        const main = document.querySelector('main')
        if (!main) return
        this.places = MapRules.places({ takingClients: site.takingClients, hasNow: site.now.length > 0, projects })

        const builder = new MapBuilder(main, this.places)
        this.onUndo(() => builder.revert())
        this.elements = builder.build()

        this.edges = new EdgeButtons(this.places, () => this.circle.state.colour)
        this.onUndo(() => this.edges.remove())
        this.camera = new Camera(main)
        this.onUndo(() => this.camera.revert())
        this.onUndo(() => this.arrival.revert())
        this.onUndo(() => this.flight.revert())

        this.include(new CardTiltAnimation([...main.querySelectorAll<HTMLElement>('#projects .card')]))
        this.listen(window, 'popstate', this.follow)
        this.listen(window, 'hashchange', this.follow)
        this.listen(document.body, 'click', this.onLink)
        // Caught on the way down, so the card's own handler does not open the popup.
        this.listen(main, 'click', this.onCard, true)

        const input = new MapInput({
            places: this.places,
            current: () => this.place(this.here),
            element: id => this.elements.get(id),
            go: id => this.go(id),
            drift: (dx, dy) => this.camera.drift(dx, dy),
        })
        input.attach()
        this.onUndo(() => input.detach())

        // A browser may have scrolled to an address's element before the map took over.
        window.scrollTo(0, 0)
        this.show(MapRules.fromHash(location.hash, this.places), true)
    }

    /** Flies to a place and records it in the history. */
    go(id: PlaceId): void {
        if (id === this.here || !this.elements.has(id)) return
        history.pushState(null, '', MapRules.toHash(id) || location.pathname + location.search)
        this.show(id)
    }

    private show(id: PlaceId, instant = false): void {
        const from = this.here
        this.here = id
        const target = this.elements.get(id)!
        for (const [other, element] of this.elements) element.toggleAttribute('inert', other !== id)
        for (const link of document.querySelectorAll<HTMLElement>('.corner-map a')) {
            if (link.dataset['to'] === id) link.setAttribute('aria-current', 'page')
            else link.removeAttribute('aria-current')
        }
        this.edges.show(id)
        target.scrollTop = 0

        this.context.add(() => {
            this.camera.flyTo(this.place(id), instant)
            this.moveCircle(id, instant)
        })
        if (instant) return
        this.carryCard(from, id)
        this.arrival.play(target)
        target.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true })
    }

    /** The circle takes longer than the camera, which reads as depth. */
    private moveCircle(id: PlaceId, instant: boolean): void {
        const spot = MapRules.spot(id)
        if (instant) Object.assign(this.circle.state, spot)
        else gsap.to(this.circle.state, { ...spot, duration: 1.4, ease: 'power2.inOut', overwrite: 'auto' })
        const project = projects.find(candidate => `projects/${candidate.slug}` === id)
        this.painter.paint(project?.colour ?? MotionRules.HOME)
    }

    private carryCard(from: PlaceId, to: PlaceId): void {
        const project = to.startsWith('projects/') && from === 'projects' ? to
            : from.startsWith('projects/') && to === 'projects' ? from : null
        // Any other trip drops a copy still on its way; a redirected one is taken over by fly().
        if (!project) return this.flight.revert()
        const shot = document.querySelector<HTMLElement>(`#projects [data-slug="${project.slice('projects/'.length)}"] .card-shot`)
        const frame = this.elements.get(project)?.querySelector<HTMLElement>('.gallery-frame')
        if (!shot || !frame) return
        if (to === project) this.flight.fly(shot, frame, this.camera.state)
        else this.flight.fly(frame, shot, this.camera.state)
    }

    private place(id: PlaceId): Place {
        return this.places.find(place => place.id === id)!
    }

    private listen(target: EventTarget, type: string, listener: (event: Event) => void, capture = false): void {
        target.addEventListener(type, listener, capture)
        this.onUndo(() => target.removeEventListener(type, listener, capture))
    }

    private readonly follow = (): void => {
        const id = MapRules.fromHash(location.hash, this.places)
        if (id !== this.here) this.show(id)
    }

    private readonly onLink = (event: Event): void => {
        const { button, ctrlKey, metaKey, shiftKey } = event as MouseEvent
        const link = (event.target as Element).closest('a[href^="#"]')
        // A new tab or window is the browser's to open.
        if (!link || button !== 0 || ctrlKey || metaKey || shiftKey) return
        event.preventDefault()
        this.go(MapRules.fromHash(link.getAttribute('href')!, this.places))
    }

    private readonly onCard = (event: Event): void => {
        const card = (event.target as Element).closest('.card-open')?.closest<HTMLElement>('.card')
        if (!card) return
        event.stopPropagation()
        this.go(`projects/${card.dataset['slug']}` as PlaceId)
    }
}
