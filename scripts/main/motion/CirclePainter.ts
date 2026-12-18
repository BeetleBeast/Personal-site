import { gsap } from 'gsap'
import { projects } from '../../content/projects'
import type { DotCircle } from '../circle/DotCircle'
import { MotionRules } from './MotionRules'

/** Fades the circle to a new colour, but only when the colour really changes. */
export class CirclePainter {
    private current = ''

    constructor(private readonly circle: DotCircle) {}

    /** The colour of the project a box shows, or the page's own. */
    static colourOf(card: HTMLElement): string {
        return projects.find(project => project.slug === card.dataset['slug'])?.colour ?? MotionRules.HOME
    }

    paint(colour: string): void {
        if (colour === this.current) return
        this.current = colour
        gsap.to(this.circle.state, { colour, duration: 0.8, ease: 'power2.out', overwrite: 'auto' })
    }
}
