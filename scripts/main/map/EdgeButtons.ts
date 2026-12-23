import { Colour, type Rgb } from '../circle/Colour'
import { DotSprite } from '../circle/DotSprite'
import { Dom } from '../ui/Dom'
import { EdgeRibbon } from './EdgeRibbon'
import { MapRules, type Direction, type Place, type PlaceId } from './MapRules'

interface Edge { side: Direction, link: HTMLAnchorElement, label: HTMLElement, ribbon: EdgeRibbon }

/** A long thin button on each side that leads somewhere, in the colour of the sphere. */
export class EdgeButtons {
    private readonly edges: Edge[]
    private readonly sprite = document.createElement('canvas')
    private colour: Rgb = [111, 140, 255]
    private painted = ''
    private frame = 0

    /** @param tint The sphere's colour right now; it changes while a flight is on. */
    constructor(private readonly places: readonly Place[], private readonly tint: () => string) {
        this.edges = (['left', 'up', 'right', 'down'] as const).map(side => {
            const canvas = document.createElement('canvas')
            canvas.setAttribute('aria-hidden', 'true')
            const label = Dom.el('span', '')
            const link = Dom.el('a', 'edge-button', canvas, label)
            link.dataset['side'] = side
            document.body.append(link)
            return { side, link, label, ribbon: new EdgeRibbon(link, canvas) }
        })
        this.frame = requestAnimationFrame(this.loop)
    }

    /** Names the neighbours of the place now in view. */
    show(id: PlaceId): void {
        const targets = MapRules.edges(id, this.places)
        for (const { side, link, label } of this.edges) {
            const to = this.places.find(place => place.id === targets[side])
            link.hidden = !to
            if (!to) continue
            link.href = MapRules.toHash(to.id) || '#'
            link.setAttribute('aria-label', `Go to ${to.label}`)
            label.textContent = to.label
        }
    }

    remove(): void {
        cancelAnimationFrame(this.frame)
        for (const { link } of this.edges) link.remove()
    }

    private readonly loop = (timeMs: number): void => {
        const tint = this.tint()
        if (tint !== this.painted) {
            this.painted = tint
            this.colour = Colour.parse(tint) ?? this.colour
            DotSprite.paint(this.sprite, this.colour)
        }
        for (const { link, ribbon } of this.edges) {
            if (!link.hidden) ribbon.draw(timeMs / 1000, this.sprite, this.colour)
        }
        this.frame = requestAnimationFrame(this.loop)
    }
}
