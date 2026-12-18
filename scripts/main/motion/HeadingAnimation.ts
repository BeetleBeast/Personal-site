import { gsap } from 'gsap'
import { Animation } from './Animation'
import { TextSplit } from './TextSplit'

/** A section heading rises in letter by letter when it comes into view. */
export class HeadingAnimation extends Animation {
    constructor(private readonly heading: Element | null) {
        super()
    }

    mount(): void {
        const { heading } = this
        if (!heading) return
        gsap.from(TextSplit.chars(heading), {
            yPercent: 110,
            opacity: 0,
            rotation: 6,
            stagger: 0.035,
            duration: 0.8,
            ease: 'back.out(1.6)',
            scrollTrigger: { trigger: heading, start: 'top 88%' },
        })
    }
}
