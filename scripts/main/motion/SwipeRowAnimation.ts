import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { DotCircle } from '../circle/DotCircle'
import { Animation } from './Animation'
import { CardFloatAnimation } from './CardFloatAnimation'
import { CirclePainter } from './CirclePainter'
import { HeadingAnimation } from './HeadingAnimation'
import { MotionRules } from './MotionRules'
import { TextSplit } from './TextSplit'

/** Projects, phones: the row stays a native swipe; pictures rise in, the circle takes the colour in view. */
export class SwipeRowAnimation extends Animation {
    constructor(private readonly circle: DotCircle) {
        super()
    }

    mount(): void {
        const section = document.querySelector<HTMLElement>('#projects')
        const track = section?.querySelector<HTMLElement>('.track')
        const cards = [...document.querySelectorAll<HTMLElement>('#projects .card')]
        if (!section || !track || cards.length === 0) return

        this.include(new HeadingAnimation(section.querySelector('h2')))

        const entrance = { trigger: track, start: 'top 88%' }
        gsap.from(TextSplit.parts(cards, '.card-open'), {
            x: 90, opacity: 0, rotation: 3, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: entrance,
        })
        gsap.from(TextSplit.parts(cards, '.card-shot :is(img, video)'), {
            yPercent: 40, scale: 1.35, opacity: 0, stagger: 0.1, duration: 1.2, ease: 'power3.out', scrollTrigger: entrance,
        })

        this.include(new CardFloatAnimation(cards, section))
        this.followSwipe(section, track, cards)
    }

    /** The circle wears the colour of the box nearest the middle of the row while the row is in view. */
    private followSwipe(section: HTMLElement, track: HTMLElement, cards: HTMLElement[]): void {
        const painter = new CirclePainter(this.circle)
        let watch: ScrollTrigger | null = null
        const update = () => {
            if (!watch?.isActive) return painter.paint(MotionRules.HOME)
            const middle = track.scrollLeft + track.clientWidth / 2
            const distanceTo = (box: HTMLElement) => Math.abs(box.offsetLeft + box.offsetWidth / 2 - middle)
            let best = cards[0]!
            for (const card of cards) {
                if (distanceTo(card) < distanceTo(best)) best = card
            }
            painter.paint(CirclePainter.colourOf(best))
        }
        watch = ScrollTrigger.create({ trigger: section, start: 'top 60%', end: 'bottom 40%', onToggle: update })
        track.addEventListener('scroll', update, { passive: true })
        this.onUndo(() => track.removeEventListener('scroll', update))
        update()
    }
}
